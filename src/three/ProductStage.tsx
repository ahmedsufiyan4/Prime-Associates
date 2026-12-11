import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { drawArtwork, type ArtOptions, type LogoArt, type Product } from './printArt'

export type Ink = { id: string; label: string; hex: string; foil?: boolean }

type Look = { color: string; metalness: number; roughness: number; dark: boolean }

function lookFor(ink: Ink): Look {
  if (ink.foil) return { color: ink.hex, metalness: 1, roughness: 0.26, dark: false }
  const c = new THREE.Color(ink.hex)
  const hsl = { h: 0, s: 0, l: 0 }
  c.getHSL(hsl)
  return { color: ink.hex, metalness: 0, roughness: 0.55, dark: hsl.l < 0.32 }
}

/** A white-on-transparent artwork texture that redraws whenever the inputs change. */
type Spec = { name: string; tagline: string; art: ArtOptions }

function useArtwork(product: Product, spec: Spec, variant: 'front' | 'back' = 'front') {
  const { name, tagline, art } = spec
  const canvas = useMemo(() => document.createElement('canvas'), [])
  const [tex] = useState(() => {
    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  })
  useEffect(() => {
    let alive = true
    drawArtwork(canvas, product, name, tagline, variant, art).then(() => {
      if (!alive) return
      tex.dispose() // canvas may have changed size
      tex.needsUpdate = true
    })
    return () => {
      alive = false
    }
  }, [canvas, tex, product, name, tagline, variant, art])
  return tex
}

function PrintMaterial({ map, look }: { map: THREE.Texture; look: Look }) {
  return (
    <meshStandardMaterial
      map={map}
      color={look.color}
      metalness={look.metalness}
      roughness={look.roughness}
      transparent
      alphaTest={0.02}
      depthWrite={false}
      polygonOffset
      polygonOffsetFactor={-2}
      envMapIntensity={look.metalness ? 1.6 : 1}
    />
  )
}

/* ---------------------------- products ---------------------------- */

