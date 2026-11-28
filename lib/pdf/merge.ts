import { PDFDocument, degrees } from 'pdf-lib'

export interface PDFFileWithRotation {
  file: File
  rotation: number
}

export interface MergeResult {
  blob: Blob
  pageCount: number
  totalSize: number
}

/**
 * Une múltiples archivos PDF en uno solo
 */
export async function mergePDFs(
  files: File[] | PDFFileWithRotation[]
): Promise<MergeResult> {
  try {
    // Crear un nuevo documento PDF
    const mergedPdf = await PDFDocument.create()
    let totalPages = 0

    // Procesar cada archivo
    for (const item of files) {
      const file = 'file' in item ? item.file : item
      const rotation = 'rotation' in item ? item.rotation : 0

      const arrayBuffer = await file.arrayBuffer()
      // Añadir ignoreEncryption para PDFs encriptados
      const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
      
      // Copiar todas las páginas del PDF actual al PDF combinado
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
      copiedPages.forEach((page) => {
        // Aplicar rotación si es necesaria
        if (rotation !== 0) {
          page.setRotation(degrees(rotation))
        }
        mergedPdf.addPage(page)
        totalPages++
      })
    }

    // Guardar el PDF combinado
    const mergedPdfBytes = await mergedPdf.save()
    const blob = new Blob([mergedPdfBytes as BlobPart], { type: 'application/pdf' })

    return {
      blob,
      pageCount: totalPages,
      totalSize: blob.size,
    }
  } catch (error) {
    console.error('Error merging PDFs:', error)
    throw new Error('No se pudieron unir los archivos PDF')
  }
}

/**
 * Genera una miniatura PNG de la primera página de un PDF
 */
export async function generatePDFPreview(file: File): Promise<string> {
  try {
    // Importar pdfjs dinámicamente
    const pdfjsLib = await import('pdfjs-dist')
    
    // Configurar el worker
    pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf-worker/pdf.worker.min.mjs"
    
    const arrayBuffer = await file.arrayBuffer()
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
    const pdf = await loadingTask.promise
    
    // Obtener la primera página
    const page = await pdf.getPage(1)
    
    // Configurar el viewport con escala para thumbnail
    const viewport = page.getViewport({ scale: 0.5 })
    
    // Crear canvas
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) {
      throw new Error('No se pudo crear el contexto del canvas')
    }
    
    canvas.height = viewport.height
    canvas.width = viewport.width
    
    // Renderizar la página en el canvas
    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    }
    
    await page.render({ ...renderContext, canvas }).promise
    
    // Convertir canvas a blob y crear URL
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob))
        } else {
          resolve('')
        }
      }, 'image/png')
    })
  } catch (error) {
    console.error('Error generating PDF preview:', error)
    return ''
  }
}

/**
 * Descarga el PDF combinado
 */
export function downloadMergedPDF(result: MergeResult, filename: string = 'merged.pdf') {
  const url = URL.createObjectURL(result.blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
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
