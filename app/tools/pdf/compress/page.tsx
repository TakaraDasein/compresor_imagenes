"use client"

import { useRef, useState } from "react"
import { AnimatePresence } from "framer-motion"
import { Zap, Download, Play, Trash2, X, FileText, Plus } from "lucide-react"
import { ToolShell, Dropzone, Panel, PrimaryButton, ErrorNote, Range, Toggle } from "@/components/tools/shared/ToolShell"
import { FileRow, IconBtn, Stat, OptionGrid } from "@/components/tools/shared/ImageWorkbench"
import { compressPDF, compressPDFAdvanced, type CompressionResult } from "@/lib/pdf/compress"
import { downloadBlob, formatBytes, baseName } from "@/lib/download"

interface Item {
  id: string
  file: File
  busy?: boolean
  result?: CompressionResult
  error?: string
}

type Level = "low" | "medium" | "high" | "custom"
const LEVELS: Record<Exclude<Level, "custom">, number> = { low: 80, medium: 60, high: 40 }

export default function PDFCompressPage() {
  const [items, setItems] = useState<Item[]>([])
  const [level, setLevel] = useState<Level>("medium")
  const [quality, setQuality] = useState(60)
  const [images, setImages] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const addInput = useRef<HTMLInputElement>(null)
  const itemsRef = useRef(items)
  itemsRef.current = items

  const add = (files: File[]) => setItems((p) => [...p, ...files.map((file) => ({ id: crypto.randomUUID(), file }))])
  const patch = (id: string, v: Partial<Item>) => setItems((p) => p.map((i) => (i.id === id ? { ...i, ...v } : i)))
  const reset = () => setItems((p) => p.map((i) => ({ ...i, result: undefined, error: undefined })))

  const q = level === "custom" ? quality : LEVELS[level]

  const compressOne = async (it: Item) => {
    patch(it.id, { busy: true, error: undefined })
    try {
      const result = images ? await compressPDFAdvanced(it.file, q / 100) : await compressPDF(it.file)
      patch(it.id, { busy: false, result })
    } catch (e) {
      patch(it.id, { busy: false, error: e instanceof Error ? e.message : "Error" })
      setError(`No se pudo comprimir “${it.file.name}”. Puede estar protegido o dañado.`)
    }
  }
  const compressAll = async () => {
    setError(null)
    for (const it of itemsRef.current.filter((i) => !i.result)) await compressOne(it)
  }
  const name = (f: File) => `${baseName(f.name)}-comprimido.pdf`

  const done = items.filter((i) => i.result)
  const before = done.reduce((s, i) => s + i.file.size, 0)
  const after = done.reduce((s, i) => s + (i.result?.compressedSize ?? 0), 0)
  const busy = items.some((i) => i.busy)

  return (
    <ToolShell title="Comprimir" accent="PDF" subtitle="Reduce el tamaño de tus PDF recomprimiendo imágenes y limpiando la estructura." back={{ href: "/tools/pdf", label: "Herramientas PDF" }} icon={<Zap className="h-7 w-7" strokeWidth={1.5} />}>
      {items.length === 0 ? (
        <Dropzone accept="application/pdf,.pdf" multiple kind="pdf" onFiles={add} label="Arrastra tus PDF aquí" hint="o haz clic para seleccionar · varios archivos a la vez" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Archivos ({items.length})</p>
              <div className="flex gap-3 text-xs">
                <button onClick={() => addInput.current?.click()} className="inline-flex items-center gap-1 text-slate-400 hover:text-[#9ef3ed]"><Plus className="h-3.5 w-3.5" /> Añadir</button>
                <button onClick={() => setItems([])} className="inline-flex items-center gap-1 text-slate-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /> Vaciar</button>
              </div>
              <input ref={addInput} type="file" accept="application/pdf,.pdf" multiple className="hidden" onChange={(e) => { if (e.target.files) add(Array.from(e.target.files)); e.target.value = "" }} />
            </div>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {items.map((it) => {
                  const pct = it.result ? Math.max(0, Math.round((1 - it.result.compressedSize / it.file.size) * 100)) : 0
                  return (
                    <FileRow
                      key={it.id}
                      thumb={<FileText className="h-5 w-5 text-slate-400" />}
                      name={it.file.name}
                      status={it.busy ? "busy" : it.error ? "error" : it.result ? "done" : "idle"}
                      meta={
                        it.result ? (
                          <span>
                            {formatBytes(it.file.size)} → <span className="text-[#9ef3ed]">{formatBytes(it.result.compressedSize)}</span> · <span className="text-[#9ef3ed]">−{pct}%</span>
                          </span>
                        ) : (
                          formatBytes(it.file.size)
                        )
                      }
                      actions={
                        <>
                          {it.result && <IconBtn label="Descargar" onClick={() => downloadBlob(it.result!.blob, name(it.file))}><Download className="h-4 w-4" /></IconBtn>}
                          <IconBtn label="Quitar" danger onClick={() => setItems((p) => p.filter((i) => i.id !== it.id))}><X className="h-4 w-4" /></IconBtn>
                        </>
                      }
                    >
                      {it.result && (
                        <div className="mt-2 h-1 bg-slate-800">
                          <div className="h-full bg-[#36e2d8]" style={{ width: `${100 - pct}%` }} />
                        </div>
                      )}
                    </FileRow>
                  )
                })}
              </AnimatePresence>
            </ul>
          </div>

          <div className="space-y-4">
            <Panel title="Nivel de compresión">
              <OptionGrid
                value={level}
                onChange={(v) => { setLevel(v); reset() }}
                cols={2}
                options={[
                  { value: "low", label: "Baja", hint: "Casi sin pérdida" },
                  { value: "medium", label: "Media", hint: "Recomendada" },
                  { value: "high", label: "Alta", hint: "El menor tamaño" },
                  { value: "custom", label: "A medida", hint: "Elige la calidad" },
                ]}
              />
              {level === "custom" && (
                <div className="mt-4">
                  <Range label="Calidad de imágenes" value={quality} min={10} max={95} onChange={(v) => { setQuality(v); reset() }} format={(v) => `${v}%`} />
                </div>
              )}
              <div className="mt-4">
                <Toggle checked={images} onChange={(v) => { setImages(v); reset() }} label="Recomprimir imágenes internas" />
              </div>
            </Panel>
            <div className="grid gap-2">
              <PrimaryButton onClick={compressAll} loading={busy} disabled={items.every((i) => i.result)} icon={<Play className="h-4 w-4" />}>
                {items.length > 1 ? `Comprimir todos (${items.filter((i) => !i.result).length})` : "Comprimir"}
              </PrimaryButton>
              {done.length > 1 && (
                <PrimaryButton variant="ghost" onClick={() => done.forEach((i) => downloadBlob(i.result!.blob, name(i.file)))} icon={<Download className="h-4 w-4" />}>
                  Descargar todos ({done.length})
                </PrimaryButton>
              )}
            </div>
            {done.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                <Stat label="Ahorrado" value={formatBytes(Math.max(0, before - after))} accent />
                <Stat label="Reducción" value={`${before ? Math.max(0, Math.round((1 - after / before) * 100)) : 0}%`} accent />
              </div>
            )}
            <ErrorNote message={error} />
          </div>
        </div>
      )}
    </ToolShell>
  )
}
