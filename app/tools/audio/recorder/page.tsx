import type { Metadata } from "next"
import { Mic } from "lucide-react"
import { ToolShell } from "@/components/tools/shared/ToolShell"
import VoiceRecorder from "@/components/tools/audio/VoiceRecorder"

export const metadata: Metadata = {
  title: "Grabadora de voz online - V1TR0 Tools",
  description: "Graba, recorta, mejora y descarga tu voz en MP3 o WAV. Sin subir nada: todo ocurre en tu navegador.",
}

export default function RecorderPage() {
  return (
    <ToolShell
      title="Grabadora"
      accent="de voz"
      subtitle="Graba desde tu micrófono, recorta, aplica mejoras y efectos, y descarga en MP3 o WAV. Nada se guarda ni se envía."
      icon={<Mic className="h-7 w-7" />}
    >
      <VoiceRecorder />
    </ToolShell>
  )
}
