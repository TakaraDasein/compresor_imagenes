"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Search, ShieldCheck, WifiOff, Infinity as InfinityIcon, Command } from "lucide-react"
import { useMemo, useState } from "react"
import { CATALOG, CATEGORIES, searchCatalog, type Category } from "@/lib/constants/catalog"
import { CatalogCard } from "@/components/tools/CatalogCard"
import { cn } from "@/lib/utils"

export function ToolsGrid({ only }: { only?: Category }) {
  const [q, setQ] = useState("")
  const [cat, setCat] = useState<Category | "all">(only ?? "all")
  const list = useMemo(() => searchCatalog(q).filter((t) => cat === "all" || t.category === cat), [q, cat])

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 px-4 py-12 sm:px-6 md:px-10 md:py-20">
      <Aurora />
      <div className="relative mx-auto max-w-7xl">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 text-center">
          <h1 className="font-mono text-4xl font-thin text-slate-100 sm:text-5xl md:text-6xl">
            {only === "pdf" ? (
              <>PDF <span className="text-[#36e2d8]">Tools</span></>
            ) : (
              <>Taller <span className="text-[#36e2d8]">local</span></>
            )}
          </h1>
          <p className="mx-auto mt-4 max-w-xl font-mono text-sm text-slate-400">
            {CATALOG.length} herramientas para imagen, PDF y audio que se ejecutan en tu navegador. Tus archivos nunca salen de tu equipo.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 font-mono text-[11px] text-slate-400">
            {[
              { i: ShieldCheck, t: "Privado" },
              { i: WifiOff, t: "Funciona sin servidor" },
              { i: InfinityIcon, t: "Sin límites ni registro" },
            ].map(({ i: I, t }, k) => (
              <motion.span key={t} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + k * 0.08 }} className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/60 px-3 py-1">
                <I className="h-3.5 w-3.5 text-[#36e2d8]" /> {t}
              </motion.span>
            ))}
          </div>
        </motion.div>

        <div className="mx-auto mb-10 flex max-w-3xl flex-col items-center gap-4 sm:flex-row">
          <label className="group relative w-full flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 group-focus-within:text-[#36e2d8]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="¿Qué quieres hacer? (firmar, recortar, grabar…)"
              className="w-full rounded-2xl border border-slate-700 bg-slate-900/70 py-3 pl-11 pr-16 font-mono text-sm text-white outline-none backdrop-blur transition-colors placeholder:text-slate-600 focus:border-[#36e2d8]"
            />
            <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-md border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 sm:inline-flex">
              <Command className="h-3 w-3" />K
            </kbd>
          </label>
          {!only && (
            <div className="flex rounded-2xl border border-slate-700 bg-slate-900/70 p-1">
              {[{ id: "all" as const, label: "Todo" }, ...CATEGORIES].map((c) => (
                <button key={c.id} onClick={() => setCat(c.id)} className={cn("relative rounded-xl px-4 py-2 font-mono text-xs transition-colors", cat === c.id ? "text-slate-950" : "text-slate-400 hover:text-white")}>
                  {cat === c.id && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-xl bg-[#36e2d8]" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
                  <span className="relative">{c.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <motion.div layout className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((t, i) => (
              <CatalogCard key={t.id} tool={t} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
        {list.length === 0 && (
          <p className="mt-10 text-center font-mono text-sm text-slate-500">Nada coincide con “{q}”. Prueba con otra palabra.</p>
        )}
      </div>
    </div>
  )
}

function Aurora() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#36e2d8]/10 blur-3xl"
        animate={{ x: [0, 120, 0], y: [0, 60, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute -bottom-40 right-0 h-[460px] w-[460px] rounded-full bg-violet-500/10 blur-3xl"
        animate={{ x: [0, -100, 0], y: [0, -80, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  )
}
