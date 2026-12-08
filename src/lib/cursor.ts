// A tiny pub/sub so any component (DOM or WebGL) can change the custom cursor.
export type CursorState = { label: string | null; variant: 'default' | 'drag' | 'view' | 'hide' }

type Listener = (s: CursorState) => void
const listeners = new Set<Listener>()
let state: CursorState = { label: null, variant: 'default' }

export function setCursor(next: Partial<CursorState> | null) {
  state = next ? { ...state, ...next } : { label: null, variant: 'default' }
  listeners.forEach((l) => l(state))
}

export function subscribeCursor(l: Listener) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

/** Props to spread on any element that should change the cursor on hover. */
export function cursorProps(label: string, variant: CursorState['variant'] = 'view') {
  return {
    onMouseEnter: () => setCursor({ label, variant }),
    onMouseLeave: () => setCursor(null),
  }
}
