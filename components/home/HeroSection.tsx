"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { motion, AnimatePresence, useAnimationFrame } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react"
import { CATALOG, CATEGORIES } from "@/lib/constants/catalog"
import { ToolArt } from "@/components/tools/ToolArt"

const N = CATALOG.length
const STEP = (Math.PI * 2) / N
const wrap = (i: number) => ((i % N) + N) % N

/** Portada: las herramientas en un cilindro 3D que se gira arrastrando. */
export default function HeroSection() {
  const router = useRouter()
  const stage = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLAnchorElement | null)[]>([])
  const angle = useRef(0) // radianes; la carta i queda al frente cuando angle = -i·STEP
  const target = useRef<number | null>(0) // ángulo al que se asienta (snap)
  const vel = useRef(0)
  const drag = useRef<{ x: number; t: number; moved: number } | null>(null)
  const geo = useRef({ w: 190, r: 520 })
  const [active, setActive] = useState(0)
  const [dragging, setDragging] = useState(false)

  const goTo = useCallback((i: number) => {
    // ir por el camino más corto hasta la carta i
    const cur = Math.round(-angle.current / STEP)
    let d = i - wrap(cur)
    if (d > N / 2) d -= N
    if (d < -N / 2) d += N
    target.current = -(cur + d) * STEP
    vel.current = 0
  }, [])

  // Tamaño de carta y radio según el ancho
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width
      const card = w < 640 ? 130 : w < 1024 ? 160 : 190
      geo.current = { w: card, r: Math.round(((card + 26) * N) / (Math.PI * 2)) }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useAnimationFrame((_, dt) => {
    const k = Math.min(dt / 16, 3)
    if (!drag.current) {
      if (Math.abs(vel.current) > 0.0004) {
        angle.current += vel.current * k
        vel.current *= Math.pow(0.93, k)
      } else {
        if (target.current === null) target.current = Math.round(angle.current / STEP) * STEP
        angle.current += (target.current - angle.current) * 0.12 * k
      }
    }
    const { w, r } = geo.current
    if (ring.current) ring.current.style.transform = `translateZ(${-r}px) rotateY(${angle.current}rad)`
    cards.current.forEach((el, i) => {
      if (!el) return
      const facing = Math.cos(i * STEP + angle.current) // 1 = de frente, -1 = detrás
      el.style.width = `${w}px`
      el.style.height = `${Math.round((w * 4) / 3)}px`
      el.style.transform = `translate(-50%, -50%) rotateY(${i * STEP}rad) translateZ(${r}px)`
      el.style.opacity = String(Math.max(0.08, 0.25 + facing * 0.75))
      el.style.filter = `brightness(${0.35 + Math.max(0, facing) * 0.65}) grayscale(${1 - Math.max(0, facing)})`
      el.style.pointerEvents = facing > 0.3 ? "auto" : "none"
    })
    const front = wrap(Math.round(-angle.current / STEP))
    if (front !== active) setActive(front)
  })

  // Teclado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return
      if (e.key === "ArrowRight") goTo(active + 1)
      if (e.key === "ArrowLeft") goTo(active - 1)
      if (e.key === "Enter" && document.activeElement === document.body) router.push(CATALOG[active].href)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [active, goTo, router])

  // Rueda: una carta por gesto
  const wheelLock = useRef(0)
  const onWheel = (e: React.WheelEvent) => {
    const now = performance.now()
    if (now - wheelLock.current < 180) return
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    if (Math.abs(d) < 8) return
    wheelLock.current = now
    goTo(active + (d > 0 ? 1 : -1))
  }

  // Arrastre horizontal con inercia
  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, t: performance.now(), moved: 0 }
    vel.current = 0
  }
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x
    const moved = drag.current.moved + Math.abs(dx)
    if (!dragging && moved > 5) {
      setDragging(true)
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    const now = performance.now()
    const da = (dx / geo.current.r) * 0.9
    angle.current += da
    vel.current = (da / Math.max(now - drag.current.t, 1)) * 16
    drag.current = { x: e.clientX, t: now, moved }
  }
  const onUp = () => {
    if (!drag.current) return
    if (drag.current.moved < 5) vel.current = 0
    else target.current = null // se asentará en la carta más cercana
    drag.current = null
    setTimeout(() => setDragging(false), 0)
  }

  const tool = CATALOG[active]

  return (
    <section className="relative z-10 flex h-screen min-h-[620px] flex-col overflow-hidden px-4 pb-20 pt-6 md:pb-5 md:pl-28">
      {/* barra superior */}
      <header className="relative z-20 flex items-start justify-between">
        <div>
          <h1 className="flex items-center gap-3 font-display uppercase">
            <Image src="/Isotipo_Frame.png" alt="" width={56} height={56} className="h-10 w-10 drop-shadow-[0_0_10px_rgba(54,226,216,0.6)] md:h-12 md:w-12" priority />
            <span className="text-xl font-extrabold tracking-[0.3em] text-bone sm:text-2xl md:text-3xl md:tracking-[0.35em]">V1TR0</span>
            <span className="self-end pb-1 text-[11px] font-semibold tracking-[0.25em] text-[#36e2d8] sm:text-sm md:text-base md:tracking-[0.3em]">Herramientas</span>
          </h1>
          <p className="text-sm italic text-slate-500">Todo ocurre en tu navegador</p>
        </div>
        <div className="hidden gap-2 md:flex">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={c.id === "pdf" ? "/tools/pdf" : "/tools"} className="rounded-[12px] border border-slate-600 bg-slate-950/80 px-3 py-1 text-center shadow-[inset_0_0_0_2px_#0a0a0a] transition-colors hover:border-slate-300">
              <span className="block font-display text-lg leading-none text-bone">{CATALOG.filter((t) => t.category === c.id).length}</span>
              <span className="text-[10px] uppercase tracking-[0.15em] text-slate-400">{c.label}</span>
            </Link>
          ))}
        </div>
      </header>

      {/* cilindro */}
      <div
        ref={stage}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onWheel={onWheel}
        role="listbox"
        aria-label="Herramientas"
        className={`relative flex-1 touch-pan-y select-none ${dragging ? "!cursor-grabbing" : "!cursor-grab"}`}
        style={{ perspective: "1400px", perspectiveOrigin: "50% 35%" }}
      >
        {/* suelo */}
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[60%] h-40 w-[80%] max-w-[1100px] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse,rgba(54,226,216,0.1),transparent_65%)]" />
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[64%] h-px w-[70%] max-w-[900px] -translate-x-1/2 bg-gradient-to-r from-transparent via-[#36e2d8]/40 to-transparent" />

        <div ref={ring} className="absolute left-1/2 top-[40%]" style={{ transformStyle: "preserve-3d" }}>
          {CATALOG.map((t, i) => {
            const Icon = t.icon
            const isActive = i === active
            return (
              <Link
                key={t.id}
                href={t.href}
                ref={(el) => {
                  cards.current[i] = el
                }}
                role="option"
                aria-selected={isActive}
                aria-label={`${t.name}: ${t.description}`}
                tabIndex={isActive ? 0 : -1}
                draggable={false}
                onClick={(e) => {
                  // la carta de delante abre la herramienta; las demás solo giran hasta quedar delante
                  if (dragging || !isActive) {
                    e.preventDefault()
                    if (!dragging) goTo(i)
                  }
                }}
                className="group absolute left-0 top-0 block outline-none [-webkit-box-reflect:below_12px_linear-gradient(transparent_65%,rgba(255,255,255,0.1))]"
                style={{ width: 190, height: 253, backfaceVisibility: "hidden" }}
              >
                {isActive && <span aria-hidden className="g-corners pointer-events-none absolute -inset-3" style={{ ["--c" as string]: "#36e2d8", ["--s" as string]: "16px" }} />}
                <span
                  className={`relative flex h-full w-full items-center justify-center border-2 bg-[#0c0c0c] shadow-[inset_0_0_0_3px_#0a0a0a,inset_0_0_0_4px_#404040,0_20px_40px_rgba(0,0,0,0.9)] transition-colors ${
                    isActive ? "border-[#36e2d8]" : "border-slate-500"
                  }`}
                >
                  {["-left-1.5 -top-1.5", "-right-1.5 -top-1.5", "-left-1.5 -bottom-1.5", "-right-1.5 -bottom-1.5"].map((p) => (
                    <span key={p} aria-hidden className={`absolute h-2.5 w-2.5 rounded-full border-2 bg-slate-950 ${isActive ? "border-[#36e2d8]" : "border-slate-500"} ${p}`} />
                  ))}
                  <span aria-hidden className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "repeating-linear-gradient(45deg, #5c5c5c 0 1px, transparent 1px 6px)" }} />
                  <ToolArt id={t.id} className="pointer-events-none relative h-[90%] w-[90%]" />
                  <span className="absolute bottom-1.5 left-1.5 flex h-[16%] w-[16%] items-center justify-center border border-slate-500 bg-slate-950 text-slate-300">
                    <Icon className="h-[58%] w-[58%]" strokeWidth={1.6} />
                  </span>
                  {t.isNew && <span aria-hidden className="absolute -right-2 top-3 rotate-12 border border-[#5eeae1] bg-[#0f5450] px-1.5 font-display text-[9px] uppercase tracking-wider text-bone">nuevo</span>}
                </span>
              </Link>
            )
          })}
        </div>

        {/* ficha de la carta de delante */}
        <div className="pointer-events-none absolute inset-x-0 top-[72%] flex flex-col items-center">
          <AnimatePresence mode="wait">
            <motion.div key={tool.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }} className="text-center">
              <p className="font-display text-[11px] uppercase tracking-[0.3em] text-slate-500">
                {String(active + 1).padStart(2, "0")} / {N}
              </p>
              <h2 className="mt-1 font-display text-xl uppercase tracking-[0.2em] text-[#9ef3ed] md:text-2xl">{tool.name}</h2>
              <p className="mx-auto mt-1 max-w-md text-sm italic text-slate-300">{tool.description}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* controles */}
      <footer className="relative z-20 flex items-center justify-between gap-4">
        <p className="hidden items-center gap-3 text-xs text-slate-500 md:flex">
          <span className="inline-flex items-center gap-1.5"><span className="g-key">←</span><span className="g-key">→</span> Girar</span>
          <span className="inline-flex items-center gap-1.5"><span className="g-key">Enter</span> Abrir</span>
          <span className="inline-flex items-center gap-1.5"><span className="g-key">Ctrl K</span> Buscar</span>
        </p>
        <div className="mx-auto flex items-center gap-3 opacity-25 transition-opacity duration-300 focus-within:opacity-100 hover:opacity-100 md:mx-0">
          <button onClick={() => goTo(active - 1)} aria-label="Anterior" className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-500 bg-slate-950 text-slate-300 transition-colors hover:border-[#36e2d8] hover:text-[#9ef3ed]">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <Link
            href={tool.href}
            className="group flex items-center gap-2 rounded-full border-2 border-[#36e2d8] bg-gradient-to-b from-[#1fa89f] to-[#0f5450] px-8 py-2.5 font-display text-sm uppercase tracking-[0.25em] text-bone shadow-[inset_0_0_0_3px_#08201f,0_0_24px_-6px_rgba(54,226,216,0.6)] transition-colors hover:from-[#36e2d8] hover:to-[#167a74]"
          >
            Abrir
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
          <button onClick={() => goTo(active + 1)} aria-label="Siguiente" className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-500 bg-slate-950 text-slate-300 transition-colors hover:border-[#36e2d8] hover:text-[#9ef3ed]">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <Link href="/tools" className="hidden font-display text-xs uppercase tracking-[0.2em] text-slate-400 transition-colors hover:text-[#9ef3ed] md:block">
          Ver todas →
        </Link>
      </footer>
    </section>
  )
}
