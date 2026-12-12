import { useEffect, useId, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { prefersReducedMotion, isFinePointer } from '../lib/env'
import { loadImage } from '../three/textures'
import { proprietorNote } from '../data/content'

gsap.registerPlugin(ScrollTrigger, SplitText)

const PORTRAIT = '/media/brand/jameel-ahmed-1000.webp'

/** Renders the cut-out portrait as a two-plate (navy + red) halftone, the logo's own colours. */
async function drawHalftone(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect()
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const W = (canvas.width = Math.max(1, Math.round(rect.width * dpr)))
  const H = (canvas.height = Math.max(1, Math.round(rect.height * dpr)))
  const im = await loadImage(PORTRAIT)
  const ctx = canvas.getContext('2d')!
  // sample the photo at low resolution (object-fit: cover)
  const sample = document.createElement('canvas')
  const sw = 220
  const sh = Math.round((sw * H) / W)
  sample.width = sw
  sample.height = sh
  const sctx = sample.getContext('2d', { willReadFrequently: true })!
  const s = Math.max(sw / im.width, sh / im.height)
  sctx.drawImage(im, (sw - im.width * s) / 2, (sh - im.height * s) / 2, im.width * s, im.height * s)
  const data = sctx.getImageData(0, 0, sw, sh).data
  const at = (x: number, y: number) => {
    const ix = Math.min(sw - 1, Math.max(0, Math.floor((x / W) * sw)))
    const iy = Math.min(sh - 1, Math.max(0, Math.floor((y / H) * sh)))
    const i = (iy * sw + ix) * 4
    return [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, data[i + 3] / 255]
  }

  ctx.clearRect(0, 0, W, H)
  ctx.globalCompositeOperation = 'multiply'
  const cell = Math.max(6, Math.round(W / 70))
  const plates: { ang: number; color: string; amt: (c: number[]) => number; k: number }[] = [
    {
      ang: (15 * Math.PI) / 180,
      color: '#e2231f',
      amt: ([r, g, b]) => Math.max(0, Math.min(1, (r - b) * 1.6 + (r - g) * 0.6)) * 0.8,
      k: 0.5,
    },
    {
      ang: (45 * Math.PI) / 180,
      color: '#27287a',
      amt: ([r, g, b]) => Math.pow(1 - (0.299 * r + 0.587 * g + 0.114 * b), 1.15),
      k: 0.64,
    },
  ]
  const diag = Math.hypot(W, H)
  for (const p of plates) {
    ctx.fillStyle = p.color
    const cos = Math.cos(p.ang)
    const sin = Math.sin(p.ang)
    for (let gy = -diag; gy < diag; gy += cell) {
      for (let gx = -diag; gx < diag; gx += cell) {
        const x = gx * cos - gy * sin + W / 2
        const y = gx * sin + gy * cos + H / 2
        if (x < -cell || y < -cell || x > W + cell || y > H + cell) continue
        const c = at(x, y)
        if (c[3] < 0.5) continue // transparent background: no ink
        const v = p.amt(c)
        const r = Math.sqrt(v) * cell * p.k
        if (r < 0.4) continue
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  // The dots are placed from a low-res sample, so along the hair and shoulders they spill past the
  // cut-out and show as a fringe once the photo is revealed. Trim them to the photo's own outline.
  ctx.globalCompositeOperation = 'destination-in'
  const fit = Math.max(W / im.width, H / im.height)
  ctx.drawImage(im, (W - im.width * fit) / 2, (H - im.height * fit) / 2, im.width * fit, im.height * fit)
  ctx.globalCompositeOperation = 'source-over'
}

function Portrait() {
  const box = useRef<HTMLDivElement>(null)
  const base = useRef<HTMLCanvasElement>(null)
  const loupe = useRef<HTMLCanvasElement>(null)
  const photo = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const b = base.current
    const l = loupe.current
    if (!b || !l) return
    let alive = true
    const draw = () =>
      drawHalftone(b).then(() => {
        if (!alive) return
        l.width = b.width
        l.height = b.height
        l.getContext('2d')!.drawImage(b, 0, 0)
      })
    draw()
    let t: ReturnType<typeof setTimeout>
    const onResize = () => {
      clearTimeout(t)
      t = setTimeout(draw, 250)
    }
    window.addEventListener('resize', onResize)
    return () => {
      alive = false
      window.removeEventListener('resize', onResize)
    }
  }, [])

  // scroll: dots develop into the photograph
  useEffect(() => {
    const el = box.current
    if (!el) return
    if (prefersReducedMotion()) {
      gsap.set(photo.current, { clipPath: 'circle(150% at 50% 38%)' })
      return
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        photo.current,
        { clipPath: 'circle(0% at 50% 38%)' },
        { clipPath: 'circle(150% at 50% 38%)', ease: 'power2.inOut', scrollTrigger: { trigger: el, start: 'top 65%', end: 'center 40%', scrub: 0.6 } },
      )
    }, el)
    return () => ctx.revert()
  }, [])

  // hover: a loupe that shows the print dots under the cursor
  useEffect(() => {
    const el = box.current
    const l = loupe.current
    if (!el || !l || !isFinePointer()) return
    const r = { v: 0 }
    const pos = { x: 0, y: 0 }
    const apply = () => {
      l.style.maskImage = `radial-gradient(circle at ${pos.x}px ${pos.y}px, #000 ${r.v}px, transparent ${r.v + 1}px)`
      l.style.webkitMaskImage = l.style.maskImage
    }
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      pos.x = e.clientX - b.left
      pos.y = e.clientY - b.top
      apply()
    }
    const enter = () => gsap.to(r, { v: 95, duration: 0.6, ease: 'expo.out', onUpdate: apply })
    const leave = () => gsap.to(r, { v: 0, duration: 0.5, ease: 'expo.out', onUpdate: apply })
    apply()
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <figure className="relative">
      <div ref={box} className="relative aspect-[25/19] w-full [mask-image:linear-gradient(to_bottom,#000_82%,transparent)]">
        <canvas ref={base} className="absolute inset-0 h-full w-full" aria-hidden="true" />
        <div ref={photo} className="absolute inset-0" style={{ clipPath: 'circle(0% at 50% 38%)' }}>
          <img
            src={PORTRAIT}
            srcSet="/media/brand/jameel-ahmed-520.webp 520w, /media/brand/jameel-ahmed-1000.webp 1000w"
            sizes="(min-width: 1024px) 38vw, 90vw"
            alt="Portrait of Jameel Ahmed, proprietor of Prime Associates"
            loading="lazy"
            className="h-full w-full object-contain"
          />
        </div>
        <canvas ref={loupe} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" style={{ maskImage: 'radial-gradient(circle, #000 0, transparent 0)' }} />
      </div>

      {/* spinning seal */}
      <div className="absolute -right-3 -top-6 h-28 w-28 md:-right-8 md:-top-10 md:h-36 md:w-36" aria-hidden="true">
        <svg viewBox="0 0 200 200" className="h-full w-full animate-[spin_22s_linear_infinite]">
          <defs>
            <path id="seal" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" />
          </defs>
          <circle cx="100" cy="100" r="98" fill="#27287a" />
          <text fill="#fff" style={{ font: '600 15px var(--font-mono)', letterSpacing: '0.24em', textTransform: 'uppercase' }}>
            <textPath href="#seal">Quality · Precision · Perfection · </textPath>
          </text>
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <div className="grid grid-cols-2 gap-1">
            <i className="block h-3 w-3 rounded-[2px] bg-cyan md:h-4 md:w-4" />
            <i className="block h-3 w-3 rounded-[2px] bg-magenta md:h-4 md:w-4" />
            <i className="block h-3 w-3 rounded-[2px] bg-yellow md:h-4 md:w-4" />
            <i className="block h-3 w-3 rounded-[2px] bg-white md:h-4 md:w-4" />
          </div>
        </div>
      </div>

    </figure>
  )
}