function Mug({ spec, look }: { spec: Spec; look: Look }) {
  const art = useArtwork('mug', spec)
  const { body, inner } = useMemo(() => {
    const outer: THREE.Vector2[] = [
      [0, 0],
      [0.66, 0],
      [0.74, 0.03],
      [0.79, 0.12],
      [0.8, 0.3],
      [0.8, 1.86],
      [0.795, 1.9],
      [0.78, 1.92],
      [0.76, 1.92],
      [0.745, 1.9],
      [0.74, 1.86],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const innerPts: THREE.Vector2[] = [
      [0.74, 1.86],
      [0.74, 0.22],
      [0.7, 0.14],
      [0.5, 0.12],
      [0, 0.12],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    return { body: new THREE.LatheGeometry(outer, 96), inner: new THREE.LatheGeometry(innerPts, 96) }
  }, [])
  const arc = THREE.MathUtils.degToRad(150)
  return (
    <group position={[0, -0.96, 0]}>
      <mesh geometry={body} castShadow>
        <meshPhysicalMaterial color="#ffffff" roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh geometry={inner}>
        <meshPhysicalMaterial color={look.metalness ? '#1e1e24' : look.color} side={THREE.DoubleSide} roughness={0.2} clearcoat={1} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <cylinderGeometry args={[0.803, 0.803, 1.36, 96, 1, true, -arc / 2, arc]} />
        <PrintMaterial map={art} look={look} />
      </mesh>
      {/* handle */}
      <mesh position={[0.8, 1.02, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1.15, 1]}>
        <torusGeometry args={[0.42, 0.085, 24, 64, Math.PI]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.18} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
    </group>
  )
}

function Diary({ spec, look, ink }: { spec: Spec; look: Look; ink: Ink }) {
  const art = useArtwork('diary', spec)
  // dark inks sit on a cream linen cover, everything else on charcoal
  const cover = look.dark ? '#ece5d6' : '#202028'
  const W = 1.5
  const H = 2.1
  return (
    <group rotation={[0, 0, 0]}>
      {/* pages */}
      <mesh position={[0.035, 0, 0]} castShadow>
        <boxGeometry args={[W - 0.08, H - 0.08, 0.17]} />
        <meshStandardMaterial color="#f5efe2" roughness={0.9} />
      </mesh>
      {/* covers */}
      <RoundedBox args={[W, H, 0.035]} radius={0.015} smoothness={3} position={[0, 0, 0.1]} castShadow>
        <meshStandardMaterial color={cover} roughness={0.72} />
      </RoundedBox>
      <RoundedBox args={[W, H, 0.035]} radius={0.015} smoothness={3} position={[0, 0, -0.1]}>
        <meshStandardMaterial color={cover} roughness={0.72} />
      </RoundedBox>
      <RoundedBox args={[0.06, H, 0.235]} radius={0.025} smoothness={3} position={[-W / 2 + 0.01, 0, 0]}>
        <meshStandardMaterial color={cover} roughness={0.72} />
      </RoundedBox>
      {/* elastic band */}
      <mesh position={[W / 2 - 0.26, 0, 0]}>
        <boxGeometry args={[0.05, H + 0.012, 0.246]} />
        <meshStandardMaterial color={ink.foil ? '#a8862a' : look.color} roughness={0.5} />
      </mesh>
      {/* foil / ink print */}
      <mesh position={[0, 0, 0.1185]}>
        <planeGeometry args={[W, H]} />
        <PrintMaterial map={art} look={look} />
      </mesh>
    </group>
  )
}

function Tote({ spec, look }: { spec: Spec; look: Look }) {
  const art = useArtwork('tote', spec)
  const fabric = '#efe7d4'
  return (
    <group position={[0, -0.3, 0]}>
      <RoundedBox args={[1.7, 1.85, 0.14]} radius={0.05} smoothness={4} castShadow>
        <meshStandardMaterial color={fabric} roughness={0.95} />
      </RoundedBox>
      <mesh position={[0, 0, 0.072]}>
        <planeGeometry args={[1.62, 1.77]} />
        <PrintMaterial map={art} look={{ ...look, roughness: Math.max(look.roughness, 0.7) }} />
      </mesh>
      {[0.05, -0.05].map((z) => (
        <mesh key={z} position={[0, 0.92, z]}>
          <torusGeometry args={[0.36, 0.035, 12, 48, Math.PI]} />
          <meshStandardMaterial color="#e2d7bd" roughness={0.95} />
        </mesh>
      ))}
    </group>
  )
}

function Cards({ spec, look }: { spec: Spec; look: Look }) {
  const front = useArtwork('cards', spec, 'front')
  const back = useArtwork('cards', spec, 'back')
  const W = 1.75
  const H = 1.0
  const D = 0.014
  const stack = [-0.06, -0.04, -0.02, 0]
  return (
    <group rotation={[-0.25, 0, 0]} position={[0, 0.05, 0]}>
      {/* stack, front up */}
      {stack.map((z, i) => (
        <group key={i} position={[0.32 - i * 0.012, -0.32 + i * 0.01, z * 2]} rotation={[0, 0, -0.08 + i * 0.015]}>
          <RoundedBox args={[W, H, D]} radius={0.004} smoothness={2} castShadow>
            <meshStandardMaterial color="#ffffff" roughness={0.6} />
          </RoundedBox>
          {i === stack.length - 1 && (
            <mesh position={[0, 0, D / 2 + 0.001]}>
              <planeGeometry args={[W, H]} />
              <PrintMaterial map={front} look={look} />
            </mesh>
          )}
        </group>
      ))}
      {/* the back, flood-printed in ink */}
      <group position={[-0.36, 0.42, 0.12]} rotation={[0, 0, 0.14]}>
        <RoundedBox args={[W, H, D]} radius={0.004} smoothness={2} castShadow>
          <meshStandardMaterial color={look.metalness ? '#1e1e24' : look.color} metalness={0} roughness={0.5} />
        </RoundedBox>
        <mesh position={[0, 0, D / 2 + 0.001]}>
          <planeGeometry args={[W, H]} />
          <PrintMaterial map={back} look={look.metalness ? look : { color: '#ffffff', metalness: 0, roughness: 0.5, dark: false }} />
        </mesh>
      </group>
    </group>
  )
}

/* ---------------------------- stage ---------------------------- */

function Turntable({ product, name, tagline, ink, logo, fullColour, dragRef }: StageProps & { dragRef: React.RefObject<DragState> }) {
  const outer = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const [shown, setShown] = useState(product)
  const shownRef = useRef(product)
  const colourLogo = !!logo && fullColour
  // a full-colour logo carries its own colours, so the print layer stays neutral
  const look = useMemo<Look>(
    () => (colourLogo ? { color: '#ffffff', metalness: 0, roughness: 0.5, dark: lookFor(ink).dark } : lookFor(ink)),
    [ink, colourLogo],
  )
  const spec = useMemo<Spec>(
    () => ({ name, tagline, art: { logo, fullColour: colourLogo, inkHex: ink.foil ? '#b8892c' : ink.hex } }),
    [name, tagline, logo, colourLogo, ink],
  )

  // Swap products with a little scale transition. This only depends on `product`: when it also
  // depended on `shown`, the re-render from setShown killed the grow-back tween part-way, so every
  // swap left the model a little smaller until it vanished.
  useEffect(() => {
    const g = outer.current
    if (!g) return
    const tl = gsap.timeline()
    if (product !== shownRef.current) {
      tl.to(g.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.35, ease: 'back.in(2)' }).add(() => {
        shownRef.current = product
        setShown(product)
      })
    }
    // always finish at full size, even if a previous swap was interrupted mid-way
    tl.to(g.scale, { x: 1, y: 1, z: 1, duration: 0.8, ease: 'elastic.out(1, 0.6)' })
    return () => {
      tl.kill()
    }
  }, [product])

  useFrame((state, delta) => {
    const d = dragRef.current
    const g = inner.current
    if (!g || !d) return
    const t = state.clock.elapsedTime
    if (!d.active) {
      d.vel *= Math.pow(0.04, delta)
      d.rot += d.vel * delta
      // drift back to a gentle showroom sway once left alone
      const idle = performance.now() / 1000 - d.lastInput
      if (idle > 2.5 && Math.abs(d.vel) < 0.2) {
        const target = Math.round(d.rot / (Math.PI * 2)) * Math.PI * 2 + Math.sin(t * 0.6) * 0.45
        d.rot += (target - d.rot) * Math.min(1, delta * 1.6)
      }
    }
    g.rotation.y = d.rot + (shown === 'mug' ? -0.5 : 0)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, d.tilt, 0.1)
    g.position.y = Math.sin(t * 1.1) * 0.04
  })

  return (
    <group ref={outer}>
      <group ref={inner}>
        {shown === 'mug' && <Mug spec={spec} look={look} />}
        {shown === 'diary' && <Diary spec={spec} look={look} ink={ink} />}
        {shown === 'tote' && <Tote spec={spec} look={look} />}
        {shown === 'cards' && <Cards spec={spec} look={look} />}
      </group>
    </group>
  )
}

