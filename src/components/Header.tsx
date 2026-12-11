import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { contact, nav } from '../data/content'
import { scrollToTarget, stopScroll } from '../lib/scroll'
import { onReveal } from '../lib/env'
import Magnetic from './Magnetic'
import { Arrow, InkDots, WhatsApp } from './Icons'

export default function Header() {
  const [open, setOpen] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const headerRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  const navRef = useRef<HTMLDivElement>(null)

  // Intro
  useEffect(() => {
    const el = headerRef.current
    if (!el) return
    gsap.set(el, { yPercent: -120 })
    return onReveal(() => gsap.to(el, { yPercent: 0, duration: 1.2, ease: 'expo.out', delay: 0.5 }))
  }, [])

  // Hide on scroll down, show on scroll up
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 40)
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 300)
        last = y
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Active section tracking
  useEffect(() => {
    const ids = nav.map((n) => n.href.slice(1))
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id)
        })
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])

  // Sliding pill behind the active link (measured again when the typeface changes)
  const [fontTick, setFontTick] = useState(0)
  useEffect(() => {
    const bump = () => setFontTick((n) => n + 1)
    window.addEventListener('prime:fontchange', bump)
    document.fonts.ready.then(bump)
    return () => window.removeEventListener('prime:fontchange', bump)
  }, [])
  useEffect(() => {
    const pill = pillRef.current
    const wrap = navRef.current
    if (!pill || !wrap) return
    const link = active ? wrap.querySelector<HTMLAnchorElement>(`a[href="#${active}"]`) : null
    if (!link) {
      gsap.to(pill, { opacity: 0, duration: 0.3 })
      return
    }
    gsap.to(pill, { x: link.offsetLeft, width: link.offsetWidth, opacity: 1, duration: 0.6, ease: 'expo.out' })
  }, [active, fontTick])

  // Mobile menu animation
  useEffect(() => {
    const m = menuRef.current
    if (!m) return
    stopScroll(open)
    const links = m.querySelectorAll('[data-menu-item]')
    if (open) {
      gsap.set(m, { display: 'flex' })
      gsap.fromTo(m, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'expo.inOut' })
      gsap.fromTo(links, { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.06, duration: 0.9, ease: 'expo.out', delay: 0.35 })
    } else {
      gsap.to(m, {
        clipPath: 'inset(0 0 100% 0)',
        duration: 0.6,
        ease: 'expo.inOut',
        onComplete: () => {
          gsap.set(m, { display: 'none' })
        },
      })
    }
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (href: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    setTimeout(() => scrollToTarget(href, href === '#work' ? 0 : -40), open ? 350 : 0)
  }

  return (
    <>
      <header
        ref={headerRef}
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-700 ease-[var(--ease-out-expo)] ${hidden && !open ? '-translate-y-[120%]' : ''}`}
      >
        <div className="wrap flex h-[72px] items-center justify-between gap-4 md:h-[84px]">
          <a
            href="#top"
            onClick={go('#top')}
            aria-label="Prime Associates, back to top"
            className={`relative z-10 -ml-2.5 shrink-0 rounded-2xl px-2.5 py-1.5 transition-all duration-500 ${
              scrolled && !open ? 'glass' : 'border border-transparent'
            }`}
          >
            <img src="/media/brand/logo.webp" alt="Prime Associates" width={734} height={456} className="h-[34px] w-auto md:h-[42px]" />
          </a>

          <nav
            aria-label="Primary"
            className={`hidden rounded-full border p-1.5 transition-all duration-500 lg:block ${
              scrolled ? 'glass' : 'border-transparent'
            }`}
          >
            <div ref={navRef} className="relative flex items-center">
              <span ref={pillRef} className="absolute left-0 top-0 h-full rounded-full bg-ink opacity-0" aria-hidden="true" />
              {nav.map((n) => (
                <a
                  key={n.href}
                  href={n.href}
                  onClick={go(n.href)}
                  className={`relative z-10 rounded-full px-4 py-2 text-[0.9rem] font-medium transition-colors duration-300 ${
                    active === n.href.slice(1) ? 'text-white' : 'text-ink hover:text-magenta'
                  }`}
                >
                  {n.label}
                </a>
              ))}
            </div>
          </nav>

          <div className="flex items-center gap-2">
            <Magnetic className="hidden sm:inline-block">
              <a href="#contact" onClick={go('#contact')} className="btn btn-ink !py-3 text-sm">
                Get a quote
                <Arrow className="h-4 w-4" />
              </a>
            </Magnetic>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="glass relative z-[60] grid h-12 w-12 place-items-center rounded-full lg:hidden"
            >
              <span className="relative block h-3 w-5">
                <span
                  className={`absolute left-0 h-[2px] w-5 rounded bg-ink transition-all duration-500 ease-[var(--ease-out-expo)] ${open ? 'top-[5px] rotate-45' : 'top-0'}`}
                />
                <span
                  className={`absolute left-0 h-[2px] w-5 rounded bg-ink transition-all duration-500 ease-[var(--ease-out-expo)] ${open ? 'top-[5px] -rotate-45' : 'top-[10px]'}`}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-menu"
        ref={menuRef}
        className="fixed inset-0 z-[55] hidden flex-col bg-paper px-5 pb-8 pt-28 lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <div className="absolute inset-x-0 top-0 flex h-1.5">
          <span className="flex-1 bg-cyan" />
          <span className="flex-1 bg-magenta" />
          <span className="flex-1 bg-yellow" />
          <span className="flex-1 bg-ink" />
        </div>
        <ul className="flex flex-col gap-1">
          {[{ label: 'Home', href: '#top' }, ...nav].map((n, i) => (
            <li key={n.href} className="overflow-hidden">
              <a
                data-menu-item
                href={n.href}
                onClick={go(n.href)}
                className="display flex items-baseline gap-4 py-1 text-[clamp(2.6rem,12vw,4.5rem)] text-ink"
              >
                <span className="label text-magenta">0{i}</span>
                {n.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-auto space-y-4" data-menu-item>
          <InkDots />
          <a href={contact.whatsapp} target="_blank" rel="noreferrer" className="btn btn-ink w-full justify-center">
            <WhatsApp /> Chat on WhatsApp
          </a>
          <div className="flex flex-wrap justify-between gap-2 text-sm text-muted">
            <a href={contact.phoneHref}>{contact.phone}</a>
            <a href={contact.emailHref}>{contact.email}</a>
          </div>
        </div>
      </div>
    </>
  )
}