/** Jameel's real signature, lifted off a scan (see scripts/build-media.mjs → buildSignature). */
const SIG = { src: '/media/brand/jameel-ahmed-signature.png', w: 785, h: 337 }

/**
 * Centre-lines of each pen stroke, in the order it was signed, traced over the scan.
 * They're drawn as a fat stroke into a mask, so the real ink appears as if being written.
 */
const STROKES = [
  'M242,19 C252,52 262,87 268,117 C274,147 280,175 268,192 C245,209 205,225 170,240 C120,259 70,274 38,274 C14,274 4,262 10,249 C22,222 48,192 80,167 C115,142 160,117 211,99',
  'M318,126 C306,129 299,147 298,167 C297,183 304,189 312,179 C318,169 322,155 324,145 C330,157 336,169 343,169 C350,162 354,132 358,115 C362,135 364,149 378,152 C395,155 412,141 428,121 C400,152 350,202 322,237 C290,255 230,279 195,302 C188,309 196,315 212,309 C232,299 262,281 300,262 C312,255 320,250 326,247',
  'M214,310 C238,309 255,311 272,313',
  'M383,15 C398,47 412,77 420,107 C428,137 438,172 445,202 C452,232 453,267 448,297 C444,317 432,330 412,331',
  'M440,113 C448,105 455,87 454,57 C453,37 451,22 450,9 C485,5 528,15 546,39 C558,59 556,89 538,103 C520,115 500,117 486,110 C476,105 472,122 470,153',
  'M458,25 C470,33 478,49 477,65 C476,82 466,92 462,97',
  'M322,235 C360,225 420,207 460,195 C530,175 600,152 650,130 C700,109 745,89 783,65',
  'M624,156 L628,165',
  'M675,163 L677,173',
]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/**
 * As the note scrolls in, the signature is written large across the screen, then flies down
 * into its place beside Jameel's name. It is fully written and seated by the time the note
 * reaches the middle of the screen.
 */
