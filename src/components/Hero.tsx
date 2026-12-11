import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { onReveal, prefersReducedMotion } from '../lib/env'
import { scrollToTarget } from '../lib/scroll'
import Magnetic from './Magnetic'
import { Arrow, RegMark } from './Icons'

gsap.registerPlugin(SplitText)

const LanyardCanvas = lazy(() => import('../three/Lanyard'))

function useBengaluruTime() {
  const [t, setT] = useState('')
  useEffect(() => {
    const f = () =>
      setT(new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()))
    f()
    const id = setInterval(f, 15000)
    return () => clearInterval(id)
  }, [])
  return t
}

export default function Hero() {
  const section = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [active, setActive] = useState(true)
  const time = useBengaluruTime()

  // only render the 3D scene while the hero is on screen
  useEffect(() => {
    const el = section.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '100px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const el = section.current
    const h1 = title.current
    if (!el || !h1) return
    const reduced = prefersReducedMotion()
    let off = () => {}
    let cancelled = false
    const ctx = gsap.context(() => {
      gsap.set('[data-hero-fade]', { opacity: 0, y: 24 })
      gsap.set('[data-hero-ink] i', { scale: 0 })
    }, el)
    // split only once the display face is in, so the characters are measured with the real font
    document.fonts.ready.then(() => {
      if (cancelled) return
      ctx.add(() => {
        const split = SplitText.create(h1.querySelectorAll('[data-line]'), { type: 'chars', charsClass: 'hero-char' })
        gsap.set(split.chars, { yPercent: 115 })
        const play = () => {
          const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
          tl.to(split.chars, { yPercent: 0, duration: reduced ? 0 : 1.4, stagger: reduced ? 0 : 0.028 })
            // misregistered ink that snaps into register, the hero's little printing moment
            .fromTo(
              h1,
              { '--reg': 1 },
              { '--reg': 0, duration: reduced ? 0 : 1.6, ease: 'elastic.out(1, 0.55)' },
              0.55,
            )
            .to('[data-hero-ink] i', { scale: 1, duration: 0.7, stagger: 0.08, ease: 'back.out(3)' }, 0.5)
            .to('[data-hero-fade]', { opacity: 1, y: 0, duration: 1.2, stagger: 0.08 }, 0.7)
        }
        off = onReveal(play)
      })
    })

    // scroll-out: the headline lifts and the paper takes over
    const st = gsap.context(() => {
      if (reduced) return
      gsap.to('[data-hero-content]', {
        yPercent: -18,
        opacity: 0.2,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true },
      })
    }, el)

    return () => {
      cancelled = true
      off()
      ctx.revert()
      st.revert()
    }
  }, [])

  return (
    <section id="top" ref={section} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <Suspense fallback={null}>
        <div className="absolute inset-0 z-[1]">
          <LanyardCanvas eventSource={section} active={active} />
        </div>
      </Suspense>

      <div data-hero-content className="wrap pointer-events-none relative z-[2] flex flex-1 flex-col justify-end pb-8 pt-28 max-lg:portrait:pt-[max(7rem,38svh)] md:pb-10 lg:justify-center lg:pb-16 lg:pt-32">
        <div className="max-w-[min(100%,860px)]">
          <div data-hero-fade data-hero-label className="label mb-6 flex items-center gap-3 text-ink lg:mb-8">
            <span data-hero-ink className="ink-dots">
              <i />
              <i />
              <i />
              <i />
            </span>
            Design · Print · Brand
          </div>

          <h1
            ref={title}
            className="hero-title display text-ink"
            style={{ ['--reg' as string]: 1 }}
            aria-label="Your brand, printed on anything."
          >
            <span aria-hidden="true" className="block overflow-hidden pb-[0.06em]" data-line>
              Your brand,
            </span>
            <span aria-hidden="true" className="block overflow-hidden pb-[0.06em]" data-line>
              printed on
            </span>
            <span aria-hidden="true" className="block overflow-hidden pb-[0.12em]">
              <span data-line className="serif-i text-red">
                anything.
              </span>
            </span>
          </h1>

          <div data-hero-fade className="pointer-events-auto mt-10 flex flex-wrap items-center gap-3 md:mt-12">
            <Magnetic>
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault()
                  scrollToTarget('#contact', -40)
                }}
                className="btn btn-ink"
              >
                Start a print job <Arrow />
              </a>
            </Magnetic>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault()
                scrollToTarget('#work')
              }}
              className="btn btn-ghost"
            >
              See our work
            </a>
          </div>
        </div>
      </div>

      {/* bottom rail */}
      <div data-hero-fade className="wrap pointer-events-none relative z-[2] hidden items-end justify-between pb-8 md:flex">
        <div className="label flex items-center gap-3 text-muted">
          <RegMark className="h-5 w-5 text-ink" />
          Quality <span className="text-cyan">●</span> Precision <span className="text-magenta">●</span> Perfection
        </div>
        <div className="label hidden text-right text-muted lg:block">
          <span className="text-ink">Drag the card</span> · tap to flip it
        </div>
        <div className="label text-right text-muted">
          Bengaluru <span className="tabular-nums text-ink">{time}</span> IST
        </div>
      </div>

      <style>{`
        .hero-title{
          font-size: calc(var(--hero-k, 1) * clamp(3.3rem, 10.4vw, 9.6rem));
          line-height: .9;
          text-shadow:
            calc(var(--reg) * -0.06em) calc(var(--reg) * 0.03em) 0 rgb(0 145 233 / calc(var(--reg) * .9)),
            calc(var(--reg) * 0.05em) calc(var(--reg) * -0.04em) 0 rgb(226 24 122 / calc(var(--reg) * .85)),
            calc(var(--reg) * 0.02em) calc(var(--reg) * 0.06em) 0 rgb(249 231 10 / calc(var(--reg) * .95));
        }
        @media (min-width: 1024px){ .hero-title{ font-size: calc(var(--hero-k, 1) * clamp(4.2rem, min(8.4vw, 15svh), 9.6rem)); } }
        .hero-title .serif-i{ font-size: 1.08em; letter-spacing: -0.02em; padding-right: .06em }
        .hero-char{ will-change: transform }
        @media (max-width: 1023px){
          .hero-title{ font-size: calc(var(--hero-k, 1) * clamp(2.8rem, min(13.5vw, 16svh), 7rem)) }
        }
      `}</style>
    </section>
  )
}
