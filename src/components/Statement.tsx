import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { MediaKey } from '../data/content'
import Img from './Img'
import { prefersReducedMotion } from '../lib/env'

gsap.registerPlugin(ScrollTrigger)

const TEXT = 'We’re Prime Associates, a one-roof print office in Indiranagar. We design, print and finish everything your brand touches.'.split(' ')

/** A fanned "proof deck" of real jobs: what we make, shown rather than counted. */
const deck: { k: MediaKey; label: string; ink: string; rot: number }[] = [
  { k: 'moder-lanyard-yellow', label: 'Lanyards', ink: 'var(--color-cyan)', rot: -7 },
  { k: 'startek-mug', label: 'Merch', ink: 'var(--color-magenta)', rot: 4 },
  { k: 'humana-wall-values', label: 'Office branding', ink: 'var(--color-yellow)', rot: -3 },
  { k: 'fire-order-signage', label: 'Signage', ink: 'var(--color-key)', rot: 6 },
]

export default function Statement() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ctx = gsap.context(() => {
      if (prefersReducedMotion()) return
      gsap.fromTo(
        el.querySelectorAll('[data-word]'),
        { opacity: 0.14 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: { trigger: '[data-statement]', start: 'top 80%', end: 'bottom 55%', scrub: true },
        },
      )
      // the deck deals out of a single stack as it scrolls in
      gsap.from('[data-card]', {
        xPercent: (i) => (1.5 - i) * 100,
        yPercent: 18,
        ease: 'power2.out',
        stagger: 0.04,
        scrollTrigger: { trigger: '[data-deck]', start: 'top 95%', end: 'top 45%', scrub: 0.8 },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={ref} className="relative z-[2] overflow-x-clip py-24 md:py-36" aria-labelledby="studio-title">
      <div className="wrap">
        <div className="label mb-8 flex items-center gap-3 text-magenta md:mb-12">
          <span className="text-ink">(01)</span> The office
        </div>
        <h2 id="studio-title" className="sr-only">
          About Prime Associates
        </h2>
        <p
          data-statement
          className="max-w-[22ch] text-[clamp(1.9rem,4.6vw,4.4rem)] font-[650] leading-[1.06] tracking-[-0.03em] text-ink [font-family:var(--font-display)] md:max-w-[24ch]"
        >
          {TEXT.map((t, i) => (
            <span key={i} data-word className="inline-block">
              {t}&nbsp;
            </span>
          ))}
        </p>

        <ul data-deck className="mt-16 grid grid-cols-2 gap-4 md:mt-24 md:gap-6 lg:grid-cols-4">
          {deck.map((d) => (
            <li key={d.k} data-card className="group" style={{ rotate: `${d.rot}deg` }}>
              <figure className="overflow-hidden rounded-[20px] bg-white p-2 shadow-[0_30px_60px_-30px_rgb(21_22_74/0.45)] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:-translate-y-2">
                <div className="aspect-[4/5] overflow-hidden rounded-[14px]">
                  <Img
                    k={d.k}
                    sizes="(min-width: 1024px) 22vw, 45vw"
                    alt={d.label}
                    ratio={false}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <figcaption className="flex items-center gap-2 px-2 pb-1 pt-3 text-sm font-semibold text-ink">
                  <i className="block h-2.5 w-2.5 rounded-[2px]" style={{ background: d.ink }} />
                  {d.label}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
