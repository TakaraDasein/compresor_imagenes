"use client"

import { useRef, useState, type ReactNode } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Check, Loader2, Plus, X, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------ */
/* Comparador antes / después                                          */
/* ------------------------------------------------------------------ */
export function CompareView({ before, after, labels = ["Original", "Resultado"], busy }: { before: string; after?: string; labels?: [string, string]; busy?: boolean }) {
  const [pos, setPos] = useState(50)
  const box = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  const move = (clientX: number) => {
    const r = box.current?.getBoundingClientRect()
    if (!r) return
    setPos(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)))
  }

  return (
    <div className="g-frame relative flex min-h-[280px] items-center justify-center overflow-hidden p-3 sm:min-h-[380px]">
      {/* tablero para ver transparencias */}
      <div aria-hidden className="absolute inset-3 opacity-[0.06]" style={{ backgroundImage: "conic-gradient(#fff 25%, transparent 0 50%, #fff 0 75%, transparent 0)", backgroundSize: "16px 16px" }} />
      <div
        ref={box}
        className={cn("relative inline-block max-w-full select-none", after && "touch-none")}
        onPointerDown={(e) => {
          if (!after) return
          dragging.current = true
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e.clientX)
        }}
        onPointerMove={(e) => dragging.current && move(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={before} alt="Original" draggable={false} className="block max-h-[55vh] w-auto max-w-full object-contain" />
        {after && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={after} alt="Resultado" draggable={false} className="absolute inset-0 h-full w-full object-contain" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} />
            <div className="pointer-events-none absolute inset-y-0 w-px bg-[#36e2d8] shadow-[0_0_12px_#36e2d8]" style={{ left: `${pos}%` }}>
              <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#36e2d8] bg-slate-950 text-[#9ef3ed]">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" /></svg>
              </span>
            </div>
            <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] uppercase tracking-[0.15em] text-slate-300">{labels[0]}</span>
            <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] uppercase tracking-[0.15em] text-[#9ef3ed]">{labels[1]}</span>
          </>
        )}
      </div>
      {after && (
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Comparar original y resultado"
          className="sr-only"
        />
      )}
      <AnimatePresence>
        {busy && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60 backdrop-blur-sm">
            <Loader2 className="h-8 w-8 animate-spin text-[#36e2d8]" />
            <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Procesando…</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tira de archivos: horizontal en móvil, vertical en escritorio        */
/* ------------------------------------------------------------------ */
export interface StripItem {
  id: string
  name: string
  preview: string
  status: "idle" | "busy" | "done" | "error"
  meta?: string
}

export function FileStrip({
  items,
  selected,
  onSelect,
  onRemove,
  onAdd,
  accept,
}: {
  items: StripItem[]
  selected?: string
  onSelect: (id: string) => void
  onRemove: (id: string) => void
  onAdd: (files: File[]) => void
  accept: string
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="flex gap-3 overflow-x-auto pb-2 lg:max-h-[62vh] lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0 lg:pr-1">
      <AnimatePresence initial={false}>
        {items.map((it) => (
          <motion.div
            key={it.id}
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className={cn(
              "group relative w-28 shrink-0 cursor-pointer border bg-slate-950 p-1.5 transition-colors lg:w-full lg:flex lg:items-center lg:gap-3",
              it.id === selected ? "border-[#36e2d8] shadow-[0_0_0_1px_#36e2d8]" : "border-slate-700 hover:border-slate-400",
            )}
            onClick={() => onSelect(it.id)}
            role="button"
            tabIndex={0}
            aria-pressed={it.id === selected}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(it.id)}
          >
            <div className="relative aspect-square w-full overflow-hidden bg-black lg:h-14 lg:w-14 lg:shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.preview} alt="" className="h-full w-full object-cover" />
              <span
                className={cn(
                  "absolute bottom-1 right-1 flex h-4 w-4 items-center justify-center rounded-full",
                  it.status === "done" && "bg-[#36e2d8] text-slate-950",
                  it.status === "busy" && "bg-slate-900 text-[#36e2d8]",
                  it.status === "error" && "bg-red-500 text-white",
                  it.status === "idle" && "hidden",
                )}
              >
                {it.status === "done" && <Check className="h-3 w-3" />}
                {it.status === "busy" && <Loader2 className="h-3 w-3 animate-spin" />}
                {it.status === "error" && <AlertTriangle className="h-2.5 w-2.5" />}
              </span>
            </div>
            <div className="mt-1 min-w-0 lg:mt-0 lg:flex-1">
              <p className="truncate text-xs text-slate-200">{it.name}</p>
              {it.meta && <p className="truncate text-[11px] text-slate-500">{it.meta}</p>}
            </div>
            <button
              type="button"
              aria-label={`Quitar ${it.name}`}
              onClick={(e) => {
                e.stopPropagation()
                onRemove(it.id)
              }}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/80 text-slate-300 opacity-100 transition hover:bg-red-500 hover:text-white lg:static lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="flex w-28 shrink-0 flex-col items-center justify-center gap-1 border border-dashed border-slate-600 p-3 text-xs text-slate-400 transition-colors hover:border-[#36e2d8] hover:text-[#9ef3ed] lg:w-full lg:flex-row lg:py-3"
      >
        <Plus className="h-4 w-4" /> Añadir
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onAdd(Array.from(e.target.files))
          e.target.value = ""
        }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Ficha numérica                                                       */
/* ------------------------------------------------------------------ */
export function Stat({ label, value, accent }: { label: string; value: ReactNode; accent?: boolean }) {
  return (
    <div className="border border-slate-700 bg-slate-950/70 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className={cn("mt-0.5 font-display text-lg leading-tight", accent ? "text-[#9ef3ed]" : "text-bone")}>{value}</p>
    </div>
  )
}

/** Opción seleccionable en cuadrícula (formato, modo, nivel). */
export function OptionGrid<T extends string>({
  value,
  options,
  onChange,
  cols = 3,
}: {
  value: T
  options: { value: T; label: string; hint?: string }[]
  onChange: (v: T) => void
  cols?: number
}) {
  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} role="radiogroup">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "border px-2 py-2 text-left transition-colors",
              on ? "border-[#36e2d8] bg-[#36e2d8]/10 text-[#9ef3ed]" : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-400",
            )}
          >
            <span className="block font-display text-xs uppercase tracking-[0.12em]">{o.label}</span>
            {o.hint && <span className="mt-0.5 block text-[11px] leading-tight text-slate-500">{o.hint}</span>}
          </button>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Fila de archivo para listas (PDF, lotes)                             */
/* ------------------------------------------------------------------ */
export function FileRow({
  thumb,
  name,
  meta,
  status = "idle",
  actions,
  children,
  index,
}: {
  thumb: ReactNode
  name: string
  meta?: ReactNode
  status?: StripItem["status"]
  actions?: ReactNode
  children?: ReactNode
  index?: number
}) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={cn(
        "relative border bg-slate-950/80 p-3 transition-colors",
        status === "done" ? "border-[#36e2d8]/50" : status === "error" ? "border-red-500/50" : "border-slate-700",
      )}
    >
      <div className="flex items-center gap-3">
        {index !== undefined && <span className="w-5 shrink-0 text-center font-display text-xs text-slate-500">{index + 1}</span>}
        <div className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden border border-slate-700 bg-black">{thumb}</div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-slate-100">{name}</p>
          {meta && <div className="mt-0.5 text-xs text-slate-500">{meta}</div>}
        </div>
        {status === "busy" && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#36e2d8]" />}
        {status === "done" && <Check className="h-4 w-4 shrink-0 text-[#36e2d8]" />}
        {status === "error" && <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />}
        {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
      </div>
      {children}
    </motion.li>
  )
}

/** Botón de icono pequeño para acciones de fila. */
export function IconBtn({ label, onClick, children, danger, disabled }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-full border border-transparent text-slate-400 transition-colors disabled:opacity-30",
        danger ? "hover:border-red-500/50 hover:text-red-400" : "hover:border-[#36e2d8]/50 hover:text-[#9ef3ed]",
      )}
    >
      {children}
    </button>
  )
}
