/**
 * Ilustraciones de línea para cada herramienta (viewBox 120×160).
 * Gris para la estructura, turquesa V1TR0 para lo que la herramienta "hace".
 * Las piezas con clase `art-*` se animan al pasar el cursor sobre la tarjeta (ver globals.css).
 */
import type { ReactNode } from "react"

const L = "#d4d4d4" // línea principal
const G = "#6b6b6b" // línea secundaria
const A = "#36e2d8" // acento
const F = "#0a0a0a" // relleno

const base = { fill: "none", stroke: L, strokeWidth: 0.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }

/** Hoja de documento con esquina doblada y renglones. */
function Page({ x, y, w = 40, h = 52, lines = 6, label, fill = F }: { x: number; y: number; w?: number; h?: number; lines?: number; label?: string; fill?: string }) {
  const f = Math.min(10, w / 4)
  return (
    <g>
      <path d={`M${x} ${y} H${x + w - f} L${x + w} ${y + f} V${y + h} H${x} Z`} fill={fill} stroke={L} strokeWidth={0.9} />
      <path d={`M${x + w - f} ${y} V${y + f} H${x + w}`} fill="none" stroke={G} strokeWidth={0.7} />
      {label && (
        <text x={x + 4} y={y + 9} fontSize="5.5" fontFamily="var(--font-display), serif" fill={A} stroke="none" letterSpacing=".6">
          {label}
        </text>
      )}
      {Array.from({ length: lines }).map((_, i) => (
        <line key={i} x1={x + 4} x2={x + w - 4 - ((i * 7) % 12)} y1={y + (label ? 15 : 9) + i * ((h - 16) / lines)} y2={y + (label ? 15 : 9) + i * ((h - 16) / lines)} stroke={G} strokeWidth={0.8} />
      ))}
    </g>
  )
}

/** Fotografía: marco, sol y montañas. */
function Photo({ x, y, w = 44, h = 34, accent = false }: { x: number; y: number; w?: number; h?: number; accent?: boolean }) {
  const c = accent ? A : L
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={1.5} fill={F} stroke={c} strokeWidth={0.9} />
      <circle cx={x + w * 0.72} cy={y + h * 0.3} r={h * 0.11} fill="none" stroke={c} strokeWidth={0.8} />
      <path d={`M${x + 2} ${y + h - 2} L${x + w * 0.32} ${y + h * 0.45} L${x + w * 0.5} ${y + h * 0.68} L${x + w * 0.64} ${y + h * 0.52} L${x + w - 2} ${y + h - 2} Z`} fill={accent ? "rgba(54,226,216,.12)" : "rgba(212,212,212,.06)"} stroke={c} strokeWidth={0.8} />
    </g>
  )
}

/** Flecha recta con punta. */
function Arrow({ x1, y1, x2, y2, color = A, dash }: { x1: number; y1: number; x2: number; y2: number; color?: string; dash?: boolean }) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const h = 3.2
  const p = (d: number) => `${x2 - h * Math.cos(a + d)} ${y2 - h * Math.sin(a + d)}`
  return (
    <g stroke={color} strokeWidth={0.9} fill="none" strokeLinecap="round">
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray={dash ? "2 2" : undefined} />
      <path d={`M${p(0.5)} L${x2} ${y2} L${p(-0.5)}`} />
    </g>
  )
}

/** Barra de tamaño de archivo. */
function SizeBar({ x, y, w, fill, label, color }: { x: number; y: number; w: number; fill: number; label: string; color: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={4} fill="none" stroke={G} strokeWidth={0.6} />
      <rect x={x + 0.8} y={y + 0.8} width={(w - 1.6) * fill} height={2.4} fill={color} />
      <text x={x + w + 3} y={y + 3.8} fontSize="4.5" fill={color} stroke="none" fontFamily="var(--font-body), serif">
        {label}
      </text>
    </g>
  )
}

/* ------------------------------------------------------------------ */

