import type React from "react"
import type { Metadata } from "next"
import { Cinzel, EB_Garamond } from "next/font/google"
import "./globals.css"
import CustomCursor from "@/components/CustomCursor"
import { NotificationProvider } from "@/components/NotificationProvider"
import { FloatingLeftNav } from "@/components/layout/FloatingLeftNav"
import { CommandPalette } from "@/components/layout/CommandPalette"

const display = Cinzel({ subsets: ["latin"], weight: ["400", "600", "800"], variable: "--font-display" })
const body = EB_Garamond({ subsets: ["latin"], variable: "--font-body" })

export const metadata: Metadata = {
  title: "V1TR0 Tools · Imagen, PDF y audio 100% en tu navegador",
  description: "Comprime, convierte y edita imágenes; une, divide, firma y organiza PDFs; graba y mejora tu voz. Privado: sin subir archivos, sin registro, sin límites.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className="dark text-left">
      <body className={`${display.variable} ${body.variable} font-sans antialiased`}>
        <NotificationProvider>
          <FloatingLeftNav />
          {children}
          <CommandPalette />
          <CustomCursor />
        </NotificationProvider>
      </body>
    </html>
  )
}
