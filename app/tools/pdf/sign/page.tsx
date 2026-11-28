"use client"

import { motion, AnimatePresence } from "framer-motion"
import { PenTool, Download, Eraser, Trash2, ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { ToolShell, Dropzone, PrimaryButton, ResultCard, ErrorNote, Panel, Segmented } from "@/components/tools/shared/ToolShell"
import { PdfFileBar } from "@/components/tools/pdf/PdfFileBar"
import { usePdfFile } from "@/components/tools/pdf/usePdfFile"
import { signPDF, type SignaturePlacement } from "@/lib/pdf/pages"
import { baseName, downloadBlob, formatBytes } from "@/lib/download"

type SigMode = "draw" | "type" | "image"

export default function SignPage() {
  const pdf = usePdfFile()
  const [mode, setMode] = useState<SigMode>("draw")
  const [sig, setSig] = useState<string | null>(null)
  const [typed, setTyped] = useState("")
  const [ink, setInk] = useState("#1e3a8a")
  const [page, setPage] = useState(0)
  const [placements, setPlacements] = useState<(SignaturePlacement & { id: string })[]>([])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)

  // Firma escrita -> PNG
  useEffect(() => {
    if (mode !== "type") return
    if (!typed.trim()) return setSig(null)
    const c = document.createElement("canvas")
    c.width = 800
    c.height = 220
    const g = c.getContext("2d")!
    g.font = "italic 110px 'Brush Script MT', 'Segoe Script', cursive"
    g.fillStyle = ink
    g.textBaseline = "middle"
    const w = g.measureText(typed).width
    g.fillText(typed, Math.max(10, (800 - w) / 2), 115)
    setSig(c.toDataURL("image/png"))
  }, [typed, ink, mode])

  const place = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!sig) return
    const r = e.currentTarget.getBoundingClientRect()
    const width = 0.28
    const x = (e.clientX - r.left) / r.width - width / 2
    const y = (e.clientY - r.top) / r.height - 0.04
    setPlacements((p) => [...p, { id: crypto.randomUUID(), pageIndex: page, x: clamp(x), y: clamp(y), width }])
    setResult(null)
  }

  const run = async () => {
    if (!pdf.data || !sig || !placements.length) return
    setBusy(true)
    const png = await (await fetch(sig)).arrayBuffer()
    setResult(await signPDF(pdf.data, png, placements))
    setBusy(false)
  }

  const thumb = pdf.thumbs[page]

  return (
    <ToolShell
      title="Firmar"
      accent="PDF"
      subtitle="Dibuja, escribe o sube tu firma y colócala con un clic donde la necesites. Tu firma nunca sale de este dispositivo."
      back={{ href: "/tools/pdf", label: "PDF Tools" }}
      icon={<PenTool className="h-7 w-7" />}
    >
      {!pdf.file ? (
        <Dropzone accept="application/pdf,.pdf" onFiles={([f]) => pdf.load(f)} label="Suelta el PDF que vas a firmar" />
      ) : (
        <>
          <PdfFileBar file={pdf.file} pages={pdf.total} loaded={pdf.thumbs.length} onClear={() => { pdf.clear(); setPlacements([]); setResult(null); setPage(0) }} />
          <ErrorNote message={pdf.error} />
          <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
            <div className="space-y-4">
              <Panel title="1 · Tu firma">
                <Segmented<SigMode>
                  value={mode}
                  onChange={(m) => { setMode(m); setSig(null) }}
                  options={[
                    { value: "draw", label: "Dibujar" },
                    { value: "type", label: "Escribir" },
                    { value: "image", label: "Imagen" },
                  ]}
                />
                <div className="mt-4">
                  {mode === "draw" && <SignaturePad ink={ink} onChange={setSig} />}
                  {mode === "type" && (
                    <>
                      <input
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        placeholder="Tu nombre"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-[#36e2d8]"
                      />
                      {sig && <img src={sig} alt="Firma" className="mt-3 w-full rounded-lg bg-white p-2" />}
                    </>
                  )}
                  {mode === "image" && (
                    <>
                      <Dropzone compact kind="image" accept="image/png,image/jpeg,image/webp" label="Sube una imagen de tu firma" hint="PNG con fondo transparente funciona mejor" onFiles={async ([f]) => setSig(await toPngDataUrl(f))} />
                      {sig && <img src={sig} alt="Firma" className="mt-3 w-full rounded-lg bg-white p-2" />}
                    </>
                  )}
                </div>
                {mode !== "image" && (
                  <div className="mt-4 flex items-center gap-2">
                    {["#0f172a", "#1e3a8a", "#047857", "#b91c1c"].map((c) => (
                      <button key={c} onClick={() => setInk(c)} aria-label={`Tinta ${c}`} className="h-7 w-7 rounded-full border-2 transition-transform hover:scale-110" style={{ background: c, borderColor: ink === c ? "#36e2d8" : "transparent" }} />
                    ))}
                  </div>
                )}
              </Panel>
              <Panel title="2 · Colocar">
                <p className="font-mono text-xs text-slate-400">
                  {sig ? "Haz clic en la página para colocar la firma. Puedes poner varias." : "Primero crea tu firma."}
                </p>
                {placements.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {placements.map((p, i) => (
                      <li key={p.id} className="flex items-center justify-between font-mono text-xs text-slate-300">
                        <button onClick={() => setPage(p.pageIndex)} className="hover:text-[#36e2d8]">Firma {i + 1} · página {p.pageIndex + 1}</button>
                        <button aria-label="Quitar" onClick={() => setPlacements((x) => x.filter((y) => y.id !== p.id))} className="text-slate-500 hover:text-rose-400">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
              <PrimaryButton className="w-full" icon={<PenTool className="h-4 w-4" />} onClick={run} loading={busy} disabled={!sig || !placements.length}>
                Firmar documento
              </PrimaryButton>
            </div>

            <div className="flex flex-col items-center">
              <div className="mb-3 flex items-center gap-3 font-mono text-xs text-slate-400">
                <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg p-2 hover:bg-slate-800 disabled:opacity-30" aria-label="Anterior">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                Página {page + 1} / {pdf.total || "…"}
                <button disabled={page >= pdf.total - 1} onClick={() => setPage((p) => p + 1)} className="rounded-lg p-2 hover:bg-slate-800 disabled:opacity-30" aria-label="Siguiente">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              {thumb ? (
                <div
                  onClick={place}
                  className={`relative w-full max-w-xl overflow-hidden rounded-lg bg-white shadow-2xl shadow-black/50 ${sig ? "cursor-crosshair" : ""}`}
                  style={{ aspectRatio: `${thumb.width}/${thumb.height}` }}
                >
                  <AnimatePresence mode="wait">
                    <motion.img key={page} src={thumb.url} alt={`Página ${page + 1}`} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="absolute inset-0 h-full w-full" />
                  </AnimatePresence>
                  {sig &&
                    placements
                      .filter((p) => p.pageIndex === page)
                      .map((p) => (
                        <motion.img
                          key={p.id}
                          src={sig}
                          alt="Firma colocada"
                          initial={{ scale: 1.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: "spring", stiffness: 300, damping: 18 }}
                          className="pointer-events-none absolute outline-dashed outline-1 outline-[#36e2d8]/60"
                          style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${p.width * 100}%` }}
                        />
                      ))}
                </div>
              ) : (
                <div className="aspect-[3/4] w-full max-w-xl animate-pulse rounded-lg bg-slate-800" />
              )}
              <div className="mt-4 flex max-w-xl gap-2 overflow-x-auto pb-2">
                {pdf.thumbs.map((t) => (
                  <button key={t.index} onClick={() => setPage(t.index)} className={`relative w-14 shrink-0 overflow-hidden rounded border-2 ${t.index === page ? "border-[#36e2d8]" : "border-slate-700"}`}>
                    <img src={t.url} alt="" />
                    {placements.some((p) => p.pageIndex === t.index) && <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#36e2d8]" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <ResultCard show={!!result} title="Documento firmado" detail={result ? formatBytes(result.size) : ""}>
            <PrimaryButton icon={<Download className="h-4 w-4" />} onClick={() => result && downloadBlob(result, `${baseName(pdf.file!.name)}_firmado.pdf`)}>
              Descargar
            </PrimaryButton>
          </ResultCard>
        </>
      )}
    </ToolShell>
  )
}

const clamp = (v: number) => Math.min(0.95, Math.max(0, v))

async function toPngDataUrl(f: File): Promise<string> {
  const img = await createImageBitmap(f)
  const c = document.createElement("canvas")
  c.width = img.width
  c.height = img.height
  c.getContext("2d")!.drawImage(img, 0, 0)
  return c.toDataURL("image/png")
}

/** Pad de firma con trazo suavizado y grosor según velocidad. */
function SignaturePad({ ink, onChange }: { ink: string; onChange: (png: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number; t: number; w: number } | null>(null)
  const [empty, setEmpty] = useState(true)

  useEffect(() => {
    const c = ref.current!
    c.width = c.clientWidth * 2
    c.height = c.clientHeight * 2
  }, [])

  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) * 2, y: (e.clientY - r.top) * 2, t: performance.now() }
  }

  const exportTrimmed = () => {
    const c = ref.current!
    const g = c.getContext("2d")!
    const { data, width, height } = g.getImageData(0, 0, c.width, c.height)
    let x0 = width, y0 = height, x1 = 0, y1 = 0
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (data[(y * width + x) * 4 + 3] > 0) {
          x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y)
        }
    if (x1 <= x0) return onChange(null)
    const pad = 10
    const out = document.createElement("canvas")
    out.width = x1 - x0 + pad * 2
    out.height = y1 - y0 + pad * 2
    out.getContext("2d")!.drawImage(c, x0 - pad, y0 - pad, out.width, out.height, 0, 0, out.width, out.height)
    onChange(out.toDataURL("image/png"))
  }

  return (
    <div className="relative">
      <canvas
        ref={ref}
        className="h-40 w-full touch-none rounded-xl bg-white"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          last.current = { ...pos(e), w: 4 }
        }}
        onPointerMove={(e) => {
          if (!last.current) return
          const p = pos(e)
          const g = ref.current!.getContext("2d")!
          const dist = Math.hypot(p.x - last.current.x, p.y - last.current.y)
          const v = dist / Math.max(1, p.t - last.current.t)
          const w = Math.max(1.5, Math.min(6, 6 - v * 1.6)) * 0.4 + last.current.w * 0.6
          g.strokeStyle = ink
          g.lineCap = "round"
          g.lineJoin = "round"
          g.lineWidth = w
          g.beginPath()
          g.moveTo(last.current.x, last.current.y)
          g.lineTo(p.x, p.y)
          g.stroke()
          last.current = { ...p, w }
          setEmpty(false)
        }}
        onPointerUp={() => {
          last.current = null
          exportTrimmed()
        }}
      />
      {empty && <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs text-slate-400">Firma aquí ✍️</span>}
      <div className="pointer-events-none absolute inset-x-6 bottom-8 border-b border-dashed border-slate-300" />
      <button
        onClick={() => {
          const c = ref.current!
          c.getContext("2d")!.clearRect(0, 0, c.width, c.height)
          setEmpty(true)
          onChange(null)
        }}
        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-600 hover:bg-slate-200"
      >
        <Eraser className="h-3 w-3" /> Limpiar
      </button>
    </div>
  )
}

