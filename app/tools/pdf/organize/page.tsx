"use client"

import { motion, AnimatePresence } from "framer-motion"
import { LayoutGrid, RotateCw, RotateCcw, Trash2, Download, Copy, CheckSquare, Undo2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { ToolShell, Dropzone, PrimaryButton, ResultCard, ErrorNote } from "@/components/tools/shared/ToolShell"
import { PdfFileBar } from "@/components/tools/pdf/PdfFileBar"
import { usePdfFile } from "@/components/tools/pdf/usePdfFile"
import { organizePDF } from "@/lib/pdf/pages"
import { baseName, downloadBlob, formatBytes } from "@/lib/download"
import { cn } from "@/lib/utils"

interface Item {
  key: string
  index: number
  rotation: number
}

export default function OrganizePage() {
  const pdf = usePdfFile()
  const [items, setItems] = useState<Item[]>([])
  const [history, setHistory] = useState<Item[][]>([])
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)
  const [dragKey, setDragKey] = useState<string | null>(null)
  const dragStart = useRef<Item[] | null>(null)

  useEffect(() => {
    setItems((prev) => {
      const known = new Set(prev.map((p) => p.index))
      const add = pdf.thumbs.filter((t) => !known.has(t.index)).map((t) => ({ key: `p${t.index}`, index: t.index, rotation: 0 }))
      return pdf.thumbs.length === 0 ? [] : [...prev, ...add]
    })
  }, [pdf.thumbs])

  const commit = (next: Item[]) => {
    setHistory((h) => [...h.slice(-30), items])
    setItems(next)
    setResult(null)
  }
  const undo = () => {
    const prev = history.at(-1)
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    setItems(prev)
  }
  const targets = (key?: string) => (key && !sel.has(key) ? new Set([key]) : sel)
  const rotate = (deg: number, key?: string) => {
    const t = targets(key)
    commit(items.map((i) => (t.has(i.key) ? { ...i, rotation: (i.rotation + deg + 360) % 360 } : i)))
  }
  const remove = (key?: string) => {
    const t = targets(key)
    commit(items.filter((i) => !t.has(i.key)))
    setSel(new Set())
  }
  const duplicate = (key: string) => {
    const at = items.findIndex((i) => i.key === key)
    const copy = { ...items[at], key: `${key}-${crypto.randomUUID().slice(0, 4)}` }
    commit([...items.slice(0, at + 1), copy, ...items.slice(at + 1)])
  }
  const toggle = (key: string) =>
    setSel((s) => {
      const n = new Set(s)
      n.has(key) ? n.delete(key) : n.add(key)
      return n
    })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "z") {
        e.preventDefault()
        undo()
      }
      if ((e.key === "Delete" || e.key === "Backspace") && sel.size) remove()
      if (e.key.toLowerCase() === "r" && sel.size) rotate(e.shiftKey ? -90 : 90)
      if ((e.ctrlKey || e.metaKey) && e.key === "a" && items.length) {
        e.preventDefault()
        setSel(new Set(items.map((i) => i.key)))
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const save = async () => {
    if (!pdf.data) return
    setBusy(true)
    const blob = await organizePDF(pdf.data, items.map(({ index, rotation }) => ({ index, rotation })))
    setResult(blob)
    setBusy(false)
  }

  const thumb = (idx: number) => pdf.thumbs.find((t) => t.index === idx)

  return (
    <ToolShell
      title="Organizar"
      accent="PDF"
      subtitle="Arrastra para reordenar, rota, duplica o elimina páginas. Atajos: R rotar · Supr eliminar · Ctrl+Z deshacer · Ctrl+A todo."
      back={{ href: "/tools/pdf", label: "PDF Tools" }}
      icon={<LayoutGrid className="h-7 w-7" />}
    >
      {!pdf.file ? (
        <Dropzone accept="application/pdf,.pdf" onFiles={([f]) => pdf.load(f)} label="Suelta un PDF para organizarlo" />
      ) : (
        <>
          <PdfFileBar file={pdf.file} pages={pdf.total} loaded={pdf.thumbs.length} onClear={() => { pdf.clear(); setItems([]); setResult(null); setSel(new Set()) }} />
          <ErrorNote message={pdf.error} />

          {/* Barra de acciones flotante */}
          <div className="sticky top-4 z-20 mb-6 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-700/60 bg-slate-900/80 p-3 backdrop-blur-xl">
            <span className="px-2 font-mono text-xs text-slate-400">
              {items.length} páginas{sel.size > 0 && <span className="text-[#36e2d8]"> · {sel.size} seleccionadas</span>}
            </span>
            <div className="mx-1 h-5 w-px bg-slate-700" />
            <IconBtn label="Seleccionar todo" onClick={() => setSel(sel.size === items.length ? new Set() : new Set(items.map((i) => i.key)))}>
              <CheckSquare className="h-4 w-4" />
            </IconBtn>
            <IconBtn label="Rotar izquierda" disabled={!sel.size} onClick={() => rotate(-90)}>
              <RotateCcw className="h-4 w-4" />
            </IconBtn>
            <IconBtn label="Rotar derecha" disabled={!sel.size} onClick={() => rotate(90)}>
              <RotateCw className="h-4 w-4" />
            </IconBtn>
            <IconBtn label="Eliminar" disabled={!sel.size} onClick={() => remove()} danger>
              <Trash2 className="h-4 w-4" />
            </IconBtn>
            <IconBtn label="Deshacer" disabled={!history.length} onClick={undo}>
              <Undo2 className="h-4 w-4" />
            </IconBtn>
            <PrimaryButton className="ml-auto" icon={<Download className="h-4 w-4" />} onClick={save} loading={busy} disabled={!items.length || pdf.loading}>
              Generar PDF
            </PrimaryButton>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            <AnimatePresence>
              {items.map((it, pos) => {
                const t = thumb(it.index)
                const selected = sel.has(it.key)
                return (
                  <motion.div
                    key={it.key}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: dragKey === it.key ? 0.35 : 1, scale: dragKey === it.key ? 0.94 : 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    className="group relative cursor-grab active:cursor-grabbing"
                  >
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move"
                        dragStart.current = items
                        setDragKey(it.key)
                      }}
                      onDragOver={(e) => {
                        e.preventDefault()
                        if (!dragKey || dragKey === it.key) return
                        setItems((cur) => {
                          const from = cur.findIndex((x) => x.key === dragKey)
                          const to = cur.findIndex((x) => x.key === it.key)
                          const n = [...cur]
                          n.splice(to, 0, n.splice(from, 1)[0])
                          return n
                        })
                      }}
                      onDragEnd={() => {
                        if (dragStart.current) setHistory((h) => [...h.slice(-30), dragStart.current!])
                        dragStart.current = null
                        setDragKey(null)
                        setResult(null)
                      }}
                    >
                    <div
                      onClick={() => toggle(it.key)}
                      className={cn(
                        "relative flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl border-2 bg-white/95 transition-colors",
                        selected ? "border-[#36e2d8] ring-4 ring-[#36e2d8]/20" : "border-slate-700 group-hover:border-slate-500",
                      )}
                    >
                      {t ? (
                        <motion.img
                          src={t.url}
                          alt={`Página ${it.index + 1}`}
                          draggable={false}
                          animate={{ rotate: it.rotation }}
                          transition={{ type: "spring", stiffness: 200, damping: 18 }}
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <div className="h-full w-full animate-pulse bg-slate-200" />
                      )}
                      {selected && (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#36e2d8] text-xs font-bold text-slate-950">
                          ✓
                        </motion.div>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-400">
                      <span>
                        {pos + 1}
                        {it.index !== pos && <span className="text-slate-600"> (orig. {it.index + 1})</span>}
                      </span>
                      <span className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <MiniBtn label="Rotar" onClick={() => rotate(90, it.key)}><RotateCw className="h-3.5 w-3.5" /></MiniBtn>
                        <MiniBtn label="Duplicar" onClick={() => duplicate(it.key)}><Copy className="h-3.5 w-3.5" /></MiniBtn>
                        <MiniBtn label="Eliminar" onClick={() => remove(it.key)}><Trash2 className="h-3.5 w-3.5" /></MiniBtn>
                      </span>
                    </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>

          <ResultCard show={!!result} title="¡PDF reorganizado!" detail={result ? `${items.length} páginas · ${formatBytes(result.size)}` : ""}>
            <PrimaryButton icon={<Download className="h-4 w-4" />} onClick={() => result && downloadBlob(result, `${baseName(pdf.file!.name)}_organizado.pdf`)}>
              Descargar
            </PrimaryButton>
          </ResultCard>
        </>
      )}
    </ToolShell>
  )
}

function IconBtn({ children, label, onClick, disabled, danger }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "rounded-lg p-2 text-slate-300 transition-colors disabled:opacity-30",
        danger ? "hover:bg-rose-500/20 hover:text-rose-300" : "hover:bg-slate-800 hover:text-[#36e2d8]",
      )}
    >
      {children}
    </button>
  )
}

function MiniBtn({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      title={label}
      aria-label={label}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className="rounded p-1 hover:bg-slate-800 hover:text-[#36e2d8]"
    >
      {children}
    </button>
  )
}
