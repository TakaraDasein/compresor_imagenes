"use client"

import { motion } from "framer-motion"
import { Crop, Download, FlipHorizontal, FlipVertical, RotateCw, RotateCcw, Sparkles, ImageIcon, Undo2 } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { ToolShell, Dropzone, PrimaryButton, Panel, Range, Segmented } from "@/components/tools/shared/ToolShell"
import { baseName, downloadBlob, formatBytes } from "@/lib/download"
import { cn } from "@/lib/utils"

type Fmt = "image/jpeg" | "image/png" | "image/webp" | "image/avif"
interface Box { x: number; y: number; w: number; h: number } // relativo 0..1

const ASPECTS = [
  { label: "Libre", v: 0 },
  { label: "1:1", v: 1 },
  { label: "4:3", v: 4 / 3 },
  { label: "16:9", v: 16 / 9 },
  { label: "9:16", v: 9 / 16 },
  { label: "4:5", v: 4 / 5 },
]

const FILTERS = [
  { label: "Original", b: 100, c: 100, s: 100, g: 0, sepia: 0 },
  { label: "Vivo", b: 105, c: 115, s: 135, g: 0, sepia: 0 },
  { label: "B/N", b: 100, c: 115, s: 0, g: 100, sepia: 0 },
  { label: "Vintage", b: 105, c: 90, s: 80, g: 0, sepia: 45 },
  { label: "Frío", b: 100, c: 105, s: 90, g: 0, sepia: 0, hue: 190 },
  { label: "Drama", b: 92, c: 140, s: 110, g: 0, sepia: 0 },
]

