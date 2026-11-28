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
      <nav aria-label="Principal" className="fixed left-3 top-1/2 z-50 -translate-y-1/2 sm:left-5 md:left-7">
        {/* hilo vertical que une los nodos */}
        <span aria-hidden className="absolute left-1/2 top-4 bottom-4 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-slate-500 to-transparent" />
        <ul className="relative flex flex-col gap-3">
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
                  <TooltipContent side="right" className="rounded-none border-slate-500 bg-slate-950 font-display text-xs uppercase tracking-[0.15em] text-bone">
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