function Signature({ note }: { note: React.RefObject<HTMLElement | null> }) {
  const slot = useRef<HTMLDivElement>(null)
  const flyer = useRef<HTMLDivElement>(null)
  const full = useRef<SVGImageElement>(null)
  const halo = useRef<HTMLDivElement>(null)
  const paths = useRef<(SVGPathElement | null)[]>([])
  const maskId = `sig-${useId().replace(/:/g, '')}`

  useEffect(() => {
    const s = slot.current
    const f = flyer.current
    const n = note.current
    const ps = paths.current.filter(Boolean) as SVGPathElement[]
    if (!s || !f || !n || !ps.length) return

    const lens = ps.map((p) => p.getTotalLength())
    const total = lens.reduce((a, b) => a + b, 0)
    ps.forEach((p, i) => {
      p.style.strokeDasharray = `${lens[i]} ${lens[i]}`
    })

    // w: how much is written (0..1), k: how far it has flown home (0..1)
    const render = (w: number, k: number) => {
      let at = w * total
      ps.forEach((p, i) => {
        const done = clamp01(at / lens[i])
        p.style.strokeDashoffset = String(lens[i] * (1 - done))
        at -= lens[i]
      })
      // the traced mask is a hair short of the ink in places: settle on the untouched scan at the end
      if (full.current) full.current.style.opacity = String(clamp01((w - 0.9) / 0.1))
      // Desktop: a soft paper glow keeps the big signature legible over the client marquee.
      // Phones: it is written across the portrait like an autograph, so no glow over his face.
      const wide = document.documentElement.clientWidth >= 768
      if (halo.current) halo.current.style.opacity = wide ? String(Math.min(clamp01(w * 4), 1 - clamp01(k * 1.6))) : '0'

      if (k >= 1) {
        f.style.transform = ''
        return
      }
      const r = s.getBoundingClientRect()
      const vw = document.documentElement.clientWidth
      const vh = window.innerHeight
      const bigW = Math.min(vw * (vw < 768 ? 0.88 : 0.6), 680)
      const scale = bigW / r.width
      const bigX = (vw - bigW) / 2 - r.left
      const bigY = vh * (vw < 768 ? 0.36 : 0.34) - (r.height * scale) / 2 - r.top
      const e = easeInOut(k)
      const sc = scale + (1 - scale) * e
      f.style.transform = `translate3d(${bigX * (1 - e)}px, ${bigY * (1 - e)}px, 0) scale(${sc})`
    }

    if (prefersReducedMotion()) {
      render(1, 1)
      return
    }

    // Starts as the note comes up from the bottom of the screen; seated as soon as its own spot
    // beside the name is fully on screen, which is always before the note reaches mid-screen.
    const st = ScrollTrigger.create({ trigger: n, start: 'top bottom', endTrigger: s, end: 'bottom 88%' })
    let shown = st.progress
    let lastP = -1
    let lastY = -1
    const tick = (_t: number, dt: number) => {
      shown += (st.progress - shown) * (1 - Math.exp(-dt / 90))
      if (Math.abs(st.progress - shown) < 0.0005) shown = st.progress
      const y = window.scrollY
      if (shown === lastP && (y === lastY || shown >= 1 || shown <= 0)) return
      lastP = shown
      lastY = y
      // first 55% of the scroll: writing. The rest: the flight home.
      render(clamp01(shown / 0.55), clamp01((shown - 0.57) / 0.43))
    }
    render(0, 0)
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      st.kill()
      f.style.transform = ''
    }
  }, [note])

  return (
    <div ref={slot} className="relative z-10 h-[72px] shrink-0 sm:h-24 md:h-28 lg:h-32" style={{ aspectRatio: `${SIG.w} / ${SIG.h}` }}>
      <div ref={flyer} className="pointer-events-none absolute inset-0 origin-top-left will-change-transform">
        <div
          ref={halo}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[12%] -inset-y-[30%] opacity-0"
          style={{ background: 'radial-gradient(closest-side, rgb(250 248 244 / 0.94) 55%, rgb(250 248 244 / 0))' }}
        />
        <svg viewBox={`0 0 ${SIG.w} ${SIG.h}`} className="relative h-full w-full overflow-visible" role="img" aria-label="Signed, Jameel Ahmed">
          <defs>
            <mask id={maskId} maskUnits="userSpaceOnUse" x={-40} y={-40} width={SIG.w + 80} height={SIG.h + 80}>
              <g fill="none" stroke="#fff" strokeWidth={28} strokeLinecap="round" strokeLinejoin="round">
                {STROKES.map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    ref={(el) => {
                      paths.current[i] = el
                    }}
                  />
                ))}
              </g>
            </mask>
          </defs>
          <image href={SIG.src} width={SIG.w} height={SIG.h} mask={`url(#${maskId})`} />
          <image ref={full} href={SIG.src} width={SIG.w} height={SIG.h} style={{ opacity: 0 }} />
        </svg>
      </div>
    </div>
  )
}

