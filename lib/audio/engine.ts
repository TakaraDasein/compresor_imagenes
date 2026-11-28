/**
 * Motor de audio 100% local: decodificación, efectos (Web Audio API / OfflineAudioContext)
 * y exportación a WAV / MP3. Nada sale del navegador.
 */

export interface AudioFx {
  /** recorte en segundos */
  trimStart: number
  trimEnd: number
  /** ganancia en dB */
  gainDb: number
  normalize: boolean
  /** filtro paso alto (Hz, 0 = apagado) para quitar ruido grave/zumbido */
  highpass: number
  /** filtro paso bajo (Hz, 0 = apagado) para quitar siseo */
  lowpass: number
  /** compresor de voz (suaviza picos) */
  compressor: boolean
  /** puerta de ruido: silencia por debajo de este umbral (dB, -100 = apagado) */
  noiseGateDb: number
  fadeIn: number
  fadeOut: number
  /** velocidad / tono (0.5 – 2) */
  speed: number
  echo: number // 0..1
  reverb: number // 0..1
  preset: "none" | "telephone" | "radio" | "robot" | "cave"
}

export const DEFAULT_FX: AudioFx = {
  trimStart: 0,
  trimEnd: 0,
  gainDb: 0,
  normalize: false,
  highpass: 0,
  lowpass: 0,
  compressor: false,
  noiseGateDb: -100,
  fadeIn: 0,
  fadeOut: 0,
  speed: 1,
  echo: 0,
  reverb: 0,
  preset: "none",
}

export async function decodeBlob(blob: Blob): Promise<AudioBuffer> {
  const ctx = new AudioContext()
  try {
    return await ctx.decodeAudioData(await blob.arrayBuffer())
  } finally {
    ctx.close()
  }
}

function impulse(ctx: BaseAudioContext, seconds: number, decay: number) {
  const len = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
  }
  return buf
}

function sliceBuffer(src: AudioBuffer, start: number, end: number): AudioBuffer {
  const s = Math.max(0, Math.floor(start * src.sampleRate))
  const e = Math.min(src.length, Math.floor((end || src.duration) * src.sampleRate))
  const len = Math.max(1, e - s)
  const out = new AudioBuffer({ length: len, numberOfChannels: src.numberOfChannels, sampleRate: src.sampleRate })
  for (let c = 0; c < src.numberOfChannels; c++) out.copyToChannel(src.getChannelData(c).subarray(s, e), c)
  return out
}

/** Aplica la cadena de efectos y devuelve un AudioBuffer nuevo. */
export async function renderFx(src: AudioBuffer, fx: AudioFx): Promise<AudioBuffer> {
  const input = sliceBuffer(src, fx.trimStart, fx.trimEnd)
  const tail = fx.reverb > 0 || fx.echo > 0 || fx.preset === "cave" ? 2 : 0
  const duration = input.duration / fx.speed + tail
  const ctx = new OfflineAudioContext(input.numberOfChannels, Math.ceil(duration * input.sampleRate), input.sampleRate)

  const source = ctx.createBufferSource()
  source.buffer = input
  source.playbackRate.value = fx.speed

  let node: AudioNode = source
  const chain = (n: AudioNode) => {
    node.connect(n)
    node = n
  }

  if (fx.highpass > 0) {
    const f = ctx.createBiquadFilter()
    f.type = "highpass"
    f.frequency.value = fx.highpass
    chain(f)
  }
  if (fx.lowpass > 0) {
    const f = ctx.createBiquadFilter()
    f.type = "lowpass"
    f.frequency.value = fx.lowpass
    chain(f)
  }

  // Presets de voz
  if (fx.preset === "telephone" || fx.preset === "radio") {
    const bp = ctx.createBiquadFilter()
    bp.type = "bandpass"
    bp.frequency.value = fx.preset === "telephone" ? 1700 : 2200
    bp.Q.value = fx.preset === "telephone" ? 1.2 : 0.7
    chain(bp)
    const ws = ctx.createWaveShaper()
    const curve = new Float32Array(1024)
    const k = fx.preset === "radio" ? 8 : 3
    for (let i = 0; i < 1024; i++) {
      const x = (i / 1023) * 2 - 1
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x))
    }
    ws.curve = curve
    chain(ws)
  }
  if (fx.preset === "robot") {
    const osc = ctx.createOscillator()
    osc.frequency.value = 50
    const mod = ctx.createGain()
    mod.gain.value = 0
    osc.connect(mod.gain)
    osc.start()
    chain(mod)
  }

  if (fx.compressor) {
    const c = ctx.createDynamicsCompressor()
    c.threshold.value = -24
    c.knee.value = 20
    c.ratio.value = 4
    c.attack.value = 0.005
    c.release.value = 0.2
    chain(c)
  }

  // Ganancia + fades
  const g = ctx.createGain()
  const lin = Math.pow(10, fx.gainDb / 20)
  const playDur = input.duration / fx.speed
  g.gain.setValueAtTime(fx.fadeIn > 0 ? 0 : lin, 0)
  if (fx.fadeIn > 0) g.gain.linearRampToValueAtTime(lin, Math.min(fx.fadeIn, playDur))
  if (fx.fadeOut > 0) {
    g.gain.setValueAtTime(lin, Math.max(0, playDur - fx.fadeOut))
    g.gain.linearRampToValueAtTime(0, playDur)
  }
  chain(g)

  const out = ctx.destination
  node.connect(out)

  // Envíos en paralelo: eco y reverb
  if (fx.echo > 0) {
    const d = ctx.createDelay(2)
    d.delayTime.value = 0.28
    const fb = ctx.createGain()
    fb.gain.value = fx.echo * 0.6
    const wet = ctx.createGain()
    wet.gain.value = fx.echo
    node.connect(d)
    d.connect(fb)
    fb.connect(d)
    d.connect(wet)
    wet.connect(out)
  }
  const rv = fx.preset === "cave" ? Math.max(fx.reverb, 0.7) : fx.reverb
  if (rv > 0) {
    const conv = ctx.createConvolver()
    conv.buffer = impulse(ctx, fx.preset === "cave" ? 3.5 : 2, fx.preset === "cave" ? 2 : 3)
    const wet = ctx.createGain()
    wet.gain.value = rv
    node.connect(conv)
    conv.connect(wet)
    wet.connect(out)
  }

  source.start()
  let rendered = await ctx.startRendering()

  if (fx.noiseGateDb > -100) rendered = noiseGate(rendered, fx.noiseGateDb)
  if (fx.normalize) rendered = normalize(rendered)
  return rendered
}

