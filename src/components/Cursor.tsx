import { useEffect, useRef, useState } from 'react'
import { subscribeCursor, type CursorState } from '../lib/cursor'
import { isFinePointer, prefersReducedMotion } from '../lib/env'

/**
 * A two-part cursor: a precise ink dot that sits exactly on the pointer, and a lagging
 * registration ring that grows into a labelled pill over interactive things.
 */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<CursorState>({ label: null, variant: 'default' })
  const [enabled] = useState(() => isFinePointer() && !prefersReducedMotion())

  useEffect(() => subscribeCursor(setState), [])

  useEffect(() => {
    if (!enabled) return
    document.documentElement.classList.add('has-cursor')
    let x = window.innerWidth / 2
    let y = window.innerHeight / 2
    let rx = x
    let ry = y
    let visible = false
    let raf = 0
    let hoveringLink = false

    const move = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
      if (!visible) {
        visible = true
        rx = x
        ry = y
        dot.current?.style.setProperty('opacity', '1')
        ring.current?.style.setProperty('opacity', '1')
      }
      const t = e.target as HTMLElement | null
      const link = !!t?.closest?.('a, button, [role="button"], label, input, textarea, select, summary')
      if (link !== hoveringLink) {
        hoveringLink = link
        ring.current?.classList.toggle('is-link', link)
      }
    }
    const leave = () => {
      visible = false
      dot.current?.style.setProperty('opacity', '0')
      ring.current?.style.setProperty('opacity', '0')
    }
    const down = () => ring.current?.classList.add('is-down')
    const up = () => ring.current?.classList.remove('is-down')

    const tick = () => {
      rx += (x - rx) * 0.18
      ry += (y - ry) * 0.18
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      document.documentElement.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [enabled])

  if (!enabled) return null
  const labelled = !!state.label
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[999]">
      <div ref={dot} className="absolute left-0 top-0 opacity-0 transition-opacity duration-300">
        <div
          className={`-ml-[3px] -mt-[3px] h-[6px] w-[6px] rounded-full bg-ink transition-transform duration-300 ${
            labelled || state.variant === 'hide' ? 'scale-0' : ''
          }`}
        />
      </div>
      <div ref={ring} className="cursor-ring absolute left-0 top-0 opacity-0 transition-opacity duration-300">
        <div
          className={`cursor-ring__inner flex items-center justify-center rounded-full border transition-all duration-500 ease-[var(--ease-out-expo)] ${
            labelled
              ? 'h-[84px] w-[84px] -translate-x-1/2 -translate-y-1/2 border-transparent bg-ink text-white'
              : state.variant === 'hide'
                ? 'h-0 w-0 border-transparent'
                : 'h-[34px] w-[34px] -translate-x-1/2 -translate-y-1/2 border-ink/40'
          }`}
        >
          <span className={`label !text-[10px] transition-opacity duration-300 ${labelled ? 'opacity-100' : 'opacity-0'}`}>{state.label}</span>
        </div>
      </div>
      <style>{`
        .cursor-ring.is-link .cursor-ring__inner:not(.bg-ink){ width:52px; height:52px; border-color: var(--color-magenta); background: rgb(226 24 122 / .06) }
        .cursor-ring.is-down .cursor-ring__inner{ scale: .85 }
      `}</style>
    </div>
  )
}
