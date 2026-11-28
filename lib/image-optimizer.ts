/**
 * Motor de compresión de imágenes 100% en el navegador.
 *
 * - JPG / WebP / AVIF: compresión con pérdida vía canvas, con calidad por nivel.
 * - PNG: el canvas solo sabe guardar PNG sin pérdida, así que aquí hacemos
 *   cuantización de color (paleta de 256/128/64 colores, como TinyPNG) y
 *   codificamos un PNG indexado propio con CompressionStream.
 *
 * Cada nivel es estrictamente más agresivo que el anterior y nunca se cambia
 * el formato a escondidas: lo que pides es lo que recibes.
 */

export type CompressLevel = "balanced" | "enhanced" | "maximum"
export type CompressFormat = "auto" | "png" | "jpeg" | "webp" | "avif"

interface LevelSpec {
  /** calidad para formatos con pérdida (0–1) */
  quality: number
  /** lado mayor máximo en píxeles (0 = sin límite) */
  maxSide: number
  /** colores de la paleta PNG */
  colors: number
  /** difuminado Floyd–Steinberg para PNG (mejor degradado, algo más de peso) */
  dither: boolean
}

export const LEVELS: Record<CompressLevel, LevelSpec> = {
  balanced: { quality: 0.82, maxSide: 0, colors: 256, dither: true },
  enhanced: { quality: 0.68, maxSide: 2560, colors: 128, dither: true },
  maximum: { quality: 0.5, maxSide: 1920, colors: 64, dither: true },
}

export interface CompressResult {
  blob: Blob
  width: number
  height: number
  /** formato real del archivo resultante */
  mime: string
  originalSize: number
  /** se pidió AVIF pero el navegador no puede codificarlo y se usó WebP */
  avifFallback?: boolean
}

const MIME: Record<Exclude<CompressFormat, "auto">, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
}

export async function compressImage(file: File, level: CompressLevel, format: CompressFormat): Promise<CompressResult> {
  const spec = LEVELS[level]
  const bitmap = await createImageBitmap(file)
  try {
    // dimensiones del nivel
    let { width, height } = bitmap
    const side = Math.max(width, height)
    if (spec.maxSide && side > spec.maxSide) {
      const k = spec.maxSide / side
      width = Math.round(width * k)
      height = Math.round(height * k)
    }

    // formato de salida: "auto" conserva el del archivo
    const target = format === "auto" ? detectFormat(file) : format
    let mime = MIME[target]
    let avifFallback = false
    if (target === "avif" && !(await canEncode("image/avif"))) {
      mime = "image/webp"
      avifFallback = true
    }

    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d", { willReadFrequently: mime === "image/png" })
    if (!ctx) throw new Error("No se pudo crear el lienzo")
    // JPG no admite transparencia: fondo blanco en vez de negro
    if (mime === "image/jpeg") {
      ctx.fillStyle = "#fff"
      ctx.fillRect(0, 0, width, height)
    }
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(bitmap, 0, 0, width, height)

    let blob: Blob
    if (mime === "image/png") {
      const data = ctx.getImageData(0, 0, width, height)
      blob = (await encodeIndexedPng(data, spec.colors, spec.dither)) ?? (await toBlob(canvas, "image/png"))
    } else {
      blob = await toBlob(canvas, mime, spec.quality)
    }
    return { blob, width, height, mime: blob.type || mime, originalSize: file.size, avifFallback }
  } finally {
    bitmap.close()
  }
}

function detectFormat(file: File): Exclude<CompressFormat, "auto"> {
  const t = file.type.split("/")[1]?.toLowerCase()
  if (t === "png" || t === "webp" || t === "avif") return t
  if (t === "jpeg" || t === "jpg") return "jpeg"
  const ext = file.name.split(".").pop()?.toLowerCase()
  if (ext === "png" || ext === "webp" || ext === "avif") return ext
  return "jpeg"
}

function toBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error(`El navegador no pudo generar ${mime}`))), mime, quality))
}

const encodeSupport = new Map<string, boolean>()
async function canEncode(mime: string) {
  if (!encodeSupport.has(mime)) {
    const c = document.createElement("canvas")
    c.width = c.height = 2
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, mime))
    encodeSupport.set(mime, b?.type === mime)
  }
  return encodeSupport.get(mime)!
}

