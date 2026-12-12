import { useEffect } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { initSmoothScroll } from './lib/scroll'
import HalftoneBackground from './components/HalftoneBackground'
import Cursor from './components/Cursor'
import Header from './components/Header'
import Hero from './components/Hero'
import Ribbon from './components/Ribbon'
import Services from './components/Services'
import PrintLab from './components/PrintLab'
import Values from './components/Values'
import Work from './components/Work'
import Clients from './components/Clients'
import About from './components/About'
import Contact from './components/Contact'
import Footer from './components/Footer'
import WhatsAppFab from './components/WhatsAppFab'

export default function App() {
  useEffect(() => {
    initSmoothScroll()

    // Let the preloader finish once fonts are in, so the hero headline never reflows mid-animation.
    let done = false
    const ready = () => {
      if (done) return
      done = true
      window.__primeReady?.()
      ScrollTrigger.refresh()
    }
    document.fonts.ready.then(ready)
    const t = setTimeout(ready, 3500)

    // Pinned sections measure the page; re-measure once images and late layout settle.
    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onLoad)
    let ro: ResizeObserver | null = null
    // Debounced: an accordion or image growing over half a second would otherwise re-measure
    // (and re-pin) the whole page on every frame of its animation.
    let raf = 0
    let lastH = document.body.scrollHeight
    // a refresh made elsewhere (e.g. right after an accordion settles) already covers this height
    const onRefresh = () => {
      lastH = document.body.scrollHeight
    }
    ScrollTrigger.addEventListener('refresh', onRefresh)
    ro = new ResizeObserver(() => {
      clearTimeout(raf)
      raf = window.setTimeout(() => {
        const h = document.body.scrollHeight
        if (Math.abs(h - lastH) > 40) {
          lastH = h
          ScrollTrigger.refresh()
        }
      }, 250)
    })
    ro.observe(document.body)

    return () => {
      clearTimeout(t)
      window.removeEventListener('load', onLoad)
      ro?.disconnect()
      clearTimeout(raf)
      ScrollTrigger.removeEventListener('refresh', onRefresh)
    }
  }, [])

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <HalftoneBackground />
      <Cursor />
      <Header />
      <main id="main">
        <Hero />
        <Ribbon />
        <Services />
        <PrintLab />
        <Values />
        <Work />
        <Clients />
        <About />
        <Contact />
      </main>
      <Footer />
      <WhatsAppFab />
    </>
  )
}