const ART: Record<string, ReactNode> = {
  /* Prensa de banco apretando una foto */
  compressor: (
    <g {...base}>
      {/* husillo y manivela */}
      <line x1="60" y1="22" x2="60" y2="46" />
      <line x1="57" y1="24" x2="63" y2="26" stroke={G} />
      <line x1="57" y1="29" x2="63" y2="31" stroke={G} />
      <line x1="57" y1="34" x2="63" y2="36" stroke={G} />
      <line x1="57" y1="39" x2="63" y2="41" stroke={G} />
      <line x1="44" y1="22" x2="76" y2="22" strokeWidth="1.4" />
      <circle cx="44" cy="22" r="2.2" fill={F} />
      <circle cx="76" cy="22" r="2.2" fill={F} />
      {/* bastidor */}
      <path d="M22 46 H98 V52 H22 Z" fill={F} />
      <path d="M22 52 V120 M98 52 V120" />
      <path d="M16 120 H104 V128 H16 Z" fill={F} />
      <path d="M26 128 V134 M94 128 V134" stroke={G} />
      {/* mordazas que se cierran */}
      <g className="art-jaw-l">
        <path d="M24 66 H36 V108 H24 Z" fill={F} />
        {[72, 80, 88, 96, 104].map((y) => <line key={y} x1="33" y1={y - 3} x2="36" y2={y} stroke={G} />)}
      </g>
      <g className="art-jaw-r">
        <path d="M84 66 H96 V108 H84 Z" fill={F} />
        {[72, 80, 88, 96, 104].map((y) => <line key={y} x1="87" y1={y - 3} x2="84" y2={y} stroke={G} />)}
      </g>
      {/* foto comprimida */}
      <g className="art-squeeze">
        <Photo x={38} y={70} w={44} h={34} accent />
      </g>
      <Arrow x1={12} y1={87} x2={20} y2={87} />
      <Arrow x1={108} y1={87} x2={100} y2={87} />
      <SizeBar x={30} y={142} w={34} fill={1} label="2.4 MB" color={G} />
      <SizeBar x={30} y={150} w={34} fill={0.22} label="380 KB" color={A} />
    </g>
  ),

  /* Dos formatos intercambiándose */
  converter: (
    <g {...base}>
      <g transform="rotate(-8 40 62)">
        <rect x="14" y="34" width="50" height="58" rx="2" fill={F} />
        <Photo x={19} y={40} w={40} h={30} />
        <text x="19" y="84" fontSize="7" fill={L} stroke="none" fontFamily="var(--font-display), serif" letterSpacing="1">PNG</text>
      </g>
      <g transform="rotate(7 82 104)">
        <rect x="56" y="76" width="50" height="58" rx="2" fill={F} stroke={A} />
        <Photo x={61} y={82} w={40} h={30} accent />
        <text x="61" y="126" fontSize="7" fill={A} stroke="none" fontFamily="var(--font-display), serif" letterSpacing="1">WEBP</text>
      </g>
      {/* ciclo de conversión */}
      <g className="art-spin" style={{ transformOrigin: "62px 72px" }}>
        <path d="M76 44 A26 26 0 0 1 88 66" stroke={A} />
        <path d="M85 63 L88 66 L91 62" stroke={A} />
        <path d="M48 100 A26 26 0 0 1 36 78" stroke={A} />
        <path d="M39 81 L36 78 L33 82" stroke={A} />
      </g>
      <g fontSize="4.5" fill={G} stroke="none" fontFamily="var(--font-body), serif">
        <text x="20" y="150">JPG · AVIF · ICO · BMP</text>
      </g>
    </g>
  ),

  /* Foto con recorte, regla de tercios y rotación */
  "image-editor": (
    <g {...base}>
      <Photo x={16} y={30} w={88} h={66} />
      {/* área de recorte */}
      <g className="art-crop">
        <rect x="30" y="40" width="58" height="46" stroke={A} strokeDasharray="2 1.5" fill="rgba(54,226,216,.05)" />
        <line x1="49.3" y1="40" x2="49.3" y2="86" stroke={A} strokeWidth=".4" />
        <line x1="68.6" y1="40" x2="68.6" y2="86" stroke={A} strokeWidth=".4" />
        <line x1="30" y1="55.3" x2="88" y2="55.3" stroke={A} strokeWidth=".4" />
        <line x1="30" y1="70.6" x2="88" y2="70.6" stroke={A} strokeWidth=".4" />
        {[[30, 40, 1, 1], [88, 40, -1, 1], [30, 86, 1, -1], [88, 86, -1, -1]].map(([x, y, dx, dy]) => (
          <path key={`${x}${y}`} d={`M${x} ${y + 6 * dy} V${y} H${x + 6 * dx}`} stroke={A} strokeWidth="1.8" />
        ))}
      </g>
      {/* rotación */}
      <path d="M100 22 A14 14 0 0 1 108 36" stroke={G} />
      <path d="M105 34 L108 36 L110 32" stroke={G} />
      {/* deslizadores de ajuste */}
      {[[108, 0.65, "BRILLO"], [118, 0.4, "CONTRASTE"], [128, 0.8, "SATURACIÓN"]].map(([y, v, t]) => (
        <g key={t as string}>
          <text x="16" y={(y as number) + 1.6} fontSize="4" fill={G} stroke="none" fontFamily="var(--font-display), serif" letterSpacing=".5">{t}</text>
          <line x1="52" y1={y as number} x2="104" y2={y as number} stroke={G} />
          <line x1="52" y1={y as number} x2={52 + 52 * (v as number)} y2={y as number} stroke={A} />
          <rect x={50 + 52 * (v as number)} y={(y as number) - 2} width="4" height="4" transform={`rotate(45 ${52 + 52 * (v as number)} ${y})`} fill={F} stroke={A} />
        </g>
      ))}
      <text x="16" y="146" fontSize="4.5" fill={G} stroke="none" fontFamily="var(--font-body), serif">1920 × 1080 → 1080 × 1080</text>
    </g>
  ),

  /* Prensa hidráulica sobre una pila de PDF + manómetro */
  "pdf-compress": (
    <g {...base}>
      <path d="M20 20 H100 V30 H20 Z" fill={F} />
      <rect x="54" y="30" width="12" height="16" fill={F} />
      <path d="M24 30 V122 M96 30 V122" />
      <g className="art-press">
        <rect x="56" y="46" width="8" height="10" fill={F} stroke={G} />
        <path d="M30 56 H90 V62 H30 Z" fill={F} stroke={A} />
      </g>
      {/* pila */}
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M34 ${74 + i * 10} H86 L88 ${80 + i * 10} H32 Z`} fill={F} stroke={i === 0 ? A : L} />
      ))}
      <text x="52" y="72" fontSize="5" fill={A} stroke="none" fontFamily="var(--font-display), serif" letterSpacing="1">PDF</text>
      <path d="M16 122 H104 V130 H16 Z" fill={F} />
      {/* manómetro */}
      <circle cx="98" cy="14" r="9" fill={F} />
      <path d="M91 17 A8 8 0 0 1 105 17" stroke={G} />
      {[-60, -30, 0, 30, 60].map((d) => (
        <line key={d} x1="98" y1="8" x2="98" y2="6.5" stroke={G} transform={`rotate(${d} 98 14)`} />
      ))}
      <line className="art-needle" x1="98" y1="14" x2="98" y2="7.5" stroke={A} style={{ transformOrigin: "98px 14px" }} />
      <SizeBar x={30} y={142} w={34} fill={1} label="12 MB" color={G} />
      <SizeBar x={30} y={150} w={34} fill={0.3} label="3.6 MB" color={A} />
    </g>
  ),

  /* Tres hojas que convergen en una */
  "pdf-merge": (
    <g {...base}>
      <g className="art-merge-l"><Page x={6} y={18} w={30} h={40} lines={4} label="A" /></g>
      <g><Page x={45} y={12} w={30} h={40} lines={4} label="B" /></g>
      <g className="art-merge-r"><Page x={84} y={18} w={30} h={40} lines={4} label="C" /></g>
      <path d="M21 62 Q24 80 52 92" stroke={A} strokeDasharray="2 2" />
      <path d="M60 56 V90" stroke={A} strokeDasharray="2 2" />
      <path d="M99 62 Q96 80 68 92" stroke={A} strokeDasharray="2 2" />
      <path d="M56 88 L60 94 L64 88" stroke={A} />
      {/* documento unido con sombra de hojas */}
      <rect x="44" y="102" width="40" height="46" fill={F} stroke={G} />
      <rect x="40" y="99" width="40" height="46" fill={F} stroke={G} />
      <Page x={36} y={96} w={40} h={50} lines={5} label="A+B+C" />
      <circle cx="60" cy="94" r="2" fill={A} stroke="none" />
    </g>
  ),

  /* Tijeras cortando una hoja por la línea punteada */
  "pdf-split": (
    <g {...base}>
      <g className="art-split-top">
        <path d="M22 24 H88 L98 34 V74 H22 Z" fill={F} />
        <path d="M88 24 V34 H98" stroke={G} />
        {[34, 42, 50, 58, 66].map((y, i) => <line key={y} x1="28" x2={90 - (i % 3) * 8} y1={y} y2={y} stroke={G} />)}
        <text x="28" y="31" fontSize="4.5" fill={A} stroke="none" fontFamily="var(--font-display), serif">PÁG. 1–3</text>
      </g>
      <line x1="14" y1="80" x2="106" y2="80" stroke={A} strokeDasharray="3 2" />
      <g className="art-split-bottom">
        <path d="M22 86 H98 V134 H22 Z" fill={F} />
        {[96, 104, 112, 120].map((y, i) => <line key={y} x1="28" x2={90 - (i % 2) * 10} y1={y} y2={y} stroke={G} />)}
        <text x="28" y="93" fontSize="4.5" fill={A} stroke="none" fontFamily="var(--font-display), serif">PÁG. 4–8</text>
      </g>
      {/* tijeras */}
      <g className="art-scissors" transform="translate(86 80)">
        <g style={{ transformOrigin: "0 0" }} className="art-blade-a">
          <path d="M0 0 L22 -4 Q24 -2 22 0 Z" fill={F} stroke={L} />
          <circle cx="-8" cy="-6" r="5" fill={F} stroke={A} strokeWidth="1.2" />
          <line x1="-4" y1="-3" x2="0" y2="0" stroke={A} strokeWidth="1.2" />
        </g>
        <g style={{ transformOrigin: "0 0" }} className="art-blade-b">
          <path d="M0 0 L22 4 Q24 2 22 0 Z" fill={F} stroke={L} />
          <circle cx="-8" cy="6" r="5" fill={F} stroke={A} strokeWidth="1.2" />
          <line x1="-4" y1="3" x2="0" y2="0" stroke={A} strokeWidth="1.2" />
        </g>
        <circle cx="0" cy="0" r="1.3" fill={L} stroke="none" />
      </g>
      <text x="22" y="148" fontSize="4.5" fill={G} stroke="none" fontFamily="var(--font-body), serif">Rangos · cada N páginas</text>
    </g>
  ),

  /* Cuadrícula de miniaturas con una levantada */
  "pdf-organize": (
    <g {...base}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = 16 + (i % 3) * 31
        const y = 26 + Math.floor(i / 3) * 44
        if (i === 4) return <rect key={i} x={x} y={y} width="24" height="34" stroke={A} strokeDasharray="2 1.5" fill="rgba(54,226,216,.05)" />
        return (
          <g key={i}>
            <rect x={x} y={y} width="24" height="34" fill={F} />
            {[0, 1, 2, 3].map((k) => <line key={k} x1={x + 4} x2={x + 20 - (k % 2) * 5} y1={y + 8 + k * 6} y2={y + 8 + k * 6} stroke={G} />)}
            <text x={x + 10} y={y + 41} fontSize="4.5" fill={G} stroke="none" fontFamily="var(--font-display), serif">{i + 1}</text>
          </g>
        )
      })}
      {/* hoja en movimiento */}
      <g className="art-lift" transform="rotate(-12 70 120)">
        <rect x="58" y="102" width="24" height="34" fill={F} stroke={A} strokeWidth="1.1" />
        {[0, 1, 2, 3].map((k) => <line key={k} x1="62" x2={78 - (k % 2) * 5} y1={110 + k * 6} y2={110 + k * 6} stroke={A} strokeWidth=".7" />)}
        <path d="M76 132 l6 -2 l-2 6" stroke={A} />
      </g>
      {/* cursor de arrastre */}
      <path d="M86 128 L86 142 L89.5 138.5 L92 144 L94 143 L91.5 137.5 L96 137.5 Z" fill={F} stroke={L} />
      <path d="M48 114 Q54 104 60 108" stroke={A} strokeDasharray="1.5 1.5" />
      <path d="M57 106 L60 108 L57 110" stroke={A} />
    </g>
  ),

  /* Documento firmado con pluma estilográfica */
  "pdf-sign": (
    <g {...base}>
      <Page x={18} y={16} w={72} h={118} lines={8} />
      <line x1="26" y1="116" x2="70" y2="116" stroke={G} />
      <text x="26" y="122" fontSize="4" fill={G} stroke="none" fontFamily="var(--font-display), serif" letterSpacing=".6">FIRMA</text>
      {/* rúbrica */}
      <path
        className="art-sign"
        d="M28 112 C30 100 36 98 36 106 C36 114 32 114 34 106 C36 98 42 96 42 104 C42 110 46 108 48 102 C50 98 52 104 54 104 C58 104 58 98 62 100 C66 102 60 112 72 106"
        stroke={A}
        strokeWidth="1.2"
        pathLength={1}
      />
      {/* pluma */}
      <g transform="rotate(38 84 92)">
        <rect x="80" y="44" width="8" height="38" rx="1" fill={F} />
        <line x1="80" y1="52" x2="88" y2="52" stroke={G} />
        <line x1="88" y1="47" x2="90" y2="47" />
        <line x1="90" y1="47" x2="90" y2="62" />
        <path d="M80 82 L84 96 L88 82 Z" fill={F} stroke={A} />
        <line x1="84" y1="86" x2="84" y2="94" stroke={A} strokeWidth=".6" />
        <circle cx="84" cy="86" r=".9" fill={A} stroke="none" />
      </g>
      <circle cx="74" cy="106" r="1.1" fill={A} stroke="none" />
    </g>
  ),

  /* Sello estampando una marca de agua y número de página */
  "pdf-watermark": (
    <g {...base}>
      <Page x={18} y={40} w={84} h={104} lines={9} />
      <text x="60" y="96" textAnchor="middle" fontSize="8.5" fill="rgba(54,226,216,.35)" stroke="none" fontFamily="var(--font-display), serif" letterSpacing="1.5" transform="rotate(-38 60 93)">
        CONFIDENCIAL
      </text>
      <text x="60" y="139" textAnchor="middle" fontSize="5" fill={A} stroke="none" fontFamily="var(--font-display), serif" letterSpacing="1">— 3 —</text>
      {/* sello */}
      <g className="art-stamp">
        <path d="M54 6 H66 V14 Q66 16 70 18 H72 V24 H48 V18 H50 Q54 16 54 14 Z" fill={F} />
        <ellipse cx="60" cy="6" rx="7" ry="2.4" fill={F} />
        <rect x="46" y="24" width="28" height="4" fill={F} stroke={A} />
      </g>
      <path d="M56 32 v3 M60 31 v4 M64 32 v3" stroke={G} />
    </g>
  ),

  /* Fotos entrando en un PDF */
  "pdf-convert-to": (
    <g {...base}>
      <g transform="rotate(-10 30 40)"><Photo x={10} y={20} w={36} h={28} /></g>
      <g transform="rotate(6 34 72)"><Photo x={14} y={58} w={36} h={28} /></g>
      <Photo x={8} y={96} w={36} h={28} />
      <g className="art-flow">
        <Arrow x1={52} y1={44} x2={64} y2={64} />
        <Arrow x1={54} y1={76} x2={64} y2={76} />
        <Arrow x1={50} y1={108} x2={64} y2={88} />
      </g>
      <Page x={68} y={46} w={44} h={60} lines={0} label="PDF" />
      <rect x="73" y="60" width="34" height="11" fill="none" stroke={A} strokeWidth=".6" />
      <rect x="73" y="74" width="34" height="11" fill="none" stroke={A} strokeWidth=".6" />
      <rect x="73" y="88" width="34" height="11" fill="none" stroke={A} strokeWidth=".6" />
      <text x="70" y="118" fontSize="4.5" fill={G} stroke="none" fontFamily="var(--font-body), serif">3 imágenes → 1 PDF</text>
    </g>
  ),

  /* PDF expulsando páginas como imágenes */
  "pdf-convert-from": (
    <g {...base}>
      <Page x={8} y={46} w={44} h={60} lines={6} label="PDF" />
      <g className="art-flow">
        <Arrow x1={56} y1={64} x2={68} y2={44} />
        <Arrow x1={56} y1={76} x2={68} y2={76} />
        <Arrow x1={56} y1={88} x2={68} y2={108} />
      </g>
      <g transform="rotate(8 92 36)"><Photo x={72} y={22} w={36} h={28} accent /></g>
      <Photo x={74} y={62} w={36} h={28} accent />
      <g transform="rotate(-6 92 114)"><Photo x={72} y={100} w={36} h={28} accent /></g>
      <g fontSize="4" fill={A} stroke="none" fontFamily="var(--font-display), serif">
        <text x="76" y="56" transform="rotate(8 92 36)">PNG</text>
        <text x="76" y="96">JPG</text>
        <text x="74" y="134" transform="rotate(-6 92 114)">PNG</text>
      </g>
    </g>
  ),

  /* Micrófono de estudio con onda de voz */
  recorder: (
    <g {...base}>
      {/* cápsula */}
      <rect x="44" y="14" width="32" height="56" rx="16" fill={F} />
      {[24, 30, 36, 42, 48, 54, 60].map((y) => <line key={y} x1="48" x2="72" y1={y} y2={y} stroke={G} />)}
      {[52, 56, 60, 64, 68].map((x) => <line key={x} x1={x} x2={x} y1="18" y2="66" stroke={G} strokeWidth=".4" />)}
      <rect x="42" y="38" width="36" height="5" fill={F} stroke={A} />
      {/* horquilla */}
      <path d="M36 40 V50 Q36 80 60 80 Q84 80 84 50 V40" />
      <line x1="60" y1="80" x2="60" y2="98" />
      <path d="M44 98 H76 L72 104 H48 Z" fill={F} />
      {/* luz de grabación */}
      <circle className="art-rec" cx="96" cy="22" r="3" fill="#ef4444" stroke="none" />
      <text x="101" y="24" fontSize="5" fill={L} stroke="none" fontFamily="var(--font-display), serif">REC</text>
      {/* forma de onda */}
      <g className="art-wave">
        {Array.from({ length: 33 }).map((_, i) => {
          const h = Math.round((2 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.33)) * 16) * 10) / 10
          return <line key={i} x1={12 + i * 3} x2={12 + i * 3} y1={128 - h} y2={128 + h} stroke={i > 8 && i < 24 ? A : G} strokeWidth="1.3" />
        })}
      </g>
      <line x1="40" y1="108" x2="40" y2="148" stroke={A} strokeWidth=".5" />
      <line x1="84" y1="108" x2="84" y2="148" stroke={A} strokeWidth=".5" />
      <text x="12" y="155" fontSize="4.5" fill={G} stroke="none" fontFamily="var(--font-body), serif">00:42 · MP3 / WAV</text>
    </g>
  ),
}

export function ToolArt({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 160" className={className} aria-hidden>
      {ART[id] ?? null}
    </svg>
  )
}
