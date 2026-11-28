"use client"

import { motion } from "framer-motion"
import { FileText, X } from "lucide-react"
import { formatBytes } from "@/lib/download"

export function PdfFileBar({ file, pages, loaded, onClear }: { file: File; pages: number; loaded: number; onClear: () => void }) {
  const pct = pages ? (loaded / pages) * 100 : 0
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative mb-6 flex items-center gap-4 overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900/60 p-4"
    >
      <motion.div className="absolute inset-y-0 left-0 bg-[#36e2d8]/10" animate={{ width: `${pct}%` }} />
      <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#36e2d8]/15 text-[#36e2d8]">
        <FileText className="h-5 w-5" />
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="truncate font-mono text-sm text-white">{file.name}</p>
        <p className="font-mono text-xs text-slate-500">
          {formatBytes(file.size)} · {pages || "…"} páginas{loaded < pages && ` · renderizando ${loaded}/${pages}`}
        </p>
      </div>
      <button onClick={onClear} aria-label="Quitar archivo" className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white">
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  )
}
