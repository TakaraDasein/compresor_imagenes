"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ImageDown, Download, Play, Package, Trash2 } from "lucide-react"
import JSZip from "jszip"
import { ToolShell, Dropzone, Panel, PrimaryButton, ErrorNote } from "@/components/tools/shared/ToolShell"
import { CompareView, FileStrip, Stat, OptionGrid } from "@/components/tools/shared/ImageWorkbench"
import { compressImage, type CompressLevel, type CompressFormat } from "@/lib/image-optimizer"
import { downloadBlob, formatBytes, baseName } from "@/lib/download"

type Format = CompressFormat
type Mode = CompressLevel

interface Item {
  id: string
  file: File
  preview: string
  result?: { url: string; blob: Blob; size: number; width: number; height: number; kept: boolean; avifFallback?: boolean }
  busy?: boolean
  error?: string
}

const ACCEPT = "image/png,image/jpeg,image/webp,image/avif"

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" }

export default function CompressorPage() {
  const [items, setItems] = useState<Item[]>([])
  const [selected, setSelected] = useState<string>()
  const [mode, setMode] = useState<Mode>("balanced")
  const [format, setFormat] = useState<Format>("auto")
  const [error, setError] = useState<string | null>(null)
  const [zipping, setZipping] = useState(false)
  const itemsRef = useRef(items)
  itemsRef.current = items

  // liberar URLs al salir
  useEffect(() => () => itemsRef.current.forEach((i) => { URL.revokeObjectURL(i.preview); if (i.result) URL.revokeObjectURL(i.result.url) }), [])

  const add = useCallback((files: File[]) => {
    const next = files.map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file) }))
    setItems((p) => [...p, ...next])
    setSelected((s) => s ?? next[0]?.id)
  }, [])

  const remove = (id: string) => {
    setItems((p) => {
      const it = p.find((i) => i.id === id)
      if (it) { URL.revokeObjectURL(it.preview); if (it.result) URL.revokeObjectURL(it.result.url) }
      const rest = p.filter((i) => i.id !== id)
      if (selected === id) setSelected(rest[0]?.id)
      return rest
    })
  }

  const clear = () => {
    items.forEach((i) => { URL.revokeObjectURL(i.preview); if (i.result) URL.revokeObjectURL(i.result.url) })
    setItems([])
    setSelected(undefined)
  }

  // cambiar ajustes invalida los resultados anteriores
  const changeSettings = (fn: () => void) => {
    fn()
    setItems((p) => p.map((i) => { if (i.result) URL.revokeObjectURL(i.result.url); return { ...i, result: undefined, error: undefined } }))
  }

  const patch = (id: string, v: Partial<Item>) => setItems((p) => p.map((i) => (i.id === id ? { ...i, ...v } : i)))

  const compress = async (it: Item) => {
    patch(it.id, { busy: true, error: undefined })
    try {
      const r = await compressImage(it.file, mode, format)
      // si no mejora y el formato es el mismo, se conserva el original
      const sameFormat = r.mime === it.file.type
      const kept = sameFormat && r.blob.size >= it.file.size
      const blob = kept ? it.file : r.blob
      patch(it.id, { busy: false, result: { url: URL.createObjectURL(blob), blob, size: blob.size, width: r.width, height: r.height, kept, avifFallback: r.avifFallback } })
    } catch (e) {
      patch(it.id, { busy: false, error: e instanceof Error ? e.message : "Error desconocido" })
      setError(`No se pudo comprimir “${it.file.name}”.`)
    }
  }

  const compressAll = async () => {
    setError(null)
    for (const it of itemsRef.current.filter((i) => !i.result)) await compress(it)
  }

  const nameFor = (it: Item) => `${baseName(it.file.name)}-min.${EXT[it.result?.blob.type ?? ""] ?? it.file.name.split(".").pop()}`

  const zipAll = async () => {
    setZipping(true)
    try {
      const zip = new JSZip()
      items.filter((i) => i.result).forEach((i) => zip.file(nameFor(i), i.result!.blob))
      downloadBlob(await zip.generateAsync({ type: "blob" }), "imagenes-comprimidas.zip")
    } finally {
      setZipping(false)
    }
  }

  const current = items.find((i) => i.id === selected)
  const done = items.filter((i) => i.result)
  const busy = items.some((i) => i.busy)
  const totals = useMemo(() => {
    const before = done.reduce((s, i) => s + i.file.size, 0)
    const after = done.reduce((s, i) => s + (i.result?.size ?? 0), 0)
    return { before, after, pct: before ? Math.round((1 - after / before) * 100) : 0 }
  }, [done])

  return (
    <ToolShell title="Comprimir" accent="imágenes" subtitle="Reduce el peso de PNG, JPG, WebP y AVIF en lote manteniendo la calidad." icon={<ImageDown className="h-7 w-7" strokeWidth={1.5} />}>
      {items.length === 0 ? (
        <Dropzone accept={ACCEPT} multiple kind="image" onFiles={add} label="Arrastra tus imágenes aquí" hint="o haz clic para seleccionar · PNG, JPG, WebP, AVIF" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)_300px]">
          {/* archivos */}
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
                meta: i.result ? `${formatBytes(i.file.size)} → ${formatBytes(i.result.size)}` : formatBytes(i.file.size),
              }))}
            />
          </div>

          {/* vista previa */}
          <div className="order-1 min-w-0 lg:order-2">
            {current && (
              <>
                <CompareView before={current.preview} after={current.result?.url} busy={current.busy} labels={["Original", "Comprimida"]} />
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <Stat label="Original" value={formatBytes(current.file.size)} />
                  <Stat label="Comprimida" value={current.result ? formatBytes(current.result.size) : "—"} accent />
                  <Stat label="Ahorro" value={current.result ? `${Math.round((1 - current.result.size / current.file.size) * 100)}%` : "—"} accent />
                </div>
                {current.result && (
                  <p className="mt-3 text-center text-xs text-slate-500">
                    {current.result.width}×{current.result.height}px · {current.result.blob.type.replace("image/", "").toUpperCase()}
                    {current.result.kept && <span className="text-amber-300"> · ya estaba optimizada: se conserva el original</span>}
                    {current.result.avifFallback && <span className="text-amber-300"> · tu navegador no genera AVIF, se usó WebP</span>}
                    {!current.result.kept && current.result.size > current.file.size && <span className="text-amber-300"> · en este formato pesa más que el original</span>}
                  </p>
                )}
                {!current.result && !current.busy && <p className="mt-3 text-center text-sm italic text-slate-500">Comprime la imagen para comparar el antes y el después.</p>}
              </>
            )}
          </div>

          {/* ajustes y acciones */}
          <div className="order-3 space-y-4">
            <Panel title="Nivel">
              <OptionGrid
                value={mode}
                onChange={(v) => changeSettings(() => setMode(v))}
                cols={1}
                options={[
                  { value: "balanced", label: "Equilibrado", hint: "Calidad 82% · PNG 256 colores · tamaño original" },
                  { value: "enhanced", label: "Mejorado", hint: "Calidad 68% · PNG 128 colores · máx. 2560px" },
                  { value: "maximum", label: "Máximo", hint: "Calidad 50% · PNG 64 colores · máx. 1920px" },
                ]}
              />
            </Panel>
            <Panel title="Formato de salida">
              <OptionGrid
                value={format}
                onChange={(v) => changeSettings(() => setFormat(v))}
                cols={3}
                options={[
                  { value: "auto", label: "Auto" },
                  { value: "webp", label: "WebP" },
                  { value: "avif", label: "AVIF" },
                  { value: "jpeg", label: "JPG" },
                  { value: "png", label: "PNG" },
                ]}
              />
            </Panel>
            <div className="grid gap-2">
              <PrimaryButton onClick={compressAll} loading={busy} disabled={items.every((i) => i.result)} icon={<Play className="h-4 w-4" />}>
                {items.length > 1 ? `Comprimir todas (${items.filter((i) => !i.result).length})` : "Comprimir"}
              </PrimaryButton>
              {current?.result && (
                <PrimaryButton variant="ghost" onClick={() => downloadBlob(current.result!.blob, nameFor(current))} icon={<Download className="h-4 w-4" />}>
                  Descargar esta
                </PrimaryButton>
              )}
              {done.length > 1 && (
                <PrimaryButton variant="ghost" onClick={zipAll} loading={zipping} icon={<Package className="h-4 w-4" />}>
                  Descargar ZIP ({done.length})
                </PrimaryButton>
              )}
            </div>
            {done.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                <Stat label="Total ahorrado" value={formatBytes(Math.max(0, totals.before - totals.after))} accent />
                <Stat label="Reducción" value={`${Math.max(0, totals.pct)}%`} accent />
              </div>
            )}
            <ErrorNote message={error} />
          </div>
        </div>
      )}
    </ToolShell>
  )
}
