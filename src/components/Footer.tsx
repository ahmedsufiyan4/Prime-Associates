import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { contact, nav, services } from '../data/content'
import { prefersReducedMotion } from '../lib/env'
import { scrollToTarget } from '../lib/scroll'
import { ArrowUpRight, RegMark, WhatsApp } from './Icons'

function useISTClock() {
  const fmt = useRef(new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }))
  const [now, setNow] = useState(() => fmt.current.format(new Date()))
  useEffect(() => {
    const id = setInterval(() => setNow(fmt.current.format(new Date())), 15_000)
    return () => clearInterval(id)
  }, [])
  return now
}

/** Sizes the wordmark so it always spans the full width of the page, never clipping a letter. */
function useFitText(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    const box = el?.parentElement
    if (!el || !box) return
    const fit = () => {
      el.style.fontSize = '100px'
      const w = el.getBoundingClientRect().width
      if (w) el.style.fontSize = `${(99.5 * box.clientWidth) / w}px`
    }
    fit()
    document.fonts.ready.then(fit)
    const ro = new ResizeObserver(fit)
    ro.observe(box)
    window.addEventListener('prime:fontchange', fit)
    return () => {
      ro.disconnect()
      window.removeEventListener('prime:fontchange', fit)
    }
  }, [ref])
}

export default function Footer() {
  const root = useRef<HTMLElement>(null)
  const wordRef = useRef<HTMLSpanElement>(null)
  useFitText(wordRef)
  const time = useISTClock()

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('[data-wordmark] span span', {
        yPercent: 110,
        duration: 1.4,
        ease: 'expo.out',
        stagger: 0.04,
        scrollTrigger: { trigger: '[data-wordmark]', start: 'top 95%' },
      })
      gsap.from('[data-strip] i', {
        scaleY: 0,
        transformOrigin: 'bottom',
        duration: 0.8,
        ease: 'expo.out',
        stagger: 0.03,
        scrollTrigger: { trigger: '[data-strip]', start: 'top 95%' },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    scrollToTarget(href, -20)
  }

  const word = 'Prime Associates'

  return (
    <footer id="site-footer" ref={root} className="relative z-[2] overflow-hidden bg-ink-deep text-white" aria-labelledby="footer-title">
      {/* colour control strip, like the one on the edge of every press sheet */}
      <div data-strip className="flex h-3 w-full" aria-hidden="true">
        {Array.from({ length: 24 }).map((_, i) => {
          const c = ['#0091e9', '#e2187a', '#f9e70a', '#1e1e24', '#e2231f', '#3b3c95'][i % 6]
          return <i key={i} className="block h-full flex-1" style={{ background: c, opacity: i % 12 < 6 ? 1 : 0.55 }} />
        })}
      </div>

      <div className="wrap pb-10 pt-16 md:pt-24">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <img src="/media/brand/logo.webp" alt="" width={734} height={456} className="h-16 w-auto rounded-xl bg-white p-2 md:h-20" />
            <p className="mt-6 max-w-sm text-pretty text-lg leading-relaxed text-white/70">
              Design, print and branding. One roof, Indiranagar.
            </p>
            <a
              href={contact.whatsapp}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 font-semibold text-ink transition-transform duration-500 hover:-translate-y-0.5"
            >
              <WhatsApp className="h-5 w-5 text-[#25d366]" />
              Start on WhatsApp
            </a>
          </div>

          <nav className="md:col-span-2" aria-label="Footer">
            <div className="label mb-5 text-white/45">Sitemap</div>
            <ul className="space-y-2.5">
              <li>
                <a href="#top" onClick={go('#top')} className="link-sweep text-white/85 hover:text-white">
                  Home
                </a>
              </li>
              {nav.map((n) => (
                <li key={n.href}>
                  <a href={n.href} onClick={go(n.href)} className="link-sweep text-white/85 hover:text-white">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="md:col-span-2">
            <div className="label mb-5 text-white/45">We make</div>
            <ul className="space-y-2.5 text-white/85">
              {services.slice(0, 6).map((s) => (
                <li key={s.no}>{s.title}</li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <div className="label mb-5 text-white/45">Office</div>
            <address className="not-italic leading-relaxed text-white/85">
              {contact.addressLines.map((l) => (
                <span key={l} className="block">
                  {l}
                </span>
              ))}
            </address>
            <div className="mt-5 space-y-1.5">
              <a href={contact.phoneHref} className="link-sweep block w-fit text-white">
                {contact.phone}
              </a>
              <a href={contact.emailHref} className="link-sweep block w-fit break-all text-white">
                {contact.email}
              </a>
            </div>
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/10 px-4 py-3 text-sm text-white/80">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan" />
              </span>
              <span>
                <span className="tabular-nums">{time}</span> in Bengaluru
              </span>
            </div>
          </div>

        </div>

        <h2 id="footer-title" data-wordmark className="display mt-20 select-none overflow-hidden whitespace-nowrap pb-[0.06em] leading-[0.9] tracking-tight text-white md:mt-28">
          <span ref={wordRef} className="inline-block">
            {word.split('').map((ch, i) => (
              <span key={i} className="inline-block" style={{ whiteSpace: 'pre' }}>
                {ch}
              </span>
            ))}
          </span>
        </h2>

        <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-6 text-sm text-white/55 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <RegMark className="h-4 w-4 text-white/40" />
            <span>© {new Date().getFullYear()} Prime Associates, Bengaluru. Quality. Precision. Perfection.</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="https://syniqstudio.co" target="_blank" rel="noopener" className="hover:text-white">
              Designed by <span className="link-sweep font-medium text-white/80">Syniq Studio</span>
            </a>
            <a href={contact.mapsHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white">
              Directions <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button type="button" onClick={() => scrollToTarget(0)} className="inline-flex items-center gap-2 font-medium text-white hover:text-yellow">
              Back to top
              <span className="grid h-8 w-8 place-items-center rounded-full border border-white/20">↑</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
