import { PDFDocument, rgb } from 'pdf-lib'

export interface ImageToPDFOptions {
  quality?: number
  pageSize?: 'a4' | 'letter' | 'legal' | 'fit'  // 'fit' ajusta al tamaño de imagen
  orientation?: 'portrait' | 'landscape' | 'auto'  // 'auto' detecta mejor orientación
  margin?: number  // Margen en mm
}

export interface ConversionResult {
  blob: Blob
  pageCount: number
  totalSize: number
}

// Tamaños de página en puntos (1 punto = 1/72 pulgadas)
const PAGE_SIZES = {
  a4: { width: 595, height: 842 },      // 210 x 297 mm
  letter: { width: 612, height: 792 },  // 8.5 x 11 inches
  legal: { width: 612, height: 1008 },  // 8.5 x 14 inches
}

/**
 * Convierte imágenes a PDF usando pdf-lib (más profesional)
 */
export async function imagesToPDF(
  files: File[],
  options: ImageToPDFOptions = {}
): Promise<ConversionResult> {
  const {
    quality = 0.85,
    pageSize = 'a4',
    orientation = 'auto',
    margin = 10  // 10mm de margen
  } = options

  try {
    // Crear nuevo documento PDF
    const pdfDoc = await PDFDocument.create()
    const marginPoints = margin * 2.83465  // Convertir mm a puntos

    for (const file of files) {
      // Leer imagen como ArrayBuffer
      const imageBytes = await file.arrayBuffer()
      
      // Embed la imagen en el PDF (soporta PNG y JPEG)
      let image
      if (file.type === 'image/png') {
        image = await pdfDoc.embedPng(imageBytes)
      } else if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
        image = await pdfDoc.embedJpg(imageBytes)
      } else {
        // Convertir otros formatos a JPEG usando canvas
        image = await embedImageFromCanvas(pdfDoc, file, quality)
      }

      const imgDims = image.scale(1)
      
      // Determinar orientación
      let finalOrientation = orientation
      if (orientation === 'auto') {
        finalOrientation = imgDims.width > imgDims.height ? 'landscape' : 'portrait'
      }

      // Determinar tamaño de página
      let pageWidth, pageHeight
      
      if (pageSize === 'fit') {
        // Ajustar página al tamaño de la imagen + márgenes
        pageWidth = imgDims.width + (marginPoints * 2)
        pageHeight = imgDims.height + (marginPoints * 2)
      } else {
        const size = PAGE_SIZES[pageSize]
        if (finalOrientation === 'landscape') {
          pageWidth = size.height
          pageHeight = size.width
        } else {
          pageWidth = size.width
          pageHeight = size.height
        }
      }

      // Agregar página
      const page = pdfDoc.addPage([pageWidth, pageHeight])

      // Calcular dimensiones de imagen para que quepa en la página
      const availableWidth = pageWidth - (marginPoints * 2)
      const availableHeight = pageHeight - (marginPoints * 2)

      let finalWidth = imgDims.width
      let finalHeight = imgDims.height

      // Escalar imagen si es necesario
      const scaleX = availableWidth / imgDims.width
      const scaleY = availableHeight / imgDims.height
      const scale = Math.min(scaleX, scaleY, 1)  // No agrandar, solo reducir

      finalWidth = imgDims.width * scale
      finalHeight = imgDims.height * scale

      // Centrar imagen en la página
      const x = (pageWidth - finalWidth) / 2
      const y = (pageHeight - finalHeight) / 2

      // Dibujar imagen
      page.drawImage(image, {
        x,
        y,
        width: finalWidth,
        height: finalHeight,
      })
    }

    // Guardar PDF
    const pdfBytes = await pdfDoc.save()
    const blob = new Blob([pdfBytes as BlobPart], { type: 'application/pdf' })

    return {
      blob,
      pageCount: files.length,
      totalSize: blob.size,
    }
  } catch (error) {
    console.error('Error converting images to PDF:', error)
    throw new Error(`No se pudieron convertir las imágenes a PDF: ${error instanceof Error ? error.message : 'Error desconocido'}`)
  }
}

/**
 * Convierte imagen a JPEG usando canvas y la embed en el PDF
 */
async function embedImageFromCanvas(
  pdfDoc: PDFDocument,
  file: File,
  quality: number
): Promise<any> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    
    reader.onload = async (e) => {
      const img = new Image()
      
      img.onload = async () => {
        // Crear canvas
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('No se pudo crear el contexto del canvas'))
          return
        }

        // Dibujar imagen
        ctx.drawImage(img, 0, 0)

        // Convertir a JPEG
        canvas.toBlob(
          async (blob) => {
            if (!blob) {
              reject(new Error('No se pudo convertir la imagen'))
              return
            }

            const arrayBuffer = await blob.arrayBuffer()
            const image = await pdfDoc.embedJpg(arrayBuffer)
            resolve(image)
          },
          'image/jpeg',
          quality
        )
      }

      img.onerror = () => reject(new Error('No se pudo cargar la imagen'))
      img.src = e.target?.result as string
    }

    reader.onerror = () => reject(new Error('No se pudo leer el archivo'))
    reader.readAsDataURL(file)
  })
}

/**
 * Descarga el PDF generado
 */
export function downloadPDF(result: ConversionResult, filename: string = 'converted.pdf') {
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