/* ================================================================== */
/* Cuantización de color (median cut) + PNG indexado                   */
/* ================================================================== */

type Box = { px: Uint8Array; count: number }

/** Construye una paleta RGBA de hasta `n` colores con median cut sobre una muestra de píxeles. */
function buildPalette(rgba: Uint8ClampedArray, n: number): Uint8Array {
  const total = rgba.length / 4
  const step = Math.max(1, Math.floor(total / 120_000))
  const sample: number[] = []
  let hasClear = false
  for (let i = 0; i < total; i += step) {
    const o = i * 4
    if (rgba[o + 3] < 8) {
      hasClear = true
      continue
    }
    sample.push(rgba[o], rgba[o + 1], rgba[o + 2], rgba[o + 3])
  }
  const slots = hasClear ? n - 1 : n
  const boxes: Box[] = [{ px: Uint8Array.from(sample), count: sample.length / 4 }]

  const range = (b: Box) => {
    const mn = [255, 255, 255, 255]
    const mx = [0, 0, 0, 0]
    for (let i = 0; i < b.px.length; i += 4)
      for (let c = 0; c < 4; c++) {
        const v = b.px[i + c]
        if (v < mn[c]) mn[c] = v
        if (v > mx[c]) mx[c] = v
      }
    let ch = 0
    let best = -1
    for (let c = 0; c < 4; c++) {
      const r = (mx[c] - mn[c]) * (c === 1 ? 1.2 : 1) // el verde pesa más para el ojo
      if (r > best) { best = r; ch = c }
    }
    return { ch, score: best * Math.sqrt(b.count) }
  }

  while (boxes.length < slots) {
    let pick = -1
    let pickCh = 0
    let pickScore = 0
    boxes.forEach((b, i) => {
      if (b.count < 2) return
      const { ch, score } = range(b)
      if (score > pickScore) { pickScore = score; pick = i; pickCh = ch }
    })
    if (pick < 0 || pickScore === 0) break
    const b = boxes[pick]
    // ordenar por el canal elegido y partir por la mediana
    const idx = Array.from({ length: b.count }, (_, i) => i).sort((x, y) => b.px[x * 4 + pickCh] - b.px[y * 4 + pickCh])
    const half = b.count >> 1
    const take = (from: number, to: number) => {
      const out = new Uint8Array((to - from) * 4)
      for (let k = from; k < to; k++) out.set(b.px.subarray(idx[k] * 4, idx[k] * 4 + 4), (k - from) * 4)
      return { px: out, count: to - from }
    }
    boxes.splice(pick, 1, take(0, half), take(half, b.count))
  }

  const pal = new Uint8Array((boxes.length + (hasClear ? 1 : 0)) * 4)
  boxes.forEach((b, i) => {
    const s = [0, 0, 0, 0]
    for (let k = 0; k < b.px.length; k += 4) for (let c = 0; c < 4; c++) s[c] += b.px[k + c]
    for (let c = 0; c < 4; c++) pal[i * 4 + c] = Math.round(s[c] / Math.max(1, b.count))
  })
  // el transparente total queda al final (rgba 0,0,0,0)
  return pal
}

