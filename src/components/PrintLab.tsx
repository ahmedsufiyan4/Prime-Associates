import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import { prepareLogo, type LogoArt, type Product } from '../three/printArt'
import type { Ink } from '../three/ProductStage'
import { scrollToTarget } from '../lib/scroll'
import { setCursor } from '../lib/cursor'
import { prefersReducedMotion } from '../lib/env'
import { Arrow, RegMark } from './Icons'

const ProductStage = lazy(() => import('../three/ProductStage'))

const products: { id: Product; label: string; short?: string; spec: string[]; service: string }[] = [
  { id: 'mug', label: 'Mug', spec: ['Ceramic mug', 'Wrap-around print', 'Teams, events & gifting'], service: 'Mug, Bottle, T-Shirt, and Cap Printing' },
  { id: 'diary', label: 'Diary', spec: ['Hard-cover diary', 'Foil or ink on the cover', 'The corporate-gift classic'], service: 'Custom Corporate Gifting Solutions' },
  { id: 'tote', label: 'Tote bag', spec: ['Non-woven / canvas bag', 'Bold one-colour print', 'Schools, events & retail'], service: 'Custom Corporate Gifting Solutions' },
  { id: 'cards', label: 'Visiting cards', short: 'Cards', spec: ['Visiting cards', 'Printed front & back', 'Matte, gloss or laminated'], service: 'Photo Identity Cards and Visiting Cards' },
]

export const inks: Ink[] = [
  { id: 'navy', label: 'Prime navy', hex: '#27287a' },
  { id: 'red', label: 'Signal red', hex: '#e2231f' },
  { id: 'cyan', label: 'Process cyan', hex: '#0091e9' },
  { id: 'magenta', label: 'Process magenta', hex: '#e2187a' },
  { id: 'black', label: 'Rich black', hex: '#1e1e24' },
  { id: 'gold', label: 'Gold foil', hex: '#d9b24c', foil: true },
]

export type Prefill = { service: string; message?: string }

