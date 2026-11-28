"use client"

import { useEffect, useRef, useState } from "react"
import { Reorder } from "framer-motion"
import { ArrowRightLeft, Download, X, Plus, Trash2 } from "lucide-react"
import { ToolShell, Dropzone, Panel, PrimaryButton, ErrorNote, ResultCard, Range } from "@/components/tools/shared/ToolShell"
import { OptionGrid } from "@/components/tools/shared/ImageWorkbench"
import { imagesToPDF, type ConversionResult, type ImageToPDFOptions } from "@/lib/pdf/convert-to"
import { downloadBlob, formatBytes } from "@/lib/download"

interface Item {
  id: string
  file: File
  preview: string
}

type PageSize = NonNullable<ImageToPDFOptions["pageSize"]>
type Orientation = NonNullable<ImageToPDFOptions["orientation"]>

export default function ConvertToPDFPage() {
  const [items, setItems] = useState<Item[]>([])
  const [pageSize, setPageSize] = useState<PageSize>("a4")
  const [orientation, setOrientation] = useState<Orientation>("auto")
  const [margin, setMargin] = useState(10)
  const [quality, setQuality] = useState(85)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ConversionResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const addInput = useRef<HTMLInputElement>(null)
  const itemsRef = useRef(items)
  itemsRef.current = items

  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.preview)), [])

  const add = (files: File[]) => {
    setResult(null)
    setItems((p) => [...p, ...files.map((file) => ({ id: crypto.randomUUID(), file, preview: URL.createObjectURL(file) }))])
  }
  const update = (fn: (p: Item[]) => Item[]) => { setResult(null); setItems(fn) }
  const remove = (id: string) =>
    update((p) => {
      const it = p.find((i) => i.id === id)
      if (it) URL.revokeObjectURL(it.preview)
      return p.filter((i) => i.id !== id)
    })
  const set = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setResult(null) }

  const convert = async () => {
    setBusy(true)
    setError(null)
    try {
      setResult(await imagesToPDF(items.map((i) => i.file), { pageSize, orientation, margin, quality: quality / 100 }))
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear el PDF.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolShell title="Imágenes" accent="a PDF" subtitle="Convierte JPG, PNG o WebP en un único PDF. Arrastra las miniaturas para ordenar las páginas." back={{ href: "/tools/pdf", label: "Herramientas PDF" }} icon={<ArrowRightLeft className="h-7 w-7" strokeWidth={1.5} />}>
      {items.length === 0 ? (
        <Dropzone accept="image/png,image/jpeg,image/webp" multiple kind="image" onFiles={add} label="Arrastra tus imágenes aquí" hint="o haz clic para seleccionar · cada imagen será una página" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Páginas ({items.length})</p>
              <div className="flex gap-3 text-xs">
                <button onClick={() => addInput.current?.click()} className="inline-flex items-center gap-1 text-slate-400 hover:text-[#9ef3ed]"><Plus className="h-3.5 w-3.5" /> Añadir</button>
                <button onClick={() => update((p) => { p.forEach((i) => URL.revokeObjectURL(i.preview)); return [] })} className="inline-flex items-center gap-1 text-slate-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /> Vaciar</button>
              </div>
              <input ref={addInput} type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" onChange={(e) => { if (e.target.files) add(Array.from(e.target.files)); e.target.value = "" }} />
            </div>
            <Reorder.Group axis="y" values={items} onReorder={(v) => update(() => v)} className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" as="div">
              {items.map((it, i) => (
                <Reorder.Item key={it.id} value={it} as="div" className="group relative cursor-grab border border-slate-700 bg-slate-950 p-2 active:cursor-grabbing active:border-[#36e2d8]">
                  <div className="flex aspect-[3/4] items-center justify-center overflow-hidden bg-white/[0.03]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.preview} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="font-display text-xs text-[#9ef3ed]">{i + 1}</span>
                    <span className="truncate text-[11px] text-slate-400">{it.file.name}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Quitar ${it.file.name}`}
                    onClick={() => remove(it.id)}
                    className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-black/80 text-slate-300 transition hover:bg-red-500 hover:text-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </div>

          <div className="space-y-4">
            <Panel title="Tamaño de página">
              <OptionGrid value={pageSize} onChange={set(setPageSize)} cols={2} options={[
                { value: "a4", label: "A4" },
                { value: "letter", label: "Carta" },
                { value: "legal", label: "Oficio" },
                { value: "fit", label: "Ajustar", hint: "Al tamaño de la imagen" },
              ]} />
            </Panel>
            {pageSize !== "fit" && (
              <Panel title="Orientación">
                <OptionGrid value={orientation} onChange={set(setOrientation)} cols={3} options={[
                  { value: "auto", label: "Auto" },
                  { value: "portrait", label: "Vertical" },
                  { value: "landscape", label: "Horiz." },
                ]} />
              </Panel>
            )}
            <Panel title="Ajustes">
              <div className="space-y-4">
                <Range label="Margen" value={margin} min={0} max={30} onChange={set(setMargin)} format={(v) => `${v} mm`} />
                <Range label="Calidad" value={quality} min={40} max={100} onChange={set(setQuality)} format={(v) => `${v}%`} />
              </div>
            </Panel>
            <PrimaryButton className="w-full" onClick={convert} loading={busy} icon={<ArrowRightLeft className="h-4 w-4" />}>
              Crear PDF ({items.length} {items.length === 1 ? "página" : "páginas"})
            </PrimaryButton>
            <ErrorNote message={error} />
          </div>
        </div>
      )}
      <ResultCard show={!!result} title="PDF creado" detail={result ? `${result.pageCount} páginas · ${formatBytes(result.blob.size)}` : undefined}>
        <PrimaryButton onClick={() => result && downloadBlob(result.blob, "imagenes.pdf")} icon={<Download className="h-4 w-4" />}>
          Descargar
        </PrimaryButton>
      </ResultCard>
    </ToolShell>
  )
}
