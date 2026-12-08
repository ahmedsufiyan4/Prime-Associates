// Builds optimised, web-ready media from the raw photos in /works, /img and /assets-src.
// Run with:  npm run media
// Output goes to /public/media (served as-is by Vite).
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'public', 'media')
const WORK_OUT = path.join(OUT, 'work')

// The raw WhatsApp export and Humana renders live inside zip files in /works.
// We extract them to a temp folder first (see README), or read them from /works directly.
const SRC_WA = process.env.WA_DIR || path.join(ROOT, 'works', '_extracted', 'wa')
const SRC_HUMANA = process.env.HUMANA_DIR || path.join(ROOT, 'works', '_extracted', 'humana', 'Humana Pictures')

const wa = (t) => path.join(SRC_WA, `WhatsApp Image 2026-12-03 at ${t}.jpeg`)
const hu = (n) => path.join(SRC_HUMANA, n)
const img = (n) => path.join(ROOT, 'img', n)

/** [slug, source, sizes[]] */
const JOBS = [
  // Humana × Startek — workplace branding
  ['humana-lobby', hu('Office Lobby.png'), [900, 1800]],
  ['humana-pillars', hu('Office view right side_4_4k.png'), [900, 1800]],
  ['humana-pillars-close', hu('Office view right side_3_4k.png'), [900, 1600]],
  ['humana-pillars-wide', hu('office_view_2_4k.png'), [900, 1800]],
  ['humana-wall-wide', hu('Left window side wall_1_90view_4k.png'), [900, 1800]],
  ['humana-wall-1', hu('Left window side wall_1.png'), [900, 1800]],
  ['humana-wall-values', hu('Left window side wall_2.png'), [900, 1800]],
  ['humana-wall-collage', hu('Left window side wall_2_90view.png'), [900, 1600]],
  ['humana-entrance-wall', hu('Entrance side wall_01.png'), [900, 1800]],
  // Event branding
  ['humana-flag', wa('10.28.50 PM'), [700, 1100]],
  ['humana-flag-desk', wa('10.28.55 PM (3)'), [900, 1170]],
  ['humana-floor-flags', wa('10.28.55 PM'), [900, 1170]],
  ['humana-bunting-ceiling', wa('10.28.56 PM'), [900, 1170]],
  ['humana-bunting', wa('10.28.54 PM (3)'), [900, 1120]],
  // Design studio
  ['humana-banner-design', wa('10.28.54 PM (1)'), [900, 1600]],
  ['humana-live-banner', wa('10.28.54 PM'), [900, 1600]],
  ['startek-badge-design', wa('10.28.54 PM (2)'), [600, 900]],
  ['scps-workbook-design', wa('10.28.53 PM'), [900, 1600]],
  // ID cards & lanyards
  ['moder-lanyard-yellow', wa('10.28.56 PM (1)'), [600, 720]],
  ['moder-lanyard-orange', wa('10.28.56 PM (2)'), [600, 720]],
  ['moder-lanyard-blue', wa('10.28.56 PM (3)'), [600, 720]],
  ['moder-lanyard-id', wa('10.28.57 PM (2)'), [585]],
  ['moder-id-cards', wa('10.28.49 PM (3)'), [600, 900]],
  ['avanze-id-cards', wa('10.28.49 PM (2)'), [600, 900]],
  ['startek-lanyard-yellow', wa('10.28.57 PM (3)'), [600, 900]],
  ['startek-lanyard-blue', wa('10.28.57 PM'), [600, 960]],
  ['id-cards', img('id.png'), [775]],
  // Merchandise & gifting
  ['scps-cap', wa('10.28.49 PM (1)'), [581]],
  ['scps-bag', wa('10.28.58 PM'), [600, 1200]],
  ['startek-diary', wa('10.28.57 PM (1)'), [600, 899]],
  ['startek-mug', img('Mug.png'), [548]],
  ['startek-tshirt', img('Ts.png'), [786]],
  ['startek-womens-day', img('badge.png'), [569]],
  ['archwell-pen', img('stat.png'), [516]],
  // Print, binding & signage
  ['print-books', img('bin.png'), [900, 1237]],
  ['spiral-binding', img('pc.png'), [486]],
  ['fire-order-signage', img('sign1.png'), [631]],
  ['entry-signage', img('lam.png'), [671]],
]

async function ensureDir(d) {
  await mkdir(d, { recursive: true })
}

async function buildWork() {
  await ensureDir(WORK_OUT)
  const manifest = {}
  for (const [slug, src, sizes] of JOBS) {
    if (!existsSync(src)) {
      console.warn('  ! missing', src)
      continue
    }
    const meta = await sharp(src).metadata()
    const ratio = +(meta.width / meta.height).toFixed(4)
    for (const w of sizes) {
      const width = Math.min(w, meta.width)
      await sharp(src)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .webp({ quality: 78, effort: 5 })
        .toFile(path.join(WORK_OUT, `${slug}-${w}.webp`))
    }
    // tiny blurred placeholder (inline-able)
    const lqip = await sharp(src).rotate().resize({ width: 24 }).flatten({ background: '#ffffff' }).webp({ quality: 40 }).toBuffer()
    manifest[slug] = { ratio, sizes, lqip: `data:image/webp;base64,${lqip.toString('base64')}` }
    console.log('  ✓', slug)
  }
  await writeFile(path.join(ROOT, 'src', 'data', 'media.json'), JSON.stringify(manifest, null, 2))
}

