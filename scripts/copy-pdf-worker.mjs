// Copia el worker de pdf.js a /public para servirlo localmente (sin CDN, 100% privado)
import { copyFileSync, mkdirSync, existsSync } from "node:fs"
const src = "node_modules/pdfjs-dist/build/pdf.worker.min.mjs"
if (existsSync(src)) {
  mkdirSync("public/pdf-worker", { recursive: true })
  copyFileSync(src, "public/pdf-worker/pdf.worker.min.mjs")
}
