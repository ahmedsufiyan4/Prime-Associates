import { useEffect, useState } from 'react'
import { contact } from '../data/content'
import { WhatsApp } from './Icons'

/** Floating WhatsApp shortcut, appears once the hero is behind you, steps aside at the contact section. */
export default function WhatsAppFab() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('top')
    const contactEl = document.getElementById('contact')
    const footer = document.getElementById('site-footer')
    if (!hero) return
    let pastHero = false
    let atEnd = false
    const update = () => setShow(pastHero && !atEnd)
    const heroIo = new IntersectionObserver(([e]) => {
      pastHero = !e.isIntersecting
      update()
    })
    heroIo.observe(hero)
    const visible = new Set<Element>()
    const endIo = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)))
      atEnd = visible.size > 0
      update()
    }, { rootMargin: '0px 0px -35% 0px' })
    if (contactEl) endIo.observe(contactEl)
    if (footer) endIo.observe(footer)
    return () => {
      heroIo.disconnect()
      endIo.disconnect()
    }
  }, [])

  return (
    <a
      href={contact.whatsapp}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Prime Associates on WhatsApp"
      tabIndex={show ? 0 : -1}
      className={`group fixed bottom-5 right-5 z-40 flex items-center gap-0 rounded-full bg-[#25d366] p-3.5 text-white shadow-[0_18px_40px_-12px_rgb(21_22_74/0.45)] transition-all duration-700 ease-[var(--ease-out-expo)] md:bottom-8 md:right-8 ${
        show ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-24 opacity-0'
      }`}
    >
      <WhatsApp className="h-6 w-6" />
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold transition-all duration-500 group-hover:ml-2 group-hover:max-w-[160px] group-focus-visible:ml-2 group-focus-visible:max-w-[160px]">
        Get a quick quote
      </span>
    </a>
  )
}
