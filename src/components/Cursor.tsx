import { useEffect, useRef, useState } from 'react'
import { subscribeCursor, type CursorState } from '../lib/cursor'
import { isFinePointer, prefersReducedMotion } from '../lib/env'

// Four process inks. Black sits exactly on the pointer; the colours trail at different speeds, so
// they split apart while the mouse moves (like a print slightly out of register) and land back on
// one dot when it stops.
const INKS = [
  { name: 'cyan', color: 'var(--color-cyan)', lag: 0.42, fan: [-7, -7] },
  { name: 'magenta', color: 'var(--color-magenta)', lag: 0.28, fan: [7, -7] },
  { name: 'yellow', color: 'var(--color-yellow)', lag: 0.18, fan: [-7, 7] },
  { name: 'key', color: 'var(--color-key)', lag: 1, fan: [7, 7] },
] as const

/**
 * CMYK cursor: four ink dots that converge on the pointer. Over links and buttons they fan out into
 * a 2×2 grid; over things with a label (Quote, Open, Drag…) a labelled ink bubble trails instead.
 */
export default function Cursor() {
  const dots = useRef<(HTMLSpanElement | null)[]>([])
  const bubble = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<CursorState>({ label: null, variant: 'default' })
  const [enabled] = useState(() => isFinePointer() && !prefersReducedMotion())

  useEffect(() => subscribeCursor(setState), [])

  useEffect(() => {
    if (!enabled) return
    document.documentElement.classList.add('has-cursor')
    let x = window.innerWidth / 2
    let y = window.innerHeight / 2
    const pos = INKS.map(() => ({ x, y }))
    const bpos = { x, y }
    let visible = false
    let raf = 0
    let hoveringLink = false
    let under: Element | null = null

    const setLink = (t: Element | null) => {
      const link = !!t?.closest?.('a, button, [role="button"], label, input, textarea, select, summary')
      if (link !== hoveringLink) {
        hoveringLink = link
        if (root.current) root.current.dataset.link = link ? '1' : ''
      }
    }

    const move = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
      if (!visible) {
        visible = true
        pos.forEach((p) => ((p.x = x), (p.y = y)))
        bpos.x = x
        bpos.y = y
        root.current?.style.setProperty('opacity', '1')
      }
      under = e.target as Element | null
      setLink(under)
    }

    // Scrolling with a still mouse moves the page under the pointer but fires no pointer events, so
    // hover states (and the labels they set on this cursor) used to stick to sections that had already
    // scrolled away. After each scroll, tell the page what is under the pointer now: this sends the
    // usual out/over events, so every enter/leave handler on the site runs as if the mouse had moved.
    let pending = false
    const rehover = () => {
      pending = false
      if (!visible) return
      const now = document.elementFromPoint(x, y)
      if (!now || now === under) return
      const init = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: 'mouse', isPrimary: true }
      if (under?.isConnected) {
        under.dispatchEvent(new PointerEvent('pointerout', { ...init, relatedTarget: now }))
        under.dispatchEvent(new MouseEvent('mouseout', { ...init, relatedTarget: now }))
      }
      now.dispatchEvent(new PointerEvent('pointerover', { ...init, relatedTarget: under }))
      now.dispatchEvent(new MouseEvent('mouseover', { ...init, relatedTarget: under }))
      under = now
      setLink(now)
    }
    const scroll = () => {
      if (pending) return
      pending = true
      requestAnimationFrame(rehover)
    }

    const leave = () => {
      visible = false
      root.current?.style.setProperty('opacity', '0')
    }
    const down = () => root.current?.setAttribute('data-down', '1')
    const up = () => root.current?.removeAttribute('data-down')

    const tick = () => {
      INKS.forEach((ink, i) => {
        const p = pos[i]
        p.x += (x - p.x) * ink.lag
        p.y += (y - p.y) * ink.lag
        const d = dots.current[i]
        if (d) d.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
      })
      bpos.x += (x - bpos.x) * 0.2
      bpos.y += (y - bpos.y) * 0.2
      if (bubble.current) bubble.current.style.transform = `translate3d(${bpos.x}px, ${bpos.y}px, 0)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('scroll', scroll, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      document.documentElement.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('scroll', scroll)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [enabled])

  if (!enabled) return null
  const labelled = !!state.label
  const hidden = state.variant === 'hide'
  return (
    <div
      ref={root}
      aria-hidden="true"
      style={{ opacity: 0 }}
      className={`cmyk-cursor pointer-events-none fixed inset-0 z-[999] transition-opacity duration-300 ${labelled ? 'is-labelled' : ''} ${
        hidden ? 'is-hidden' : ''
      }`}
    >
      {INKS.map((ink, i) => (
        <span
          key={ink.name}
          ref={(el) => {
            dots.current[i] = el
          }}
          className="cmyk-cursor__dot absolute left-0 top-0"
          style={{ ['--ink' as string]: ink.color, ['--fx' as string]: `${ink.fan[0]}px`, ['--fy' as string]: `${ink.fan[1]}px` }}
        >
          <i />
        </span>
      ))}
      <div ref={bubble} className="cmyk-cursor__bubble absolute left-0 top-0">
        <div className="cmyk-cursor__pill flex flex-col items-center justify-center gap-1.5 rounded-full bg-ink text-white">
          <span className="flex gap-[3px]">
            {INKS.map((ink) => (
              <b key={ink.name} className="h-[5px] w-[5px] rounded-full" style={{ background: ink.name === 'key' ? '#fff' : ink.color }} />
            ))}
          </span>
          <span className="label !text-[10px]">{state.label}</span>
        </div>
      </div>
      <style>{`
        .cmyk-cursor__dot i{
          position:absolute; left:-4px; top:-4px; width:8px; height:8px; border-radius:999px;
          background:var(--ink); mix-blend-mode:multiply;
          transition: translate .45s var(--ease-out-expo), scale .45s var(--ease-out-expo), box-shadow .3s;
        }
        .cmyk-cursor[data-link='1'] .cmyk-cursor__dot i{
          translate: var(--fx) var(--fy); scale:1.25; mix-blend-mode:normal; box-shadow:0 0 0 1.5px #fff;
        }
        .cmyk-cursor[data-down] .cmyk-cursor__dot i{ scale:.8 }
        .cmyk-cursor[data-link='1'][data-down] .cmyk-cursor__dot i{ scale:1 }
        .cmyk-cursor.is-labelled .cmyk-cursor__dot i,
        .cmyk-cursor.is-hidden .cmyk-cursor__dot i{ scale:0 }
        .cmyk-cursor__pill{
          position:absolute; left:-42px; top:-42px; width:84px; height:84px;
          scale:0; opacity:0; transition: scale .5s var(--ease-out-expo), opacity .3s;
        }
        .cmyk-cursor.is-labelled:not(.is-hidden) .cmyk-cursor__pill{ scale:1; opacity:1 }
        .cmyk-cursor.is-labelled[data-down] .cmyk-cursor__pill{ scale:.9 }
      `}</style>
    </div>
  )
}
