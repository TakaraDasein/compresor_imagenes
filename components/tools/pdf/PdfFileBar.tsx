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
      className="g-frame relative mb-6 flex items-center gap-4 overflow-hidden p-4"
    >
      <motion.div className="absolute inset-y-0 left-0 bg-[#36e2d8]/10" animate={{ width: `${pct}%` }} />
      <div className="relative flex h-11 w-11 items-center justify-center border border-[#36e2d8]/40 bg-slate-950 text-[#36e2d8]">
        <FileText className="h-5 w-5" />
      </div>
      <div className="relative min-w-0 flex-1">
        <p className="truncate text-sm text-bone">{file.name}</p>
        <p className="text-xs text-slate-500">
          {formatBytes(file.size)} · {pages || "…"} páginas{loaded < pages && ` · renderizando ${loaded}/${pages}`}
        </p>
      </div>
      <button onClick={onClear} aria-label="Quitar archivo" className="relative rounded-full p-2 text-slate-500 hover:bg-slate-800 hover:text-red-400">
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  )
}
