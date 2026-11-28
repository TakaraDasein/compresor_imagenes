"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { FileImage, Download, Play, X, Plus, Trash2, FileText, Package } from "lucide-react"
import { ToolShell, Dropzone, Panel, PrimaryButton, ErrorNote, Range } from "@/components/tools/shared/ToolShell"
import { FileRow, IconBtn, OptionGrid } from "@/components/tools/shared/ImageWorkbench"
import { pdfToImages, downloadImagesAsZip } from "@/lib/pdf/convert-from"
import { downloadBlob, formatBytes, baseName } from "@/lib/download"

interface Item {
  id: string
  file: File
  busy?: boolean
  pages?: { blob: Blob; url: string }[]
  error?: string
}

type Fmt = "png" | "jpeg"

export default function ConvertFromPDFPage() {
  const [items, setItems] = useState<Item[]>([])
  const [format, setFormat] = useState<Fmt>("png")
  const [quality, setQuality] = useState(92)
  const [error, setError] = useState<string | null>(null)
  const addInput = useRef<HTMLInputElement>(null)
  const itemsRef = useRef(items)
  itemsRef.current = items

  const freeAll = (list: Item[]) => list.forEach((i) => i.pages?.forEach((p) => URL.revokeObjectURL(p.url)))
  useEffect(() => () => freeAll(itemsRef.current), [])

  const add = (files: File[]) => setItems((p) => [...p, ...files.map((file) => ({ id: crypto.randomUUID(), file }))])
  const patch = (id: string, v: Partial<Item>) => setItems((p) => p.map((i) => (i.id === id ? { ...i, ...v } : i)))
  const reset = () => setItems((p) => { freeAll(p); return p.map((i) => ({ ...i, pages: undefined, error: undefined })) })

  const convertOne = async (it: Item) => {
    patch(it.id, { busy: true, error: undefined })
    try {
      const r = await pdfToImages(it.file, format, quality / 100)
      patch(it.id, { busy: false, pages: r.images.map((blob) => ({ blob, url: URL.createObjectURL(blob) })) })
    } catch (e) {
      patch(it.id, { busy: false, error: e instanceof Error ? e.message : "Error" })
      setError(`No se pudo convertir “${it.file.name}”.`)
    }
  }
  const convertAll = async () => {
    setError(null)
    for (const it of itemsRef.current.filter((i) => !i.pages)) await convertOne(it)
  }

  const ext = format === "jpeg" ? "jpg" : "png"
  const busy = items.some((i) => i.busy)
  const totalImages = items.reduce((s, i) => s + (i.pages?.length ?? 0), 0)

  return (
    <ToolShell title="PDF" accent="a imágenes" subtitle="Exporta cada página de tus PDF como imagen PNG o JPG." back={{ href: "/tools/pdf", label: "Herramientas PDF" }} icon={<FileImage className="h-7 w-7" strokeWidth={1.5} />}>
      {items.length === 0 ? (
        <Dropzone accept="application/pdf,.pdf" multiple kind="pdf" onFiles={add} label="Arrastra tus PDF aquí" hint="o haz clic para seleccionar" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Archivos ({items.length})</p>
              <div className="flex gap-3 text-xs">
                <button onClick={() => addInput.current?.click()} className="inline-flex items-center gap-1 text-slate-400 hover:text-[#9ef3ed]"><Plus className="h-3.5 w-3.5" /> Añadir</button>
                <button onClick={() => { freeAll(items); setItems([]) }} className="inline-flex items-center gap-1 text-slate-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /> Vaciar</button>
              </div>
              <input ref={addInput} type="file" accept="application/pdf,.pdf" multiple className="hidden" onChange={(e) => { if (e.target.files) add(Array.from(e.target.files)); e.target.value = "" }} />
            </div>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {items.map((it) => (
                  <FileRow
                    key={it.id}
                    thumb={it.pages?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.pages[0].url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <FileText className="h-5 w-5 text-slate-400" />
                    )}
                    name={it.file.name}
                    status={it.busy ? "busy" : it.error ? "error" : it.pages ? "done" : "idle"}
                    meta={it.pages ? <span>{formatBytes(it.file.size)} · <span className="text-[#9ef3ed]">{it.pages.length} imágenes</span></span> : formatBytes(it.file.size)}
                    actions={
                      <>
                        {it.pages && <IconBtn label="Descargar ZIP" onClick={() => downloadImagesAsZip(it.pages!.map((p) => p.blob), baseName(it.file.name), format)}><Package className="h-4 w-4" /></IconBtn>}
                        <IconBtn label="Quitar" danger onClick={() => setItems((p) => { freeAll(p.filter((x) => x.id === it.id)); return p.filter((x) => x.id !== it.id) })}><X className="h-4 w-4" /></IconBtn>
                      </>
                    }
                  >
                    {it.pages && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-6">
                        {it.pages.map((p, n) => (
                          <button
                            key={p.url}
                            type="button"
                            onClick={() => downloadBlob(p.blob, `${baseName(it.file.name)}_p${n + 1}.${ext}`)}
                            className="group relative border border-slate-700 bg-black transition-colors hover:border-[#36e2d8]"
                            aria-label={`Descargar página ${n + 1}`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.url} alt="" className="aspect-[3/4] w-full object-cover" />
                            <span className="absolute bottom-0 left-0 bg-black/80 px-1 font-display text-[10px] text-slate-300">{n + 1}</span>
                            <span className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
                              <Download className="h-4 w-4 text-[#9ef3ed]" />
                            </span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </FileRow>
                ))}
              </AnimatePresence>
            </ul>
          </div>

          <div className="space-y-4">
            <Panel title="Formato">
              <OptionGrid value={format} onChange={(v) => { setFormat(v); reset() }} cols={2} options={[
                { value: "png", label: "PNG", hint: "Sin pérdida" },
                { value: "jpeg", label: "JPG", hint: "Más ligero" },
              ]} />
              {format === "jpeg" && (
                <div className="mt-4">
                  <Range label="Calidad" value={quality} min={40} max={100} onChange={(v) => { setQuality(v); reset() }} format={(v) => `${v}%`} />
                </div>
              )}
            </Panel>
            <PrimaryButton className="w-full" onClick={convertAll} loading={busy} disabled={items.every((i) => i.pages)} icon={<Play className="h-4 w-4" />}>
              {items.length > 1 ? `Convertir todos (${items.filter((i) => !i.pages).length})` : "Convertir"}
            </PrimaryButton>
            {totalImages > 0 && <p className="text-center text-sm italic text-slate-400">{totalImages} imágenes listas · haz clic en una página para descargarla sola</p>}
            <ErrorNote message={error} />
          </div>
        </div>
      )}
    </ToolShell>
  )
}
