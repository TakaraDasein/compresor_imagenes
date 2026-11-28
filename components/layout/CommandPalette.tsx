"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Home, LayoutGrid } from "lucide-react"
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { CATALOG, CATEGORIES } from "@/lib/constants/catalog"

/** Paleta de comandos global (Ctrl/⌘ + K) para saltar a cualquier herramienta. */
export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Busca una herramienta… (firmar, recortar, grabar)" />
      <CommandList>
        <CommandEmpty>Sin resultados.</CommandEmpty>
        {CATEGORIES.map((c) => (
          <CommandGroup key={c.id} heading={c.label}>
            {CATALOG.filter((t) => t.category === c.id).map((t) => (
              <CommandItem key={t.id} value={`${t.name} ${t.keywords.join(" ")}`} onSelect={() => go(t.href)}>
                <t.icon className="mr-2 h-4 w-4 text-[#36e2d8]" />
                <span>{t.name}</span>
                {t.isNew && <span className="ml-auto text-[10px] uppercase text-[#36e2d8]">nuevo</span>}
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
        <CommandGroup heading="Navegar">
          <CommandItem onSelect={() => go("/")}><Home className="mr-2 h-4 w-4" /> Inicio</CommandItem>
          <CommandItem onSelect={() => go("/tools")}><LayoutGrid className="mr-2 h-4 w-4" /> Todas las herramientas</CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
