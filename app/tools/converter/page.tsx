"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { RefreshCw, Download, Play, Package, Trash2 } from "lucide-react"
import JSZip from "jszip"
import { ToolShell, Dropzone, Panel, PrimaryButton, ErrorNote, Range } from "@/components/tools/shared/ToolShell"
import { CompareView, FileStrip, Stat, OptionGrid } from "@/components/tools/shared/ImageWorkbench"
import { convertImage, getConvertedFileName } from "@/lib/image-converter"
import { downloadBlob, formatBytes } from "@/lib/download"
import type { ImageFormat, ConversionResult } from "@/lib/types"

interface Item {
  id: string
  file: File
  preview: string
  result?: ConversionResult
  busy?: boolean
  error?: string
}

const ACCEPT = "image/*"
const LOSSY: ImageFormat[] = ["jpg", "webp", "avif"]
const FORMATS: { value: ImageFormat; label: string; hint: string }[] = [
  { value: "webp", label: "WebP", hint: "Ligero, para web" },
  { value: "avif", label: "AVIF", hint: "El más ligero" },
  { value: "jpg", label: "JPG", hint: "Fotos, universal" },
  { value: "png", label: "PNG", hint: "Con transparencia" },
  { value: "ico", label: "ICO", hint: "Favicons" },
  { value: "bmp", label: "BMP", hint: "Sin compresión" },
]

export default function ConverterPage() {
  const [items, setItems] = useState<Item[]>([])
  const [selected, setSelected] = useState<string>()
  const [target, setTarget] = useState<ImageFormat>("webp")
  const [quality, setQuality] = useState(90)
  const [error, setError] = useState<string | null>(null)
  const [zipping, setZipping] = useState(false)
  const itemsRef = useRef(items)
  itemsRef.current = items

  useEffect(() => () => itemsRef.current.forEach((i) => { URL.revokeObjectURL(i.preview); if (i.result) URL.revokeObjectURL(i.result.url) }), [])

  const add = useCallback((files: File[]) => {
    const next = files.map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file) }))
    setItems((p) => [...p, ...next])
    setSelected((s) => s ?? next[0]?.id)
  }, [])

  const drop = (i: Item) => { URL.revokeObjectURL(i.preview); if (i.result) URL.revokeObjectURL(i.result.url) }
  const remove = (id: string) =>
    setItems((p) => {
      const it = p.find((i) => i.id === id)
      if (it) drop(it)
      const rest = p.filter((i) => i.id !== id)
      if (selected === id) setSelected(rest[0]?.id)
      return rest
    })
  const clear = () => { items.forEach(drop); setItems([]); setSelected(undefined) }
  const reset = () => setItems((p) => p.map((i) => { if (i.result) URL.revokeObjectURL(i.result.url); return { ...i, result: undefined, error: undefined } }))
  const patch = (id: string, v: Partial<Item>) => setItems((p) => p.map((i) => (i.id === id ? { ...i, ...v } : i)))

  const convert = async (it: Item) => {
    patch(it.id, { busy: true, error: undefined })
    try {
      const result = await convertImage(it.file, target, { quality: quality / 100 })
      patch(it.id, { busy: false, result })
    } catch (e) {
      patch(it.id, { busy: false, error: e instanceof Error ? e.message : "Error" })
      setError(`No se pudo convertir “${it.file.name}” a ${target.toUpperCase()}. Tu navegador puede no admitir ese formato.`)
    }
  }
  const convertAll = async () => {
    setError(null)
    for (const it of itemsRef.current.filter((i) => !i.result)) await convert(it)
  }

  const zipAll = async () => {
    setZipping(true)
    try {
      const zip = new JSZip()
      items.filter((i) => i.result).forEach((i) => zip.file(getConvertedFileName(i.file.name, target), i.result!.blob))
      downloadBlob(await zip.generateAsync({ type: "blob" }), `imagenes-${target}.zip`)
    } finally {
      setZipping(false)
    }
  }

  const current = items.find((i) => i.id === selected)
  const done = items.filter((i) => i.result)
  const busy = items.some((i) => i.busy)
  const srcExt = (f: File) => (f.name.split(".").pop() ?? "").toUpperCase()

  return (
    <ToolShell title="Convertir" accent="imágenes" subtitle="Cambia entre PNG, JPG, WebP, AVIF, ICO y BMP sin perder la calidad." icon={<RefreshCw className="h-7 w-7" strokeWidth={1.5} />}>
      {items.length === 0 ? (
        <Dropzone accept={ACCEPT} multiple kind="image" onFiles={add} label="Arrastra tus imágenes aquí" hint="o haz clic para seleccionar · cualquier formato de imagen" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)_300px]">
          <div className="order-2 lg:order-1">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Archivos ({items.length})</p>
              <button onClick={clear} className="inline-flex items-center gap-1 text-xs text-slate-500 transition-colors hover:text-red-400">
                <Trash2 className="h-3.5 w-3.5" /> Vaciar
              </button>
            </div>
            <FileStrip
              accept={ACCEPT}
              selected={selected}
              onSelect={setSelected}
              onRemove={remove}
              onAdd={add}
              items={items.map((i) => ({
                id: i.id,
                name: i.file.name,
                preview: i.preview,
                status: i.busy ? "busy" : i.error ? "error" : i.result ? "done" : "idle",
                meta: i.result ? `${srcExt(i.file)} → ${target.toUpperCase()} · ${formatBytes(i.result.convertedSize)}` : `${srcExt(i.file)} · ${formatBytes(i.file.size)}`,
              }))}
            />
          </div>

          <div className="order-1 min-w-0 lg:order-2">
            {current && (
              <>
                <CompareView before={current.preview} after={current.result?.url} busy={current.busy} labels={[srcExt(current.file) || "Original", target.toUpperCase()]} />
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Stat label={`Original · ${srcExt(current.file)}`} value={formatBytes(current.file.size)} />
                  <Stat label={`Nuevo · ${target.toUpperCase()}`} value={current.result ? formatBytes(current.result.convertedSize) : "—"} accent />
                  <Stat label="Dimensiones" value={current.result ? `${current.result.width}×${current.result.height}` : "—"} />
                </div>
              </>
            )}
          </div>

          <div className="order-3 space-y-4">
            <Panel title="Convertir a">
              <OptionGrid value={target} onChange={(v) => { setTarget(v); reset() }} cols={2} options={FORMATS} />
            </Panel>
            {LOSSY.includes(target) && (
              <Panel title="Calidad">
                <Range label="Calidad" value={quality} min={40} max={100} onChange={(v) => { setQuality(v); reset() }} format={(v) => `${v}%`} />
              </Panel>
            )}
            <div className="grid gap-2">
              <PrimaryButton onClick={convertAll} loading={busy} disabled={items.every((i) => i.result)} icon={<Play className="h-4 w-4" />}>
                {items.length > 1 ? `Convertir todas (${items.filter((i) => !i.result).length})` : "Convertir"}
              </PrimaryButton>
              {current?.result && (
                <PrimaryButton variant="ghost" onClick={() => downloadBlob(current.result!.blob, getConvertedFileName(current.file.name, target))} icon={<Download className="h-4 w-4" />}>
                  Descargar esta
                </PrimaryButton>
              )}
              {done.length > 1 && (
                <PrimaryButton variant="ghost" onClick={zipAll} loading={zipping} icon={<Package className="h-4 w-4" />}>
                  Descargar ZIP ({done.length})
                </PrimaryButton>
              )}
            </div>
            <ErrorNote message={error} />
          </div>
        </div>
      )}
    </ToolShell>
  )
}
