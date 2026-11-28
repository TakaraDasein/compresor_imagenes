'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, Grid3x3, Settings, FileText, Mic } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function FloatingLeftNav() {
  const pathname = usePathname()

  const navItems = [
    { href: '/', icon: Home, label: 'Inicio' },
    { href: '/tools', icon: Grid3x3, label: 'Herramientas' },
    { href: '/tools/pdf', icon: FileText, label: 'PDF' },
    { href: '/tools/audio/recorder', icon: Mic, label: 'Grabadora de voz' },
    { href: '/settings', icon: Settings, label: 'Configuración' },
  ]

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/'
    if (href === '/tools') return pathname === '/tools' || (pathname.startsWith('/tools/') && !pathname.startsWith('/tools/pdf') && !pathname.startsWith('/tools/audio'))
    return pathname.startsWith(href)
  }

  return (
    <TooltipProvider delayDuration={0}>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-50 flex justify-center border-t border-slate-800 bg-black/85 px-2 py-2 backdrop-blur-md md:inset-x-auto md:bottom-auto md:left-7 md:top-1/2 md:block md:-translate-y-1/2 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        {/* hilo vertical que une los nodos */}
        <span aria-hidden className="absolute left-1/2 top-4 bottom-4 hidden w-px md:block -translate-x-1/2 bg-gradient-to-b from-transparent via-slate-500 to-transparent" />
        <ul className="relative flex gap-3 md:flex-col">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <li key={item.href}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Link href={item.href} aria-label={item.label} aria-current={active ? 'page' : undefined} className="group block outline-none">
                      <div
                        className={`flex h-10 w-10 items-center justify-center border transition-all duration-300 md:h-11 md:w-11 ${
                          active
                            ? 'border-[#5eeae1] bg-gradient-to-br from-[#1fa89f] to-[#08201f] text-bone shadow-[0_0_0_3px_#0a0a0a,0_0_0_4px_#36e2d8,0_0_22px_rgba(54,226,216,0.6)]'
                            : 'border-slate-500 bg-slate-950 text-slate-400 shadow-[0_0_0_3px_#0a0a0a,0_0_0_4px_#404040] group-hover:border-slate-300 group-hover:text-bone group-focus-visible:border-blood'
                        }`}
                      >
                        <Icon className="h-4 w-4 md:h-[18px] md:w-[18px]" />
                      </div>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right" sideOffset={10} className="rounded-none border-slate-500 bg-slate-950 font-display text-xs uppercase tracking-[0.15em] text-bone">
                    <p>{item.label}</p>
                  </TooltipContent>
                </Tooltip>
              </li>
            )
          })}
        </ul>
      </nav>
    </TooltipProvider>
  )
}
