import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { clients } from '../data/content'
import { prefersReducedMotion } from '../lib/env'

gsap.registerPlugin(ScrollTrigger)

const swatch = ['var(--color-cyan)', 'var(--color-magenta)', 'var(--color-yellow)', 'var(--color-red)']

function Row({ names, dir, outline }: { names: string[]; dir: 1 | -1; outline?: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = track.current
    if (!el || prefersReducedMotion()) return
    const tween = gsap.fromTo(el, { xPercent: dir === 1 ? 0 : -50 }, { xPercent: dir === 1 ? -50 : 0, duration: 46, ease: 'none', repeat: -1 })
    let boost = 1
    let hovered = false
    const st = ScrollTrigger.create({
      trigger: row.current,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        boost = 1 + Math.min(Math.abs(self.getVelocity()) / 300, 6)
      },
    })
    const tick = () => {
      boost += (1 - boost) * 0.04
      const target = hovered ? 0.15 : boost
      tween.timeScale(tween.timeScale() + (target - tween.timeScale()) * 0.1)
    }
    gsap.ticker.add(tick)
    const enter = () => (hovered = true)
    const leave = () => (hovered = false)
    row.current?.addEventListener('pointerenter', enter)
    row.current?.addEventListener('pointerleave', leave)
    const rowEl = row.current
    return () => {
      tween.kill()
      st.kill()
      gsap.ticker.remove(tick)
      rowEl?.removeEventListener('pointerenter', enter)
      rowEl?.removeEventListener('pointerleave', leave)
    }
  }, [dir])

  const list = [...names, ...names, ...names]
  return (
    <div ref={row} className="mask-fade-x overflow-hidden py-2">
      <div ref={track} className="marquee-track">
        {[0, 1].map((k) => (
          <ul key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
            {list.map((n, i) => (
              <li key={i} className="group flex items-center">
                <span
                  className={`display relative whitespace-nowrap px-5 text-[clamp(2.6rem,7.4vw,7rem)] transition-colors duration-500 md:px-8 ${
                    outline ? 'stroke-text hover:text-ink' : 'text-ink hover:text-magenta'
                  }`}
                >
                  {n}
                </span>
                <i
                  className="block h-4 w-4 rotate-0 rounded-[4px] transition-transform duration-700 group-hover:rotate-[135deg] md:h-6 md:w-6"
                  style={{ background: swatch[i % 4] }}
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}

export default function Clients() {
  return (
    <section id="clients" className="relative z-[2] overflow-hidden py-24 md:py-36" aria-labelledby="clients-title">
      <div className="wrap mb-12 flex flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="label mb-6 flex items-center gap-3 text-magenta">
            <span className="text-ink">(06)</span> Clients
          </div>
          <h2 id="clients-title" className="h-section max-w-[14ch] text-ink">
            Trusted by teams <span className="serif-i text-red">&amp; classrooms.</span>
          </h2>
        </div>
      </div>

      <div className="flex flex-col gap-2 md:gap-4" aria-hidden="true">
        <Row names={clients.corporate} dir={1} />
        <Row names={clients.education} dir={-1} outline />
      </div>

      <ul className="sr-only">
        {[...clients.corporate, ...clients.education].map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </section>
  )
}
