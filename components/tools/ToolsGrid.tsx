"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Search, ImageIcon, FileText, Mic, Sparkles } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { CATALOG, CATEGORIES, searchCatalog, type Category } from "@/lib/constants/catalog"
import { CatalogCard, CHAPTER } from "@/components/tools/CatalogCard"
import Footer from "@/components/Footer"
import { cn } from "@/lib/utils"

const TABS = [
  { id: "all" as const, label: "Todo", icon: Sparkles },
  { id: "image" as const, label: "Imagen", icon: ImageIcon },
  { id: "pdf" as const, label: "PDF", icon: FileText },
  { id: "audio" as const, label: "Audio", icon: Mic },
]

/** Hub de herramientas: un grimorio con un capítulo por categoría y cada herramienta como carta. */
export function ToolsGrid({ only }: { only?: Category }) {
  const [q, setQ] = useState("")
  const [cat, setCat] = useState<Category | "all">(only ?? "all")
  const list = useMemo(() => searchCatalog(q).filter((t) => cat === "all" || t.category === cat), [q, cat])
  const chapters = CATEGORIES.map((c) => ({ ...c, tools: list.filter((t) => t.category === c.id) })).filter((c) => c.tools.length)

  // Q / E cambian de pestaña, como en un menú de juego
  useEffect(() => {
    if (only) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || e.metaKey || e.ctrlKey) return
      const k = e.key.toLowerCase()
      if (k !== "q" && k !== "e") return
      setCat((c) => {
        const i = TABS.findIndex((t) => t.id === c)
        return TABS[(i + (k === "e" ? 1 : TABS.length - 1)) % TABS.length].id
      })
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [only])

  return (
    <div className="relative min-h-screen px-4 py-10 pl-20 sm:px-6 sm:pl-24 md:px-10 md:pl-32 md:py-14">
      <div className="relative z-10 mx-auto max-w-7xl">
        {/* contador estilo "Quartz 15" */}
        <div className="mb-10 flex items-start justify-between gap-6">
          <div>
            <p className="font-display text-sm uppercase tracking-[0.3em] text-slate-400">Herramientas</p>
            <p className="flex items-center gap-3 font-display text-4xl text-bone">
              <span aria-hidden className="inline-block h-5 w-5 rotate-45 border border-[#5eeae1] bg-gradient-to-br from-[#36e2d8] to-[#08201f] shadow-[0_0_14px_rgba(54,226,216,0.7)]" />
              {CATALOG.length}
            </p>
          </div>
          <label className="group relative w-full max-w-sm">
            <span className="sr-only">Buscar herramienta</span>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 group-focus-within:text-blood" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar herramienta…"
              className="w-full border border-slate-600 bg-slate-950/80 py-2.5 pl-9 pr-16 text-base italic text-bone shadow-[inset_0_0_0_2px_#0a0a0a] outline-none transition-colors placeholder:text-slate-600 focus:border-[#36e2d8]"
            />
            <span className="g-key absolute right-2 top-1/2 hidden -translate-y-1/2 sm:inline-flex">Ctrl K</span>
          </label>
        </div>

        <header className="mb-10 text-center">
          <p aria-hidden className="font-display text-xs text-blood">◆</p>
          <h1 className="mt-1 font-display text-4xl font-semibold uppercase tracking-[0.25em] text-bone md:text-6xl">
            {only === "pdf" ? "Herramientas PDF" : "Herramientas"}
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-base italic text-slate-400">
            Herramientas de imagen, PDF y audio que funcionan en tu navegador. Tus archivos no salen de tu equipo.
          </p>
        </header>

        {/* pestañas Q · iconos · E */}
        {!only && (
          <div role="tablist" aria-label="Categoría" className="mx-auto mb-14 flex w-fit items-center gap-2 border-y border-slate-700 px-3 py-2">
            <span className="g-key" aria-hidden>Q</span>
            {TABS.map((t) => {
              const active = cat === t.id
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCat(t.id)}
                  className={cn("relative flex flex-col items-center px-4 pb-1 pt-1.5 transition-colors", active ? "text-[#5eeae1]" : "text-slate-500 hover:text-bone")}
                >
                  <t.icon className="h-5 w-5" strokeWidth={1.5} />
                  <span className="mt-1 text-[11px] uppercase tracking-[0.15em]">{t.label}</span>
                  {active && <motion.span layoutId="tab-line" className="absolute -bottom-2 left-2 right-2 h-0.5 bg-blood shadow-[0_0_10px_#36e2d8]" />}
                </button>
              )
            })}
            <span className="g-key" aria-hidden>E</span>
          </div>
        )}

        <AnimatePresence mode="popLayout">
          {chapters.map((c) => (
            <motion.section key={c.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-labelledby={`ch-${c.id}`} className="mb-16">
              <div className="g-rule mb-10">
                <h2 id={`ch-${c.id}`} className="flex items-center gap-3 whitespace-nowrap font-display text-sm uppercase tracking-[0.3em] text-slate-300">
                  <span aria-hidden className="h-1.5 w-1.5 rotate-45 bg-blood" />
                  {c.label}
                  <span className="text-slate-500">({c.tools.length})</span>
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-x-6 gap-y-12 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {c.tools.map((t, i) => (
                  <CatalogCard key={t.id} tool={t} index={i} />
                ))}
              </div>
            </motion.section>
          ))}
        </AnimatePresence>

        {list.length === 0 && (
          <div className="g-frame mx-auto max-w-md p-8 text-center">
            <p className="font-display uppercase tracking-[0.15em] text-bone">Sin resultados</p>
            <p className="mt-2 italic text-slate-500">Nada coincide con “{q}”. Prueba con otra palabra.</p>
          </div>
        )}

        <Footer />
      </div>
    </div>
  )
}
