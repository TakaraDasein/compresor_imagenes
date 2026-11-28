"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { renderThumbnails, type PageThumb } from "@/lib/pdf/pdfjs"

/** Carga un PDF, mantiene sus bytes y genera miniaturas progresivamente. */
export function usePdfFile() {
  const [file, setFile] = useState<File | null>(null)
  const [data, setData] = useState<ArrayBuffer | null>(null)
  const [thumbs, setThumbs] = useState<PageThumb[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const urls = useRef<string[]>([])

  const clear = useCallback(() => {
    urls.current.forEach(URL.revokeObjectURL)
    urls.current = []
    setFile(null)
    setData(null)
    setThumbs([])
    setTotal(0)
    setError(null)
  }, [])

  const load = useCallback(
    async (f: File) => {
      clear()
      setFile(f)
      setLoading(true)
      try {
        const buf = await f.arrayBuffer()
        setData(buf)
        await renderThumbnails(buf, {
          onPage: (t, n) => {
            urls.current.push(t.url)
            setTotal(n)
            setThumbs((prev) => [...prev, t])
          },
        })
      } catch (e) {
        console.error(e)
        setError("No se pudo leer el PDF. ¿Está protegido con contraseña o dañado?")
      } finally {
        setLoading(false)
      }
    },
    [clear],
  )

  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), [])

  return { file, data, thumbs, total, loading, error, load, clear }
}
