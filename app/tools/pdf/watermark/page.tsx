"use client"

import { motion } from "framer-motion"
import { Stamp, Download, Hash } from "lucide-react"
import { useState } from "react"
import { ToolShell, Dropzone, PrimaryButton, ResultCard, ErrorNote, Panel, Range, Segmented, Toggle } from "@/components/tools/shared/ToolShell"
import { PdfFileBar } from "@/components/tools/pdf/PdfFileBar"
import { usePdfFile } from "@/components/tools/pdf/usePdfFile"
import { stampPDF, type StampOptions } from "@/lib/pdf/pages"
import { baseName, downloadBlob, formatBytes } from "@/lib/download"

type Pos = NonNullable<StampOptions["pageNumbers"]>["position"]

export default function WatermarkPage() {
  const pdf = usePdfFile()
  const [useWm, setUseWm] = useState(true)
  const [text, setText] = useState("CONFIDENCIAL")
  const [size, setSize] = useState(60)
  const [opacity, setOpacity] = useState(0.2)
  const [rotation, setRotation] = useState(45)
  const [color, setColor] = useState("#e11d48")
  const [useNum, setUseNum] = useState(true)
  const [pos, setPos] = useState<Pos>("bottom-center")
  const [format, setFormat] = useState("{n} / {total}")
  const [startAt, setStartAt] = useState(1)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Blob | null>(null)

  const run = async () => {
    if (!pdf.data) return
    setBusy(true)
    const blob = await stampPDF(pdf.data, {
      watermark: useWm ? { text, size, opacity, color, rotation } : undefined,
      pageNumbers: useNum ? { position: pos, format, size: 10, startAt } : undefined,
    })
    setResult(blob)
    setBusy(false)
  }

  const preview = pdf.thumbs[0]
  const label = format.replace("{n}", String(startAt)).replace("{total}", String(pdf.total + startAt - 1))

  return (
    <ToolShell
      title="Marca de agua"
      accent="y numeración"
      subtitle="Sella todas las páginas con un texto (borrador, confidencial, tu marca) y añade números de página con vista previa en vivo."
      back={{ href: "/tools/pdf", label: "PDF Tools" }}
      icon={<Stamp className="h-7 w-7" />}
    >
      {!pdf.file ? (
        <Dropzone accept="application/pdf,.pdf" onFiles={([f]) => pdf.load(f)} />
      ) : (
        <>
          <PdfFileBar file={pdf.file} pages={pdf.total} loaded={pdf.thumbs.length} onClear={() => { pdf.clear(); setResult(null) }} />
          <ErrorNote message={pdf.error} />
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            {/* Vista previa en vivo */}
            <div className="flex items-start justify-center rounded-2xl border border-slate-700/60 bg-slate-950/50 p-6">
              {preview ? (
                <div className="relative w-full max-w-md overflow-hidden rounded-lg bg-white shadow-2xl shadow-black/50" style={{ aspectRatio: `${preview.width}/${preview.height}`, containerType: "inline-size" }}>
                  <img src={preview.url} alt="Vista previa" className="absolute inset-0 h-full w-full object-contain" />
                  {useWm && text && (
                    <motion.div
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                      animate={{ opacity }}
                    >
                      <span
                        className="whitespace-nowrap font-sans font-bold"
                        style={{ color, fontSize: `${(size / preview.width) * 100}cqw`, transform: `rotate(${-rotation}deg)` }}
                      >
                        {text}
                      </span>
                    </motion.div>
                  )}
                  {useNum && (
                    <span
                      className="absolute font-sans text-slate-600"
                      style={{
                        fontSize: `${(10 / preview.width) * 100}cqw`,
                        bottom: pos === "top-right" ? undefined : "3%",
                        top: pos === "top-right" ? "3%" : undefined,
                        left: pos === "bottom-left" ? "5%" : pos === "bottom-center" ? "50%" : undefined,
                        right: pos === "bottom-right" || pos === "top-right" ? "5%" : undefined,
                        transform: pos === "bottom-center" ? "translateX(-50%)" : undefined,
                      }}
                    >
                      {label}
                    </span>
                  )}
                </div>
              ) : (
                <div className="aspect-[3/4] w-full max-w-md animate-pulse rounded-lg bg-slate-800" />
              )}
            </div>

            <div className="space-y-4">
              <Panel title="Marca de agua">
                <Toggle checked={useWm} onChange={(v) => { setUseWm(v); setResult(null) }} label="Activar" />
                {useWm && (
                  <div className="mt-4 space-y-4">
                    <input
                      value={text}
                      onChange={(e) => { setText(e.target.value); setResult(null) }}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-[#36e2d8]"
                    />
                    <div className="flex flex-wrap gap-2">
                      {["BORRADOR", "CONFIDENCIAL", "COPIA", "NO VÁLIDO"].map((t) => (
                        <button key={t} onClick={() => setText(t)} className="rounded-full border border-slate-700 px-2.5 py-1 font-mono text-[10px] text-slate-400 hover:border-[#36e2d8] hover:text-[#36e2d8]">
                          {t}
                        </button>
                      ))}
                    </div>
                    <Range label="Tamaño" value={size} min={12} max={140} onChange={(v) => { setSize(v); setResult(null) }} format={(v) => `${v}pt`} />
                    <Range label="Opacidad" value={opacity} min={0.05} max={1} step={0.05} onChange={(v) => { setOpacity(v); setResult(null) }} format={(v) => `${Math.round(v * 100)}%`} />
                    <Range label="Ángulo" value={rotation} min={-90} max={90} step={5} onChange={(v) => { setRotation(v); setResult(null) }} format={(v) => `${v}°`} />
                    <label className="flex items-center justify-between font-mono text-xs text-slate-400">
                      Color
                      <input type="color" value={color} onChange={(e) => { setColor(e.target.value); setResult(null) }} className="h-8 w-14 cursor-pointer rounded border border-slate-700 bg-transparent" />
                    </label>
                  </div>
                )}
              </Panel>
              <Panel title="Numeración">
                <Toggle checked={useNum} onChange={(v) => { setUseNum(v); setResult(null) }} label="Numerar páginas" />
                {useNum && (
                  <div className="mt-4 space-y-4">
                    <Segmented<Pos>
                      value={pos}
                      onChange={(v) => { setPos(v); setResult(null) }}
                      options={[
                        { value: "bottom-left", label: "↙" },
                        { value: "bottom-center", label: "↓" },
                        { value: "bottom-right", label: "↘" },
                        { value: "top-right", label: "↗" },
                      ]}
                    />
                    <div className="flex gap-2">
                      {["{n}", "{n} / {total}", "Página {n}", "- {n} -"].map((f) => (
                        <button key={f} onClick={() => setFormat(f)} className={`rounded-full border px-2.5 py-1 font-mono text-[10px] ${format === f ? "border-[#36e2d8] text-[#36e2d8]" : "border-slate-700 text-slate-400"}`}>
                          {f.replace("{n}", "1").replace("{total}", "9")}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center justify-between font-mono text-xs text-slate-400">
                      Empezar en
                      <input type="number" min={0} value={startAt} onChange={(e) => setStartAt(Number(e.target.value))} className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-white" />
                    </label>
                  </div>
                )}
              </Panel>
              <PrimaryButton className="w-full" icon={<Hash className="h-4 w-4" />} onClick={run} loading={busy} disabled={!useWm && !useNum}>
                Aplicar a {pdf.total} páginas
              </PrimaryButton>
            </div>
          </div>
          <ResultCard show={!!result} title="¡Listo!" detail={result ? formatBytes(result.size) : ""}>
            <PrimaryButton icon={<Download className="h-4 w-4" />} onClick={() => result && downloadBlob(result, `${baseName(pdf.file!.name)}_sellado.pdf`)}>
              Descargar
            </PrimaryButton>
          </ResultCard>
        </>
      )}
    </ToolShell>
  )
}
