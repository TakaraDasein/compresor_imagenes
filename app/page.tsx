import HeroSection from "@/components/home/HeroSection"

export const metadata = {
  title: "V1TR0 Tools - Herramientas de Procesamiento de Imágenes",
  description: "Suite completa de herramientas para procesar imágenes 100% en tu navegador. Sin servidores, sin registro, sin límites.",
}

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* Hero Section - Full viewport with interactive logo */}
      <HeroSection />
    </main>
  )
}
