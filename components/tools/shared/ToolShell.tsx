"use client"

import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft, ShieldCheck, Upload, Loader2 } from "lucide-react"
import { useCallback, useRef, useState, type ReactNode } from "react"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { CATALOG } from "@/lib/constants/catalog"
import { ToolArt } from "@/components/tools/ToolArt"

export const ACCENT = "#36e2d8"

/* ------------------------------------------------------------------ */
/* Shell: cabecera común con migas, título animado y sello de privacidad */
/* ------------------------------------------------------------------ */
export function ToolShell({
  title,
  accent,
  subtitle,
  back = { href: "/tools", label: "Herramientas" },
  icon,
  children,
}: {
  title: string
  accent?: string
  subtitle: string
  back?: { href: string; label: string }
  icon?: ReactNode
  children: ReactNode
}) {
  // la ilustración de la tarjeta de esta herramienta, si existe
  const pathname = usePathname()
  const tool = CATALOG.find((t) => t.href === pathname)
  return (
    <div className="relative py-6 md:py-10">
      <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="mb-8">
        <Link
          href={back.href}
          className="group inline-flex items-center gap-2 text-sm text-slate-400 transition-colors hover:text-bone"
        >
          <span className="g-key">Esc</span>
          <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
          {back.label}
        </Link>
      </motion.div>

      <header className="mb-10 flex flex-col items-center gap-6 text-center md:flex-row-reverse md:items-center md:justify-between md:gap-10 md:text-left">
        {tool ? (
          <motion.div
            initial={{ y: -16, opacity: 0, rotateY: -40 }}
            animate={{ y: 0, opacity: 1, rotateY: 0 }}
            transition={{ type: "spring", stiffness: 160, damping: 16 }}
            className="group relative shrink-0"
            style={{ perspective: 800 }}
          >
            <div className="g-ink absolute -inset-8 opacity-60" aria-hidden />
            <div className="relative h-36 w-[108px] border-2 border-[#36e2d8] bg-[#0c0c0c] p-1 shadow-[inset_0_0_0_3px_#0a0a0a,inset_0_0_0_4px_#404040,0_0_30px_rgba(54,226,216,0.25)] md:h-44 md:w-[132px]">
              {["-left-1.5 -top-1.5", "-right-1.5 -top-1.5", "-left-1.5 -bottom-1.5", "-right-1.5 -bottom-1.5"].map((p) => (
                <span key={p} aria-hidden className={`absolute h-2.5 w-2.5 rounded-full border-2 border-[#36e2d8] bg-slate-950 ${p}`} />
              ))}
              <span aria-hidden className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "repeating-linear-gradient(45deg, #5c5c5c 0 1px, transparent 1px 6px)" }} />
              <ToolArt id={tool.id} className="relative h-full w-full" />
            </div>
          </motion.div>
        ) : icon && (
          <motion.div
            initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 14 }}
            className="relative shrink-0"
          >
            <div className="g-ink absolute -inset-6 opacity-80" />
            <div className="relative flex h-16 w-16 rotate-45 items-center justify-center border border-slate-400/70 bg-slate-950 shadow-[0_0_0_4px_#0a0a0a,0_0_0_5px_#5c5c5c,0_0_30px_rgba(54,226,216,0.35)]">
              <div className="-rotate-45 text-bone [&_svg]:drop-shadow-[0_0_6px_rgba(54,226,216,0.8)]">{icon}</div>
            </div>
          </motion.div>
        )}
        <div className="flex min-w-0 flex-col items-center md:items-start">
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="font-display text-3xl font-semibold uppercase tracking-[0.12em] text-bone md:text-5xl"
        >
          {title} {accent && <span className="text-blood">{accent}</span>}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          className="mt-3 max-w-2xl text-base italic text-slate-400"
        >
          {subtitle}
        </motion.p>
        <div className="g-rule mt-5 w-full max-w-md md:[&::before]:hidden" aria-hidden>
          <span className="text-xs">◆</span>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mt-4 inline-flex items-center gap-2 border border-slate-600 bg-slate-950/70 px-3 py-1 text-xs uppercase tracking-[0.15em] text-slate-300"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-blood" />
          Procesado 100% en tu dispositivo · sin subir archivos
        </motion.div>
        </div>
      </header>

      {children}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Dropzone con ilustración animada                                     */
