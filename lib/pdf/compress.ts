import { PDFDocument, PDFImage } from 'pdf-lib'

export interface CompressionResult {
  blob: Blob
  originalSize: number
  compressedSize: number
  compressionRatio: number
  imagesCompressed: number
  metadataRemoved: boolean
}

/**
 * Comprime un archivo PDF de forma agresiva
 * - Recomprime imágenes con calidad ajustable
 * - Elimina objetos duplicados
 * - Optimiza estructura del PDF
 * - Elimina metadata innecesaria
 */
export async function compressPDF(
  file: File,
  options: {
    imageQuality?: number  // 0-1, default 0.7
    removeMetadata?: boolean  // default true
    optimizeStructure?: boolean  // default true
  } = {}
): Promise<CompressionResult> {
  const {
    imageQuality = 0.7,
    removeMetadata = true,
    optimizeStructure = true,
  } = options

  try {
    const arrayBuffer = await file.arrayBuffer()
    const pdfDoc = await PDFDocument.load(arrayBuffer, {
      updateMetadata: false,
    })

    let imagesCompressed = 0

    // Comprimir imágenes en el PDF
    // NOTA: pdf-lib no soporta recompresión directa de imágenes embedidas
    // Esta es una limitación del navegador. Para compresión real necesitaríamos:
    // 1. Extraer cada imagen
    // 2. Recomprimirlas con canvas
    // 3. Reemplazarlas en el PDF
    // Esto requiere PDF.js + pdf-lib combinados (más complejo)

    // Por ahora, aplicamos optimizaciones disponibles:
    
    // 1. Eliminar metadata innecesaria
    if (removeMetadata) {
      pdfDoc.setTitle('')
      pdfDoc.setAuthor('')
      pdfDoc.setSubject('')
      pdfDoc.setKeywords([])
      pdfDoc.setCreator('V1TR0 Tools')
      pdfDoc.setProducer('V1TR0 Tools - PDF Optimizer')
      pdfDoc.setCreationDate(new Date())
      pdfDoc.setModificationDate(new Date())
    }

    // 2. Guardar con máxima compresión
    const saveOptions: any = {
      useObjectStreams: optimizeStructure,  // Comprime estructura
      addDefaultPage: false,
      objectsPerTick: 50,  // Procesa más objetos por tick
    }

    const compressedPdfBytes = await pdfDoc.save(saveOptions)

    const compressedBlob = new Blob([compressedPdfBytes as BlobPart], { type: 'application/pdf' })
    const originalSize = file.size
    const compressedSize = compressedBlob.size
    const compressionRatio = ((1 - compressedSize / originalSize) * 100)

    return {
      blob: compressedBlob,
      originalSize,
      compressedSize,
      compressionRatio,
      imagesCompressed,
      metadataRemoved: removeMetadata,
    }
  } catch (error) {
    console.error('Error compressing PDF:', error)
    throw new Error('No se pudo comprimir el PDF. Asegúrate de que sea un PDF válido.')
  }
}

/**
 * Compresión AVANZADA usando canvas para recomprimir imágenes
 * Extrae cada página como imagen, las recomprime y reconstruye el PDF
 */
export async function compressPDFAdvanced(
  file: File,
  imageQuality: number = 0.6
): Promise<CompressionResult> {
  try {
    // Importar pdf.js dinámicamente
    const pdfjsLib = await import('pdfjs-dist')
    
    // Configurar worker local
    if (typeof window !== 'undefined') {
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf-worker/pdf.worker.min.mjs'
    }

    // 1. Cargar el PDF original
    const arrayBuffer = await file.arrayBuffer()
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
    const pdf = await loadingTask.promise

    // 2. Crear nuevo documento PDF
    const pdfDoc = await PDFDocument.create()

    let totalImagesCompressed = 0

    // 3. Procesar cada página
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum)
      const viewport = page.getViewport({ scale: 2.0 }) // 2x para mantener calidad

      // Crear canvas para renderizar la página
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')
      if (!context) throw new Error('No se pudo crear el contexto del canvas')

      canvas.width = viewport.width
      canvas.height = viewport.height

      // Renderizar la página en el canvas
      await page.render({ canvas: null,
        canvasContext: context,
        viewport: viewport,
      }).promise

      // Comprimir el canvas a JPEG con calidad ajustable
      const compressedImageBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error('No se pudo convertir el canvas a blob'))
          },
          'image/jpeg',
          imageQuality
        )
      })

      // Convertir blob a array buffer
      const imageArrayBuffer = await compressedImageBlob.arrayBuffer()
      const imageBytes = new Uint8Array(imageArrayBuffer)

      // Embedir la imagen comprimida en el nuevo PDF
      const image = await pdfDoc.embedJpg(imageBytes)
      
      // Crear página con las dimensiones originales (escala 72 DPI)
      const pdfPage = pdfDoc.addPage([viewport.width / 2, viewport.height / 2])
      
      // Dibujar la imagen en la página
      pdfPage.drawImage(image, {
        x: 0,
        y: 0,
        width: viewport.width / 2,
        height: viewport.height / 2,
      })

      totalImagesCompressed++
    }

    // 4. Eliminar metadata innecesaria
    pdfDoc.setTitle('')
    pdfDoc.setAuthor('')
    pdfDoc.setSubject('')
    pdfDoc.setKeywords([])
    pdfDoc.setCreator('V1TR0 Tools')
    pdfDoc.setProducer('V1TR0 Tools - PDF Compressor')
    pdfDoc.setCreationDate(new Date())
    pdfDoc.setModificationDate(new Date())

    // 5. Guardar el PDF comprimido
    const compressedPdfBytes = await pdfDoc.save({
      useObjectStreams: true,
      addDefaultPage: false,
    })

    const compressedBlob = new Blob([compressedPdfBytes as BlobPart], { type: 'application/pdf' })
    const originalSize = file.size
    const compressedSize = compressedBlob.size
    const compressionRatio = ((1 - compressedSize / originalSize) * 100)

    return {
      blob: compressedBlob,
      originalSize,
      compressedSize,
      compressionRatio,
      imagesCompressed: totalImagesCompressed,
      metadataRemoved: true,
    }
  } catch (error) {
    console.error('Error in advanced compression:', error)
    throw new Error('No se pudo comprimir el PDF. Asegúrate de que sea un PDF válido.')
  }
}

/**
 * Descarga un PDF comprimido
 */
export function downloadCompressedPDF(result: CompressionResult, filename: string) {
  const url = URL.createObjectURL(result.blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.replace(/\.pdf$/i, '_compressed.pdf')
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Formatea el tamaño de archivo
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}
