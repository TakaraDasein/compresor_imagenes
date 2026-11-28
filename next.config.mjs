import { fileURLToPath } from "node:url"
import { dirname } from "node:path"

const root = dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fija la raíz: hay un lockfile en ~/ que confundía la detección automática
  turbopack: { root },
  outputFileTracingRoot: root,
  typescript: {
    // TODO: quedan errores de tipos heredados en componentes antiguos (ver `pnpm typecheck`)
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
