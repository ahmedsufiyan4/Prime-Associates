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

/* ------------------------------ featured ------------------------------ */

function Featured() {
  const wrap = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const w = wrap.current
    const t = track.current
    if (!w || !t) return
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const distance = () => t.scrollWidth - window.innerWidth
      const tween = gsap.to(t, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: w,
          start: 'top top',
          end: () => '+=' + distance(),
          pin: true,
          scrub: 0.6,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: (self) => {
            if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`
          },
        },
      })
      // inner parallax on each photo
      gsap.utils.toArray<HTMLElement>('[data-slide-img]').forEach((im) => {
        gsap.fromTo(
          im,
          { xPercent: -8 },
          {
            xPercent: 8,
            ease: 'none',
            scrollTrigger: { trigger: im.closest('figure'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
          },
        )
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <div ref={wrap} className="relative overflow-hidden lg:h-[100svh]">
      <div
        ref={track}
        className="no-scrollbar flex snap-x snap-mandatory scroll-px-[clamp(16px,4vw,56px)] gap-4 overflow-x-auto px-[clamp(16px,4vw,56px)] pb-6 lg:h-full lg:snap-none lg:items-center lg:gap-8 lg:overflow-visible lg:pb-0"
      >
        {/* intro panel */}
        <div className="flex w-[86vw] shrink-0 snap-start flex-col justify-center sm:w-[60vw] lg:w-[34vw] lg:pr-8">
          <div className="label flex items-center gap-3 text-magenta">
            <span className="text-ink">Featured</span> {featured.client}
          </div>
          <h3 className="display mt-4 text-[clamp(2.4rem,4.6vw,4.6rem)] text-ink">{featured.title}</h3>
          <p className="mt-5 max-w-[42ch] text-pretty leading-relaxed text-ink-deep/70">{featured.text}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {featured.scope.map((s) => (
              <span key={s} className="rounded-full border border-line bg-white/60 px-3 py-1.5 text-xs font-medium text-ink">
                {s}
              </span>
            ))}
          </div>
          <div className="label mt-10 hidden items-center gap-3 text-muted lg:flex">
            Keep scrolling <Arrow className="h-4 w-4" />
          </div>
        </div>
        {featured.slides.map((s, i) => (
          <figure
            key={s.key}
            className="group relative w-[86vw] shrink-0 snap-start sm:w-[64vw] lg:h-[72svh] lg:w-auto"
            style={{ aspectRatio: String(img(s.key).ratio) }}
          >
            <div className="h-full w-full overflow-hidden rounded-[22px] bg-paper-2">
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
                {String(i + 1).padStart(2, '0')} / {String(featured.slides.length).padStart(2, '0')}
              </span>
            </figcaption>
          </figure>
        ))}
        <div className="w-[4vw] shrink-0" aria-hidden="true" />
      </div>
      <div className="absolute inset-x-[clamp(16px,4vw,56px)] bottom-8 hidden h-[2px] bg-line lg:block">
        <div ref={bar} className="h-full origin-left scale-x-0 bg-gradient-to-r from-cyan via-magenta to-yellow" />
      </div>
    </div>
  )
}

/* ------------------------------ bento ------------------------------ */

const placement: Record<string, string> = {
  moder: 'lg:col-[1/5] lg:row-[1/3]',
  'humana-events': 'lg:col-[5/13] lg:row-[1/2]',
  scps: 'lg:col-[5/9] lg:row-[2/3]',
  startek: 'lg:col-[9/13] lg:row-[2/4]',
  avanze: 'lg:col-[1/5] lg:row-[3/4]',
  signage: 'lg:col-[5/9] lg:row-[3/4]',
}

function ProjectCard({ p, onOpen }: { p: Project; onOpen: (p: Project, i: number) => void }) {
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
        <div className="absolute left-5 right-20 top-5 flex gap-1 opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:left-7">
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

export default function Work() {
  const section = useRef<HTMLElement>(null)
  const [open, setOpen] = useState<{ p: Project; i: number } | null>(null)

  useEffect(() => {
    const el = section.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-card]').forEach((c) => {
        gsap.from(c, {
          clipPath: 'inset(18% 0% 0% 0% round 22px)',
          y: 60,
          duration: 1.4,
          ease: 'expo.out',
          scrollTrigger: { trigger: c, start: 'top 88%' },
        })
      })
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <section id="work" ref={section} className="relative z-[2] pt-24 md:pt-36" aria-labelledby="work-title">
      <div className="wrap mb-12 grid gap-6 md:mb-16 md:grid-cols-12 md:items-end">
        <div className="md:col-span-8">
          <div className="label mb-6 flex items-center gap-3 text-magenta">
            <span className="text-ink">(05)</span> Selected work
          </div>
          <h2 id="work-title" className="h-section text-ink">
            Off the press <span className="serif-i text-red">&amp; into the world.</span>
          </h2>
        </div>
      </div>

      <Featured />

      <div className="wrap mt-20 md:mt-28">
        <div className="label mb-8 flex items-center gap-3 text-ink">
          More from the press
          <span className="h-px flex-1 bg-line" />
          <span className="text-muted">Tap a project</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12 lg:grid-rows-[repeat(3,minmax(300px,34vh))] lg:gap-5">
          {projects.map((p) => (
            <ProjectCard key={p.id} p={p} onOpen={(pp, i) => setOpen({ p: pp, i })} />
          ))}
        </div>
      </div>

      {open && createPortal(<Lightbox project={open.p} start={open.i} onClose={() => setOpen(null)} />, document.body)}
    </section>
  )
}
