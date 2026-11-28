"use client"

import { motion } from "framer-motion"
import { ArrowLeft, Upload, Download, Image, Loader2, FileText, Check, X } from "lucide-react"
import Link from "next/link"
import { useState, useCallback } from "react"
import { pdfToImages, downloadImagesAsZip, downloadImage } from "@/lib/pdf/convert-from"

type ProcessingState = "idle" | "processing" | "completed" | "error"

interface PDFFile {
  id: string
  file: File
  state: ProcessingState
  images: Blob[]
  error?: string
}

export default function ConvertFromPDFPage() {
  const [pdfFiles, setPdfFiles] = useState<PDFFile[]>([])
  const [format, setFormat] = useState<"png" | "jpeg">("png")
  const [quality, setQuality] = useState(92)
  const [isDragging, setIsDragging] = useState(false)

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const files = Array.from(e.dataTransfer.files).filter(file => 
      file.type === "application/pdf"
    )
    
    if (files.length > 0) {
      addPDFFiles(files)
    }
  }, [])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(file =>
      file.type === "application/pdf"
    )
    
    if (files.length > 0) {
      addPDFFiles(files)
    }
  }, [])

  const addPDFFiles = (files: File[]) => {
    const newPDFs: PDFFile[] = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      state: "idle" as ProcessingState,
      images: [],
    }))
    
    setPdfFiles(prev => [...prev, ...newPDFs])
  }

  const convertPDF = async (pdfFile: PDFFile) => {
    setPdfFiles(prev => prev.map(p => 
      p.id === pdfFile.id ? { ...p, state: "processing" as ProcessingState } : p
    ))

    try {
      const result = await pdfToImages(pdfFile.file, format, quality / 100)
      
      setPdfFiles(prev => prev.map(p =>
        p.id === pdfFile.id
          ? { ...p, state: "completed" as ProcessingState, images: result.images }
          : p
      ))
    } catch (error) {
      setPdfFiles(prev => prev.map(p =>
        p.id === pdfFile.id
          ? { ...p, state: "error" as ProcessingState, error: error instanceof Error ? error.message : "Error desconocido" }
          : p
      ))
    }
  }

  const convertAll = async () => {
    const pendingPDFs = pdfFiles.filter(p => p.state === "idle" || p.state === "error")
    for (const pdf of pendingPDFs) {
      await convertPDF(pdf)
    }
  }

  const handleDownloadAll = async (pdfFile: PDFFile) => {
    if (pdfFile.images.length === 0) return
    
    const baseName = pdfFile.file.name.replace(/\.pdf$/i, "")
    await downloadImagesAsZip(pdfFile.images, baseName, format)
  }

  const handleDownloadSingle = (blob: Blob, pdfFile: PDFFile, index: number) => {
    const baseName = pdfFile.file.name.replace(/\.pdf$/i, "")
    const filename = `${baseName}_page_${index + 1}.${format}`
    downloadImage(blob, filename)
  }

  const removePDF = (id: string) => {
    setPdfFiles(prev => prev.filter(p => p.id !== id))
  }

  const totalPDFs = pdfFiles.length
  const completedPDFs = pdfFiles.filter(p => p.state === "completed").length
  const totalImages = pdfFiles.reduce((sum, p) => sum + p.images.length, 0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4 md:p-6 lg:p-12">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <Link href="/tools/pdf" className="inline-flex items-center gap-2 text-slate-500 hover:text-[#36e2d8] transition-colors duration-300 mb-6 font-mono text-sm">
            <ArrowLeft className="w-4 h-4" />
            Volver a PDF Tools
          </Link>
          
          <h1 className="text-4xl md:text-5xl font-thin font-mono text-white mb-4">
            PDF a <span className="text-[#36e2d8]">Imágenes</span>
          </h1>
          <p className="text-slate-400 font-mono text-sm md:text-base">
            Convierte cada página de tu PDF a imágenes PNG o JPEG
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          {/* Upload Area */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
            className="lg:col-span-2"
          >
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-xl p-12 transition-all duration-300 ${
                isDragging
                  ? "border-[#36e2d8] bg-[#36e2d8]/10"
                  : "border-slate-700/50 bg-slate-800/30"
              }`}
            >
              <input
                type="file"
                accept=".pdf"
                multiple
                onChange={handleFileInput}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              
              <div className="text-center pointer-events-none">
                <Upload className={`w-12 h-12 mx-auto mb-4 transition-colors ${isDragging ? "text-[#36e2d8]" : "text-slate-500"}`} />
                <h3 className="text-lg font-mono text-slate-200 mb-2">
                  Arrastra PDFs aquí
                </h3>
                <p className="text-sm font-mono text-slate-400">
                  o haz clic para seleccionar archivos
                </p>
              </div>
            </div>
          </motion.div>

          {/* Options Panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="bg-slate-800/50 border border-slate-700/30 rounded-xl p-6 backdrop-blur-sm h-fit"
          >
            <h3 className="text-lg font-mono text-slate-200 mb-4 flex items-center gap-2">
              <Image className="w-5 h-5 text-[#36e2d8]" />
              Opciones
            </h3>

            {/* Format */}
            <div className="mb-4">
              <label className="block text-sm font-mono text-slate-400 mb-2">Formato</label>
              <div className="grid grid-cols-2 gap-2">
                {(["png", "jpeg"] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`px-4 py-2 rounded-lg font-mono text-sm transition-all ${
                      format === f
                        ? "bg-[#36e2d8] text-slate-900"
                        : "bg-slate-700/30 text-slate-300 hover:bg-slate-700/50"
                    }`}
                  >
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality (only for JPEG) */}
            {format === "jpeg" && (
              <div className="mb-4">
                <label className="block text-sm font-mono text-slate-400 mb-2">
                  Calidad: {quality}%
                </label>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={quality}
                  onChange={(e) => setQuality(parseInt(e.target.value))}
                  className="w-full accent-[#36e2d8]"
                />
              </div>
            )}

            {/* Stats */}
            <div className="mt-6 pt-6 border-t border-slate-700/50 space-y-2">
              <div className="flex justify-between font-mono text-sm">
                <span className="text-slate-400">PDFs:</span>
                <span className="text-slate-200">{totalPDFs}</span>
              </div>
              <div className="flex justify-between font-mono text-sm">
                <span className="text-slate-400">Completados:</span>
                <span className="text-[#36e2d8]">{completedPDFs}</span>
              </div>
              <div className="flex justify-between font-mono text-sm">
                <span className="text-slate-400">Total imágenes:</span>
                <span className="text-[#36e2d8]">{totalImages}</span>
              </div>
            </div>

            {/* Convert All Button */}
            {pdfFiles.length > 0 && (
              <button
                onClick={convertAll}
                disabled={pdfFiles.every(p => p.state === "processing" || p.state === "completed")}
                className="w-full mt-6 px-4 py-3 bg-[#36e2d8] text-slate-900 rounded-lg font-mono font-semibold hover:bg-[#36e2d8]/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Convertir Todo
              </button>
            )}
          </motion.div>
        </div>

        {/* PDF Files List */}
        {pdfFiles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="space-y-4"
          >
            {pdfFiles.map((pdfFile, index) => (
              <div
                key={pdfFile.id}
                className="bg-slate-800/50 border border-slate-700/30 rounded-xl p-6 backdrop-blur-sm"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#36e2d8]/20 to-transparent flex items-center justify-center border border-[#36e2d8]/30 flex-shrink-0">
                      <FileText className="w-5 h-5 text-[#36e2d8]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-slate-200 font-mono text-sm font-semibold truncate">
                        {pdfFile.file.name}
                      </h4>
                      <p className="text-slate-400 font-mono text-xs">
                        {(pdfFile.file.size / 1024 / 1024).toFixed(2)} MB
                        {pdfFile.images.length > 0 && ` • ${pdfFile.images.length} páginas`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {pdfFile.state === "idle" && (
                      <button
                        onClick={() => convertPDF(pdfFile)}
                        className="px-3 py-1.5 bg-[#36e2d8] text-slate-900 rounded-lg font-mono text-xs font-semibold hover:bg-[#36e2d8]/90 transition-all"
                      >
                        Convertir
                      </button>
                    )}
                    
                    {pdfFile.state === "processing" && (
                      <div className="flex items-center gap-2 text-[#36e2d8] font-mono text-xs">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Procesando...
                      </div>
                    )}
                    
                    {pdfFile.state === "completed" && (
                      <>
                        <div className="flex items-center gap-1 text-green-400 font-mono text-xs">
                          <Check className="w-4 h-4" />
                          Completado
                        </div>
                        <button
                          onClick={() => handleDownloadAll(pdfFile)}
                          className="px-3 py-1.5 bg-[#36e2d8] text-slate-900 rounded-lg font-mono text-xs font-semibold hover:bg-[#36e2d8]/90 transition-all flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          Descargar ZIP
                        </button>
                      </>
                    )}
                    
                    {pdfFile.state === "error" && (
                      <div className="flex items-center gap-1 text-red-400 font-mono text-xs">
                        <X className="w-4 h-4" />
                        Error
                      </div>
                    )}

                    <button
                      onClick={() => removePDF(pdfFile.id)}
                      className="p-1.5 text-slate-400 hover:text-red-400 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Image Previews */}
                {pdfFile.images.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 mt-4">
                    {pdfFile.images.map((blob, imgIndex) => (
                      <div
                        key={imgIndex}
                        className="group relative aspect-[3/4] bg-slate-700/30 rounded-lg overflow-hidden border border-slate-600/30"
                      >
                        <img
                          src={URL.createObjectURL(blob)}
                          alt={`Página ${imgIndex + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button
                            onClick={() => handleDownloadSingle(blob, pdfFile, imgIndex)}
                            className="p-2 bg-[#36e2d8] text-slate-900 rounded-lg hover:bg-[#36e2d8]/90 transition-all"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/70 rounded text-white font-mono text-xs">
                          {imgIndex + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  )
}
