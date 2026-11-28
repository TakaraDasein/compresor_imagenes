"use client"

export default function Footer() {
  return (
    <footer className="w-full py-6 text-center">
      <div className="g-rule mx-auto mb-3 max-w-sm" aria-hidden>
        <span className="text-[10px]">◆</span>
      </div>
      <p className="font-display text-[11px] uppercase tracking-[0.3em] text-slate-500">
        V1TR0 · {new Date().getFullYear()} · Procesado en tu navegador
      </p>
      <p className="mt-2 flex items-center justify-center gap-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5"><span className="g-key">Ctrl K</span> Buscar</span>
        <span className="inline-flex items-center gap-1.5"><span className="g-key">Esc</span> Volver</span>
      </p>
    </footer>
  )
}
