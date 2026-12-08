import { loadFonts } from './textures'

export type Product = 'mug' | 'diary' | 'tote' | 'cards'

const DISPLAY = '"Bricolage Grotesque Variable", system-ui, sans-serif'
const MONO = '"JetBrains Mono", ui-monospace, monospace'
const SERIF = '"Instrument Serif", Georgia, serif'

/** Fits text to a max width by shrinking the font size. Returns the size used. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: string, family: string, size: number, maxW: number) {
  let s = size
  ctx.font = `${weight} ${s}px ${family}`
  while (ctx.measureText(text).width > maxW && s > 12) {
    s -= 4
    ctx.font = `${weight} ${s}px ${family}`
  }
  return s
}

function monogram(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, letter: string) {
  ctx.save()
  const ink = ctx.fillStyle
  ctx.lineWidth = r * 0.07
  ctx.strokeStyle = ink
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y, r * 0.84, 0, Math.PI * 2)
  ctx.lineWidth = r * 0.02
  ctx.stroke()
  ctx.font = `italic 400 ${r * 1.25}px ${SERIF}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(letter, x, y + r * 0.06)
  ctx.restore()
}

/* ---------------------------- uploaded logos ---------------------------- */

export type LogoArt = {
  /** the logo exactly as uploaded (for full-colour printing) */
  colour: HTMLCanvasElement
  /** a white, single-ink version (for screen-print style, tinted by the chosen ink) */
  mask: HTMLCanvasElement
}

/**
 * Reads an uploaded logo into two printable versions. Transparent PNG/SVG logos use
 * their alpha; flat JPGs on a light background are separated by darkness, the way a
 * print shop would pull a one-colour film from artwork.
 */
export async function prepareLogo(file: File): Promise<LogoArt> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    const nw = img.naturalWidth || 1024
    const nh = img.naturalHeight || 1024
    const k = Math.min(1, 1024 / Math.max(nw, nh))
    const w = Math.max(1, Math.round(nw * k))
    const h = Math.max(1, Math.round(nh * k))
    const colour = document.createElement('canvas')
    colour.width = w
    colour.height = h
    const cc = colour.getContext('2d', { willReadFrequently: true })!
    cc.drawImage(img, 0, 0, w, h)
    const data = cc.getImageData(0, 0, w, h)
    const px = data.data
    let see = 0
    for (let i = 3; i < px.length; i += 4) if (px[i] < 250) see++
    const transparent = see / (w * h) > 0.02

    if (!transparent) {
      // knock out the light background so the colour version sits on the product too
      for (let i = 0; i < px.length; i += 4) {
        const lum = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255
        px[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (0.96 - lum) / 0.12)))
      }
      cc.putImageData(data, 0, 0)
    }
    const mask = document.createElement('canvas')
    mask.width = w
    mask.height = h
    const mc = mask.getContext('2d')!
    const md = mc.createImageData(w, h)
    for (let i = 0; i < px.length; i += 4) {
      const lum = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255
      // on transparent logos every visible pixel prints; very light marks print lighter
      const a = (px[i + 3] / 255) * (transparent ? Math.min(1, 1.25 - lum * 0.5) : 1)
      md.data[i] = md.data[i + 1] = md.data[i + 2] = 255
      md.data[i + 3] = Math.round(a * 255)
    }
    mc.putImageData(md, 0, 0)
    return { colour, mask }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export type ArtOptions = { logo?: LogoArt | null; fullColour?: boolean; inkHex?: string }

/** The brand mark: the uploaded logo, contained in a box centred on (x, y), or the monogram. */
function mark(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, letter: string, opts: ArtOptions, boost = 1) {
  if (!opts.logo) return monogram(ctx, x, y, r, letter)
  const src = opts.fullColour ? opts.logo.colour : opts.logo.mask
  const box = r * 2.3 * boost
  const s = Math.min(box / src.width, box / src.height)
  const w = src.width * s
  const h = src.height * s
  // in ink mode the white mask is tinted by the 3D material, exactly like the text
  ctx.drawImage(src, x - w / 2, y - h / 2, w, h)
}

