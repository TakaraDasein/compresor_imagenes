/** Carga pdf.js con el worker servido localmente (public/pdf-worker). */
export async function getPdfjs() {
  const pdfjs = await import("pdfjs-dist")
  if (typeof window !== "undefined" && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf-worker/pdf.worker.min.mjs"
  }
  return pdfjs
}

export interface PageThumb {
  index: number
  url: string
  width: number
  height: number
}

/** Renderiza miniaturas de todas las páginas de un PDF. */
export async function renderThumbnails(
  data: ArrayBuffer,
  opts: { maxWidth?: number; onPage?: (t: PageThumb, total: number) => void } = {},
): Promise<PageThumb[]> {
  const pdfjs = await getPdfjs()
  const doc = await pdfjs.getDocument({ data: data.slice(0) }).promise
  const thumbs: PageThumb[] = []
  const maxWidth = opts.maxWidth ?? 220
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const base = page.getViewport({ scale: 1 })
    const scale = (maxWidth * (window.devicePixelRatio || 1)) / base.width
    const viewport = page.getViewport({ scale })
    const canvas = document.createElement("canvas")
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    const ctx = canvas.getContext("2d")!
    await page.render({ canvasContext: ctx, viewport, canvas } as never).promise
    const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.8))
    const t = { index: i - 1, url: URL.createObjectURL(blob), width: base.width, height: base.height }
    thumbs.push(t)
    opts.onPage?.(t, doc.numPages)
    page.cleanup()
  }
  await doc.destroy()
  return thumbs
}