async function encodeIndexedPng(img: ImageData, colors: number, dither: boolean): Promise<Blob | null> {
  if (typeof CompressionStream === "undefined") return null
  const { width: w, height: h, data } = img
  const pal = buildPalette(data, colors)
  const n = pal.length / 4
  // en gráficos de colores planos el difuminado solo añade ruido y peso
  if (dither && isFlatGraphic(data)) dither = false

  // búsqueda del color más cercano con caché (5 bits por canal)
  const cache = new Int16Array(1 << 20).fill(-1)
  const nearest = (r: number, g: number, b: number, a: number) => {
    const key = ((r >> 3) << 15) | ((g >> 3) << 10) | ((b >> 3) << 5) | (a >> 3)
    const hit = cache[key]
    if (hit >= 0) return hit
    let best = 0
    let bd = Infinity
    for (let i = 0; i < n; i++) {
      const o = i * 4
      const dr = pal[o] - r, dg = pal[o + 1] - g, db = pal[o + 2] - b, da = pal[o + 3] - a
      const d = dr * dr * 3 + dg * dg * 4 + db * db * 2 + da * da * 3
      if (d < bd) { bd = d; best = i }
    }
    cache[key] = best
    return best
  }

  // índices por píxel, con filas precedidas por el byte de filtro (0)
  const raw = new Uint8Array((w + 1) * h)
  const err = dither ? new Float32Array((w + 2) * 2 * 4) : null // dos filas de error
  for (let y = 0; y < h; y++) {
    raw[y * (w + 1)] = 0
    if (err) {
      // la fila siguiente pasa a ser la actual
      err.copyWithin(0, (w + 2) * 4)
      err.fill(0, (w + 2) * 4)
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4
      let r = data[o], g = data[o + 1], b = data[o + 2], a = data[o + 3]
      if (err && a > 8) {
        const e = (x + 1) * 4
        r = clamp(r + err[e]); g = clamp(g + err[e + 1]); b = clamp(b + err[e + 2])
      }
      const i = nearest(r, g, b, a)
      raw[y * (w + 1) + 1 + x] = i
      if (err && a > 8) {
        const p = i * 4
        const er = r - pal[p], eg = g - pal[p + 1], eb = b - pal[p + 2]
        const cur = (x + 2) * 4
        const nxt = (w + 2) * 4
        // Floyd–Steinberg al 85 % para no granular en exceso
        const k = 0.85 / 16
        spread(err, cur, er, eg, eb, 7 * k)
        spread(err, nxt + x * 4, er, eg, eb, 3 * k)
        spread(err, nxt + (x + 1) * 4, er, eg, eb, 5 * k)
        spread(err, nxt + (x + 2) * 4, er, eg, eb, 1 * k)
      }
    }
  }

  const idat = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer())

  const ihdr = new Uint8Array(13)
  const dv = new DataView(ihdr.buffer)
  dv.setUint32(0, w)
  dv.setUint32(4, h)
  ihdr.set([8, 3, 0, 0, 0], 8) // 8 bits, color indexado
  const plte = new Uint8Array(n * 3)
  const trns = new Uint8Array(n)
  let anyAlpha = false
  for (let i = 0; i < n; i++) {
    plte.set(pal.subarray(i * 4, i * 4 + 3), i * 3)
    trns[i] = pal[i * 4 + 3]
    if (trns[i] < 255) anyAlpha = true
  }
  // tRNS solo hasta el último índice con transparencia
  let lastAlpha = 0
  for (let i = 0; i < n; i++) if (trns[i] < 255) lastAlpha = i + 1

  const parts: Uint8Array[] = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("PLTE", plte)]
  if (anyAlpha) parts.push(chunk("tRNS", trns.subarray(0, lastAlpha)))
  parts.push(chunk("IDAT", idat), chunk("IEND", new Uint8Array(0)))
  return new Blob(parts as BlobPart[], { type: "image/png" })
}

/** Cuenta colores distintos (5 bits por canal) en una muestra: pocos = ilustración / gráfico plano. */
function isFlatGraphic(rgba: Uint8ClampedArray): boolean {
  const seen = new Set<number>()
  const total = rgba.length / 4
  const step = Math.max(1, Math.floor(total / 60_000))
  for (let i = 0; i < total; i += step) {
    const o = i * 4
    seen.add(((rgba[o] >> 3) << 10) | ((rgba[o + 1] >> 3) << 5) | (rgba[o + 2] >> 3))
    if (seen.size > 3000) return false
  }
  return true
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v)
function spread(e: Float32Array, at: number, r: number, g: number, b: number, k: number) {
  e[at] += r * k
  e[at + 1] += g * k
  e[at + 2] += b * k
}

const CRC = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()

function chunk(type: string, body: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + body.length)
  const dv = new DataView(out.buffer)
  dv.setUint32(0, body.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(body, 8)
  let c = 0xffffffff
  for (let i = 4; i < 8 + body.length; i++) c = CRC[(c ^ out[i]) & 0xff] ^ (c >>> 8)
  dv.setUint32(8 + body.length, (c ^ 0xffffffff) >>> 0)
  return out
}
