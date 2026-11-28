"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Mic, Pause, Play, Square, Download, Trash2, Wand2, Circle, RotateCcw } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Dropzone, Panel, PrimaryButton, Range, ErrorNote, Toggle } from "@/components/tools/shared/ToolShell"
import { DEFAULT_FX, decodeBlob, encodeMp3, encodeWav, formatTime, peaks, renderFx, type AudioFx } from "@/lib/audio/engine"
import { downloadBlob, formatBytes } from "@/lib/download"
import { cn } from "@/lib/utils"

type RecState = "idle" | "recording" | "paused"

interface Take {
  id: string
  name: string
  blob: Blob
  buffer: AudioBuffer
  url: string
  createdAt: number
}

const PRESETS: { value: AudioFx["preset"]; label: string }[] = [
  { value: "none", label: "Natural" },
  { value: "telephone", label: "Teléfono" },
  { value: "radio", label: "Radio" },
  { value: "robot", label: "Robot" },
  { value: "cave", label: "Cueva" },
]

export default function VoiceRecorder() {
  const [state, setState] = useState<RecState>("idle")
  const [elapsed, setElapsed] = useState(0)
  const [takes, setTakes] = useState<Take[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  const [deviceId, setDeviceId] = useState<string>("")
  const [cleanInput, setCleanInput] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [level, setLevel] = useState(0)

  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const stream = useRef<MediaStream | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const analyser = useRef<AnalyserNode | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const raf = useRef<number>(0)
  const startedAt = useRef(0)
  const accumulated = useRef(0)

  const refreshDevices = useCallback(async () => {
    try {
      const list = await navigator.mediaDevices.enumerateDevices()
      setDevices(list.filter((d) => d.kind === "audioinput"))
    } catch {}
  }, [])

  useEffect(() => {
    refreshDevices()
    return () => {
      cancelAnimationFrame(raf.current)
      stream.current?.getTracks().forEach((t) => t.stop())
      ctx.current?.close()
    }
  }, [refreshDevices])

  // Liberar URLs al desmontar
  const takesRef = useRef(takes)
  takesRef.current = takes
  useEffect(() => () => takesRef.current.forEach((t) => URL.revokeObjectURL(t.url)), [])

  const draw = useCallback(() => {
    const c = canvas.current
    const a = analyser.current
    if (!c || !a) return
    const g = c.getContext("2d")!
    const dpr = window.devicePixelRatio || 1
    const W = (c.width = c.clientWidth * dpr)
    const H = (c.height = c.clientHeight * dpr)
    const freq = new Uint8Array(a.frequencyBinCount)
    const wave = new Uint8Array(a.fftSize)
    const loop = () => {
      a.getByteFrequencyData(freq)
      a.getByteTimeDomainData(wave)
      g.clearRect(0, 0, W, H)

      // barras de espectro en espejo
      const bars = 64
      const bw = W / bars
      let sum = 0
      for (let i = 0; i < bars; i++) {
        const v = freq[Math.floor((i / bars) * freq.length * 0.7)] / 255
        sum += v
        const h = Math.max(2 * dpr, v * H * 0.42)
        const grad = g.createLinearGradient(0, H / 2 - h, 0, H / 2 + h)
        grad.addColorStop(0, "rgba(54,226,216,0.05)")
        grad.addColorStop(0.5, `rgba(54,226,216,${0.35 + v * 0.65})`)
        grad.addColorStop(1, "rgba(54,226,216,0.05)")
        g.fillStyle = grad
        g.fillRect(i * bw + bw * 0.2, H / 2 - h, bw * 0.6, h * 2)
      }
      setLevel(sum / bars)

      // osciloscopio
      g.lineWidth = 2 * dpr
      g.strokeStyle = "rgba(255,255,255,0.85)"
      g.shadowColor = "#36e2d8"
      g.shadowBlur = 12 * dpr
      g.beginPath()
      for (let i = 0; i < wave.length; i++) {
        const x = (i / wave.length) * W
        const y = (wave[i] / 255) * H
        i ? g.lineTo(x, y) : g.moveTo(x, y)
      }
      g.stroke()
      g.shadowBlur = 0

      if (recorder.current?.state === "recording") {
        setElapsed(accumulated.current + (performance.now() - startedAt.current) / 1000)
      }
      raf.current = requestAnimationFrame(loop)
    }
    loop()
  }, [])

  const start = async () => {
    setError(null)
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          echoCancellation: cleanInput,
          noiseSuppression: cleanInput,
          autoGainControl: cleanInput,
        },
      })
      stream.current = s
      refreshDevices()
      ctx.current = new AudioContext()
      const src = ctx.current.createMediaStreamSource(s)
      analyser.current = ctx.current.createAnalyser()
      analyser.current.fftSize = 2048
      analyser.current.smoothingTimeConstant = 0.8
      src.connect(analyser.current)

      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((m) =>
        MediaRecorder.isTypeSupported(m),
      )
      const rec = new MediaRecorder(s, mime ? { mimeType: mime } : undefined)
      chunks.current = []
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
      rec.onstop = async () => {
        const blob = new Blob(chunks.current, { type: rec.mimeType })
        await addTake(blob, `Toma ${takesRef.current.length + 1}`)
      }
      rec.start(250)
      recorder.current = rec
      startedAt.current = performance.now()
      accumulated.current = 0
      setElapsed(0)
      setState("recording")
      draw()
    } catch (e) {
      setError(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Permiso de micrófono denegado. Actívalo en la barra de direcciones del navegador."
          : "No se pudo acceder al micrófono.",
      )
    }
  }

  const togglePause = () => {
    const r = recorder.current
    if (!r) return
    if (r.state === "recording") {
      r.pause()
      accumulated.current += (performance.now() - startedAt.current) / 1000
      setState("paused")
    } else {
      r.resume()
      startedAt.current = performance.now()
      setState("recording")
    }
  }

  const stop = () => {
    recorder.current?.stop()
    stream.current?.getTracks().forEach((t) => t.stop())
    cancelAnimationFrame(raf.current)
    ctx.current?.close()
    ctx.current = null
    setLevel(0)
    setState("idle")
  }

  const addTake = async (blob: Blob, name: string) => {
    try {
      const buffer = await decodeBlob(blob)
      const take: Take = { id: crypto.randomUUID(), name, blob, buffer, url: URL.createObjectURL(blob), createdAt: Date.now() }
      setTakes((t) => [take, ...t])
      setSelected(take.id)
    } catch {
      setError("No se pudo decodificar el audio.")
    }
  }

  const removeTake = (id: string) => {
    setTakes((t) => {
      const x = t.find((k) => k.id === id)
      if (x) URL.revokeObjectURL(x.url)
      return t.filter((k) => k.id !== id)
    })
    if (selected === id) setSelected(null)
  }

  // atajos: espacio = grabar/pausar, Esc = detener
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select")) return
      if (e.code === "KeyR" && state === "idle") start()
      if (e.code === "Space" && state !== "idle") {
        e.preventDefault()
        togglePause()
      }
      if (e.code === "Escape" && state !== "idle") stop()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const current = takes.find((t) => t.id === selected) ?? null

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        {/* Estudio */}
        <Panel className="relative overflow-hidden p-0">
          <div className="relative h-56 md:h-64">
            <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
            {state === "idle" && <IdleWave />}
            <div className="absolute left-5 top-4 flex items-center gap-2 font-mono text-xs">
              <AnimatePresence>
                {state !== "idle" && (
                  <motion.span
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className={cn(
                      "flex items-center gap-1.5 rounded-full px-2.5 py-1",
                      state === "recording" ? "bg-rose-500/20 text-rose-300" : "bg-amber-500/20 text-amber-300",
                    )}
                  >
                    <Circle className={cn("h-2.5 w-2.5 fill-current", state === "recording" && "animate-pulse")} />
                    {state === "recording" ? "GRABANDO" : "EN PAUSA"}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <div className="absolute right-5 top-4 font-mono text-3xl font-thin tabular-nums text-white md:text-4xl">
              {formatTime(elapsed)}
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 border-t border-slate-800 bg-slate-950/40 p-6">
            <div className="flex items-center gap-5">
              {state !== "idle" && (
                <RoundBtn onClick={togglePause} label={state === "paused" ? "Reanudar" : "Pausar"}>
                  {state === "paused" ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
                </RoundBtn>
              )}
              <RecordButton state={state} level={level} onClick={state === "idle" ? start : stop} />
              {state !== "idle" && (
                <RoundBtn onClick={stop} label="Detener">
                  <Square className="h-5 w-5" />
                </RoundBtn>
              )}
            </div>
            <p className="font-mono text-[11px] text-slate-500">
              {state === "idle" ? "R para grabar" : "Espacio: pausar · Esc: detener"} · tus grabaciones no se guardan en ningún servidor
            </p>
          </div>
        </Panel>

        <ErrorNote message={error} />

        {/* Editor de toma */}
        <AnimatePresence mode="wait">
          {current && <TakeEditor key={current.id} take={current} />}
        </AnimatePresence>
      </div>

      {/* Lateral */}
      <div className="space-y-6">
        <Panel title="Entrada">
          <select
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            disabled={state !== "idle"}
            className="mb-4 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-200"
          >
            <option value="">Micrófono predeterminado</option>
            {devices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Micrófono ${i + 1}`}
              </option>
            ))}
          </select>
          <Toggle checked={cleanInput} onChange={setCleanInput} label="Reducción de ruido y eco del navegador" />
        </Panel>

        <Panel title={`Tomas (${takes.length})`}>
          {takes.length === 0 ? (
            <p className="font-mono text-xs text-slate-500">Aún no hay grabaciones. También puedes cargar un audio:</p>
          ) : (
            <ul className="mb-4 space-y-2">
              <AnimatePresence initial={false}>
                {takes.map((t) => (
                  <motion.li
                    key={t.id}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20, height: 0 }}
                    onClick={() => setSelected(t.id)}
                    className={cn(
                      "group flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors",
                      selected === t.id ? "border-[#36e2d8]/60 bg-[#36e2d8]/10" : "border-slate-800 hover:border-slate-600",
                    )}
                  >
                    <MiniWave buffer={t.buffer} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-xs text-white">{t.name}</p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {formatTime(t.buffer.duration)} · {formatBytes(t.blob.size)}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        removeTake(t.id)
                      }}
                      aria-label="Eliminar toma"
                      className="text-slate-600 opacity-0 transition-opacity hover:text-rose-400 group-hover:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          <Dropzone
            compact
            kind="audio"
            accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.flac"
            multiple
            label="Cargar audio"
            hint="MP3, WAV, M4A, OGG, FLAC…"
            onFiles={(files) => files.forEach((f) => addTake(f, f.name))}
          />
        </Panel>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function TakeEditor({ take }: { take: Take }) {
  const [fx, setFx] = useState<AudioFx>({ ...DEFAULT_FX, trimEnd: take.buffer.duration })
  const [processed, setProcessed] = useState<{ buffer: AudioBuffer; url: string } | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const audio = useRef<HTMLAudioElement>(null)
  const set = <K extends keyof AudioFx>(k: K, v: AudioFx[K]) => {
    setFx((f) => ({ ...f, [k]: v }))
    setProcessed(null)
  }

  useEffect(() => () => {
    if (processed) URL.revokeObjectURL(processed.url)
  }, [processed])

  const apply = async () => {
    setBusy("Procesando…")
    const buffer = await renderFx(take.buffer, fx)
    const url = URL.createObjectURL(encodeWav(buffer))
    setProcessed({ buffer, url })
    setBusy(null)
    requestAnimationFrame(() => audio.current?.play())
  }

  const exportAs = async (fmt: "wav" | "mp3" | "orig") => {
    const base = take.name.replace(/\.[^.]+$/, "").replace(/\s+/g, "_")
    if (fmt === "orig") {
      const ext = take.blob.type.includes("mp4") ? "m4a" : take.blob.type.includes("ogg") ? "ogg" : "webm"
      return downloadBlob(take.blob, `${base}.${ext}`)
    }
    setBusy(fmt === "mp3" ? "Codificando MP3…" : "Generando WAV…")
    const buf = processed?.buffer ?? (await renderFx(take.buffer, fx))
    const blob = fmt === "mp3" ? await encodeMp3(buf) : encodeWav(buf)
    downloadBlob(blob, `${base}${processed ? "_editado" : ""}.${fmt}`)
    setBusy(null)
  }

  const src = processed?.url ?? take.url

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
      <Panel title={`Editar · ${take.name}`}>
        <TrimWave
          buffer={take.buffer}
          start={fx.trimStart}
          end={fx.trimEnd}
          progress={processed ? null : progress}
          onChange={(s, e) => {
            setFx((f) => ({ ...f, trimStart: s, trimEnd: e }))
            setProcessed(null)
          }}
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <PrimaryButton
            variant="ghost"
            icon={playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            onClick={() => {
              const a = audio.current!
              if (a.paused) {
                if (!processed && (a.currentTime < fx.trimStart || a.currentTime >= fx.trimEnd)) a.currentTime = fx.trimStart
                a.play()
              } else a.pause()
            }}
          >
            {processed ? "Escuchar resultado" : "Escuchar"}
          </PrimaryButton>
          <span className="font-mono text-xs text-slate-500">
            Selección: {formatTime(fx.trimStart)} → {formatTime(fx.trimEnd)}
          </span>
          {processed && (
            <button
              className="ml-auto inline-flex items-center gap-1 font-mono text-xs text-slate-400 hover:text-white"
              onClick={() => setProcessed(null)}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Ver original
            </button>
          )}
        </div>
        <audio
          ref={audio}
          src={src}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => {
            const a = e.currentTarget
            setProgress(a.currentTime / (a.duration || 1))
            if (!processed && a.currentTime >= fx.trimEnd) a.pause()
          }}
          className="hidden"
        />

        <div className="mt-6">
          <p className="mb-2 font-mono text-xs text-slate-400">Efecto de voz</p>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.value}
                onClick={() => set("preset", p.value)}
                className={cn(
                  "rounded-full border px-3 py-1.5 font-mono text-xs transition-all",
                  fx.preset === p.value
                    ? "border-[#36e2d8] bg-[#36e2d8] text-slate-950"
                    : "border-slate-700 text-slate-300 hover:border-[#36e2d8]/50",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <Range label="Volumen" value={fx.gainDb} min={-12} max={12} step={0.5} onChange={(v) => set("gainDb", v)} format={(v) => `${v > 0 ? "+" : ""}${v} dB`} />
          <Range label="Velocidad / tono" value={fx.speed} min={0.5} max={2} step={0.05} onChange={(v) => set("speed", v)} format={(v) => `${v.toFixed(2)}×`} />
          <Range label="Quitar graves (paso alto)" value={fx.highpass} min={0} max={400} step={10} onChange={(v) => set("highpass", v)} format={(v) => (v ? `${v} Hz` : "off")} />
          <Range label="Quitar siseo (paso bajo)" value={fx.lowpass} min={0} max={16000} step={500} onChange={(v) => set("lowpass", v)} format={(v) => (v ? `${v / 1000} kHz` : "off")} />
          <Range label="Puerta de ruido" value={fx.noiseGateDb} min={-100} max={-20} step={1} onChange={(v) => set("noiseGateDb", v)} format={(v) => (v <= -100 ? "off" : `${v} dB`)} />
          <Range label="Eco" value={fx.echo} min={0} max={1} step={0.05} onChange={(v) => set("echo", v)} format={(v) => `${Math.round(v * 100)}%`} />
          <Range label="Reverb" value={fx.reverb} min={0} max={1} step={0.05} onChange={(v) => set("reverb", v)} format={(v) => `${Math.round(v * 100)}%`} />
          <Range label="Fundido entrada / salida" value={fx.fadeIn} min={0} max={5} step={0.25} onChange={(v) => { set("fadeIn", v); set("fadeOut", v) }} format={(v) => `${v}s`} />
        </div>
        <div className="mt-5 flex flex-wrap gap-4">
          <Toggle checked={fx.normalize} onChange={(v) => set("normalize", v)} label="Normalizar volumen" />
          <Toggle checked={fx.compressor} onChange={(v) => set("compressor", v)} label="Compresor de voz" />
          <button
            className="font-mono text-xs text-slate-500 underline-offset-4 hover:text-[#36e2d8] hover:underline"
            onClick={() => {
              setFx({ ...DEFAULT_FX, trimEnd: take.buffer.duration, highpass: 80, compressor: true, normalize: true, noiseGateDb: -55 })
              setProcessed(null)
            }}
          >
            ✨ Mejora rápida de voz
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-800 pt-5">
          <PrimaryButton icon={<Wand2 className="h-4 w-4" />} onClick={apply} loading={busy === "Procesando…"}>
            Aplicar y previsualizar
          </PrimaryButton>
          <PrimaryButton variant="ghost" icon={<Download className="h-4 w-4" />} onClick={() => exportAs("mp3")} loading={busy?.includes("MP3")}>
            MP3
          </PrimaryButton>
          <PrimaryButton variant="ghost" icon={<Download className="h-4 w-4" />} onClick={() => exportAs("wav")} loading={busy?.includes("WAV")}>
            WAV
          </PrimaryButton>
          <PrimaryButton variant="ghost" icon={<Download className="h-4 w-4" />} onClick={() => exportAs("orig")}>
            Original
          </PrimaryButton>
        </div>
      </Panel>
    </motion.div>
  )
}

/** Forma de onda con asas de recorte arrastrables. */
function TrimWave({
  buffer,
  start,
  end,
  progress,
  onChange,
}: {
  buffer: AudioBuffer
  start: number
  end: number
  progress: number | null
  onChange: (s: number, e: number) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [data] = useState(() => peaks(buffer, 160))
  const dur = buffer.duration
  const drag = (which: "s" | "e") => (ev: React.PointerEvent) => {
    ev.preventDefault()
    const rect = box.current!.getBoundingClientRect()
    const move = (e: PointerEvent) => {
      const t = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * dur
      if (which === "s") onChange(Math.min(t, end - 0.1), end)
      else onChange(start, Math.max(t, start + 0.1))
    }
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }
  const sP = (start / dur) * 100
  const eP = (end / dur) * 100

  return (
    <div ref={box} className="relative h-28 select-none rounded-xl bg-slate-950/60">
      <div className="absolute inset-0 flex items-center gap-[2px] px-1">
        {Array.from(data).map((v, i) => {
          const pos = (i / data.length) * 100
          const inside = pos >= sP && pos <= eP
          return (
            <motion.div
              key={i}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: i * 0.003 }}
              className={cn("flex-1 rounded-full", inside ? "bg-[#36e2d8]" : "bg-slate-700")}
              style={{ height: `${Math.max(4, v * 100)}%`, opacity: inside ? 0.5 + v * 0.5 : 0.5 }}
            />
          )
        })}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 bg-slate-950/60" style={{ width: `${sP}%` }} />
      <div className="pointer-events-none absolute inset-y-0 right-0 bg-slate-950/60" style={{ width: `${100 - eP}%` }} />
      {progress !== null && progress > 0 && (
        <div className="pointer-events-none absolute inset-y-0 w-px bg-white shadow-[0_0_8px_#fff]" style={{ left: `${progress * 100}%` }} />
      )}
      {(["s", "e"] as const).map((w) => (
        <div
          key={w}
          onPointerDown={drag(w)}
          className="absolute inset-y-0 z-10 flex w-4 -translate-x-1/2 cursor-ew-resize items-center justify-center"
          style={{ left: `${w === "s" ? sP : eP}%` }}
        >
          <div className="h-full w-1 rounded-full bg-[#36e2d8] shadow-[0_0_10px_#36e2d8]" />
          <div className="absolute h-6 w-3 rounded-sm border border-[#36e2d8] bg-slate-900" />
        </div>
      ))}
    </div>
  )
}

function MiniWave({ buffer }: { buffer: AudioBuffer }) {
  const [data] = useState(() => peaks(buffer, 18))
  return (
    <div className="flex h-8 w-12 items-center gap-[2px]">
      {Array.from(data).map((v, i) => (
        <div key={i} className="flex-1 rounded-full bg-[#36e2d8]/70" style={{ height: `${Math.max(10, v * 100)}%` }} />
      ))}
    </div>
  )
}

function IdleWave() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.path
          key={i}
          fill="none"
          stroke="#36e2d8"
          strokeWidth={1}
          strokeOpacity={0.5 - i * 0.15}
          animate={{
            d: [
              `M0 50 Q 50 ${40 - i * 6} 100 50 T 200 50 T 300 50 T 400 50`,
              `M0 50 Q 50 ${60 + i * 6} 100 50 T 200 50 T 300 50 T 400 50`,
              `M0 50 Q 50 ${40 - i * 6} 100 50 T 200 50 T 300 50 T 400 50`,
            ],
          }}
          transition={{ duration: 3 + i, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </svg>
  )
}

function RecordButton({ state, level, onClick }: { state: RecState; level: number; onClick: () => void }) {
  const active = state !== "idle"
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.92 }}
      aria-label={active ? "Detener grabación" : "Iniciar grabación"}
      className="relative flex h-20 w-20 items-center justify-center rounded-full"
    >
      <motion.span
        className="absolute inset-0 rounded-full bg-rose-500/30"
        animate={{ scale: active ? 1 + level * 1.4 : [1, 1.15, 1] }}
        transition={active ? { type: "spring", stiffness: 300, damping: 20 } : { duration: 2, repeat: Infinity }}
      />
      <span className="absolute inset-1 rounded-full border-2 border-rose-400/60" />
      <motion.span
        className="relative flex items-center justify-center bg-rose-500 text-white shadow-lg shadow-rose-500/40"
        animate={{ width: active ? 28 : 56, height: active ? 28 : 56, borderRadius: active ? 6 : 999 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
      >
        {!active && <Mic className="h-6 w-6" />}
      </motion.span>
    </motion.button>
  )
}

function RoundBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-slate-200 hover:border-[#36e2d8]/60 hover:text-[#36e2d8]"
    >
      {children}
    </motion.button>
  )
}