export default function ImageEditorPage() {
  const [file, setFile] = useState<File | null>(null)
  const [img, setImg] = useState<ImageBitmap | null>(null)
  const [url, setUrl] = useState<string>("")
  const [rot, setRot] = useState(0)
  const [flipX, setFlipX] = useState(false)
  const [flipY, setFlipY] = useState(false)
  const [b, setB] = useState(100)
  const [c, setC] = useState(100)
  const [s, setS] = useState(100)
  const [gray, setGray] = useState(0)
  const [sepia, setSepia] = useState(0)
  const [hue, setHue] = useState(0)
  const [blur, setBlur] = useState(0)
  const [aspect, setAspect] = useState(0)
  const [crop, setCrop] = useState<Box>({ x: 0, y: 0, w: 1, h: 1 })
  const [cropping, setCropping] = useState(false)
  const [width, setWidth] = useState(0)
  const [fmt, setFmt] = useState<Fmt>("image/webp")
  const [quality, setQuality] = useState(0.85)
  const [estimate, setEstimate] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [compare, setCompare] = useState(false)

  const load = async (f: File) => {
    const bmp = await createImageBitmap(f, { imageOrientation: "from-image" })
    setFile(f)
    setImg(bmp)
    setUrl((u) => {
      if (u) URL.revokeObjectURL(u)
      return URL.createObjectURL(f)
    })
    reset(bmp)
  }
  const reset = (bmp = img) => {
    setRot(0); setFlipX(false); setFlipY(false)
    setB(100); setC(100); setS(100); setGray(0); setSepia(0); setHue(0); setBlur(0)
    setCrop({ x: 0, y: 0, w: 1, h: 1 }); setAspect(0)
    if (bmp) setWidth(bmp.width)
  }
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%) grayscale(${gray}%) sepia(${sepia}%) hue-rotate(${hue}deg) blur(${blur}px)`
  const swap = rot % 180 !== 0
  const srcW = img ? (swap ? img.height : img.width) : 0
  const srcH = img ? (swap ? img.width : img.height) : 0
  const cropW = Math.round(srcW * crop.w)
  const cropH = Math.round(srcH * crop.h)
  const outW = Math.min(width || cropW, cropW * 4)
  const outH = Math.round((outW / Math.max(1, cropW)) * cropH)

  const render = useMemo(
    () => async (): Promise<Blob | null> => {
      if (!img) return null
      // 1. aplicar rotación/espejo/filtros a tamaño completo
      const full = document.createElement("canvas")
      full.width = srcW
      full.height = srcH
      const g = full.getContext("2d")!
      g.filter = filter
      g.translate(srcW / 2, srcH / 2)
      g.rotate((rot * Math.PI) / 180)
      g.scale(flipX ? -1 : 1, flipY ? -1 : 1)
      g.drawImage(img, -img.width / 2, -img.height / 2)
      // 2. recorte + redimensionado
      const out = document.createElement("canvas")
      out.width = outW
      out.height = outH
      const o = out.getContext("2d")!
      o.imageSmoothingQuality = "high"
      if (fmt === "image/jpeg") {
        o.fillStyle = "#fff"
        o.fillRect(0, 0, outW, outH)
      }
      o.drawImage(full, crop.x * srcW, crop.y * srcH, cropW, cropH, 0, 0, outW, outH)
      // Canvas siempre elimina EXIF/GPS: la exportación es limpia por diseño
      return new Promise((r) => out.toBlob((bl) => r(bl), fmt, quality))
    },
    [img, srcW, srcH, filter, rot, flipX, flipY, outW, outH, fmt, crop, cropW, cropH, quality],
  )

  // Estimación de tamaño en vivo (debounce)
  useEffect(() => {
    if (!img) return
    const t = setTimeout(async () => setEstimate((await render())?.size ?? null), 350)
    return () => clearTimeout(t)
  }, [render, img])

  const save = async () => {
    setBusy(true)
    const blob = await render()
    // Si el navegador no soporta el formato (p.ej. AVIF), toBlob devuelve PNG: respetar el tipo real
    if (blob) downloadBlob(blob, `${baseName(file!.name)}_editado.${blob.type.split("/")[1].replace("jpeg", "jpg")}`)
    setBusy(false)
  }

  const applyAspect = (v: number) => {
    setAspect(v)
    setCropping(true)
    if (!v || !srcW) return setCrop({ x: 0, y: 0, w: 1, h: 1 })
    const imgRatio = srcW / srcH
    let w = 1, h = 1
    if (v > imgRatio) h = imgRatio / v
    else w = v / imgRatio
    setCrop({ x: (1 - w) / 2, y: (1 - h) / 2, w, h })
  }

  return (
    <ToolShell
      title="Editor de"
      accent="imagen"
      subtitle="Recorta, redimensiona, rota, aplica filtros y exporta a WebP, AVIF, JPG o PNG sin metadatos ocultos (GPS, cámara)."
      icon={<ImageIcon className="h-7 w-7" />}
    >
      {!img ? (
        <Dropzone kind="image" accept="image/*" onFiles={([f]) => load(f)} label="Suelta una imagen para editarla" hint="JPG, PNG, WebP, AVIF, GIF, BMP…" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {[
                { i: <RotateCcw className="h-4 w-4" />, l: "Rotar izq.", f: () => setRot((r) => (r + 270) % 360) },
                { i: <RotateCw className="h-4 w-4" />, l: "Rotar der.", f: () => setRot((r) => (r + 90) % 360) },
                { i: <FlipHorizontal className="h-4 w-4" />, l: "Espejo H", f: () => setFlipX((v) => !v) },
                { i: <FlipVertical className="h-4 w-4" />, l: "Espejo V", f: () => setFlipY((v) => !v) },
                { i: <Crop className="h-4 w-4" />, l: cropping ? "Listo" : "Recortar", f: () => setCropping((v) => !v), on: cropping },
                { i: <Undo2 className="h-4 w-4" />, l: "Restablecer", f: () => reset() },
              ].map((x) => (
                <button key={x.l} onClick={x.f} title={x.l} className={cn("inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 font-mono text-xs transition-colors", x.on ? "border-[#36e2d8] bg-[#36e2d8]/15 text-[#36e2d8]" : "border-slate-700 text-slate-300 hover:border-[#36e2d8]/50")}>
                  {x.i}
                  <span className="hidden sm:inline">{x.l}</span>
                </button>
              ))}
              <button
                onPointerDown={() => setCompare(true)}
                onPointerUp={() => setCompare(false)}
                onPointerLeave={() => setCompare(false)}
                className="ml-auto rounded-lg border border-slate-700 px-3 py-2 font-mono text-xs text-slate-400 hover:text-white"
              >
                Mantén para ver original
              </button>
            </div>

            {cropping && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mb-3 flex flex-wrap gap-2">
                {ASPECTS.map((a) => (
                  <button key={a.label} onClick={() => applyAspect(a.v)} className={cn("rounded-full border px-3 py-1 font-mono text-xs", aspect === a.v ? "border-[#36e2d8] bg-[#36e2d8] text-slate-950" : "border-slate-700 text-slate-400")}>
                    {a.label}
                  </button>
                ))}
              </motion.div>
            )}

            <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-slate-700/60 bg-[conic-gradient(#1e293b_25%,#0f172a_0_50%,#1e293b_0_75%,#0f172a_0)] bg-[length:20px_20px] p-6">
              <Stage
                url={url}
                rot={rot}
                flipX={flipX}
                flipY={flipY}
                filter={compare ? "none" : filter}
                ratio={srcW / srcH}
                crop={crop}
                cropping={cropping}
                aspect={aspect ? aspect * (srcH / srcW) : 0}
                onCrop={setCrop}
              />
            </div>
            <p className="mt-2 text-center font-mono text-xs text-slate-500">
              {img.width}×{img.height} → <span className="text-[#36e2d8]">{outW}×{outH}</span> · {formatBytes(file!.size)} →{" "}
              <span className={cn(estimate && estimate < file!.size ? "text-emerald-400" : "text-amber-300")}>{estimate ? formatBytes(estimate) : "…"}</span>
            </p>
          </div>

          <div className="space-y-4">
            <Panel title="Filtros">
              <div className="grid grid-cols-3 gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f.label}
                    onClick={() => { setB(f.b); setC(f.c); setS(f.s); setGray(f.g); setSepia(f.sepia); setHue(f.hue ?? 0) }}
                    className="group overflow-hidden rounded-lg border border-slate-700 hover:border-[#36e2d8]"
                  >
                    <img src={url} alt="" className="aspect-square w-full object-cover transition-transform group-hover:scale-110" style={{ filter: `brightness(${f.b}%) contrast(${f.c}%) saturate(${f.s}%) grayscale(${f.g}%) sepia(${f.sepia}%) hue-rotate(${f.hue ?? 0}deg)` }} />
                    <span className="block py-1 font-mono text-[10px] text-slate-400">{f.label}</span>
                  </button>
                ))}
              </div>
            </Panel>
            <Panel title="Ajustes">
              <div className="space-y-4">
                <Range label="Brillo" value={b} min={0} max={200} onChange={setB} format={(v) => `${v}%`} />
                <Range label="Contraste" value={c} min={0} max={200} onChange={setC} format={(v) => `${v}%`} />
                <Range label="Saturación" value={s} min={0} max={200} onChange={setS} format={(v) => `${v}%`} />
                <Range label="Tono" value={hue} min={-180} max={180} onChange={setHue} format={(v) => `${v}°`} />
                <Range label="Desenfoque" value={blur} min={0} max={20} step={0.5} onChange={setBlur} format={(v) => `${v}px`} />
              </div>
            </Panel>
            <Panel title="Exportar">
              <div className="space-y-4">
                <Range label="Ancho" value={outW} min={16} max={cropW * 2} onChange={setWidth} format={(v) => `${v}px`} />
                <div className="flex gap-2">
                  {[0.25, 0.5, 1, 2].map((k) => (
                    <button key={k} onClick={() => setWidth(Math.round(cropW * k))} className="flex-1 rounded-lg border border-slate-700 py-1 font-mono text-[11px] text-slate-400 hover:border-[#36e2d8] hover:text-[#36e2d8]">
                      {k * 100}%
                    </button>
                  ))}
                </div>
                <Segmented<Fmt>
                  value={fmt}
                  onChange={setFmt}
                  options={[
                    { value: "image/webp", label: "WebP" },
                    { value: "image/avif", label: "AVIF" },
                    { value: "image/jpeg", label: "JPG" },
                    { value: "image/png", label: "PNG" },
                  ]}
                />
                {fmt !== "image/png" && <Range label="Calidad" value={quality} min={0.3} max={1} step={0.01} onChange={setQuality} format={(v) => `${Math.round(v * 100)}%`} />}
                <p className="font-mono text-[11px] text-emerald-300/80">✓ La exportación elimina metadatos EXIF / GPS automáticamente</p>
                <PrimaryButton className="w-full" icon={<Download className="h-4 w-4" />} onClick={save} loading={busy}>
                  Descargar
                </PrimaryButton>
                <button onClick={() => { setImg(null); setFile(null) }} className="w-full font-mono text-xs text-slate-500 hover:text-white">
                  <Sparkles className="mr-1 inline h-3 w-3" /> Editar otra imagen
                </button>
              </div>
            </Panel>
          </div>
        </div>
      )}
    </ToolShell>
  )
}

/** Escenario con vista previa CSS + caja de recorte arrastrable. */
function Stage({
  url, rot, flipX, flipY, filter, ratio, crop, cropping, aspect, onCrop,
}: {
  url: string; rot: number; flipX: boolean; flipY: boolean; filter: string; ratio: number
  crop: Box; cropping: boolean; aspect: number; onCrop: (b: Box) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const swap = rot % 180 !== 0

  const startDrag = (mode: "move" | "nw" | "ne" | "sw" | "se") => (e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const rect = box.current!.getBoundingClientRect()
    const start = { x: e.clientX, y: e.clientY, crop }
    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - start.x) / rect.width
      const dy = (ev.clientY - start.y) / rect.height
      let { x, y, w, h } = start.crop
      if (mode === "move") {
        x = Math.min(1 - w, Math.max(0, x + dx))
        y = Math.min(1 - h, Math.max(0, y + dy))
      } else {
        if (mode.includes("w")) { x += dx; w -= dx }
        if (mode.includes("e")) w += dx
        if (mode.includes("n")) { y += dy; h -= dy }
        if (mode.includes("s")) h += dy
        if (aspect) h = w / aspect
        x = Math.max(0, x); y = Math.max(0, y)
        w = Math.max(0.05, Math.min(1 - x, w)); h = Math.max(0.05, Math.min(1 - y, h))
      }
      onCrop({ x, y, w, h })
    }
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }

  return (
    <div ref={box} className="relative max-h-[60vh] w-full" style={{ aspectRatio: String(ratio), maxWidth: `calc(60vh * ${ratio})` }}>
      <div className="absolute inset-0 overflow-hidden rounded-md shadow-2xl shadow-black/60">
        <motion.img
          src={url}
          alt="Imagen en edición"
          draggable={false}
          animate={{ rotate: rot, scaleX: flipX ? -1 : 1, scaleY: flipY ? -1 : 1 }}
          transition={{ type: "spring", stiffness: 180, damping: 20 }}
          className="absolute left-1/2 top-1/2 max-w-none"
          style={{
            filter,
            width: swap ? `${100 / ratio}%` : "100%",
            height: swap ? `${100 * ratio}%` : "100%",
            translate: "-50% -50%",
          }}
        />
      </div>
      {(cropping || crop.w < 1 || crop.h < 1) && (
        <>
          <div className="pointer-events-none absolute inset-0 bg-black/55" style={{ clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 0,${crop.x * 100}% ${crop.y * 100}%,${crop.x * 100}% ${(crop.y + crop.h) * 100}%,${(crop.x + crop.w) * 100}% ${(crop.y + crop.h) * 100}%,${(crop.x + crop.w) * 100}% ${crop.y * 100}%,${crop.x * 100}% ${crop.y * 100}%)` }} />
          <div
            onPointerDown={cropping ? startDrag("move") : undefined}
            className={cn("absolute border-2 border-[#36e2d8]", cropping && "cursor-move")}
            style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
          >
            {cropping && (
              <>
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, i) => <div key={i} className="border border-white/15" />)}
                </div>
                {(["nw", "ne", "sw", "se"] as const).map((k) => (
                  <div
                    key={k}
                    onPointerDown={startDrag(k)}
                    className="absolute h-4 w-4 rounded-sm border-2 border-[#36e2d8] bg-slate-900"
                    style={{
                      left: k.includes("w") ? -8 : undefined, right: k.includes("e") ? -8 : undefined,
                      top: k.includes("n") ? -8 : undefined, bottom: k.includes("s") ? -8 : undefined,
                      cursor: `${k}-resize`,
                    }}
                  />
                ))}
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
