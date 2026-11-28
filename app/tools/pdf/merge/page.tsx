"use client"

import { useEffect, useRef, useState } from "react"
import { Reorder, AnimatePresence } from "framer-motion"
import { Combine, Download, GripVertical, RotateCw, X, ArrowUp, ArrowDown, Plus, Trash2, FileText } from "lucide-react"
import { ToolShell, Dropzone, Panel, PrimaryButton, ErrorNote, ResultCard } from "@/components/tools/shared/ToolShell"
import { IconBtn, Stat } from "@/components/tools/shared/ImageWorkbench"
import { mergePDFs, generatePDFPreview, type MergeResult } from "@/lib/pdf/merge"
import { downloadBlob, formatBytes } from "@/lib/download"

interface Item {
  id: string
  file: File
  pages?: number
  preview?: string
  rotation: number
}

export default function MergePDFPage() {
  const [items, setItems] = useState<Item[]>([])
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<MergeResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [name, setName] = useState("unido")
  const addInput = useRef<HTMLInputElement>(null)
  const itemsRef = useRef(items)
  itemsRef.current = items

  useEffect(() => () => itemsRef.current.forEach((i) => i.preview && URL.revokeObjectURL(i.preview)), [])

  const add = async (files: File[]) => {
    setResult(null)
    const { PDFDocument } = await import("pdf-lib")
    const next = await Promise.all(
      files.map(async (file) => {
        const item: Item = { id: crypto.randomUUID(), file, rotation: 0 }
        try {
          item.pages = (await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true })).getPageCount()
          item.preview = await generatePDFPreview(file)
        } catch {
          /* sin vista previa */
        }
        return item
      }),
    )
    setItems((p) => [...p, ...next])
  }

  const update = (fn: (p: Item[]) => Item[]) => { setResult(null); setItems(fn) }
  const move = (i: number, d: number) =>
    update((p) => {
      const j = i + d
      if (j < 0 || j >= p.length) return p
      const n = [...p]
      ;[n[i], n[j]] = [n[j], n[i]]
      return n
    })

  const merge = async () => {
    setBusy(true)
    setError(null)
    try {
      setResult(await mergePDFs(items.map((i) => ({ file: i.file, rotation: i.rotation }))))
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron unir los PDF.")
    } finally {
      setBusy(false)
    }
  }

  const totalPages = items.reduce((s, i) => s + (i.pages ?? 0), 0)

  return (
    <ToolShell title="Unir" accent="PDF" subtitle="Combina varios PDF en uno, en el orden que elijas. Arrastra para reordenar." back={{ href: "/tools/pdf", label: "Herramientas PDF" }} icon={<Combine className="h-7 w-7" strokeWidth={1.5} />}>
      {items.length === 0 ? (
        <Dropzone accept="application/pdf,.pdf" multiple kind="pdf" onFiles={add} label="Arrastra tus PDF aquí" hint="o haz clic para seleccionar · necesitas al menos dos" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Orden ({items.length})</p>
              <div className="flex gap-3 text-xs">
                <button onClick={() => addInput.current?.click()} className="inline-flex items-center gap-1 text-slate-400 hover:text-[#9ef3ed]"><Plus className="h-3.5 w-3.5" /> Añadir</button>
                <button onClick={() => update(() => [])} className="inline-flex items-center gap-1 text-slate-500 hover:text-red-400"><Trash2 className="h-3.5 w-3.5" /> Vaciar</button>
              </div>
              <input ref={addInput} type="file" accept="application/pdf,.pdf" multiple className="hidden" onChange={(e) => { if (e.target.files) add(Array.from(e.target.files)); e.target.value = "" }} />
            </div>
            <Reorder.Group axis="y" values={items} onReorder={(v) => update(() => v)} className="space-y-2">
              <AnimatePresence initial={false}>
                {items.map((it, i) => (
                  <Reorder.Item key={it.id} value={it} className="flex items-center gap-3 border border-slate-700 bg-slate-950/80 p-3 active:border-[#36e2d8]">
                    <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-500 active:cursor-grabbing" />
                    <span className="w-5 shrink-0 text-center font-display text-xs text-slate-500">{i + 1}</span>
                    <div className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden border border-slate-700 bg-black">
                      {it.preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={it.preview} alt="" className="h-full w-full object-cover transition-transform" style={{ transform: `rotate(${it.rotation}deg)` }} />
                      ) : (
                        <FileText className="h-5 w-5 text-slate-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-slate-100">{it.file.name}</p>
                      <p className="text-xs text-slate-500">
                        {it.pages ?? "?"} pág. · {formatBytes(it.file.size)}
                        {it.rotation > 0 && <span className="text-[#9ef3ed]"> · {it.rotation}°</span>}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center">
                      <span className="hidden sm:contents">
                        <IconBtn label="Subir" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></IconBtn>
                        <IconBtn label="Bajar" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></IconBtn>
                      </span>
                      <IconBtn label="Rotar 90°" onClick={() => update((p) => p.map((x) => (x.id === it.id ? { ...x, rotation: (x.rotation + 90) % 360 } : x)))}><RotateCw className="h-4 w-4" /></IconBtn>
                      <IconBtn label="Quitar" danger onClick={() => update((p) => p.filter((x) => x.id !== it.id))}><X className="h-4 w-4" /></IconBtn>
                    </div>
                  </Reorder.Item>
                ))}
              </AnimatePresence>
            </Reorder.Group>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Archivos" value={items.length} />
              <Stat label="Páginas" value={totalPages || "—"} accent />
            </div>
            <Panel title="Nombre del archivo">
              <div className="flex items-center border border-slate-600 bg-slate-950 focus-within:border-[#36e2d8]">
                <input value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-bone outline-none" aria-label="Nombre del PDF unido" />
                <span className="pr-3 text-sm text-slate-500">.pdf</span>
              </div>
            </Panel>
            <PrimaryButton className="w-full" onClick={merge} loading={busy} disabled={items.length < 2} icon={<Combine className="h-4 w-4" />}>
              {items.length < 2 ? "Añade otro PDF" : `Unir ${items.length} PDF`}
            </PrimaryButton>
            <ErrorNote message={error} />
          </div>
        </div>
      )}
      <ResultCard show={!!result} title="PDF unido" detail={result ? `${result.pageCount} páginas · ${formatBytes(result.blob.size)}` : undefined}>
        <PrimaryButton onClick={() => result && downloadBlob(result.blob, `${name || "unido"}.pdf`)} icon={<Download className="h-4 w-4" />}>
          Descargar
        </PrimaryButton>
      </ResultCard>
    </ToolShell>
  )
}
