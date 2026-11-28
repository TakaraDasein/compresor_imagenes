"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import type { CatalogTool, Category } from "@/lib/constants/catalog"
import { ToolArt } from "@/components/tools/ToolArt"

/** Código corto de cada categoría, usado en la cabecera de las tarjetas. */
export const CHAPTER: Record<Category, { code: string }> = {
  image: { code: "IMG" },
  pdf: { code: "PDF" },
  audio: { code: "AUD" },
}

/** Herramienta como carta de tarot: se levanta y muestra escuadras al seleccionarla. */
export function CatalogCard({ tool, index }: { tool: CatalogTool; index: number }) {
  const Icon = tool.icon
  const perks = tool.keywords.slice(0, 2)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 30, rotateY: -50 }}
      animate={{ opacity: 1, y: 0, rotateY: 0 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
      transition={{ delay: index * 0.06, type: "spring", stiffness: 160, damping: 18 }}
      style={{ perspective: 1000 }}
    >
      <Link href={tool.href} className="group block outline-none">
        <motion.article whileHover={{ y: -10 }} whileTap={{ scale: 0.97 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="relative flex flex-col items-center">
          {/* chevron de selección */}
          <span aria-hidden className="absolute -top-5 text-xs text-blood opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            ▼
          </span>

          <h3 className="mb-3 min-h-[2.5em] text-center font-display text-sm font-semibold uppercase leading-tight tracking-[0.14em] text-slate-400 transition-colors group-hover:text-bone group-focus-visible:text-bone">
            {tool.name}
          </h3>

          {/* carta */}
          <div className="relative w-full p-2">
            <span aria-hidden className="g-corners pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" style={{ ["--c" as string]: "#ececec", ["--s" as string]: "16px" }} />
            <div className="g-frame relative aspect-[3/4] overflow-hidden grayscale-[0.4] transition-[filter,border-color] duration-300 group-hover:border-slate-300 group-hover:grayscale-0">
              {/* trama grabada */}
              <div
                aria-hidden
                className="absolute inset-0 opacity-[0.07]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(45deg, #5c5c5c 0 1px, transparent 1px 9px), repeating-linear-gradient(-45deg, #5c5c5c 0 1px, transparent 1px 9px)",
                }}
              />
              <div aria-hidden className="g-ink absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 opacity-50 transition-opacity duration-500 group-hover:opacity-100" />
              {/* ilustración de la herramienta */}
              <ToolArt id={tool.id} className="absolute inset-x-[8%] bottom-[6%] top-[9%] m-auto h-[85%] w-[84%] drop-shadow-[0_6px_14px_rgba(0,0,0,0.9)] transition-transform duration-500 group-hover:scale-[1.04]" />
              {/* sello con el icono */}
              <div className="absolute bottom-2 left-2 flex h-7 w-7 items-center justify-center border border-slate-500 bg-slate-950 text-slate-300 transition-colors group-hover:border-[#5eeae1] group-hover:text-[#9ef3ed]">
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
              </div>
              {/* numeral de la carta */}
              <span className="absolute left-0 right-0 top-2 text-center font-display text-[10px] tracking-[0.3em] text-slate-500">
                {CHAPTER[tool.category].code} · {String(index + 1).padStart(2, "0")}
              </span>
              {tool.isNew && (
                <span className="absolute bottom-2 right-2 rotate-[-8deg] border border-[#5eeae1] bg-[#0f5450] px-1.5 py-px font-display text-[9px] font-bold uppercase tracking-[0.2em] text-bone">
                  Nuevo
                </span>
              )}
            </div>
          </div>

          <p className="mt-3 min-h-[3.2em] text-center text-sm italic leading-snug text-slate-400 transition-colors group-hover:text-slate-200">
            {tool.description}
          </p>

          {/* caja de atributos */}
          <div className="relative mt-3 flex w-full justify-center gap-4 border border-slate-600 bg-slate-950/80 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] shadow-[inset_0_0_0_2px_#0a0a0a] transition-colors group-hover:border-slate-300">
            <span aria-hidden className="absolute -left-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border border-slate-500 bg-slate-950" />
            <span aria-hidden className="absolute -right-1.5 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border border-slate-500 bg-slate-950" />
            {perks.map((p) => (
              <span key={p} className="truncate text-slate-300">
                <span className="text-blood">+</span>
                {p}
              </span>
            ))}
          </div>
        </motion.article>
      </Link>
    </motion.div>
  )
}
