import {
  ImageDown, RefreshCw, Crop, Zap, ArrowRightLeft, FileImage, Combine, LayoutGrid, Scissors, Stamp, PenTool, Mic,
  type LucideIcon,
} from "lucide-react"

export type Category = "image" | "pdf" | "audio"

export interface CatalogTool {
  id: string
  href: string
  name: string
  description: string
  category: Category
  icon: LucideIcon
  keywords: string[]
  isNew?: boolean
}

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "image", label: "Imagen" },
  { id: "pdf", label: "PDF" },
  { id: "audio", label: "Audio" },
]

/** Catálogo único de herramientas: alimenta el hub, el hub PDF y la paleta de comandos. */
export const CATALOG: CatalogTool[] = [
  { id: "compressor", href: "/tools/compressor", name: "Comprimir imágenes", description: "Reduce el peso de PNG, JPG y WebP en lote manteniendo la calidad.", category: "image", icon: ImageDown, keywords: ["optimizar", "reducir", "peso", "tinypng"] },
  { id: "converter", href: "/tools/converter", name: "Convertir imágenes", description: "Cambia entre PNG, JPG, WebP, AVIF, ICO y BMP.", category: "image", icon: RefreshCw, keywords: ["formato", "webp", "avif", "ico", "favicon"] },
  { id: "image-editor", href: "/tools/image-editor", name: "Editor de imagen", description: "Recorta, redimensiona, rota, aplica filtros y quita metadatos.", category: "image", icon: Crop, keywords: ["recortar", "redimensionar", "rotar", "filtro", "exif", "resize"], isNew: true },

  { id: "pdf-compress", href: "/tools/pdf/compress", name: "Comprimir PDF", description: "Reduce el tamaño del PDF con varios niveles de compresión.", category: "pdf", icon: Zap, keywords: ["reducir", "peso", "optimizar"] },
  { id: "pdf-merge", href: "/tools/pdf/merge", name: "Unir PDF", description: "Combina varios PDF en uno, en el orden que elijas.", category: "pdf", icon: Combine, keywords: ["combinar", "juntar", "merge"] },
  { id: "pdf-split", href: "/tools/pdf/split", name: "Dividir PDF", description: "Extrae páginas visualmente, por rangos o cada N páginas.", category: "pdf", icon: Scissors, keywords: ["separar", "extraer", "split", "rangos"], isNew: true },
  { id: "pdf-organize", href: "/tools/pdf/organize", name: "Organizar páginas", description: "Reordena, rota, duplica y elimina páginas arrastrando.", category: "pdf", icon: LayoutGrid, keywords: ["ordenar", "rotar", "eliminar", "paginas"], isNew: true },
  { id: "pdf-sign", href: "/tools/pdf/sign", name: "Firmar PDF", description: "Dibuja, escribe o sube tu firma y colócala en el documento.", category: "pdf", icon: PenTool, keywords: ["firma", "firmar", "sign", "rubrica"], isNew: true },
  { id: "pdf-watermark", href: "/tools/pdf/watermark", name: "Marca de agua y números", description: "Sella el texto que quieras y numera las páginas.", category: "pdf", icon: Stamp, keywords: ["sello", "numerar", "confidencial", "paginar"], isNew: true },
  { id: "pdf-convert-to", href: "/tools/pdf/convert-to", name: "Imágenes a PDF", description: "Convierte JPG, PNG o WebP en un PDF.", category: "pdf", icon: ArrowRightLeft, keywords: ["jpg a pdf", "crear pdf"] },
  { id: "pdf-convert-from", href: "/tools/pdf/convert-from", name: "PDF a imágenes", description: "Exporta cada página como PNG o JPG.", category: "pdf", icon: FileImage, keywords: ["pdf a jpg", "extraer imagenes"] },

  { id: "recorder", href: "/tools/audio/recorder", name: "Grabadora de voz", description: "Graba, recorta, mejora tu voz con efectos y descarga en MP3 o WAV.", category: "audio", icon: Mic, keywords: ["grabar", "microfono", "voz", "mp3", "wav", "podcast", "nota de voz"], isNew: true },
]

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")

export function searchCatalog(q: string) {
  const query = norm(q.trim())
  if (!query) return CATALOG
  return CATALOG.filter((t) => norm([t.name, t.description, ...t.keywords].join(" ")).includes(query))
}