/* ------------------------------------------------------------------ */
export function Dropzone({
  accept,
  multiple,
  onFiles,
  label = "Arrastra tus archivos aquí",
  hint,
  kind = "pdf",
  compact,
}: {
  accept: string
  multiple?: boolean
  onFiles: (files: File[]) => void
  label?: string
  hint?: string
  kind?: "pdf" | "image" | "audio"
  compact?: boolean
}) {
  const [over, setOver] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const matches = useCallback(
    (f: File) =>
      accept.split(",").some((a) => {
        a = a.trim()
        if (a.endsWith("/*")) return f.type.startsWith(a.slice(0, -1))
        if (a.startsWith(".")) return f.name.toLowerCase().endsWith(a)
        return f.type === a
      }),
    [accept],
  )

  const handle = (list: FileList | null) => {
    const files = Array.from(list ?? []).filter(matches)
    if (files.length) onFiles(multiple ? files : files.slice(0, 1))
  }

  return (
    <motion.div
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        handle(e.dataTransfer.files)
      }}
      onClick={() => input.current?.click()}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
      role="button"
      tabIndex={0}
      animate={{ scale: over ? 1.015 : 1 }}
      whileHover={{ y: -2 }}
      className={cn(
        "g-frame group relative cursor-pointer overflow-hidden text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#36e2d8]",
        compact ? "p-6" : "p-10 md:p-14",
        over ? "border-[#36e2d8]" : "hover:border-slate-400",
      )}
    >
      <span aria-hidden className="g-corners pointer-events-none absolute inset-2 opacity-60 transition-opacity group-hover:opacity-100" />
      <GridGlow active={over} />
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          handle(e.target.files)
          e.target.value = ""
        }}
      />
      <div className="relative flex flex-col items-center">
        {!compact && <DropIllustration kind={kind} active={over} />}
        {compact && <Upload className="mb-2 h-6 w-6 text-[#36e2d8]" />}
        <p className="mt-4 font-display text-base uppercase tracking-[0.12em] text-bone md:text-lg">{over ? "¡Suéltalos!" : label}</p>
        <p className="mt-1 text-sm italic text-slate-500">{hint ?? "o haz clic para seleccionar"}</p>
      </div>
    </motion.div>
  )
}

function GridGlow({ active }: { active: boolean }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 opacity-40 transition-opacity duration-500 group-hover:opacity-70",
        active && "opacity-100",
      )}
      style={{
        backgroundImage:
          "radial-gradient(circle, rgba(54,226,216,.22) 1px, transparent 1.5px)",
        backgroundSize: "28px 28px",
        maskImage: "radial-gradient(circle at center, black 30%, transparent 75%)",
      }}
    />
  )
}

/** Ilustración SVG: documento / imagen / onda flotando sobre una bandeja. */
export function DropIllustration({ kind, active }: { kind: "pdf" | "image" | "audio"; active?: boolean }) {
  return (
    <svg viewBox="0 0 160 120" className="h-28 w-36 md:h-32 md:w-44" aria-hidden>
      <defs>
        <linearGradient id="dz-g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={ACCENT} stopOpacity=".9" />
          <stop offset="1" stopColor={ACCENT} stopOpacity=".15" />
        </linearGradient>
      </defs>
      {/* bandeja */}
      <path d="M20 92 L40 104 H120 L140 92" fill="none" stroke="#404040" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="80" cy="100" rx="44" ry="5" fill={ACCENT} opacity={active ? 0.35 : 0.12}>
        <animate attributeName="rx" values="40;46;40" dur="2.4s" repeatCount="indefinite" />
      </ellipse>
      <motion.g
        animate={{ y: active ? [0, 14, 0] : [0, -6, 0] }}
        transition={{ duration: active ? 0.8 : 2.4, repeat: Infinity, ease: "easeInOut" }}
      >
        {kind === "pdf" && (
          <>
            <rect x="58" y="22" width="44" height="58" rx="5" fill="#0a0a0a" stroke="url(#dz-g)" strokeWidth="2" />
            <path d="M88 22 v12 h14" fill="none" stroke={ACCENT} strokeWidth="2" opacity=".6" />
            {[44, 52, 60, 68].map((y, i) => (
              <rect key={y} x="66" y={y} width={i % 2 ? 20 : 28} height="3" rx="1.5" fill="#404040">
                <animate attributeName="fill" values="#404040;#36e2d8;#475569" dur="2s" begin={`${i * 0.25}s`} repeatCount="indefinite" />
              </rect>
            ))}
            <text x="66" y="38" fontSize="8" fontFamily="monospace" fill={ACCENT}>PDF</text>
          </>
        )}
        {kind === "image" && (
          <>
            <rect x="50" y="24" width="60" height="50" rx="6" fill="#0a0a0a" stroke="url(#dz-g)" strokeWidth="2" />
            <circle cx="66" cy="40" r="5" fill={ACCENT} opacity=".8" />
            <path d="M54 70 L72 52 L84 62 L94 50 L106 70 Z" fill={ACCENT} opacity=".35" />
          </>
        )}
        {kind === "audio" && (
          <>
            <rect x="46" y="28" width="68" height="44" rx="8" fill="#0a0a0a" stroke="url(#dz-g)" strokeWidth="2" />
            {Array.from({ length: 11 }).map((_, i) => (
              <rect key={i} x={54 + i * 5.2} y="44" width="2.6" height="12" rx="1.3" fill={ACCENT}>
                <animate
                  attributeName="height"
                  values={`4;${10 + ((i * 7) % 18)};4`}
                  dur={`${0.8 + (i % 4) * 0.2}s`}
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="y"
                  values={`48;${50 - (10 + ((i * 7) % 18)) / 2};48`}
                  dur={`${0.8 + (i % 4) * 0.2}s`}
                  repeatCount="indefinite"
                />
              </rect>
            ))}
          </>
        )}
      </motion.g>
      {/* flecha */}
      <motion.path
        d="M80 6 v12 M74 13 l6 6 6-6"
        stroke={ACCENT}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        animate={{ opacity: [0.2, 1, 0.2], y: [0, 4, 0] }}
        transition={{ duration: 1.6, repeat: Infinity }}
      />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Botón principal con brillo                                          */
/* ------------------------------------------------------------------ */
export function PrimaryButton({
  children,
  onClick,
  disabled,
  loading,
  icon,
  variant = "solid",
  className,
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  loading?: boolean
  icon?: ReactNode
  variant?: "solid" | "ghost" | "danger"
  className?: string
}) {
  return (
    <motion.button
      type="button"
      whileHover={disabled ? undefined : { scale: 1.03 }}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "group relative inline-flex items-center justify-center gap-2 overflow-hidden px-5 py-3 font-display text-xs font-semibold uppercase tracking-[0.14em] transition-all disabled:cursor-not-allowed disabled:opacity-40",
        variant === "solid" && "border border-[#5eeae1] bg-gradient-to-b from-[#1fa89f] to-[#0f5450] text-bone shadow-[inset_0_0_0_2px_#08201f,0_0_24px_-6px_rgba(54,226,216,0.6)] hover:from-[#36e2d8] hover:to-[#167a74]",
        variant === "ghost" && "border border-slate-500 bg-slate-950/70 text-slate-200 shadow-[inset_0_0_0_2px_#0a0a0a] hover:border-slate-300 hover:text-bone",
        variant === "danger" && "border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
        className,
      )}
    >
      {variant === "solid" && (
        <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
      )}
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      <span className="relative">{children}</span>
    </motion.button>
  )
}

