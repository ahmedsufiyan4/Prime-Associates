import * as THREE from 'three'
import QRCode from 'qrcode'

export const INK = {
  navy: '#27287a',
  navyDeep: '#15164a',
  red: '#e2231f',
  cyan: '#0091e9',
  magenta: '#e2187a',
  yellow: '#f9e70a',
  key: '#1e1e24',
  paper: '#faf8f4',
}

const DISPLAY = '"Bricolage Grotesque Variable", system-ui, sans-serif'
const MONO = '"JetBrains Mono", ui-monospace, monospace'

let fontsReady: Promise<unknown> | null = null
export function loadFonts() {
  fontsReady ??= Promise.all([
    document.fonts.load(`800 100px ${DISPLAY}`),
    document.fonts.load(`600 100px ${DISPLAY}`),
    document.fonts.load(`500 40px ${MONO}`),
    document.fonts.load(`italic 400 80px "Instrument Serif"`),
  ]).catch(() => undefined)
  return fontsReady
}

const imageCache = new Map<string, Promise<HTMLImageElement>>()
export function loadImage(src: string) {
  if (!imageCache.has(src)) {
    imageCache.set(
      src,
      new Promise((res, rej) => {
        const i = new Image()
        i.decoding = 'async'
        i.onload = () => res(i)
        i.onerror = rej
        i.src = src
      }),
    )
  }
  return imageCache.get(src)!
}

export function canvasTexture(canvas: HTMLCanvasElement, anisotropy = 8) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = anisotropy
  return t
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function inkSquares(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, gap: number, k = INK.key) {
  ;[INK.cyan, INK.magenta, INK.yellow, k].forEach((c, i) => {
    ctx.fillStyle = c
    rr(ctx, x + i * (s + gap), y, s, s, s * 0.14)
    ctx.fill()
  })
}

function regMark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.fillStyle = color
  ctx.lineWidth = Math.max(2, r * 0.09)
  ctx.beginPath()
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x - r, y)
  ctx.lineTo(x + r, y)
  ctx.moveTo(x, y - r)
  ctx.lineTo(x, y + r)
  ctx.stroke()
  ctx.restore()
}

