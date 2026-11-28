"use client"

import { motion } from "framer-motion"
import { ArrowLeft, Upload, Download, FileText, GripVertical, X, Loader2, RotateCw } from "lucide-react"
import Link from "next/link"
import { useState, useCallback, useEffect } from "react"
import { mergePDFs, downloadMergedPDF, formatFileSize, generatePDFPreview, type MergeResult } from "@/lib/pdf/merge"

interface PDFFileItem {
  id: string
  file: File
  pageCount?: number
  preview?: string
  rotation: number
}

export default function MergePDFPage() {
  const [pdfFiles, setPdfFiles] = useState<PDFFileItem[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [isMerging, setIsMerging] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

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

  const addPDFFiles = async (files: File[]) => {
    const newPDFs: PDFFileItem[] = await Promise.all(
      files.map(async (file) => {
        try {
          // Obtener el número de páginas y preview
          const { PDFDocument } = await import('pdf-lib')
          const arrayBuffer = await file.arrayBuffer()
          const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
          const pageCount = pdf.getPageCount()
          const preview = await generatePDFPreview(file)
          
          return {
            id: Math.random().toString(36).substr(2, 9),
            file,
            pageCount,
            preview,
            rotation: 0,
          }
        } catch {
          return {
            id: Math.random().toString(36).substr(2, 9),
            file,
            pageCount: undefined,
            preview: undefined,
            rotation: 0,
          }
        }
      })
    )
    
    setPdfFiles(prev => [...prev, ...newPDFs])
  }

  // Cleanup URLs when component unmounts
  useEffect(() => {
    return () => {
      pdfFiles.forEach(pdf => {
        if (pdf.preview) {
          URL.revokeObjectURL(pdf.preview)
        }
      })
    }
  }, [pdfFiles])

  const removePDF = (id: string) => {
    const pdfToRemove = pdfFiles.find(p => p.id === id)
    if (pdfToRemove?.preview) {
      URL.revokeObjectURL(pdfToRemove.preview)
    }
    setPdfFiles(prev => prev.filter(p => p.id !== id))
  }

  const rotatePDF = (id: string) => {
    setPdfFiles(prev => prev.map(p => 
      p.id === id 
        ? { ...p, rotation: (p.rotation + 90) % 360 }
        : p
    ))
  }

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    
    if (draggedIndex === null || draggedIndex === index) return
    
    const newFiles = [...pdfFiles]
    const draggedFile = newFiles[draggedIndex]
    newFiles.splice(draggedIndex, 1)
    newFiles.splice(index, 0, draggedFile)
    
    setPdfFiles(newFiles)
    setDraggedIndex(index)
  }

  const handleDragEnd = () => {
    setDraggedIndex(null)
  }

  const moveUp = (index: number) => {
    if (index === 0) return
    const newFiles = [...pdfFiles]
    ;[newFiles[index - 1], newFiles[index]] = [newFiles[index], newFiles[index - 1]]
    setPdfFiles(newFiles)
  }

  const moveDown = (index: number) => {
    if (index === pdfFiles.length - 1) return
    const newFiles = [...pdfFiles]
    ;[newFiles[index], newFiles[index + 1]] = [newFiles[index + 1], newFiles[index]]
    setPdfFiles(newFiles)
  }

  const handleMerge = async () => {
    if (pdfFiles.length < 2) return
    
    setIsMerging(true)
    try {
      const filesWithRotation = pdfFiles.map(p => ({
        file: p.file,
        rotation: p.rotation
      }))
      const result = await mergePDFs(filesWithRotation)
      downloadMergedPDF(result, 'merged.pdf')
    } catch (error) {
      console.error('Error merging PDFs:', error)
      alert('Error al unir los PDFs. Por favor, intenta de nuevo.')
    } finally {
      setIsMerging(false)
    }
  }

  const totalPages = pdfFiles.reduce((sum, p) => sum + (p.pageCount || 0), 0)
  const totalSize = pdfFiles.reduce((sum, p) => sum + p.file.size, 0)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4 md:p-6 lg:p-12">
      <div className="max-w-4xl mx-auto">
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
            Unir <span className="text-[#36e2d8]">PDFs</span>
          </h1>
          <p className="text-slate-400 font-mono text-sm md:text-base">
            Combina múltiples archivos PDF en uno solo
          </p>
        </motion.div>

        {/* Upload Area */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.6 }}
          className="mb-6"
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

        {/* Stats & Merge Button */}
        {pdfFiles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="bg-slate-800/50 border border-slate-700/30 rounded-xl p-6 backdrop-blur-sm mb-6"
          >
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="grid grid-cols-3 gap-6 text-center flex-1">
                <div>
                  <div className="text-2xl font-mono font-semibold text-[#36e2d8]">{pdfFiles.length}</div>
                  <div className="text-xs font-mono text-slate-400">Archivos</div>
                </div>
                <div>
                  <div className="text-2xl font-mono font-semibold text-[#36e2d8]">{totalPages}</div>
                  <div className="text-xs font-mono text-slate-400">Páginas</div>
                </div>
                <div>
                  <div className="text-2xl font-mono font-semibold text-[#36e2d8]">{formatFileSize(totalSize)}</div>
                  <div className="text-xs font-mono text-slate-400">Tamaño Total</div>
                </div>
              </div>
              
              <button
                onClick={handleMerge}
                disabled={pdfFiles.length < 2 || isMerging}
                className="px-6 py-3 bg-[#36e2d8] text-slate-900 rounded-lg font-mono font-semibold hover:bg-[#36e2d8]/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 min-w-[160px] justify-center"
              >
                {isMerging ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Uniendo...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Unir PDFs
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* PDF Files List */}
        {pdfFiles.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2 mb-4">
              <GripVertical className="w-4 h-4 text-slate-500" />
              <p className="text-sm font-mono text-slate-400">
                Arrastra para reordenar • El orden afecta cómo se combinan los PDFs
              </p>
            </div>

            {pdfFiles.map((pdfFile, index) => (
              <div
                key={pdfFile.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                className={`bg-slate-800/50 border border-slate-700/30 rounded-xl p-4 backdrop-blur-sm transition-all cursor-move ${
                  draggedIndex === index ? "opacity-50 scale-95" : "hover:border-[#36e2d8]/50"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex-shrink-0">
                    <GripVertical className="w-5 h-5 text-slate-500" />
                  </div>
                  
                  {/* PDF Preview */}
                  {pdfFile.preview ? (
                    <div className="w-20 h-24 rounded-lg border border-slate-700/50 overflow-hidden flex-shrink-0 bg-white relative">
                      <img
                        src={pdfFile.preview}
                        alt={`Preview ${pdfFile.file.name}`}
                        className="w-full h-full object-contain transition-transform duration-300"
                        style={{ transform: `rotate(${pdfFile.rotation}deg)` }}
                      />
                    </div>
                  ) : (
                    <div className="w-20 h-24 rounded-lg bg-gradient-to-br from-[#36e2d8]/20 to-transparent flex items-center justify-center border border-[#36e2d8]/30 flex-shrink-0">
                      <FileText className="w-8 h-8 text-[#36e2d8]" />
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-300 font-mono text-xs font-semibold px-2 py-0.5 bg-slate-700/50 rounded">
                        #{index + 1}
                      </span>
                      <h4 className="text-slate-200 font-mono text-sm font-semibold truncate flex-1">
                        {pdfFile.file.name}
                      </h4>
                    </div>
                    <p className="text-slate-400 font-mono text-xs mt-1">
                      {formatFileSize(pdfFile.file.size)}
                      {pdfFile.pageCount && ` • ${pdfFile.pageCount} página${pdfFile.pageCount > 1 ? 's' : ''}`}
                      {pdfFile.rotation > 0 && ` • Rotado ${pdfFile.rotation}°`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => rotatePDF(pdfFile.id)}
                      className="p-1.5 text-slate-400 hover:text-[#36e2d8] transition-colors"
                      title="Rotar 90°"
                    >
                      <RotateCw className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => moveUp(index)}
                      disabled={index === 0}
                      className="p-1.5 text-slate-400 hover:text-[#36e2d8] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Mover arriba"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                      </svg>
                    </button>
                    
                    <button
                      onClick={() => moveDown(index)}
                      disabled={index === pdfFiles.length - 1}
                      className="p-1.5 text-slate-400 hover:text-[#36e2d8] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Mover abajo"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    <button
                      onClick={() => removePDF(pdfFile.id)}
                      className="p-1.5 text-slate-400 hover:text-red-400 transition-colors"
                      title="Eliminar"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  )
}
