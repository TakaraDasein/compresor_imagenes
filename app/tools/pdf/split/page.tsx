"use client"

import { motion } from "framer-motion"
import { Scissors, Download, Package } from "lucide-react"
import { useMemo, useState } from "react"
import { ToolShell, Dropzone, PrimaryButton, ResultCard, ErrorNote, Panel, Segmented } from "@/components/tools/shared/ToolShell"
import { PdfFileBar } from "@/components/tools/pdf/PdfFileBar"
import { usePdfFile } from "@/components/tools/pdf/usePdfFile"
import { parseRanges, splitPDF } from "@/lib/pdf/pages"
import { baseName, downloadBlob, formatBytes } from "@/lib/download"
import { cn } from "@/lib/utils"

type Mode = "select" | "ranges" | "every"

const PALETTE = ["#36e2d8", "#a78bfa", "#f472b6", "#fbbf24", "#34d399", "#60a5fa", "#fb7185", "#c084fc"]

export default function SplitPage() {
  const pdf = usePdfFile()
  const [mode, setMode] = useState<Mode>("select")
  const [ranges, setRanges] = useState("1-2, 3-fin")
  const [every, setEvery] = useState(1)
  const [picked, setPicked] = useState<Set<number>>(new Set())
  const [results, setResults] = useState<{ blob: Blob; name: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const groups = useMemo(() => {
    const n = pdf.total
    if (!n) return { groups: [] as number[][], error: null as string | null }
    try {
      if (mode === "select") return { groups: picked.size ? [[...picked].sort((a, b) => a - b)] : [], error: null }
      if (mode === "every") {
        const g: number[][] = []
        for (let i = 0; i < n; i += every) g.push(Array.from({ length: Math.min(every, n - i) }, (_, k) => i + k))
        return { groups: g, error: null }
      }
      return { groups: parseRanges(ranges, n), error: null }
    } catch (e) {
      return { groups: [], error: (e as Error).message }
    }
  }, [mode, ranges, every, picked, pdf.total])

  const colorOf = (page: number) => {
    const gi = groups.groups.findIndex((g) => g.includes(page))
    return gi < 0 ? null : PALETTE[gi % PALETTE.length]
  }

  const run = async () => {
    if (!pdf.data || !groups.groups.length) return
    setBusy(true)
    setErr(null)
    try {
      const blobs = await splitPDF(pdf.data, groups.groups)
      const base = baseName(pdf.file!.name)
      setResults(
        blobs.map((blob, i) => {
          const g = groups.groups[i]
          const label = g.length === 1 ? `p${g[0] + 1}` : `p${g[0] + 1}-${g[g.length - 1] + 1}`
          return { blob, name: `${base}_${label}.pdf` }
        }),
      )
    } catch (e) {
      setErr((e as Error).message)
    }
    setBusy(false)
  }

  const zipAll = async () => {
    const JSZip = (await import("jszip")).default
    const zip = new JSZip()
    results.forEach((r) => zip.file(r.name, r.blob))
    downloadBlob(await zip.generateAsync({ type: "blob" }), `${baseName(pdf.file!.name)}_dividido.zip`)
  }

  return (
    <ToolShell
      title="Dividir"
      accent="PDF"
      subtitle="Extrae páginas seleccionándolas visualmente, por rangos o cada N páginas. Descarga uno a uno o todo en un ZIP."
      back={{ href: "/tools/pdf", label: "PDF Tools" }}
      icon={<Scissors className="h-7 w-7" />}
    >
      {!pdf.file ? (
        <Dropzone accept="application/pdf,.pdf" onFiles={([f]) => pdf.load(f)} label="Suelta el PDF que quieres dividir" />
      ) : (
        <>
          <PdfFileBar file={pdf.file} pages={pdf.total} loaded={pdf.thumbs.length} onClear={() => { pdf.clear(); setResults([]); setPicked(new Set()) }} />
          <ErrorNote message={pdf.error} />
          <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
            <Panel title="Modo" className="h-fit lg:sticky lg:top-4">
              <Segmented<Mode>
                value={mode}
                onChange={(m) => { setMode(m); setResults([]) }}
                options={[
                  { value: "select", label: "Elegir" },
                  { value: "ranges", label: "Rangos" },
                  { value: "every", label: "Cada N" },
                ]}
              />
              <div className="mt-5 space-y-3 font-mono text-xs text-slate-400">
                {mode === "select" && <p>Haz clic en las miniaturas para elegir qué páginas extraer en un nuevo PDF.</p>}
                {mode === "ranges" && (
                  <>
                    <p>Separa los rangos con comas. Usa “fin” para la última página.</p>
                    <input
                      value={ranges}
                      onChange={(e) => { setRanges(e.target.value); setResults([]) }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-[#36e2d8]"
                      placeholder="1-3, 5, 8-fin"
                    />
                  </>
                )}
                {mode === "every" && (
                  <label className="flex items-center gap-3">
                    Un archivo cada
                    <input
                      type="number"
                      min={1}
                      max={pdf.total || 1}
                      value={every}
                      onChange={(e) => { setEvery(Math.max(1, Number(e.target.value))); setResults([]) }}
                      className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                    />
                    páginas
                  </label>
                )}
                {groups.error ? (
                  <p className="text-rose-300">{groups.error}</p>
                ) : (
                  <p className="text-[#36e2d8]">→ {groups.groups.length} archivo(s)</p>
                )}
              </div>
              <PrimaryButton className="mt-5 w-full" icon={<Scissors className="h-4 w-4" />} onClick={run} loading={busy} disabled={!groups.groups.length}>
                Dividir
              </PrimaryButton>
              <ErrorNote message={err} />
            </Panel>

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
              {pdf.thumbs.map((t) => {
                const color = colorOf(t.index)
                return (
                  <motion.button
                    key={t.index}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -4 }}
                    onClick={() => {
                      if (mode !== "select") return
                      setResults([])
                      setPicked((s) => {
                        const n = new Set(s)
                        n.has(t.index) ? n.delete(t.index) : n.add(t.index)
                        return n
                      })
                    }}
                    className={cn("group relative text-left", mode !== "select" && "cursor-default")}
                  >
                    <div
                      className="relative overflow-hidden rounded-lg border-2 bg-white transition-all"
                      style={{ borderColor: color ?? "#334155", boxShadow: color ? `0 0 0 3px ${color}33` : undefined }}
                    >
                      <img src={t.url} alt={`Página ${t.index + 1}`} className={cn("w-full transition-opacity", !color && "opacity-60")} />
                      {color && <div className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: color }} />}
                    </div>
                    <span className="mt-1 block text-center font-mono text-[11px] text-slate-500">{t.index + 1}</span>
                  </motion.button>
                )
              })}
            </div>
          </div>

          <ResultCard show={results.length > 0} title={`${results.length} PDF listos`} detail={formatBytes(results.reduce((a, r) => a + r.blob.size, 0))}>
            {results.length > 1 && (
              <PrimaryButton icon={<Package className="h-4 w-4" />} onClick={zipAll}>
                Descargar ZIP
              </PrimaryButton>
            )}
            {results.slice(0, 6).map((r) => (
              <PrimaryButton key={r.name} variant="ghost" icon={<Download className="h-4 w-4" />} onClick={() => downloadBlob(r.blob, r.name)}>
                {r.name.split("_").pop()}
              </PrimaryButton>
            ))}
          </ResultCard>
        </>
      )}
    </ToolShell>
  )
}
