import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { process, services, type Service } from '../data/content'
import type { Prefill } from './PrintLab'
import { isFinePointer, prefersReducedMotion } from '../lib/env'
import { setCursor } from '../lib/cursor'
import { getLenis, scrollToTarget } from '../lib/scroll'
import Img from './Img'
import { ArrowUpRight } from './Icons'

gsap.registerPlugin(ScrollTrigger)

const inkVar = { cyan: 'var(--color-cyan)', magenta: 'var(--color-magenta)', yellow: 'var(--color-yellow)', key: 'var(--color-key)' }

export default function Services() {
  const section = useRef<HTMLElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [fine] = useState(isFinePointer)

  // floating preview that trails the cursor (desktop)
  useEffect(() => {
    const el = preview.current
    if (!el || !fine) return
    const xTo = gsap.quickTo(el, 'x', { duration: 0.7, ease: 'power3' })
    const yTo = gsap.quickTo(el, 'y', { duration: 0.7, ease: 'power3' })
    const rTo = gsap.quickTo(el, 'rotation', { duration: 0.9, ease: 'power3' })
    let lx = 0
    let px = -1
    let py = -1
    const move = (e: PointerEvent) => {
      px = e.clientX
      py = e.clientY
      xTo(e.clientX)
      yTo(e.clientY)
      rTo(gsap.utils.clamp(-12, 12, (e.clientX - lx) * 0.6))
      lx = e.clientX
    }
    // Scrolling with a still mouse fires no mouseleave, so the preview used to ride along into the
    // next sections. On scroll, look at what is under the pointer now and follow that instead.
    const onScroll = () => {
      if (px < 0) return
      const row = document.elementFromPoint(px, py)?.closest<HTMLElement>('[data-svc-row]')
      const list = section.current?.querySelector('[data-svc-list]')
      const i = row && list?.contains(row) ? [...list.children].indexOf(row) : -1
      setHover(i >= 0 ? i : null)
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', onScroll)
    }
  }, [fine])

  useEffect(() => {
    if (!preview.current) return
    gsap.to(preview.current, {
      scale: hover === null ? 0.6 : 1,
      opacity: hover === null ? 0 : 1,
      duration: 0.6,
      ease: 'expo.out',
    })
  }, [hover])

  useEffect(() => {
    const el = section.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('[data-svc-row]', {
        yPercent: 40,
        opacity: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.07,
        scrollTrigger: { trigger: '[data-svc-list]', start: 'top 80%' },
      })
    }, el)
    const mm = gsap.matchMedia()
    // desktop: the four steps rise together while a CMY rule draws across them
    mm.add(
      '(min-width: 768px)',
      () => {
        gsap.from('[data-step]', {
          y: 60,
          opacity: 0,
          duration: 1.2,
          ease: 'expo.out',
          stagger: 0.12,
          scrollTrigger: { trigger: '[data-steps]', start: 'top 80%' },
        })
        gsap.fromTo(
          '[data-steps-line]',
          { scaleX: 0 },
          { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '[data-steps]', start: 'top 75%', end: 'bottom 60%', scrub: true } },
        )
      },
      el,
    )
    // phones: the steps are stacked, so the ink runs down a rule beside them and
    // each step inks in (dot, number, text) as the rule reaches it
    mm.add(
      '(max-width: 767px)',
      () => {
        gsap.fromTo(
          '[data-steps-vline]',
          { scaleY: 0 },
          { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '[data-steps] ol', start: 'top 70%', end: 'bottom 70%', scrub: 0.4 } },
        )
        gsap.utils.toArray<HTMLElement>('[data-step]').forEach((step) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: step, start: 'top 72%', toggleActions: 'play none none reverse' } })
          tl.fromTo(step.querySelector('[data-step-dot]'), { scale: 0 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' }, 0)
            .fromTo(step.querySelector('[data-step-body]'), { x: 24, opacity: 0.15 }, { x: 0, opacity: 1, duration: 0.9, ease: 'expo.out' }, 0)
        })
      },
      el,
    )
    return () => {
      ctx.revert()
      mm.revert()
    }
  }, [])

  // Phones: open one row, close the other. While the panels animate, keep the tapped row pinned to
  // the spot the finger left it (a row closing above it would otherwise drag it up the screen), then
  // nudge the opened panel into view if it ran off the bottom.
  const toggle = (i: number, row: HTMLElement) => {
    const next = open === i ? null : i
    const startTop = row.getBoundingClientRect().top
    setOpen(next)
    const reduced = prefersReducedMotion()
    const t0 = performance.now()
    const DUR = reduced ? 0 : 560
    const hold = () => {
      const drift = row.getBoundingClientRect().top - startTop
      if (Math.abs(drift) > 0.5) {
        const lenis = getLenis()
        if (lenis) lenis.scrollTo(window.scrollY + drift, { immediate: true, force: true })
        else window.scrollBy(0, drift)
      }
      if (performance.now() - t0 < DUR + 40) requestAnimationFrame(hold)
      else {
        // re-measure the pinned sections below now, before any scrolling, rather than mid-scroll
        ScrollTrigger.refresh()
        if (next === null) return
        const r = row.getBoundingClientRect()
        const overflow = r.bottom - (window.innerHeight - 16)
        if (overflow > 0) scrollToTarget(window.scrollY + Math.min(overflow, r.top - 90))
      }
    }
    requestAnimationFrame(hold)
  }

  // pick the service in the quote form and take the visitor there
  const quote = (s: Service) => {
    window.dispatchEvent(new CustomEvent<Prefill>('prime:prefill', { detail: { service: s.quote } }))
    scrollToTarget('#contact', -40)
  }

  return (
    <section id="services" ref={section} className="relative z-[2] py-16 md:py-32" aria-labelledby="services-title">
      <div className="wrap">
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <h2 id="services-title" className="h-section text-ink">
              Everything your brand touches. <span className="serif-i text-red">Under one roof.</span>
            </h2>
          </div>
        </div>

        <ul data-svc-list className="mt-14 border-t border-line md:mt-20" onMouseLeave={() => setHover(null)}>
          {services.map((s, i) => {
            const isOpen = !fine && open === i
            return (
              <li key={s.no} data-svc-row className="group relative border-b border-line">
                <button
                  type="button"
                  className="relative isolate grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 py-6 text-left md:grid-cols-[80px_1.3fr_1fr_auto] md:gap-8 md:py-8"
                  onMouseEnter={() => fine && setHover(i)}
                  onFocus={() => fine && setHover(i)}
                  onBlur={() => setHover(null)}
                  onClick={(e) => (fine ? quote(s) : toggle(i, e.currentTarget.parentElement as HTMLElement))}
                  aria-expanded={fine ? undefined : isOpen}
                  {...(fine
                    ? {
                        onPointerEnter: () => setCursor({ label: 'Quote', variant: 'view' }),
                        onPointerLeave: () => setCursor(null),
                      }
                    : {})}
                >
                  {/* hover wash */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-[1] origin-bottom scale-y-0 bg-white/70 transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-y-100"
                  />
                  <span className="label flex items-center gap-2 text-muted">
                    <i className="block h-2.5 w-2.5 rounded-[2px]" style={{ background: inkVar[s.ink] }} />
                    {s.no}
                  </span>
                  <span className="display text-[clamp(1.6rem,3.6vw,3.3rem)] text-ink transition-transform duration-700 ease-[var(--ease-out-expo)] md:group-hover:translate-x-4">
                    {s.title}
                  </span>
                  <span className="hidden text-pretty text-[0.95rem] leading-relaxed text-ink-deep/65 md:block">{s.blurb}</span>
                  <span
                    className={`grid h-11 w-11 place-items-center rounded-full border border-line text-ink transition-all duration-500 group-hover:rotate-45 group-hover:border-ink group-hover:bg-ink group-hover:text-white md:h-14 md:w-14 ${
                      isOpen ? 'rotate-45 bg-ink text-white' : ''
                    }`}
                  >
                    <ArrowUpRight className="h-5 w-5" />
                  </span>
                </button>
                {/* mobile accordion */}
                {!fine && (
                  <div
                    className={`svc-acc grid motion-safe:transition-[grid-template-rows] motion-safe:duration-[560ms] ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                    aria-hidden={!isOpen}
                    inert={!isOpen}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div
                        className={`grid gap-5 pb-8 sm:grid-cols-2 motion-safe:transition-[opacity,transform] ${
                          isOpen ? 'translate-y-0 opacity-100 duration-500 [transition-delay:120ms]' : '-translate-y-3 opacity-0 duration-300'
                        }`}
                      >
                        <Img k={s.image} alt={s.title} sizes="(min-width: 640px) 50vw, 100vw" ratio={false} eager={open !== null} className="aspect-[4/3] w-full rounded-2xl bg-paper-2 object-cover" />
                        <div>
                          <p className="text-pretty leading-relaxed text-ink-deep/75">{s.blurb}</p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            {s.tags.map((t) => (
                              <span key={t} className="rounded-full border border-line px-3 py-1 text-xs text-ink">
                                {t}
                              </span>
                            ))}
                          </div>
                          <button type="button" onClick={() => quote(s)} className="btn btn-ink mt-6 !py-3 text-sm">
                            Get a quote
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {/* How it works */}
        <div data-steps className="relative mt-24 md:mt-32">
          <div className="label mb-10 flex items-center gap-3 text-ink">
            How it works
            <span className="h-px flex-1 bg-line" />
          </div>
          <div data-steps-line className="absolute left-0 right-0 top-[86px] hidden h-[2px] origin-left bg-gradient-to-r from-cyan via-magenta to-yellow md:block" />
          <ol className="relative grid gap-10 pl-9 md:grid-cols-4 md:gap-8 md:pl-0">
            {/* phones: the rule runs down beside the steps */}
            <span aria-hidden="true" className="absolute bottom-2 left-[7px] top-2 w-[2px] rounded-full bg-line md:hidden" />
            <span
              aria-hidden="true"
              data-steps-vline
              className="absolute bottom-2 left-[7px] top-2 w-[2px] origin-top rounded-full bg-gradient-to-b from-cyan via-magenta to-yellow md:hidden"
            />
            {process.map((p, i) => {
              const c = ['var(--color-cyan)', 'var(--color-magenta)', 'var(--color-yellow)', 'var(--color-ink)'][i]
              return (
                <li data-step key={p.no} className="relative md:pt-12">
                  <span
                    data-step-dot
                    className="absolute -left-9 top-0.5 block h-4 w-4 rounded-full border-2 border-paper shadow-[0_0_0_4px_rgb(250_248_244)] md:-top-1 md:left-0 md:shadow-none"
                    style={{ background: c }}
                  />
                  <div data-step-body>
                    <div className="label flex items-center gap-2 text-muted">
                      Step {p.no}
                      <i className="block h-[3px] w-6 rounded-full md:hidden" style={{ background: c }} />
                    </div>
                    <h3 className="display mt-2 text-3xl text-ink">{p.title}</h3>
                    <p className="mt-3 max-w-[28ch] text-pretty text-[0.95rem] leading-relaxed text-ink-deep/70">{p.text}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      {/* floating preview */}
      {fine && (
        <div ref={preview} className="pointer-events-none fixed left-0 top-0 z-40 opacity-0" aria-hidden="true">
          <div className="relative -ml-[150px] -mt-[190px] h-[240px] w-[300px] overflow-hidden rounded-2xl shadow-[0_40px_80px_-30px_rgb(21_22_74/0.5)] ring-1 ring-white/50 xl:-ml-[170px] xl:h-[280px] xl:w-[340px]">
            {services.map((s, i) => (
              <div
                key={s.no}
                className="absolute inset-0 transition-[clip-path] duration-700 ease-[var(--ease-out-expo)]"
                style={{ clipPath: hover === i ? 'inset(0 0 0 0)' : 'inset(100% 0 0 0)', zIndex: hover === i ? 2 : 1 }}
              >
                <Img k={s.image} alt="" sizes="340px" ratio={false} className="h-full w-full object-cover" />
                <div className="absolute bottom-3 left-3 flex gap-1.5">
                  {s.tags.map((t) => (
                    <span key={t} className="rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-medium text-ink backdrop-blur">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <style>{`.svc-acc{ transition-timing-function: cubic-bezier(.45,0,.15,1) }`}</style>
    </section>
  )
}