/**
 * Splits a full-colour image into four process plates (C, M, Y, K), each tinted with its
 * own ink colour on white. Layered with `mix-blend-mode: multiply` they recombine into
 * the original — exactly how a four-colour press builds a print.
 */
async function buildPlates() {
  const src = hu('Office view right side_3_4k.png')
  const W = 1400
  const H = 1000
  const { data, info } = await sharp(src).resize(W, H, { fit: 'cover', position: 'centre' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const inks = {
    c: [0, 159, 227],
    m: [230, 0, 126],
    y: [255, 237, 0],
    k: [35, 31, 32],
  }
  const plates = Object.fromEntries(Object.keys(inks).map((k) => [k, Buffer.alloc(info.width * info.height * 3)]))
  for (let i = 0, p = 0; i < data.length; i += 3, p += 3) {
    const r = data[i] / 255
    const g = data[i + 1] / 255
    const b = data[i + 2] / 255
    // grey-component replacement: pull a share of the shared darkness into K
    const k = 1 - Math.max(r, g, b)
    const d = 1 - k || 1
    let c = (1 - r - k) / d
    let m = (1 - g - k) / d
    let y = (1 - b - k) / d
    const cov = { c, m, y, k }
    for (const ch of ['c', 'm', 'y', 'k']) {
      const v = Math.max(0, Math.min(1, cov[ch]))
      const ink = inks[ch]
      // ink on paper: lerp white → ink colour by coverage
      plates[ch][p] = Math.round(255 - v * (255 - ink[0]))
      plates[ch][p + 1] = Math.round(255 - v * (255 - ink[1]))
      plates[ch][p + 2] = Math.round(255 - v * (255 - ink[2]))
    }
  }
  const dir = path.join(OUT, 'plates')
  await ensureDir(dir)
  for (const ch of Object.keys(plates)) {
    await sharp(plates[ch], { raw: { width: info.width, height: info.height, channels: 3 } })
      .webp({ quality: 82 })
      .toFile(path.join(dir, `plate-${ch}.webp`))
  }
  await sharp(src).resize(W, H, { fit: 'cover' }).webp({ quality: 82 }).toFile(path.join(dir, 'plate-full.webp'))
  console.log('  ✓ plates')
}

async function buildBrand() {
  const dir = path.join(OUT, 'brand')
  await ensureDir(dir)
  // Logo: trimmed transparent PNG + webp
  const trimmed = sharp(img('logo.png')).trim({ threshold: 10 })
  await trimmed.clone().png().toFile(path.join(dir, 'logo.png'))
  await sharp(img('logo.png')).trim({ threshold: 10 }).webp({ quality: 92, alphaQuality: 100 }).toFile(path.join(dir, 'logo.webp'))
  // Portrait of Jameel Ahmed: background removed (assets-src/jameel-ahmed-cutout.png), full width so the shoulders are not clipped
  const portraitSrc = path.join(ROOT, 'assets-src', 'jameel-ahmed-cutout.png')
  for (const w of [520, 1000]) {
    await sharp(portraitSrc)
      .resize({ width: w })
      .webp({ quality: 86, alphaQuality: 90 })
      .toFile(path.join(dir, `jameel-ahmed-${w}.webp`))
  }
  console.log('  ✓ brand')
}

function buildVideo() {
  const src = path.join(SRC_WA, 'WhatsApp Video 2026-12-03 at 10.28.53 PM.mp4')
  if (!existsSync(src)) return console.warn('  ! video missing')
  const out = path.join(WORK_OUT, 'humana-bunting.mp4')
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-an', '-vf', 'scale=854:-2,fps=24', '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out])
  if (r.status !== 0) console.warn('  ! ffmpeg failed', r.stderr?.toString())
  else console.log('  ✓ video')
}

/** Unzips the raw exports in /works into /works/_extracted (git-ignored) on first run. */
function extractZips() {
  const zips = [
    ['WhatsApp Unknown 2026-12-08 at 1.30.34 PM.zip', path.join(ROOT, 'works', '_extracted', 'wa')],
    ['Humana Pictures.zip', path.join(ROOT, 'works', '_extracted', 'humana')],
  ]
  for (const [zip, dest] of zips) {
    if (existsSync(dest)) continue
    const z = path.join(ROOT, 'works', zip)
    if (!existsSync(z)) continue
    spawnSync('node', ['-e', `require('fs').mkdirSync(${JSON.stringify(dest)},{recursive:true})`])
    const r = spawnSync('tar', ['-xf', z, '-C', dest])
    console.log(r.status === 0 ? `  ✓ extracted ${zip}` : `  ! could not extract ${zip}`)
  }
}

console.log('Building media →', path.relative(ROOT, OUT))
if (!process.env.WA_DIR) extractZips()
await ensureDir(path.join(ROOT, 'src', 'data'))
await buildWork()
await buildPlates()
await buildBrand()
buildVideo()