/**
 * Draws the customer's artwork in WHITE on a transparent canvas. The 3D material
 * tints it with the chosen ink (or turns it into metallic foil), so one drawing
 * serves every colour.
 */
export async function drawArtwork(
  canvas: HTMLCanvasElement,
  product: Product,
  name: string,
  tagline: string,
  variant: 'front' | 'back' = 'front',
  opts: ArtOptions = {},
) {
  await loadFonts()
  const brand = name.trim() || 'Your Brand'
  const tag = tagline.trim()
  const letter = brand.charAt(0).toUpperCase()
  const ctx = canvas.getContext('2d')!
  const size: Record<Product, [number, number]> = {
    mug: [1400, 1000],
    diary: [1024, 1434],
    tote: [1100, 1200],
    cards: [1750, 1000],
  }
  const [W, H] = size[product]
  canvas.width = W
  canvas.height = H
  ctx.clearRect(0, 0, W, H)
  // ink mode draws white and lets the material tint it; full colour paints the real ink
  const text = opts.fullColour ? opts.inkHex ?? '#27287a' : '#fff'
  ctx.fillStyle = text
  ctx.strokeStyle = text
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  if (product === 'mug') {
    mark(ctx, W / 2, 300, 150, letter, opts)
    fit(ctx, brand, '800', DISPLAY, 190, W * 0.82)
    ctx.fillText(brand, W / 2, 680)
    if (tag) {
      fit(ctx, tag.toUpperCase(), '500', MONO, 46, W * 0.7)
      ctx.fillText(tag.toUpperCase(), W / 2, 790)
    }
  }

  if (product === 'diary') {
    ctx.lineWidth = 6
    ctx.strokeRect(70, 70, W - 140, H - 140)
    ctx.lineWidth = 2
    ctx.strokeRect(92, 92, W - 184, H - 184)
    mark(ctx, W / 2, 460, 120, letter, opts, 1.4)
    fit(ctx, brand, '800', DISPLAY, 150, W * 0.74)
    ctx.fillText(brand, W / 2, 790)
    ctx.fillRect(W / 2 - 90, 850, 180, 4)
    if (tag) {
      fit(ctx, tag.toUpperCase(), '500', MONO, 40, W * 0.66)
      ctx.fillText(tag.toUpperCase(), W / 2, 930)
    }
    ctx.font = `500 30px ${MONO}`
    ctx.fillText(String(new Date().getFullYear() + 1), W / 2, H - 170)
  }

  if (product === 'tote') {
    mark(ctx, W / 2, 420, 220, letter, opts)
    fit(ctx, brand, '800', DISPLAY, 170, W * 0.8)
    ctx.fillText(brand, W / 2, 870)
    if (tag) {
      ctx.font = `italic 400 84px ${SERIF}`
      fit(ctx, tag, 'italic 400', SERIF, 84, W * 0.75)
      ctx.fillText(tag, W / 2, 980)
    }
  }

  if (product === 'cards') {
    if (variant === 'back') {
      ctx.textBaseline = 'middle'
      mark(ctx, W / 2, H / 2 - 120, 130, letter, opts)
      fit(ctx, brand, '800', DISPLAY, 150, W * 0.8)
      ctx.fillText(brand, W / 2, H / 2 + 150)
    } else {
      ctx.textAlign = 'left'
      fit(ctx, brand, '800', DISPLAY, 140, W * 0.62)
      ctx.fillText(brand, 130, 300)
      if (tag) {
        fit(ctx, tag, 'italic 400', SERIF, 80, W * 0.6)
        ctx.fillText(tag, 130, 400)
      }
      ctx.font = `500 40px ${MONO}`
      ctx.globalAlpha = 0.85
      ctx.fillText('YOUR NAME · DESIGNATION', 130, 700)
      ctx.fillText('+91 00000 00000 · hello@yourbrand.in', 130, 770)
      ctx.globalAlpha = 1
      ctx.fillRect(130, 600, 260, 5)
      mark(ctx, W - 300, 320, 150, letter, opts)
    }
  }
  return canvas
}
