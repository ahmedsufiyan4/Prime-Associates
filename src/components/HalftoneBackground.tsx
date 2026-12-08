import { useEffect, useRef } from 'react'
import { HalftonePaper } from '../three/halftone'
import { isTouch, prefersReducedMotion } from '../lib/env'

/** Fixed, full-viewport interactive halftone paper that sits behind the whole site. */
export default function HalftoneBackground() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!ref.current) return
    let paper: HalftonePaper | null = null
    try {
      paper = new HalftonePaper(ref.current, { reducedMotion: prefersReducedMotion(), touch: isTouch() })
    } catch (err) {
      // No WebGL, the CSS paper colour underneath is a perfectly good fallback.
      console.warn('Halftone background disabled:', err)
    }
    return () => paper?.dispose()
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />
}