// keep the closing quote mark on the same line as the last word
const accentWords = proprietorNote.accent.split(' ')
const accentTail = accentWords.pop() ?? ''
const accentHead = accentWords.length ? accentWords.join(' ') + ' ' : ''

const pillars = ['Honest pricing', 'Deadlines kept', 'Every job checked twice', 'One roof, start to finish']

export default function About() {
  const section = useRef<HTMLElement>(null)
  const note = useRef<HTMLQuoteElement>(null)

  useEffect(() => {
    const el = section.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      SplitText.create('[data-quote]', {
        type: 'lines',
        mask: 'lines',
        linesClass: 'split-line',
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 105,
            duration: 1.3,
            ease: 'expo.out',
            stagger: 0.08,
            scrollTrigger: { trigger: '[data-quote]', start: 'top 80%' },
          }),
      })
      gsap.from('[data-about-p]', {
        y: 30,
        opacity: 0,
        duration: 1.2,
        stagger: 0.12,
        ease: 'expo.out',
        scrollTrigger: { trigger: '[data-about-body]', start: 'top 80%' },
      })
      gsap.from('[data-pillar]', {
        scale: 0.8,
        opacity: 0,
        duration: 0.9,
        stagger: 0.07,
        ease: 'back.out(2)',
        scrollTrigger: { trigger: '[data-pillars]', start: 'top 90%' },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <section id="about" ref={section} className="relative z-[2] overflow-x-clip py-16 md:py-36" aria-labelledby="about-title">
      <div className="wrap grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <div className="max-w-[480px] lg:sticky lg:top-28 lg:max-w-none">
            <Portrait />
          </div>
        </div>

        <div className="lg:col-span-7 lg:pt-4">
          <h2 id="about-title" className="sr-only">
            About Jameel Ahmed
          </h2>
          <blockquote ref={note}>
            <p data-quote className="text-[clamp(2rem,4.2vw,3.9rem)] font-[650] leading-[1.04] tracking-[-0.03em] text-ink [font-family:var(--font-display)]">
              “{proprietorNote.lead} <span className="serif-i text-red">{accentHead}</span>
              <span className="whitespace-nowrap">
                <span className="serif-i text-red">{accentTail}</span>”
              </span>
            </p>
            <div data-about-body className="mt-10 max-w-[60ch] space-y-5 text-[1.06rem] leading-relaxed text-ink-deep/80 md:mt-14 md:text-lg">
              {proprietorNote.body.map((t) => (
                <p key={t} data-about-p>
                  {t}
                </p>
              ))}
              <p data-about-p>{proprietorNote.signoff}</p>
            </div>
            <footer className="mt-10 flex items-end gap-4 md:gap-6">
              <Signature note={note} />
              <div className="min-w-0 pb-1 md:pb-4">
                <cite className="not-italic">
                  <span className="block font-semibold text-ink">Jameel Ahmed</span>
                  <span className="text-sm text-muted">Proprietor, Prime Associates</span>
                </cite>
              </div>
            </footer>
          </blockquote>

          <ul data-pillars className="mt-12 flex flex-wrap gap-2.5 border-t border-line pt-8">
            {pillars.map((p, i) => (
              <li data-pillar key={p} className="flex items-center gap-2 rounded-full border border-line bg-white/70 px-4 py-2.5 text-sm font-medium text-ink">
                <i className="block h-2.5 w-2.5 rounded-[2px]" style={{ background: ['var(--color-cyan)', 'var(--color-magenta)', 'var(--color-yellow)', 'var(--color-key)'][i] }} />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