/* ------------------------------------------------------------------ */
/* Panel, slider y segmentado                                          */
/* ------------------------------------------------------------------ */
export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("g-frame p-5", className)}>
      {title && (
        <h3 className="mb-4 flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-slate-300">
          <span className="h-1.5 w-1.5 rotate-45 bg-blood" aria-hidden />
          {title}
        </h3>
      )}
      {children}
    </div>
  )
}

export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  format?: (v: number) => string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <label className="block">
      <div className="mb-1.5 flex justify-between font-mono text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="text-[#36e2d8]">{format ? format(value) : value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="v-range w-full"
        style={{ ["--pct" as string]: `${pct}%` }}
      />
    </label>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="relative flex border border-slate-600 bg-slate-950/80 p-1 shadow-[inset_0_0_0_1px_#0a0a0a]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "relative flex-1 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors",
            value === o.value ? "text-bone" : "text-slate-400 hover:text-bone",
          )}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${options.map((x) => x.value).join()}`} className="absolute inset-0 border border-[#5eeae1] bg-gradient-to-b from-[#1fa89f] to-[#0f5450]" />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Tarjeta de resultado con confeti sutil                              */
/* ------------------------------------------------------------------ */
export function ResultCard({ show, title, detail, children }: { show: boolean; title: string; detail?: string; children?: ReactNode }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10 }}
          className="g-frame relative mt-6 overflow-hidden border-[#36e2d8]/60 p-6"
        >
          {Array.from({ length: 14 }).map((_, i) => (
            <motion.span
              key={i}
              className="absolute h-1.5 w-1.5 rounded-full bg-[#36e2d8]"
              style={{ left: `${(i * 37) % 100}%`, top: "50%" }}
              initial={{ opacity: 1, y: 0, scale: 1 }}
              animate={{ opacity: 0, y: -60 - (i % 5) * 15, x: ((i % 3) - 1) * 30, scale: 0 }}
              transition={{ duration: 1.2, delay: i * 0.03 }}
            />
          ))}
          <div className="relative flex flex-col items-center gap-4 text-center md:flex-row md:justify-between md:text-left">
            <div>
              <p className="font-display text-lg uppercase tracking-[0.1em] text-bone">{title}</p>
              {detail && <p className="mt-1 font-mono text-xs text-slate-400">{detail}</p>}
            </div>
            <div className="flex flex-wrap justify-center gap-2">{children}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function ErrorNote({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.p
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 font-mono text-xs text-rose-300"
        >
          {message}
        </motion.p>
      )}
    </AnimatePresence>
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-3 text-left" role="switch" aria-checked={checked}>
      <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", checked ? "bg-[#36e2d8]" : "bg-slate-700")}>
        <motion.span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow"
          animate={{ left: checked ? 18 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        />
      </span>
      <span className="font-mono text-xs text-slate-300">{label}</span>
    </button>
  )
}

