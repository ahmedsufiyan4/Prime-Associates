import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { prefersReducedMotion, isFinePointer } from '../lib/env'
import { loadImage } from '../three/textures'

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
      <div ref={box} className="relative aspect-[850/833] w-full [mask-image:linear-gradient(to_bottom,#000_82%,transparent)]">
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

type Box = { x: number; y: number; w: number; h: number }

/**
 * Jameel's signature. As the note scrolls up it writes itself large across the screen,
 * left to right, then shrinks down into its place beside his name.
 */
function Signature() {
  const slot = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const text = useRef<SVGTextElement>(null)
  const sweep = useRef<SVGRectElement>(null)
  const [box, setBox] = useState<Box | null>(null)

  // measure the ink once the font is in, so the viewBox hugs the signature
  useEffect(() => {
    let alive = true
    document.fonts.load('100px "Mrs Saint Delafield"').then(() => {
      const t = text.current
      if (!alive || !t) return
      const b = t.getBBox()
      const pad = 10
      setBox({ x: b.x - pad, y: b.y - pad, w: b.width + pad * 2, h: b.height + pad * 2 })
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const s = slot.current
    const g = svg.current
    const t = text.current
    const r = sweep.current
    if (!box || !s || !g || !t || !r) return
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      // the big pose: ~90% of the screen wide, centred, just above the signature's own spot
      const big = () => {
        const sr = s.getBoundingClientRect()
        const vw = document.documentElement.clientWidth
        const bw = Math.min(vw * 0.9, 1200)
        const scale = bw / sr.width
        return { x: (vw - bw) / 2 - sr.left, y: sr.height / 2 - (sr.height * scale) / 2 - window.innerHeight * 0.05, scale }
      }
      gsap.set(g, { transformOrigin: '0 0' })
      gsap.set(t, { strokeDasharray: 1800, strokeDashoffset: 1800, fillOpacity: 0 })
      gsap.set(r, { attr: { width: 0 } })
      gsap
        .timeline({ scrollTrigger: { trigger: s, start: 'top 98%', end: 'top 45%', scrub: 0.6, invalidateOnRefresh: true } })
        // written across the screen, left to right
        .to(r, { attr: { width: box.w }, duration: 0.6, ease: 'none' }, 0)
        .to(t, { strokeDashoffset: 0, duration: 0.6, ease: 'none' }, 0)
        .to(t, { fillOpacity: 1, duration: 0.25, ease: 'none' }, 0.45)
        // then it settles beside the name
        .fromTo(
          g,
          { x: () => big().x, y: () => big().y, scale: () => big().scale },
          { x: 0, y: 0, scale: 1, duration: 0.4, ease: 'power2.inOut' },
          0.6,
        )
    }, s)
    return () => ctx.revert()
  }, [box])

  return (
    <div ref={slot} className="relative z-10 h-12 shrink-0 sm:h-16 md:h-24" style={{ aspectRatio: box ? box.w / box.h : 3.4 }}>
      <svg
        ref={svg}
        viewBox={box ? `${box.x} ${box.y} ${box.w} ${box.h}` : '0 -100 500 150'}
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        style={{ visibility: box ? 'visible' : 'hidden' }}
        role="img"
        aria-label="Signed, Jameel Ahmed"
      >
        <defs>
          <clipPath id="sig-sweep">
            <rect ref={sweep} x={box?.x ?? 0} y={box?.y ?? -100} width={box?.w ?? 500} height={box?.h ?? 150} />
          </clipPath>
        </defs>
        <text
          ref={text}
          x="0"
          y="0"
          clipPath="url(#sig-sweep)"
          fill="#27287a"
          stroke="#27287a"
          strokeWidth="0.9"
          strokeLinejoin="round"
          style={{ fontFamily: 'var(--font-hand)', fontSize: 100 }}
        >
          Jameel Ahmed
        </text>
      </svg>
    </div>
  )
}

const pillars = ['Honest pricing', 'Deadlines kept', 'Every job checked twice', 'One roof, start to finish']

export default function About() {
  const section = useRef<HTMLElement>(null)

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
    <section id="about" ref={section} className="relative z-[2] overflow-x-clip py-24 md:py-36" aria-labelledby="about-title">
      <div className="wrap grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <div className="max-w-[480px] lg:sticky lg:top-28 lg:max-w-none">
            <Portrait />
          </div>
        </div>

        <div className="lg:col-span-7 lg:pt-4">
          <div className="label mb-6 flex items-center gap-3 text-magenta">
            <span className="text-ink">(07)</span> A note from the proprietor
          </div>
          <h2 id="about-title" className="sr-only">
            About Jameel Ahmed
          </h2>
          <blockquote>
            <p data-quote className="text-[clamp(2rem,4.2vw,3.9rem)] font-[650] leading-[1.04] tracking-[-0.03em] text-ink [font-family:var(--font-display)]">
              “Every job that leaves our shop carries two names. <span className="serif-i text-red">Yours, and ours.</span>”
            </p>
            <div data-about-body className="mt-10 max-w-[60ch] space-y-5 text-[1.06rem] leading-relaxed text-ink-deep/80 md:mt-14 md:text-lg">
              <p data-about-p>
                From a single visiting card to a whole office floor, we sweat the same details. Our clients come back because they can trust what
                arrives.
              </p>
              <p data-about-p>Thank you for being part of our story.</p>
            </div>
            <footer className="mt-10 flex items-end gap-4 md:gap-6">
              <Signature />
              <div className="min-w-0 pb-1 md:pb-4">
                <cite className="not-italic">
                  <span className="block font-semibold text-ink">Jameel Ahmed</span>
                  <span className="text-sm text-muted">Proprietor · Indiranagar, Bengaluru</span>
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
