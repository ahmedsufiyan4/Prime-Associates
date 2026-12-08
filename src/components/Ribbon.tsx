import { useEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ribbon } from '../data/content'
import { prefersReducedMotion } from '../lib/env'

gsap.registerPlugin(ScrollTrigger)

function Band({ dir, tone, angle }: { dir: 1 | -1; tone: 'ink' | 'yellow'; angle: number }) {
  const track = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = track.current
    if (!el || prefersReducedMotion()) return
    const tween = gsap.fromTo(el, { xPercent: dir === 1 ? 0 : -50 }, { xPercent: dir === 1 ? -50 : 0, duration: 38, ease: 'none', repeat: -1 })
    let boost = 1
    const st = ScrollTrigger.create({
      onUpdate: (self) => {
        boost = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 5)
      },
    })
    const tick = () => {
      boost += (1 - boost) * 0.05
      tween.timeScale(boost)
    }
    gsap.ticker.add(tick)
    return () => {
      tween.kill()
      st.kill()
      gsap.ticker.remove(tick)
    }
  }, [dir])

  const items = [...ribbon, ...ribbon]
  const ink = tone === 'ink'
  return (
    <div
      className={`relative w-[110%] -translate-x-[5%] overflow-hidden py-3 md:py-4 ${ink ? 'bg-ink text-white' : 'bg-yellow text-ink'}`}
      style={{ transform: `translateX(-5%) rotate(${angle}deg)` }}
    >
      <div ref={track} className="marquee-track">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
            {items.map((w, i) => (
              <span key={i} className="display flex items-center gap-6 whitespace-nowrap px-6 text-[clamp(1.4rem,3.2vw,2.6rem)] md:gap-8 md:px-8">
                {w}
                <i
                  className="block h-3 w-3 rounded-[3px] md:h-4 md:w-4"
                  style={{ background: ['var(--color-cyan)', 'var(--color-magenta)', ink ? 'var(--color-yellow)' : 'var(--color-ink)', ink ? 'white' : 'var(--color-red)'][i % 4] }}
                />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Two printed tapes laid at slightly different angles, every product category on a loop.
 *  They sit one above the other rather than crossing, so neither hides the other's text. */
export default function Ribbon() {
  return (
    <div className="relative z-[3] my-6 flex flex-col gap-4 overflow-x-clip py-10 md:my-10 md:gap-8" aria-label="What we print">
      <Band dir={-1} tone="yellow" angle={1.1} />
      <Band dir={1} tone="ink" angle={-1.4} />
    </div>
  )
}
