import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { featured, img, projects, type MediaKey, type Project } from '../data/content'
import { cursorProps, setCursor } from '../lib/cursor'
import { prefersReducedMotion } from '../lib/env'
import { stopScroll } from '../lib/scroll'
import Img from './Img'
import { Arrow, ArrowUpRight } from './Icons'

gsap.registerPlugin(ScrollTrigger)

const TOTAL = featured.slides.length + projects.length
const pad = (n: number) => String(n).padStart(2, '0')

/* ------------------------------ bento ------------------------------ */

const placement: Record<string, string> = {
  moder: 'lg:col-[1/5] lg:row-[1/3]',
  'humana-events': 'lg:col-[5/13] lg:row-[1/2]',
  scps: 'lg:col-[5/9] lg:row-[2/3]',
  startek: 'lg:col-[9/13] lg:row-[2/4]',
  avanze: 'lg:col-[1/5] lg:row-[3/4]',
  signage: 'lg:col-[5/9] lg:row-[3/4]',
}

function ProjectCard({ p, n, onOpen }: { p: Project; n: number; onOpen: (p: Project, i: number) => void }) {
  const [idx, setIdx] = useState(0)
  const [hover, setHover] = useState(false)
  useEffect(() => {
    if (!hover || p.gallery.length < 2) return
    const id = setInterval(() => setIdx((i) => (i + 1) % p.gallery.length), 1100)
    return () => clearInterval(id)
  }, [hover, p.gallery.length])

  return (
    <button
      type="button"
      data-card
      onClick={() => onOpen(p, idx)}
      onMouseEnter={() => {
        setHover(true)
        setCursor({ label: 'Open', variant: 'view' })
      }}
      onMouseLeave={() => {
        setHover(false)
        setIdx(0)
        setCursor(null)
      }}
      className={`group relative isolate block min-h-[340px] w-full overflow-hidden rounded-[22px] bg-paper-2 text-left sm:min-h-[420px] lg:min-h-0 ${placement[p.id]}`}
      aria-label={`${p.client} · ${p.title}. Open gallery`}
    >
      {p.video && idx === 0 ? (
        <video
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-105"
          src={p.video}
          poster="/media/work/humana-bunting-poster.webp"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
      ) : null}
      {p.gallery.map((k, i) => (
        <Img
          key={k}
          k={k}
          alt={i === 0 ? `${p.client} · ${p.title}` : ''}
          sizes="(min-width: 1024px) 40vw, 100vw"
          ratio={false}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105 ${
            i === idx && !(p.video && idx === 0) ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/90 via-ink-deep/35 via-45% to-transparent to-75%" />
      <span className="label absolute left-4 top-4 rounded-full bg-white/85 px-2.5 py-1 tabular-nums text-ink backdrop-blur md:left-5 md:top-5">
        {pad(n)} / {pad(TOTAL)}
      </span>
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <span className="rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-ink backdrop-blur">
          {p.gallery.length} {p.gallery.length === 1 ? 'photo' : 'photos'}
          {p.video ? ' + film' : ''}
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white md:p-7">
        <div>
          <div className="label text-white/75">{p.client}</div>
          <h3 className="display mt-1.5 text-[clamp(1.6rem,2.6vw,2.4rem)]">{p.title}</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {p.scope.map((s) => (
              <span key={s} className="rounded-full border border-white/30 px-2.5 py-1 text-[11px]">
                {s}
              </span>
            ))}
          </div>
        </div>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-ink transition-transform duration-500 group-hover:rotate-45">
          <ArrowUpRight className="h-5 w-5" />
        </span>
      </div>
      {/* progress ticks while auto-cycling */}
      {p.gallery.length > 1 && (
        <div className="absolute bottom-0 left-0 right-0 flex gap-1 px-5 pb-2 opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:left-7">
          {p.gallery.map((_, i) => (
            <span key={i} className={`h-[3px] flex-1 rounded-full transition-colors duration-500 ${i <= idx ? 'bg-white' : 'bg-white/30'}`} />
          ))}
        </div>
      )}
    </button>
  )
}

function Lightbox({ project, start, onClose }: { project: Project; start: number; onClose: () => void }) {
  const [i, setI] = useState(start)
  const root = useRef<HTMLDivElement>(null)
  const n = project.gallery.length
  const go = (d: number) => setI((x) => (x + d + n) % n)

  useEffect(() => {
    stopScroll(true)
    const prevFocus = document.activeElement as HTMLElement | null
    root.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    if (root.current && !prefersReducedMotion()) gsap.fromTo(root.current, { opacity: 0 }, { opacity: 1, duration: 0.4 })
    return () => {
      stopScroll(false)
      window.removeEventListener('keydown', onKey)
      prevFocus?.focus()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // swipe
  const sx = useRef<number | null>(null)
  const key: MediaKey = project.gallery[i]

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.client} gallery`}
      className="fixed inset-0 z-[90] flex flex-col bg-ink-deep/95 text-white outline-none backdrop-blur-sm"
      onPointerDown={(e) => (sx.current = e.clientX)}
      onPointerUp={(e) => {
        if (sx.current === null) return
        const dx = e.clientX - sx.current
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
        sx.current = null
      }}
    >
      <div className="wrap flex items-center justify-between gap-4 py-5">
        <div>
          <div className="label text-white/60">{project.client}</div>
          <div className="display text-2xl md:text-3xl">{project.title}</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid h-12 w-12 place-items-center rounded-full border border-white/25 transition hover:bg-white hover:text-ink"
          aria-label="Close gallery"
          {...cursorProps('Close')}
        >
          ✕
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-20">
        <Img key={key} k={key} alt={`${project.client}, photo ${i + 1} of ${n}`} sizes="90vw" ratio={false} eager className="max-h-full max-w-full rounded-xl object-contain" />
        {n > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 transition hover:bg-white hover:text-ink md:left-6"
            >
              <Arrow className="h-5 w-5 rotate-180" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/10 transition hover:bg-white hover:text-ink md:right-6"
            >
              <Arrow className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
      <div className="wrap flex items-center gap-2 overflow-x-auto py-5 no-scrollbar">
        {project.gallery.map((k, j) => (
          <button
            key={k}
            type="button"
            onClick={() => setI(j)}
            aria-label={`Show photo ${j + 1}`}
            className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg transition ${j === i ? 'ring-2 ring-yellow' : 'opacity-50 hover:opacity-100'}`}
          >
            <Img k={k} alt="" sizes="80px" ratio={false} className="h-full w-full object-cover" />
          </button>
        ))}
        <span className="label ml-auto shrink-0 pl-4 tabular-nums text-white/60">
          {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
        </span>
      </div>
    </div>
  )
}

/* ------------------------------ stage ------------------------------ */

type Box = { x: number; y: number; width: number; height: number }

/**
 * The whole Work section is one pinned stage. Scrolling first slides the strip of featured photos
 * sideways; it ends on a contact sheet of the remaining projects. Scrolling on, each thumbnail on
 * that sheet grows and flies to its place in the project grid, which then takes over the screen and
 * the page scrolls on normally. With reduced motion the strip and the grid simply stack.
 */
function Stage({ onOpen }: { onOpen: (p: Project, i: number) => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const sheetText = useRef<HTMLDivElement>(null)
  const flyers = useRef<HTMLDivElement>(null)
  const grid = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const st = stage.current
    const w = wrap.current
    const t = track.current
    const sh = sheet.current
    const fl = flyers.current
    const g = grid.current
    if (!st || !w || !t || !sh || !fl || !g) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const thumbs = Array.from(sh.children) as HTMLElement[]
      const clones = Array.from(fl.children) as HTMLElement[]
      const cards = Array.from(g.querySelectorAll<HTMLElement>('[data-card]'))
      const slideImgs = gsap.utils.toArray<HTMLElement>('[data-slide-img]', w)
      const rail = bar.current?.parentElement

      const slide = () => t.scrollWidth - window.innerWidth // sideways travel, in scroll px
      const grow = () => window.innerHeight * 1.1 // scroll px spent on the hand-off
      const phase = slide() / (slide() + grow()) // share of the timeline that is the sideways slide

      // where each thumbnail sits (relative to the stage) once the strip has slid all the way
      const fromBox = (i: number): Box => {
        const s = st.getBoundingClientRect()
        const tr = t.getBoundingClientRect()
        const r = thumbs[i].getBoundingClientRect()
        const x0 = tr.left - (gsap.getProperty(t, 'x') as number) - s.left
        return { x: r.left - tr.left + x0 - slide(), y: r.top - s.top, width: r.width, height: r.height }
      }
      // where each card sits in the grid (relative to the stage)
      const toBox = (i: number): Box => {
        const s = st.getBoundingClientRect()
        const r = cards[i].getBoundingClientRect()
        return { x: r.left - s.left, y: r.top - s.top, width: r.width, height: r.height }
      }

      gsap.set(g, { autoAlpha: 0 })
      gsap.set(clones, { autoAlpha: 0 })

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: st,
          start: 'top top',
          end: () => '+=' + (slide() + grow()),
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = Math.min(1, self.progress / phase)
            if (bar.current) bar.current.style.transform = `scaleX(${p})`
            if (rail) rail.style.opacity = self.isActive && self.progress < phase ? '1' : '0'
            // gentle parallax inside each photo as it crosses the screen
            const vw = window.innerWidth
            for (const im of slideImgs) {
              const r = (im.closest('figure') as HTMLElement).getBoundingClientRect()
              const k = gsap.utils.clamp(0, 1, (vw - r.left) / (vw + r.width))
              gsap.set(im, { xPercent: -8 + 16 * k })
            }
          },
          onToggle: (self) => {
            if (rail) rail.style.opacity = self.isActive && self.progress < phase ? '1' : '0'
          },
        },
      })

      const D = 1 - phase
      tl.to(t, { x: () => -slide(), duration: phase })
      tl.addLabel('grow')
      // swap the contact sheet for free-flying copies of its thumbnails
      tl.set(sh, { autoAlpha: 0 }, 'grow')
      tl.set(clones, { autoAlpha: 1 }, 'grow')
      tl.to(sheetText.current, { autoAlpha: 0, y: 20, duration: D * 0.2 }, 'grow')
      tl.to(t, { autoAlpha: 0, duration: D * 0.35 }, 'grow')
      clones.forEach((c, i) => {
        // every copy sits on its thumbnail from the first frame of the hand-off, even before it starts moving
        tl.set(c, { x: () => fromBox(i).x, y: () => fromBox(i).y, width: () => fromBox(i).width, height: () => fromBox(i).height, borderRadius: 12 }, 'grow')
        tl.fromTo(
          c,
          { x: () => fromBox(i).x, y: () => fromBox(i).y, width: () => fromBox(i).width, height: () => fromBox(i).height, borderRadius: 12 },
          {
            x: () => toBox(i).x,
            y: () => toBox(i).y,
            width: () => toBox(i).width,
            height: () => toBox(i).height,
            borderRadius: 22,
            ease: 'power2.inOut',
            duration: D * 0.78,
            immediateRender: false,
          },
          `grow+=${D * 0.025 * i}`,
        )
      })
      // the real cards (titles, tags, links) fade in exactly where the copies landed
      // The copies sit beneath the grid and stay solid while the cards fade in over them, so nothing
      // ever turns see-through; once the cards are fully in, the copies are dropped.
      tl.to(g, { autoAlpha: 1, duration: D * 0.12 }, `grow+=${D * 0.84}`)
      tl.set(clones, { autoAlpha: 0 }, `grow+=${D * 0.97}`)
    })
    return () => mm.revert()
  }, [])

  return (
    <div ref={stage} className="relative motion-safe:grid">
      <div ref={wrap} className="relative h-[100svh] overflow-hidden motion-safe:[grid-area:1/1] motion-reduce:h-auto">
        <div
          ref={track}
          className="flex h-full w-max items-center gap-4 px-[clamp(16px,4vw,56px)] lg:gap-8 motion-reduce:h-auto motion-reduce:w-full motion-reduce:flex-col motion-reduce:items-stretch motion-reduce:gap-10"
        >
          {/* intro panel: this is the section's title, so "See our work" lands right on it */}
          <div className="flex w-[84vw] shrink-0 flex-col justify-center max-sm:self-stretch max-sm:justify-start max-sm:pt-[92px] sm:w-[60vw] lg:w-[38vw] lg:pr-8 motion-reduce:w-full motion-reduce:pt-0">
            <h2 id="work-title" className="h-section text-ink">
              Off the press <span className="serif-i text-red">&amp; into the world.</span>
            </h2>
            <p className="mt-5 max-w-[40ch] text-pretty leading-relaxed text-ink-deep/70">{featured.text}</p>
            <div className="label mt-8 flex items-center gap-3 text-muted lg:mt-10 motion-reduce:hidden">
              Keep scrolling <Arrow className="h-4 w-4 rotate-90 lg:rotate-0" />
            </div>
          </div>
          {featured.slides.map((s, i) => (
            <figure
              key={s.key}
              className="group relative w-[84vw] shrink-0 sm:w-[62vw] lg:aspect-(--r) lg:h-[72svh] lg:w-auto motion-reduce:w-full"
              style={{ '--r': String(img(s.key).ratio) } as React.CSSProperties}
            >
              <div className="h-[min(54svh,520px)] w-full overflow-hidden rounded-[22px] bg-paper-2 lg:h-full motion-reduce:aspect-(--r) motion-reduce:h-auto">
                <div data-slide-img className="-ml-[8%] h-full w-[116%] will-change-transform">
                  <Img
                    k={s.key}
                    alt={`${featured.client} · ${s.caption}`}
                    sizes="(min-width: 1024px) 70vw, 86vw"
                    ratio={false}
                    className="h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
                  />
                </div>
              </div>
              <figcaption className="mt-3 flex items-center justify-between gap-4 text-sm text-ink-deep/70">
                <span>{s.caption}</span>
                <span className="label tabular-nums text-muted">
                  {pad(i + 1)} / {pad(TOTAL)}
                </span>
              </figcaption>
            </figure>
          ))}
          {/* hand-off: a contact sheet of the projects; its thumbnails grow into the grid */}
          <div className="flex w-[84vw] shrink-0 flex-col justify-center sm:w-[56vw] lg:w-[34vw] lg:pl-6 motion-reduce:hidden" aria-hidden="true">
            <div ref={sheet} className="grid grid-cols-3 gap-2">
              {projects.map((p, j) => (
                <div key={p.id} className="relative aspect-square overflow-hidden rounded-xl bg-paper-2">
                  <Img k={p.cover} alt="" sizes="140px" ratio={false} className="h-full w-full object-cover" />
                  <span className="label absolute left-1.5 top-1.5 rounded-full bg-white/85 px-1.5 py-0.5 !text-[9px] tabular-nums text-ink">
                    {pad(featured.slides.length + j + 1)}
                  </span>
                </div>
              ))}
            </div>
            <div ref={sheetText} className="mt-5 flex items-center justify-between gap-4">
              <span className="display text-2xl text-ink lg:text-3xl">
                {projects.length} more <span className="serif-i text-red">projects</span>
              </span>
              <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-white">
                <Arrow className="h-4 w-4 rotate-90" />
              </span>
            </div>
          </div>
          <div className="w-[4vw] shrink-0 motion-reduce:hidden" aria-hidden="true" />
        </div>
        <div className="absolute inset-x-[clamp(16px,4vw,56px)] bottom-6 h-[2px] bg-line opacity-0 transition-opacity duration-500 lg:bottom-8 motion-reduce:hidden">
          <div ref={bar} className="h-full origin-left scale-x-0 bg-gradient-to-r from-cyan via-magenta to-yellow" />
        </div>
      </div>

      {/* the project grid, layered over the strip; it appears as the thumbnails land */}
      <div ref={grid} className="wrap relative z-[2] pb-6 pt-20 motion-safe:[grid-area:1/1] motion-safe:self-start md:pb-10 md:pt-28 motion-reduce:pt-10">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:grid-rows-[repeat(3,minmax(300px,34vh))] lg:gap-5">
          {projects.map((p, j) => (
            <ProjectCard key={p.id} p={p} n={featured.slides.length + j + 1} onOpen={onOpen} />
          ))}
        </div>
      </div>

      {/* free-flying copies of the contact-sheet thumbnails, used only during the hand-off */}
      <div ref={flyers} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] motion-reduce:hidden">
        {projects.map((p) => (
          <div key={p.id} className="invisible absolute left-0 top-0 overflow-hidden bg-paper-2 opacity-0 will-change-transform">
            <Img k={p.cover} alt="" sizes="(min-width: 1024px) 40vw, 100vw" ratio={false} eager className="h-full w-full object-cover" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Work() {
  const [open, setOpen] = useState<{ p: Project; i: number } | null>(null)

  return (
    <section id="work" className="relative z-[2]" aria-labelledby="work-title">
      <Stage onOpen={(p, i) => setOpen({ p, i })} />
      {open && createPortal(<Lightbox project={open.p} start={open.i} onClose={() => setOpen(null)} />, document.body)}
    </section>
  )
}
