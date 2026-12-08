export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const isFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches

export const isTouch = () => typeof window !== 'undefined' && !isFinePointer()

declare global {
  interface Window {
    __primeReady?: () => void
    __primeRevealed?: boolean
  }
}

/** Runs `fn` once the preloader has wiped away (or immediately if it already has). */
export function onReveal(fn: () => void) {
  if (window.__primeRevealed) {
    fn()
    return () => {}
  }
  const handler = () => fn()
  window.addEventListener('prime:reveal', handler, { once: true })
  return () => window.removeEventListener('prime:reveal', handler)
}
