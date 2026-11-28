"use client"

import { useState, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Upload, ArrowRightLeft, Download, ArrowLeft, Trash2, FileImage, Loader2, CheckCircle2, X, Settings } from "lucide-react"
import Link from "next/link"
import DragDropZone from "@/components/shared/DragDropZone"
import { imagesToPDF, downloadPDF, formatFileSize, type ConversionResult, type ImageToPDFOptions } from "@/lib/pdf/convert-to"

interface ImageFile {
  id: string
  file: File
  preview: string
}

export default function ConvertToPDFPage() {
  const [images, setImages] = useState<ImageFile[]>([])
  const [isConverting, setIsConverting] = useState(false)
  const [result, setResult] = useState<ConversionResult | null>(null)
  const [options, setOptions] = useState<ImageToPDFOptions>({
    quality: 0.85,
    pageSize: 'a4',
    orientation: 'auto',
    margin: 10,
  })

  const handleFilesSelected = useCallback((selectedFiles: File[]) => {
    const newImages: ImageFile[] = selectedFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
    }))
    setImages((prev) => [...prev, ...newImages])
    setResult(null)
  }, [])

  const convertToPDF = useCallback(async () => {
    if (images.length === 0) return

    setIsConverting(true)
    setResult(null)

    try {
      const files = images.map((img) => img.file)
      const conversionResult = await imagesToPDF(files, options)
      setResult(conversionResult)
    } catch (error) {
      console.error('Error:', error)
      alert(error instanceof Error ? error.message : 'Error al convertir')
    } finally {
      setIsConverting(false)
    }
  }, [images, options])

  const removeImage = useCallback((imageId: string) => {
    setImages((prev) => {
      const image = prev.find((img) => img.id === imageId)
      if (image) URL.revokeObjectURL(image.preview)
      return prev.filter((img) => img.id !== imageId)
    })
    setResult(null)
  }, [])

  const clearAll = useCallback(() => {
    images.forEach((img) => URL.revokeObjectURL(img.preview))
    setImages([])
    setResult(null)
  }, [images])

  const handleDownload = useCallback(() => {
    if (!result) return
    downloadPDF(result, 'imagenes_convertidas.pdf')
  }, [result])

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 p-4 md:p-6 lg:p-12">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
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
            Convertir a <span className="text-[#36e2d8]">PDF</span>
          </h1>
          <p className="text-slate-400 font-mono text-sm md:text-base">
            Convierte tus imágenes (PNG, JPG, WebP) a formato PDF
          </p>
        </motion.div>

        {/* Upload Zone or Images Grid */}
        <AnimatePresence mode="wait">
          {images.length === 0 ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
            >
              <DragDropZone
                onFilesSelected={handleFilesSelected}
                accept="image/*"
                multiple={true}
                title="Arrastra tus imágenes aquí"
                description="PNG, JPG, WebP, GIF, BMP - Se convertirán en un solo PDF"
                icon={<Upload className="w-16 h-16" />}
              />
            </motion.div>
          ) : (
            <motion.div
              key="images"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Options Panel */}
              <div className="rounded-xl bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Settings className="w-5 h-5 text-[#36e2d8]" />
                  <h3 className="text-white font-mono font-semibold">Opciones de Conversión</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Page Size */}
                  <div>
                    <label className="text-sm text-slate-400 font-mono mb-2 block">
                      Tamaño de Página
                    </label>
                    <select
                      value={options.pageSize}
                      onChange={(e) => setOptions({ ...options, pageSize: e.target.value as any })}
                      className="w-full bg-slate-700 text-white font-mono rounded-lg px-3 py-2 text-sm border border-slate-600 focus:border-[#36e2d8] focus:outline-none"
                    >
                      <option value="a4">A4 (210 x 297 mm)</option>
                      <option value="letter">Letter (8.5 x 11")</option>
                      <option value="legal">Legal (8.5 x 14")</option>
                      <option value="fit">Ajustar a imagen</option>
                    </select>
                  </div>

                  {/* Orientation */}
                  <div>
                    <label className="text-sm text-slate-400 font-mono mb-2 block">
                      Orientación
                    </label>
                    <select
                      value={options.orientation}
                      onChange={(e) => setOptions({ ...options, orientation: e.target.value as any })}
                      className="w-full bg-slate-700 text-white font-mono rounded-lg px-3 py-2 text-sm border border-slate-600 focus:border-[#36e2d8] focus:outline-none"
                    >
                      <option value="auto">Automática</option>
                      <option value="portrait">Vertical</option>
                      <option value="landscape">Horizontal</option>
                    </select>
                  </div>

                  {/* Quality */}
                  <div>
                    <label className="text-sm text-slate-400 font-mono mb-2 block">
                      Calidad: {Math.round((options.quality || 0.85) * 100)}%
                    </label>
                    <input
                      type="range"
                      min="0.5"
                      max="1"
                      step="0.05"
                      value={options.quality}
                      onChange={(e) => setOptions({ ...options, quality: parseFloat(e.target.value) })}
                      className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-[#36e2d8]"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={convertToPDF}
                  disabled={isConverting}
                  className="flex items-center gap-2 rounded-xl bg-[#36e2d8] px-6 py-3 font-semibold font-mono text-slate-900 shadow-lg shadow-[#36e2d8]/20 transition-all hover:bg-[#2dd3c9] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isConverting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Convirtiendo...</span>
                    </>
                  ) : (
                    <>
                      <ArrowRightLeft className="h-5 w-5" />
                      <span>Convertir a PDF ({images.length} {images.length === 1 ? 'imagen' : 'imágenes'})</span>
                    </>
                  )}
                </button>

                {result && (
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 rounded-xl bg-green-600 px-6 py-3 font-semibold font-mono text-white shadow-lg transition-all hover:bg-green-700"
                  >
                    <Download className="h-5 w-5" />
                    <span>Descargar PDF ({formatFileSize(result.totalSize)})</span>
                  </button>
                )}

                <button
                  onClick={clearAll}
                  className="flex items-center gap-2 rounded-xl bg-red-600/20 px-6 py-3 font-semibold font-mono text-red-400 transition-all hover:bg-red-600/30"
                >
                  <Trash2 className="h-5 w-5" />
                  <span>Limpiar Todo</span>
                </button>
              </div>

              {/* Result */}
              {result && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl bg-green-500/10 border border-green-500/30 p-6 backdrop-blur-sm"
                >
                  <div className="flex items-start gap-4">
                    <CheckCircle2 className="w-6 h-6 text-green-400 flex-shrink-0 mt-1" />
                    <div>
                      <h3 className="text-green-400 font-mono font-semibold mb-2">
                        ¡PDF Creado Exitosamente!
                      </h3>
                      <p className="text-green-200/80 font-mono text-sm">
                        Se creó un PDF con {result.pageCount} {result.pageCount === 1 ? 'página' : 'páginas'} • Tamaño: {formatFileSize(result.totalSize)}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Images Grid */}
              <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {images.map((image, index) => (
                  <div
                    key={image.id}
                    className="group relative overflow-hidden rounded-xl bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 aspect-square"
                  >
                    {/* Delete Button */}
                    <button
                      onClick={() => removeImage(image.id)}
                      className="absolute top-2 right-2 z-10 rounded-lg bg-red-600/80 p-2 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-600"
                    >
                      <X className="h-4 w-4 text-white" />
                    </button>

                    {/* Page Number */}
                    <div className="absolute top-2 left-2 z-10 rounded-lg bg-slate-900/80 px-2 py-1">
                      <span className="text-xs text-white font-mono">Página {index + 1}</span>
                    </div>

                    {/* Image Preview */}
                    <img
                      src={image.preview}
                      alt={image.file.name}
                      className="w-full h-full object-cover"
                    />

                    {/* File Info */}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-slate-900 to-transparent p-3">
                      <p className="text-xs text-white font-mono truncate">{image.file.name}</p>
                      <p className="text-xs text-slate-400 font-mono">{formatFileSize(image.file.size)}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add More Button */}
              <button
                onClick={() => {
                  const input = document.createElement("input")
                  input.type = "file"
                  input.accept = "image/*"
                  input.multiple = true
                  input.onchange = (e) => {
                    const files = Array.from((e.target as HTMLInputElement).files || [])
                    handleFilesSelected(files)
                  }
                  input.click()
                }}
                className="w-full rounded-xl border-2 border-dashed border-slate-600 bg-slate-800/30 p-6 text-slate-300 font-mono transition-all hover:border-[#36e2d8] hover:bg-slate-800/50 hover:text-white"
              >
                <FileImage className="mx-auto h-8 w-8 mb-2" />
                <span className="font-semibold">Añadir más imágenes</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
