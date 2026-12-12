import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { values } from '../data/content'
import { prefersReducedMotion } from '../lib/env'
import { RegMark } from './Icons'

gsap.registerPlugin(ScrollTrigger)

const inkHex = { cyan: '#0091e9', magenta: '#e2187a', yellow: '#f9e70a', key: '#1e1e24' }
const plates = ['c', 'm', 'y', 'k'] as const
// where each plate starts (x%, y%, deg) and the small mis-registration it settles at before lock-in
const START = [
  [-22, -16, -7],
  [20, -12, 6],
  [-16, 18, 5],
  [18, 16, -6],
]
const LOOSE = [
  [-1.6, -1.1],
  [1.4, -0.8],
  [-1.1, 1.3],
  [1.2, 1.0],
]

export default function Values() {
  const section = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const pinPhone = useRef<HTMLDivElement>(null)
  const unit = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState(-1)

  // Phones: title + plates are one block, centred in the screen. If the screen is too short for it
  // (browser toolbars, small phones), the block is scaled down to fit between the header and the
  // bottom edge, so it never slides under the header.
  useEffect(() => {
    const box = pinPhone.current
    const u = unit.current
    if (!box || !u) return
    const HEADER = 80
    const fit = () => {
      if (window.innerWidth >= 1024) {
        u.style.transform = ''
        return
      }
      const avail = box.clientHeight - HEADER * 2
      const k = Math.min(1, avail / u.offsetHeight)
      u.style.transform = k < 1 ? `scale(${k})` : ''
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    ro.observe(u)
    document.fonts.ready.then(fit)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = section.current
    const pinEl = pin.current
    const phoneEl = pinPhone.current
    if (!el || !pinEl || !phoneEl) return
    if (prefersReducedMotion()) {
      setStep(4)
      return
    }
    const mm = gsap.matchMedia(el)
    // Desktop pins the plates once the title has scrolled past. Phones pin title + plates together,
    // sized to one screen, so the run starts the moment the whole section is in view.
    mm.add({ phone: '(max-width: 1023px)', desktop: '(min-width: 1024px)' }, (c) => {
      const pinTarget = c.conditions?.phone ? phoneEl : pinEl
      const layers = gsap.utils.toArray<HTMLElement>('[data-plate]')
      layers.forEach((l, i) => gsap.set(l, { xPercent: START[i][0], yPercent: START[i][1], rotation: START[i][2], opacity: 0 }))
      gsap.set('[data-stage]', { rotationX: 28, rotationZ: -8, scale: 0.86, transformPerspective: 1600 })
      gsap.set('[data-perfect]', { opacity: 0, y: 20 })

      const tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: {
          trigger: pinTarget,
          start: 'top top',
          end: () => '+=' + window.innerHeight * 2.8,
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress
            const s = p < 0.06 ? -1 : p > 0.86 ? 4 : Math.min(3, Math.floor((p - 0.06) / 0.2))
            setStep(s)
          },
        },
      })
      layers.forEach((l, i) => {
        tl.to(l, { xPercent: LOOSE[i][0], yPercent: LOOSE[i][1], rotation: 0, opacity: 1, duration: 1 }, i * 1 + 0.3)
      })
      tl.to('[data-stage]', { rotationX: 0, rotationZ: 0, scale: 1, duration: 4.3, ease: 'power1.inOut' }, 0)
      tl.to(layers, { xPercent: 0, yPercent: 0, duration: 0.7, ease: 'back.out(2.2)' }, 4.5)
      tl.to('[data-perfect]', { opacity: 1, y: 0, duration: 0.5 }, 4.7)
      tl.to({}, { duration: 0.4 })
    })
    return () => mm.revert()
  }, [])

  return (
    <section id="values" ref={section} className="relative z-[2] overflow-x-clip lg:pt-32" aria-labelledby="values-title">
      {/* phones: exactly one screen tall (title included), clear of the fixed header */}
      <div ref={pinPhone} className="max-lg:flex max-lg:h-[100svh] max-lg:flex-col max-lg:items-stretch max-lg:justify-center max-lg:overflow-hidden">
      <div ref={unit} className="max-lg:origin-center">
      <div className="wrap">
        <h2 id="values-title" className="h-section values-title max-w-[16ch] text-ink">
          Every print starts as four colours. <span className="serif-i text-red">Ours start with four promises.</span>
        </h2>
      </div>

      <div ref={pin} className="relative flex items-center max-lg:mt-5 lg:min-h-[100svh] lg:py-10">
        <div className="wrap grid w-full items-center gap-4 sm:gap-8 lg:grid-cols-12 lg:gap-14">
          {/* plates */}
          <div className="lg:col-span-7">
            <div className="relative mx-auto w-full max-w-[min(860px,100%)] [perspective:1600px] max-lg:max-w-[min(100%,52svh)]">
              <div data-stage className="pointer-events-none relative aspect-[1400/1000] w-full select-none [transform-style:flat]">
                <div className="absolute inset-0 rounded-[6px] bg-white shadow-[0_50px_100px_-40px_rgb(21_22_74/0.45)]" />
                <div className="absolute inset-0 isolate">
                  {plates.map((p, i) => (
                    <div key={p} data-plate className="absolute inset-0 mix-blend-multiply will-change-transform">
                      <img src={`/media/plates/plate-${p}.webp`} alt="" className="h-full w-full rounded-[6px] object-cover" draggable={false} loading="lazy" />
                      {/* each plate carries its own registration marks; they only turn black when all four line up */}
                      {[
                        '-left-7 -top-7 md:-left-9 md:-top-9',
                        '-right-7 -top-7 md:-right-9 md:-top-9',
                        '-bottom-7 -left-7 md:-bottom-9 md:-left-9',
                        '-bottom-7 -right-7 md:-bottom-9 md:-right-9',
                      ].map((pos) => (
                        <span key={pos} className={`absolute ${pos}`} style={{ color: inkHex[values[i].ink] }}>
                          <RegMark className="h-5 w-5 md:h-7 md:w-7" />
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
                <img src="/media/plates/plate-full.webp" alt="Humana pillar wraps printed by Prime Associates, separated into cyan, magenta, yellow and key plates" className="sr-only" />
              </div>

              {/* colour bar */}
              <div className="mt-6 flex items-center gap-4 sm:mt-12">
                <div className="flex gap-1.5">
                  {values.map((v, i) => (
                    <span
                      key={v.plate}
                      className="grid h-9 w-9 place-items-center rounded-md text-xs font-bold transition-all duration-500 md:h-11 md:w-11"
                      style={{
                        background: step >= i ? inkHex[v.ink] : 'transparent',
                        color: step >= i ? (v.ink === 'yellow' ? '#15164a' : '#fff') : 'var(--color-muted)',
                        boxShadow: step >= i ? 'none' : 'inset 0 0 0 1px var(--color-line)',
                      }}
                    >
                      {v.plate}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* promises */}
          <div className="relative lg:col-span-5">
            <ol className="relative grid min-h-[150px] sm:min-h-[170px] lg:block lg:space-y-7">
              {values.map((v, i) => {
                const on = step === i || step === 4
                return (
                  <li
                    key={v.plate}
                    className={`col-start-1 row-start-1 transition-all duration-700 ease-[var(--ease-out-expo)] lg:block ${
                      on ? 'opacity-100' : 'pointer-events-none opacity-0 lg:opacity-25'
                    } ${step === 4 ? 'max-lg:hidden' : ''}`}
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="label tabular-nums" style={{ color: v.ink === 'yellow' ? '#b8a400' : inkHex[v.ink] }}>
                        {v.plate} · {v.name}
                      </span>
                    </div>
                    <h3 className="display mt-1 text-[clamp(1.8rem,4vw,3.4rem)] text-ink">{v.value}</h3>
                    <p className={`mt-1.5 max-w-[38ch] max-lg:text-[0.95rem] sm:mt-2 text-pretty leading-relaxed text-ink-deep/70 transition-all duration-700 lg:mt-1 ${on ? '' : 'lg:max-h-0 lg:overflow-hidden lg:opacity-0'} ${step === 4 ? 'lg:max-h-0 lg:overflow-hidden lg:opacity-0' : 'lg:max-h-40'}`}>
                      {v.text}
                    </p>
                  </li>
                )
              })}
              <li data-perfect className={`col-start-1 row-start-1 lg:pt-6 ${step === 4 ? '' : 'max-lg:opacity-0'}`}>
                <div className="label text-muted">C + M + Y + K =</div>
                <div className="display mt-1 text-[clamp(2.6rem,5.4vw,4.8rem)] text-ink">
                  <span className="serif-i text-red">Perfection.</span>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>
      </div>
      </div>
      <style>{`
        @media (max-width: 1023px){ .values-title{ max-width: none; font-size: clamp(2.3rem, min(10.5vw, 6svh), 3.6rem) } }
      `}</style>
    </section>
  )
}