export default function PrintLab() {
  const section = useRef<HTMLElement>(null)
  const stageBox = useRef<HTMLDivElement>(null)
  const [product, setProduct] = useState<Product>('mug')
  const [name, setName] = useState('Your Brand')
  const [tagline, setTagline] = useState('Made in Bengaluru')
  const [ink, setInk] = useState<Ink>(inks[0])
  const [active, setActive] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [logo, setLogo] = useState<LogoArt | null>(null)
  const [logoName, setLogoName] = useState('')
  const [fullColour, setFullColour] = useState(true)
  const [logoError, setLogoError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const onLogo = async (file: File | undefined) => {
    if (!file) return
    setLogoError('')
    if (file.size > 8 * 1024 * 1024) return setLogoError('That file is over 8 MB.')
    try {
      setLogo(await prepareLogo(file))
      setLogoName(file.name)
    } catch {
      setLogoError('Couldn’t read that file. Try a PNG or SVG.')
    }
  }
  const clearLogo = () => {
    setLogo(null)
    setLogoName('')
    if (fileRef.current) fileRef.current.value = ''
  }

  // mount the WebGL stage just before it scrolls in, and pause it when it leaves
  useEffect(() => {
    const el = stageBox.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        setActive(e.isIntersecting)
        if (e.isIntersecting) setMounted(true)
      },
      { rootMargin: '300px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    const el = section.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('[data-lab-in]', {
        y: 50,
        opacity: 0,
        duration: 1.2,
        ease: 'expo.out',
        stagger: 0.08,
        scrollTrigger: { trigger: el, start: 'top 70%' },
      })
      gsap.from(stageBox.current, {
        clipPath: 'inset(12% 12% 12% 12% round 28px)',
        duration: 1.6,
        ease: 'expo.out',
        scrollTrigger: { trigger: stageBox.current, start: 'top 80%' },
      })
    }, el)
    return () => ctx.revert()
  }, [])

  const current = products.find((p) => p.id === product)!

  const quote = () => {
    const detail: Prefill = {
      service: current.service,
      message: `Hi Prime! I'd like a quote for ${current.label.toLowerCase()} printed with "${name.trim() || 'our brand'}"${
        tagline.trim() ? ` ("${tagline.trim()}")` : ''
      } in ${logo && fullColour ? 'full colour' : ink.label.toLowerCase()}.${logo ? ' I tried my logo in the preview and will send the file.' : ''} Quantity: __ · Needed by: __`,
    }
    window.dispatchEvent(new CustomEvent<Prefill>('prime:prefill', { detail }))
    scrollToTarget('#contact', -40)
  }

  return (
    <section id="print-lab" ref={section} className="relative z-[2] py-16 md:py-32" aria-labelledby="lab-title">
      <div className="wrap">
        {/*
          Phones: one column. The stage pins to the top of the screen while the controls scroll
          underneath it, so the model and the options are always on screen together.
          Desktop: copy + controls on the left, a tall sticky stage on the right.
        */}
        <div className="flex flex-col lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12">
          {/* heading */}
          <div className="lg:col-span-5 lg:row-start-1">
            <h2 data-lab-in id="lab-title" className="h-section text-ink">
              Try it on <span className="serif-i text-red">before</span> we print it.
            </h2>
            <p data-lab-in className="mt-4 max-w-md text-pretty text-ink-deep/70 lg:mt-6">
              Add your logo, pick an ink, spin it.
            </p>
          </div>

          {/* stage */}
          <div className="sticky top-0 z-20 -mx-[clamp(16px,4vw,56px)] mt-3 bg-gradient-to-b from-paper from-[calc(100%-14px)] to-paper/0 px-[clamp(16px,4vw,56px)] pb-3.5 pt-3 lg:static lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:mt-0 lg:bg-none lg:p-0">
            <div
              ref={stageBox}
              className="sheet relative h-[min(44svh,400px)] min-h-[260px] w-full overflow-hidden rounded-[24px] lg:sticky lg:top-28 lg:aspect-[1/1.02] lg:h-auto lg:min-h-0 lg:rounded-[28px]"
              onPointerEnter={() => setCursor({ label: 'Spin', variant: 'drag' })}
              onPointerLeave={() => setCursor(null)}
            >
              {/* print-sheet furniture */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div
                  className="absolute inset-0 opacity-[0.5]"
                  style={{
                    backgroundImage:
                      'linear-gradient(var(--color-line) 1px, transparent 1px), linear-gradient(90deg, var(--color-line) 1px, transparent 1px)',
                    backgroundSize: '44px 44px',
                    maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
                  }}
                />
                <RegMark className="absolute left-3 top-3 h-5 w-5 text-ink/40 lg:left-4 lg:top-4 lg:h-6 lg:w-6" />
                <RegMark className="absolute right-3 top-3 h-5 w-5 text-ink/40 lg:right-4 lg:top-4 lg:h-6 lg:w-6" />
                <RegMark className="absolute bottom-3 left-3 h-5 w-5 text-ink/40 lg:bottom-4 lg:left-4 lg:h-6 lg:w-6" />
                <RegMark className="absolute bottom-3 right-3 h-5 w-5 text-ink/40 lg:bottom-4 lg:right-4 lg:h-6 lg:w-6" />
                <div className="label absolute left-11 top-4 text-ink lg:left-14 lg:top-5">
                  Proof № 001 · <span className="text-magenta">{current.label}</span>
                </div>
                <div className={`label absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-muted transition-opacity lg:bottom-5 ${dragging ? 'opacity-0' : 'opacity-100'}`}>
                  ← Drag to spin →
                </div>
              </div>
              {mounted && (
                <Suspense fallback={null}>
                  <ProductStage product={product} name={name} tagline={tagline} ink={ink} logo={logo} fullColour={fullColour} active={active} onDragChange={setDragging} />
                </Suspense>
              )}
            </div>
          </div>

          {/* controls: the two you reach for most (product, ink) come first */}
          <div className="mt-2 flex flex-col gap-5 lg:col-span-5 lg:row-start-2 lg:mt-8 lg:gap-6">
            <fieldset data-lab-in>
              <legend className="label mb-2.5 text-muted lg:mb-3">1 · Product</legend>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2 lg:grid-cols-2 xl:grid-cols-4">
                {products.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setProduct(p.id)}
                    aria-pressed={product === p.id}
                    aria-label={p.label}
                    className={`rounded-2xl border px-2 py-2.5 text-[13px] font-medium transition-all duration-300 sm:px-3 sm:py-3 sm:text-sm ${
                      product === p.id ? 'border-ink bg-ink text-white shadow-lg shadow-ink/20' : 'border-line bg-white/60 text-ink hover:border-ink/40'
                    }`}
                  >
                    <span className="sm:hidden">{p.short ?? p.label}</span>
                    <span className="hidden sm:inline">{p.label}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset data-lab-in>
              <legend className="label mb-2.5 text-muted lg:mb-3">
                2 · Ink <span className="text-ink">· {ink.label}</span>
              </legend>
              <div className="flex flex-wrap gap-2.5 sm:gap-3">
                {inks.map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    onClick={() => setInk(i)}
                    aria-label={i.label}
                    aria-pressed={ink.id === i.id}
                    className={`relative h-10 w-10 rounded-full transition-transform duration-300 hover:scale-110 sm:h-11 sm:w-11 ${
                      ink.id === i.id ? 'ring-2 ring-ink ring-offset-[3px] ring-offset-paper sm:ring-offset-4' : 'ring-1 ring-line'
                    }`}
                    style={{
                      background: i.foil ? 'conic-gradient(from 200deg, #f6e7a8, #b8892c, #fff3c4, #9c7420, #f6e7a8)' : i.hex,
                    }}
                  />
                ))}
              </div>
            </fieldset>

            <div data-lab-in className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <label className="block min-w-0">
                <span className="label mb-2 block text-muted">3 · Brand name</span>
                <input
                  value={name}
                  maxLength={22}
                  onChange={(e) => setName(e.target.value)}
                  onFocus={(e) => name === 'Your Brand' && e.target.select()}
                  className="w-full rounded-2xl border border-line bg-white/80 px-3.5 py-2.5 text-base font-semibold text-ink outline-none transition focus:border-ink focus:ring-4 focus:ring-cyan/15 sm:px-4 sm:py-3 sm:text-lg"
                  placeholder="Your Brand"
                />
              </label>
              <label className="block min-w-0">
                <span className="label mb-2 block text-muted">Tagline</span>
                <input
                  value={tagline}
                  maxLength={28}
                  onChange={(e) => setTagline(e.target.value)}
                  className="w-full rounded-2xl border border-line bg-white/80 px-3.5 py-2.5 text-base text-ink outline-none transition focus:border-ink focus:ring-4 focus:ring-cyan/15 sm:px-4 sm:py-3 sm:text-lg"
                  placeholder="Optional"
                />
              </label>
            </div>

            <div data-lab-in>
              <span className="label mb-2 block text-muted">4 · Logo (optional)</span>
              <input
                ref={fileRef}
                id="lab-logo"
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                className="sr-only"
                onChange={(e) => onLogo(e.target.files?.[0])}
              />
              {logo ? (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white/80 p-2 pl-3">
                  <img src={logo.colour.toDataURL()} alt="" className="h-10 w-10 rounded-lg bg-paper object-contain p-1" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{logoName}</span>
                  <div className="flex rounded-full border border-line p-0.5 text-xs font-semibold" role="group" aria-label="Logo colour">
                    {[
                      { v: true, l: 'Full colour' },
                      { v: false, l: 'In ink' },
                    ].map((o) => (
                      <button
                        key={o.l}
                        type="button"
                        aria-pressed={fullColour === o.v}
                        onClick={() => setFullColour(o.v)}
                        className={`rounded-full px-3 py-1.5 transition-colors ${fullColour === o.v ? 'bg-ink text-white' : 'text-ink/70 hover:text-ink'}`}
                      >
                        {o.l}
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={clearLogo} aria-label="Remove logo" className="grid h-9 w-9 place-items-center rounded-full text-ink/60 hover:bg-ink/5 hover:text-ink">
                    ✕
                  </button>
                </div>
              ) : (
                <label
                  htmlFor="lab-logo"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    onLogo(e.dataTransfer.files?.[0])
                  }}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-dashed border-ink/25 bg-white/60 px-4 py-2.5 text-sm text-ink/75 transition hover:border-ink hover:text-ink focus-within:ring-4 focus-within:ring-cyan/15 sm:py-3"
                >
                  <span>
                    <span className="font-semibold text-ink">Upload your logo</span> · PNG, SVG or JPG
                  </span>
                  <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink text-white">
                    ↑
                  </span>
                </label>
              )}
              {logoError && <p className="mt-2 text-sm text-red">{logoError}</p>}
            </div>

            <div data-lab-in className="flex flex-col gap-4 rounded-3xl border border-line bg-white/60 p-5 backdrop-blur sm:flex-row sm:items-center sm:justify-between lg:mt-2">
              <ul className="space-y-1 text-sm text-ink-deep/75">
                {current.spec.map((s, i) => (
                  <li key={s} className="flex items-center gap-2">
                    <i
                      className="block h-2 w-2 rounded-[2px]"
                      style={{ background: ['var(--color-cyan)', 'var(--color-magenta)', 'var(--color-yellow)'][i] }}
                    />
                    {s}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={quote} className="btn btn-ink justify-center">
                Quote this <Arrow />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
