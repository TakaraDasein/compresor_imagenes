import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib"

export interface PageOp {
  /** índice de página original */
  index: number
  /** rotación adicional en grados (múltiplo de 90) */
  rotation: number
}

async function load(data: ArrayBuffer) {
  return PDFDocument.load(data, { ignoreEncryption: true })
}

function toBlob(bytes: Uint8Array) {
  return new Blob([bytes as BlobPart], { type: "application/pdf" })
}

/** Reordena, rota y elimina páginas según la lista `pages`. */
export async function organizePDF(data: ArrayBuffer, pages: PageOp[]): Promise<Blob> {
  const src = await load(data)
  const out = await PDFDocument.create()
  const copied = await out.copyPages(src, pages.map((p) => p.index))
  copied.forEach((page, i) => {
    const extra = pages[i].rotation
    if (extra) page.setRotation(degrees((page.getRotation().angle + extra) % 360))
    out.addPage(page)
  })
  return toBlob(await out.save())
}

/** Parsea rangos tipo "1-3, 5, 8-10" (1-based) a grupos de índices 0-based. */
export function parseRanges(input: string, pageCount: number): number[][] {
  const groups: number[][] = []
  for (const part of input.split(/[,;]/).map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)\s*(?:-\s*(\d+|fin|end))?$/i)
    if (!m) throw new Error(`Rango inválido: "${part}"`)
    const a = Number(m[1])
    const b = m[2] ? (/\d/.test(m[2]) ? Number(m[2]) : pageCount) : a
    if (a < 1 || b > pageCount || a > b) throw new Error(`Rango fuera de límites: "${part}" (el PDF tiene ${pageCount} páginas)`)
    groups.push(Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i))
  }
  return groups
}

/** Crea un PDF por cada grupo de páginas. */
export async function splitPDF(data: ArrayBuffer, groups: number[][]): Promise<Blob[]> {
  const src = await load(data)
  const results: Blob[] = []
  for (const g of groups) {
    const out = await PDFDocument.create()
    const pages = await out.copyPages(src, g)
    pages.forEach((p) => out.addPage(p))
    results.push(toBlob(await out.save()))
  }
  return results
}

export interface StampOptions {
  watermark?: {
    text: string
    size: number
    opacity: number
    color: string
    rotation: number
  }
  pageNumbers?: {
    position: "bottom-center" | "bottom-right" | "bottom-left" | "top-right"
    format: string // ej. "{n} / {total}"
    size: number
    startAt: number
  }
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16)
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

/** Añade marca de agua de texto y/o numeración a todas las páginas. */
export async function stampPDF(data: ArrayBuffer, opts: StampOptions): Promise<Blob> {
  const doc = await load(data)
  const font = await doc.embedFont(StandardFonts.HelveticaBold)
  const fontReg = await doc.embedFont(StandardFonts.Helvetica)
  const pages = doc.getPages()
  pages.forEach((page, i) => {
    const { width, height } = page.getSize()
    if (opts.watermark?.text) {
      const w = opts.watermark
      const tw = font.widthOfTextAtSize(w.text, w.size)
      const rad = (w.rotation * Math.PI) / 180
      page.drawText(w.text, {
        x: width / 2 - (Math.cos(rad) * tw) / 2 + (Math.sin(rad) * w.size) / 3,
        y: height / 2 - (Math.sin(rad) * tw) / 2 - (Math.cos(rad) * w.size) / 3,
        size: w.size,
        font,
        color: hexToRgb(w.color),
        opacity: w.opacity,
        rotate: degrees(w.rotation),
      })
    }
    if (opts.pageNumbers) {
      const p = opts.pageNumbers
      const label = p.format
        .replace("{n}", String(i + p.startAt))
        .replace("{total}", String(pages.length + p.startAt - 1))
      const tw = fontReg.widthOfTextAtSize(label, p.size)
      const margin = 28
      const x =
        p.position === "bottom-center" ? (width - tw) / 2
        : p.position === "bottom-left" ? margin
        : width - margin - tw
      const y = p.position === "top-right" ? height - margin : margin - p.size / 2
      page.drawText(label, { x, y, size: p.size, font: fontReg, color: rgb(0.25, 0.25, 0.3) })
    }
  })
  return toBlob(await doc.save())
}

export interface SignaturePlacement {
  pageIndex: number
  /** coordenadas relativas 0..1 desde arriba-izquierda */
  x: number
  y: number
  /** ancho relativo al ancho de página */
  width: number
}

/** Inserta una imagen PNG de firma en las páginas indicadas. */
export async function signPDF(data: ArrayBuffer, pngBytes: ArrayBuffer, placements: SignaturePlacement[]): Promise<Blob> {
  const doc = await load(data)
  const img = await doc.embedPng(pngBytes)
  const ratio = img.height / img.width
  for (const pl of placements) {
    const page = doc.getPage(pl.pageIndex)
    const { width, height } = page.getSize()
    const w = pl.width * width
    const h = w * ratio
    page.drawImage(img, { x: pl.x * width, y: height - pl.y * height - h, width: w, height: h })
  }
  return toBlob(await doc.save())
}

/** Edita metadatos del documento. */
export async function setMetadata(
  data: ArrayBuffer,
  meta: { title?: string; author?: string; subject?: string; keywords?: string },
): Promise<Blob> {
  const doc = await load(data)
  if (meta.title !== undefined) doc.setTitle(meta.title)
  if (meta.author !== undefined) doc.setAuthor(meta.author)
  if (meta.subject !== undefined) doc.setSubject(meta.subject)
  if (meta.keywords !== undefined) doc.setKeywords(meta.keywords.split(",").map((s) => s.trim()).filter(Boolean))
  doc.setProducer("V1TR0 Tools")
  return toBlob(await doc.save())
}