type DragState = { active: boolean; rot: number; vel: number; tilt: number; lastInput: number; lastX: number; lastT: number }

type StageProps = { product: Product; name: string; tagline: string; ink: Ink; logo: LogoArt | null; fullColour: boolean }

export default function ProductStage(props: StageProps & { active: boolean; onDragChange?: (d: boolean) => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const drag = useRef<DragState>({ active: false, rot: 0, vel: 0, tilt: 0, lastInput: -10, lastX: 0, lastT: 0 })

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const now = () => performance.now() / 1000
    const down = (e: PointerEvent) => {
      const d = drag.current
      d.active = true
      d.lastX = e.clientX
      d.lastT = now()
      d.vel = 0
      el.setPointerCapture(e.pointerId)
      props.onDragChange?.(true)
    }
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d.active) return
      const dx = e.clientX - d.lastX
      const t = now()
      const dt = Math.max(t - d.lastT, 1 / 120)
      d.rot += dx * 0.011
      d.vel = (dx * 0.011) / dt
      d.tilt = THREE.MathUtils.clamp(((e.clientY - el.getBoundingClientRect().top) / el.clientHeight - 0.5) * 0.35, -0.2, 0.2)
      d.lastX = e.clientX
      d.lastT = t
    }
    const up = () => {
      const d = drag.current
      if (!d.active) return
      d.active = false
      d.tilt = 0
      d.lastInput = performance.now() / 1000
      props.onDragChange?.(false)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div ref={wrap} className="absolute inset-0 touch-pan-y select-none">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0.35, 6.4], fov: 32 }}
        gl={{ antialias: true, alpha: true }}
        frameloop={props.active ? 'always' : 'never'}
        shadows={false}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[3, 5, 5]} intensity={1.8} />
        <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#dfe9ff" />
        <Turntable product={props.product} name={props.name} tagline={props.tagline} ink={props.ink} logo={props.logo} fullColour={props.fullColour} dragRef={drag} />
        <ContactShadows position={[0, -1.15, 0]} opacity={0.38} scale={6} blur={2.6} far={2.4} resolution={512} color="#15164a" />
        <Environment resolution={256} frames={1}>
          <Lightformer intensity={2.4} position={[0, 5, 2]} scale={[10, 2, 1]} rotation-x={Math.PI / 2} form="rect" />
          <Lightformer intensity={1.8} position={[-5, 1, 3]} rotation-y={Math.PI / 2.5} scale={[4, 6, 1]} form="rect" color="#fff4e6" />
          <Lightformer intensity={1.2} position={[5, 1, 3]} rotation-y={-Math.PI / 2.5} scale={[4, 6, 1]} form="rect" color="#e6f2ff" />
          <Lightformer intensity={0.7} position={[0, 0, -6]} scale={[10, 5, 1]} form="rect" />
        </Environment>
      </Canvas>
    </div>
  )
}
