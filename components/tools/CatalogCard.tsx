"use client"

import Link from "next/link"
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion"
import { ArrowUpRight } from "lucide-react"
import type { CatalogTool } from "@/lib/constants/catalog"

/** Tarjeta con inclinación 3D y foco de luz que sigue al cursor. */
export function CatalogCard({ tool, index }: { tool: CatalogTool; index: number }) {
  const mx = useMotionValue(0.5)
  const my = useMotionValue(0.5)
  const rx = useSpring(useTransform(my, [0, 1], [6, -6]), { stiffness: 200, damping: 20 })
  const ry = useSpring(useTransform(mx, [0, 1], [-6, 6]), { stiffness: 200, damping: 20 })
  const glow = useTransform([mx, my], ([x, y]: number[]) => `radial-gradient(360px circle at ${x * 100}% ${y * 100}%, rgba(54,226,216,0.18), transparent 60%)`)
  const Icon = tool.icon

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ delay: index * 0.04, type: "spring", stiffness: 220, damping: 24 }}
      style={{ perspective: 900 }}
    >
      <Link href={tool.href} className="block h-full outline-none focus-visible:ring-2 focus-visible:ring-[#36e2d8] rounded-2xl">
        <motion.div
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            mx.set((e.clientX - r.left) / r.width)
            my.set((e.clientY - r.top) / r.height)
          }}
          onPointerLeave={() => {
            mx.set(0.5)
            my.set(0.5)
          }}
          style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
          whileTap={{ scale: 0.98 }}
          className="group relative h-full overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900/60 p-6 backdrop-blur transition-colors hover:border-[#36e2d8]/50"
        >
          <motion.div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: glow }} />
          <div className="relative flex items-start justify-between" style={{ transform: "translateZ(30px)" }}>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#36e2d8]/30 bg-[#36e2d8]/10 text-[#36e2d8] transition-all duration-300 group-hover:scale-110 group-hover:rotate-[-6deg] group-hover:bg-[#36e2d8] group-hover:text-slate-950">
              <Icon className="h-6 w-6" strokeWidth={1.6} />
            </div>
            <div className="flex items-center gap-2">
              {tool.isNew && (
                <span className="rounded-full border border-[#36e2d8]/40 bg-[#36e2d8]/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#36e2d8]">
                  Nuevo
                </span>
              )}
              <ArrowUpRight className="h-4 w-4 text-slate-600 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#36e2d8]" />
            </div>
          </div>
          <h3 className="relative mt-5 font-mono text-lg text-white" style={{ transform: "translateZ(20px)" }}>
            {tool.name}
          </h3>
          <p className="relative mt-2 font-mono text-xs leading-relaxed text-slate-400">{tool.description}</p>
        </motion.div>
      </Link>
    </motion.div>
  )
}