function normalize(buf: AudioBuffer, target = 0.98): AudioBuffer {
  let peak = 0
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]))
  }
  if (peak === 0) return buf
  const k = target / peak
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c)
    for (let i = 0; i < d.length; i++) d[i] *= k
  }
  return buf
}

function noiseGate(buf: AudioBuffer, thresholdDb: number): AudioBuffer {
  const thr = Math.pow(10, thresholdDb / 20)
  const win = Math.floor(buf.sampleRate * 0.02)
  const attack = 1 / (buf.sampleRate * 0.005)
  const release = 1 / (buf.sampleRate * 0.08)
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c)
    let env = 0
    let gate = 0
    let sum = 0
    const sq = new Float32Array(d.length)
    for (let i = 0; i < d.length; i++) {
      sq[i] = d[i] * d[i]
      sum += sq[i]
      if (i >= win) sum -= sq[i - win]
      env = Math.sqrt(Math.max(0, sum) / win)
      const open = env > thr ? 1 : 0
      gate += open > gate ? attack : -release
      gate = Math.min(1, Math.max(0, gate))
      d[i] *= gate
    }
  }
  return buf
}

/** Picos para dibujar la forma de onda. */
export function peaks(buf: AudioBuffer, buckets: number): Float32Array {
  const d = buf.getChannelData(0)
  const step = Math.max(1, Math.floor(d.length / buckets))
  const out = new Float32Array(buckets)
  for (let b = 0; b < buckets; b++) {
    let m = 0
    const s = b * step
    for (let i = s; i < Math.min(d.length, s + step); i++) m = Math.max(m, Math.abs(d[i]))
    out[b] = m
  }
  return out
}

/** Codifica un AudioBuffer a WAV PCM 16-bit. */
export function encodeWav(buf: AudioBuffer): Blob {
  const ch = buf.numberOfChannels
  const len = buf.length * ch * 2
  const view = new DataView(new ArrayBuffer(44 + len))
  const w = (o: number, s: string) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)))
  w(0, "RIFF")
  view.setUint32(4, 36 + len, true)
  w(8, "WAVE")
  w(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, ch, true)
  view.setUint32(24, buf.sampleRate, true)
  view.setUint32(28, buf.sampleRate * ch * 2, true)
  view.setUint16(32, ch * 2, true)
  view.setUint16(34, 16, true)
  w(36, "data")
  view.setUint32(40, len, true)
  const chans = Array.from({ length: ch }, (_, c) => buf.getChannelData(c))
  let o = 44
  for (let i = 0; i < buf.length; i++) {
    for (let c = 0; c < ch; c++) {
      const s = Math.max(-1, Math.min(1, chans[c][i]))
      view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      o += 2
    }
  }
  return new Blob([view], { type: "audio/wav" })
}

function toInt16(f: Float32Array) {
  const out = new Int16Array(f.length)
  for (let i = 0; i < f.length; i++) {
    const s = Math.max(-1, Math.min(1, f[i]))
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff
  }
  return out
}

/** Codifica a MP3 con lamejs (carga diferida). */
export async function encodeMp3(buf: AudioBuffer, kbps = 192): Promise<Blob> {
  const { Mp3Encoder } = await import("@breezystack/lamejs")
  const ch = Math.min(2, buf.numberOfChannels)
  const enc = new Mp3Encoder(ch, buf.sampleRate, kbps)
  const left = toInt16(buf.getChannelData(0))
  const right = ch > 1 ? toInt16(buf.getChannelData(1)) : undefined
  const parts: BlobPart[] = []
  const block = 1152
  for (let i = 0; i < left.length; i += block) {
    const l = left.subarray(i, i + block)
    const r = right?.subarray(i, i + block)
    const mp3 = r ? enc.encodeBuffer(l, r) : enc.encodeBuffer(l)
    if (mp3.length) parts.push(new Uint8Array(mp3))
    // ceder al hilo principal en archivos largos
    if (i % (block * 400) === 0) await new Promise((r) => setTimeout(r))
  }
  const end = enc.flush()
  if (end.length) parts.push(new Uint8Array(end))
  return new Blob(parts, { type: "audio/mpeg" })
}

export function formatTime(s: number) {
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  const cs = Math.floor((s % 1) * 10)
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${cs}`
}