function halftoneBand(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, step = 18) {
  ctx.save()
  ctx.fillStyle = color
  for (let yy = y; yy < y + h; yy += step) {
    for (let xx = x + ((yy / step) % 2) * (step / 2); xx < x + w; xx += step) {
      const t = (xx - x) / w // fade left → right
      const r = step * 0.42 * t
      if (r < 0.6) continue
      ctx.beginPath()
      ctx.arc(xx, yy, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

/** The front of the Prime ID card (portrait CR80 proportions). */
export async function drawCardFront(canvas: HTMLCanvasElement) {
  const W = (canvas.width = 1024)
  const H = (canvas.height = 1624)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  // navy header band with halftone gradient
  const bandH = 470
  ctx.fillStyle = INK.navy
  ctx.fillRect(0, 0, W, bandH)
  halftoneBand(ctx, 0, 0, W, bandH, '#3a3ca8', 22)
  // slot cut-out sits at the top; keep that area clean
  ctx.fillStyle = INK.navy
  rr(ctx, W / 2 - 230, 40, 460, 150, 40)
  ctx.fill()

  await loadFonts()
  ctx.fillStyle = '#ffffff'
  ctx.font = `500 30px ${MONO}`
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('ALL ACCESS PASS', 70, 300)
  ctx.globalAlpha = 0.65
  ctx.fillText('No. 0001 · Indiranagar, BLR', 70, 345)
  ctx.globalAlpha = 1
  inkSquares(ctx, 70, 385, 40, 14, '#ffffff')
  ctx.font = `800 118px ${DISPLAY}`
  ctx.textAlign = 'right'
  ctx.fillText('PA', W - 70, 425)
  ctx.textAlign = 'left'

  // logo
  try {
    const logo = await loadImage('/media/brand/logo.png')
    const lw = 640
    const lh = (logo.height / logo.width) * lw
    ctx.drawImage(logo, (W - lw) / 2, bandH + 70, lw, lh)
  } catch {
    ctx.fillStyle = INK.navy
    ctx.font = `800 150px ${DISPLAY}`
    ctx.fillText('Prime', 190, bandH + 260)
  }

  // tagline
  const ty = bandH + 560
  ctx.font = `800 104px ${DISPLAY}`
  ctx.fillStyle = INK.navy
  ctx.fillText('Quality.', 70, ty)
  ctx.fillText('Precision.', 70, ty + 104)
  ctx.font = `italic 400 120px "Instrument Serif", Georgia, serif`
  ctx.fillStyle = INK.red
  ctx.fillText('Perfection.', 70, ty + 212)

  // colour control strip, the bar printers use to check ink density
  const sy = H - 210
  const cols = [INK.cyan, INK.magenta, INK.yellow, INK.key]
  const tints = [1, 0.6, 0.3]
  const cw = (W - 140) / (cols.length * tints.length)
  cols.forEach((c, i) =>
    tints.forEach((t, j) => {
      ctx.globalAlpha = t
      ctx.fillStyle = c
      ctx.fillRect(70 + (i * tints.length + j) * cw, sy, cw - 4, 46)
    }),
  )
  ctx.globalAlpha = 1
  ctx.fillStyle = INK.navy
  ctx.font = `500 26px ${MONO}`
  ctx.fillText('DESIGN · PRINT · BRAND', 70, H - 100)
  // barcode
  let bx = W - 330
  for (let i = 0; i < 46; i++) {
    const bw = [2, 3, 5, 2, 4][(i * 7) % 5]
    ctx.fillRect(bx, H - 128, bw, 44)
    bx += bw + 3
  }
  regMark(ctx, W - 60, bandH + 60, 22, INK.navy)
  regMark(ctx, 60, H - 255, 22, INK.navy)
  return canvas
}

/** The back of the card: a working WhatsApp QR code and contact details. */
export async function drawCardBack(canvas: HTMLCanvasElement, qrText: string) {
  const W = (canvas.width = 1024)
  const H = (canvas.height = 1624)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = INK.navy
  ctx.fillRect(0, 0, W, H)
  halftoneBand(ctx, 0, H - 520, W, 520, '#34359c', 22)
  await loadFonts()

  ctx.fillStyle = '#ffffff'
  ctx.font = `500 30px ${MONO}`
  ctx.fillText('SCAN TO CHAT', 90, 330)
  ctx.globalAlpha = 0.6
  ctx.fillText('WhatsApp · Prime Associates', 90, 375)
  ctx.globalAlpha = 1

  // QR
  const qr = QRCode.create(qrText, { errorCorrectionLevel: 'M' })
  const n = qr.modules.size
  const box = 720
  const quiet = 44
  const px = (box - quiet * 2) / n
  const qx = (W - box) / 2
  const qy = 430
  ctx.fillStyle = '#ffffff'
  rr(ctx, qx, qy, box, box, 40)
  ctx.fill()
  ctx.fillStyle = INK.navyDeep
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (qr.modules.get(r, c)) {
        rr(ctx, qx + quiet + c * px, qy + quiet + r * px, px + 0.6, px + 0.6, px * 0.22)
        ctx.fill()
      }

  ctx.fillStyle = '#ffffff'
  ctx.font = `800 84px ${DISPLAY}`
  ctx.fillText('+91 98450 63655', 90, qy + box + 150)
  ctx.font = `500 32px ${MONO}`
  ctx.globalAlpha = 0.8
  ctx.fillText('prime.a9b@gmail.com', 90, qy + box + 215)
  ctx.fillText('Indiranagar 2nd Stage, Bengaluru', 90, qy + box + 262)
  ctx.globalAlpha = 1
  inkSquares(ctx, 90, H - 150, 42, 14, '#ffffff')
  ctx.font = `italic 400 64px "Instrument Serif", Georgia, serif`
  ctx.textAlign = 'right'
  ctx.fillText('under one roof.', W - 90, H - 112)
  ctx.textAlign = 'left'
  return canvas
}

/** Woven lanyard strap: repeats along its length. */
export async function drawStrap(canvas: HTMLCanvasElement) {
  const W = (canvas.width = 1024)
  const H = (canvas.height = 128)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = INK.navy
  ctx.fillRect(0, 0, W, H)
  // woven texture
  ctx.globalAlpha = 0.08
  ctx.fillStyle = '#ffffff'
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1)
  ctx.globalAlpha = 1
  await loadFonts()
  ctx.fillStyle = '#ffffff'
  ctx.font = `800 64px ${DISPLAY}`
  ctx.textBaseline = 'middle'
  ctx.fillText('PRIME ASSOCIATES', 40, H / 2 + 4)
  const tw = ctx.measureText('PRIME ASSOCIATES').width
  inkSquares(ctx, 40 + tw + 44, H / 2 - 17, 34, 10, '#ffffff')
  // edge stitching
  ctx.fillStyle = INK.magenta
  ctx.fillRect(0, 0, W, 6)
  ctx.fillRect(0, H - 6, W, 6)
  return canvas
}

/** Soft blurred shadow sprite. */
export function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128)
  g.addColorStop(0, 'rgba(21,22,74,0.55)')
  g.addColorStop(0.55, 'rgba(21,22,74,0.18)')
  g.addColorStop(1, 'rgba(21,22,74,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
