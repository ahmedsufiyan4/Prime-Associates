import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { canvasTexture, drawCardBack, drawCardFront, drawStrap, shadowTexture } from './textures'
import { setCursor } from '../lib/cursor'
import { onReveal } from '../lib/env'
import { contact } from '../data/content'

/* ------------------------------------------------------------------
   A printed PVC ID card on a woven lanyard, one of the things Prime
   makes every day. Simulated with a small Verlet rope (no physics
   engine needed): drag it, fling it, tap it to flip to the QR side.
------------------------------------------------------------------- */

const CARD_W = 1.26
const CARD_H = 2.0
const CARD_D = 0.022
const CORNER = 0.09
const CLIP_GAP = 0.2 // clip point → top edge of the card
const ROPE_POINTS = 6
const GRAVITY = -26

function cardShape() {
  const w = CARD_W / 2
  const h = CARD_H / 2
  const r = CORNER
  const s = new THREE.Shape()
  s.moveTo(-w + r, -h)
  s.lineTo(w - r, -h)
  s.quadraticCurveTo(w, -h, w, -h + r)
  s.lineTo(w, h - r)
  s.quadraticCurveTo(w, h, w - r, h)
  s.lineTo(-w + r, h)
  s.quadraticCurveTo(-w, h, -w, h - r)
  s.lineTo(-w, -h + r)
  s.quadraticCurveTo(-w, -h, -w + r, -h)
  // punched slot for the clip
  const sw = 0.2
  const sh = 0.055
  const sy = h - 0.11
  const hole = new THREE.Path()
  hole.absarc(-sw / 2 + sh / 2, sy, sh / 2, Math.PI / 2, (Math.PI * 3) / 2, false)
  hole.lineTo(sw / 2 - sh / 2, sy - sh / 2)
  hole.absarc(sw / 2 - sh / 2, sy, sh / 2, -Math.PI / 2, Math.PI / 2, false)
  hole.lineTo(-sw / 2 + sh / 2, sy + sh / 2)
  s.holes.push(hole)
  return s
}

function faceGeometry(shape: THREE.Shape) {
  const g = new THREE.ShapeGeometry(shape, 12)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + CARD_W / 2) / CARD_W, (pos.getY(i) + CARD_H / 2) / CARD_H)
  }
  uv.needsUpdate = true
  return g
}

type Layout = { anchor: THREE.Vector3; ropeLen: number; scale: number }

/** Bumps when the hero copy may have moved (fonts in, preloader gone) so the card can re-fit. */
function useCopyVersion() {
  const [v, setV] = useState(0)
  useEffect(() => {
    let alive = true
    document.fonts.ready.then(() => alive && setV((n) => n + 1))
    const off = onReveal(() => setV((n) => n + 1))
    return () => {
      alive = false
      off()
    }
  }, [])
  return v
}

function useLayout(): Layout {
  const { viewport, size, gl } = useThree()
  const copyVersion = useCopyVersion()
  return useMemo(() => {
    const vw = viewport.width
    const vh = viewport.height
    const ppu = size.height / vh // CSS px per world unit
    const wide = size.width >= 1024
    const mid = size.width >= 640 && size.width < 1024
    const landscape = size.width > size.height
    const top = vh / 2 + 0.4
    const full = CLIP_GAP + CARD_H // clip to bottom edge, in card units
    let scale: number, x: number, clipY: number
    if (wide) {
      // beside the headline
      scale = 1
      x = vw * 0.24
      clipY = 0.95
    } else if (mid && landscape) {
      // small landscape screens: tuck a smaller card into the top-right corner, clear of the copy
      scale = 0.6
      x = vw * 0.38
      clipY = vh / 2 - 0.75
    } else {
      // phones & tablet portrait: hang the card in the open space above the copy, sized to fit it
      x = mid ? vw * 0.2 : 0
      // layout position (offsetTop ignores the copy's entrance/scroll transforms)
      const label = document.querySelector<HTMLElement>('[data-hero-label]')
      const hero = gl.domElement.closest('section')
      let labelTop = size.height * 0.45
      if (label && hero) {
        labelTop = 0
        let el: HTMLElement | null = label
        while (el && el !== hero) {
          labelTop += el.offsetTop
          el = el.offsetParent as HTMLElement | null
        }
      }
      const bottomPx = labelTop - (mid ? 36 : 22) // card's lower edge, just above the copy
      const topPx = mid ? 96 : 64 // leave the header's logo & button breathing room
      scale = THREE.MathUtils.clamp((bottomPx - topPx) / (full * ppu), 0.42, mid ? 0.9 : 0.74)
      clipY = vh / 2 - bottomPx / ppu + full * scale
    }
    return { anchor: new THREE.Vector3(x, top, 0), ropeLen: Math.max(0.6, top - clipY), scale }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewport.width, viewport.height, size.width, size.height, copyVersion])
}

function Ribbon({ points, texture }: { points: THREE.Vector3[]; texture: THREE.Texture }) {
  const SEG = 48
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG * 2 * 3), 3))
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(SEG * 2 * 3).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3))
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(SEG * 2 * 2), 2))
    const idx: number[] = []
    for (let i = 0; i < SEG - 1; i++) {
      const a = i * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
    g.setIndex(idx)
    return g
  }, [])
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((p) => p.clone()), false, 'centripetal'), [points])
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), side: new THREE.Vector3(), z: new THREE.Vector3(0, 0, 1) }), [])

  useFrame(() => {
    curve.points.forEach((cp, i) => cp.copy(points[i]))
    // the rope moves every frame, so the cached arc-length table must be rebuilt too
    curve.updateArcLengths()
    const pos = geom.attributes.position as THREE.BufferAttribute
    const uv = geom.attributes.uv as THREE.BufferAttribute
    const len = curve.getLength()
    const width = 0.15
    const repeat = len / (width * 8)
    for (let i = 0; i < SEG; i++) {
      const u = i / (SEG - 1)
      curve.getPointAt(u, tmp.p)
      curve.getTangentAt(u, tmp.t)
      tmp.side.crossVectors(tmp.t, tmp.z).normalize().multiplyScalar(width / 2)
      pos.setXYZ(i * 2, tmp.p.x - tmp.side.x, tmp.p.y - tmp.side.y, tmp.p.z - tmp.side.z)
      pos.setXYZ(i * 2 + 1, tmp.p.x + tmp.side.x, tmp.p.y + tmp.side.y, tmp.p.z + tmp.side.z)
      // the strap's text runs down the strap; its top edge (v = 1) goes on the +x side so it reads unmirrored
      uv.setXY(i * 2, u * repeat, 1)
      uv.setXY(i * 2 + 1, u * repeat, 0)
    }
    pos.needsUpdate = true
    uv.needsUpdate = true
    geom.computeBoundingSphere()
  })

  return (
    <mesh geometry={geom} frustumCulled={false}>
      <meshStandardMaterial map={texture} side={THREE.DoubleSide} roughness={0.75} metalness={0} />
    </mesh>
  )
}

function Badge({ onReady }: { onReady: () => void }) {
  const { camera, gl, size } = useThree()
  const layout = useLayout()
  const card = useRef<THREE.Group>(null)
  const shadow = useRef<THREE.Mesh>(null)

  // textures
  const tex = useMemo(() => {
    const f = document.createElement('canvas')
    const b = document.createElement('canvas')
    const s = document.createElement('canvas')
    f.width = b.width = 8
    f.height = b.height = 8
    s.width = s.height = 8
    const front = canvasTexture(f)
    const back = canvasTexture(b)
    const strap = canvasTexture(s)
    strap.wrapS = THREE.RepeatWrapping
    return { front, back, strap, f, b, s, shadow: shadowTexture() }
  }, [])
  useEffect(() => {
    let alive = true
    Promise.all([drawCardFront(tex.f), drawCardBack(tex.b, contact.whatsapp), drawStrap(tex.s)]).then(() => {
      if (!alive) return
      tex.front.needsUpdate = tex.back.needsUpdate = tex.strap.needsUpdate = true
      // canvas size changed → recreate GPU images
      tex.front.dispose()
      tex.back.dispose()
      tex.strap.dispose()
      onReady()
    })
    return () => {
      alive = false
    }
  }, [tex, onReady])

  const geo = useMemo(() => {
    const shape = cardShape()
    const body = new THREE.ExtrudeGeometry(shape, { depth: CARD_D, bevelEnabled: false, curveSegments: 12 })
    body.translate(0, 0, -CARD_D / 2)
    const face = faceGeometry(shape)
    return { body, face }
  }, [])

  // ---------- simulation state ----------
  const sim = useMemo(() => {
    const pts = Array.from({ length: ROPE_POINTS }, () => new THREE.Vector3())
    const prev = Array.from({ length: ROPE_POINTS }, () => new THREE.Vector3())
    return {
      pts,
      prev,
      c: new THREE.Vector3(),
      pc: new THREE.Vector3(),
      yaw: 0,
      yawV: 0,
      face: 0,
      started: false,
      dragging: false,
      dragTarget: new THREE.Vector3(),
      grabOffset: new THREE.Vector3(),
      downAt: 0,
      downPos: new THREE.Vector2(),
      moved: 0,
      time: 0,
      acc: 0,
    }
  }, [])

  const reset = (drop: boolean) => {
    const { anchor, ropeLen } = layout
    const seg = ropeLen / (ROPE_POINTS - 1)
    const lift = drop ? 4.2 : 0
    // a little sideways offset so the drop ends in a swing, gentler on narrow screens
    const sway = drop ? (size.width >= 1024 ? 1 : 0.35) : 0
    for (let i = 0; i < ROPE_POINTS; i++) {
      sim.pts[i].set(anchor.x + i * 0.25 * sway, anchor.y - seg * i + lift, 0)
      sim.prev[i].copy(sim.pts[i])
    }
    const last = sim.pts[ROPE_POINTS - 1]
    sim.c.set(last.x + 0.5 * sway, last.y - (CLIP_GAP + CARD_H / 2) * layout.scale, 0)
    sim.pc.copy(sim.c)
  }

  // initial position + re-layout on resize
  useEffect(() => {
    reset(!sim.started)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout])

  useEffect(
    () =>
      onReveal(() => {
        setTimeout(() => {
          sim.started = true
          sim.yawV = 9
        }, 250)
      }),
    [sim],
  )

  // ---------- dragging ----------
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), [])
  const ndc = useMemo(() => new THREE.Vector2(), [])
  const hit = useMemo(() => new THREE.Vector3(), [])

  const pointerToWorld = (clientX: number, clientY: number, out: THREE.Vector3) => {
    const r = gl.domElement.getBoundingClientRect()
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    plane.constant = -sim.c.z
    return raycaster.ray.intersectPlane(plane, out)
  }

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!sim.dragging) return
      if (pointerToWorld(e.clientX, e.clientY, hit)) {
        sim.dragTarget.copy(hit).add(sim.grabOffset)
        sim.moved = Math.max(sim.moved, sim.downPos.distanceTo(new THREE.Vector2(e.clientX, e.clientY)))
      }
    }
    const up = (e: PointerEvent) => {
      if (!sim.dragging) return
      sim.dragging = false
      document.documentElement.classList.remove('is-dragging')
      const quick = performance.now() - sim.downAt < 280
      if (quick && sim.moved < 6) {
        // tap → flip
        sim.face = sim.face ? 0 : 1
        sim.yawV += 6
      }
      if (e.pointerType !== 'mouse') setCursor(null)
    }
    const preventTouchScroll = (e: TouchEvent) => {
      if (sim.dragging) e.preventDefault()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('touchmove', preventTouchScroll, { passive: false })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      window.removeEventListener('touchmove', preventTouchScroll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onDown = (e: { stopPropagation: () => void; nativeEvent: PointerEvent }) => {
    e.stopPropagation()
    const ev = e.nativeEvent
    if (!pointerToWorld(ev.clientX, ev.clientY, hit)) return
    sim.dragging = true
    sim.grabOffset.copy(sim.c).sub(hit)
    sim.dragTarget.copy(sim.c)
    sim.downAt = performance.now()
    sim.downPos.set(ev.clientX, ev.clientY)
    sim.moved = 0
    document.documentElement.classList.add('is-dragging')
    setCursor({ label: 'Drag', variant: 'drag' })
  }

  // ---------- physics ----------
  const tmp = useMemo(
    () => ({
      d: new THREE.Vector3(),
      up: new THREE.Vector3(),
      right: new THREE.Vector3(),
      fwd: new THREE.Vector3(),
      m: new THREE.Matrix4(),
      q: new THREE.Quaternion(),
      qy: new THREE.Quaternion(),
      z: new THREE.Vector3(0, 0, 1),
    }),
    [],
  )

  const constrain = (a: THREE.Vector3, b: THREE.Vector3, len: number, wa: number, wb: number, ropeOnly: boolean) => {
    tmp.d.subVectors(b, a)
    const dist = tmp.d.length() || 1e-6
    if (ropeOnly && dist < len) return
    const diff = (dist - len) / dist / (wa + wb)
    a.addScaledVector(tmp.d, diff * wa)
    b.addScaledVector(tmp.d, -diff * wb)
  }

  const step = (dt: number) => {
    const { anchor, ropeLen, scale } = layout
    const seg = ropeLen / (ROPE_POINTS - 1)
    const clipToCenter = (CLIP_GAP + CARD_H / 2) * scale
    const damp = 0.992
    sim.time += dt
    // integrate
    for (let i = 1; i < ROPE_POINTS; i++) {
      const p = sim.pts[i]
      const v = tmp.d.subVectors(p, sim.prev[i]).multiplyScalar(damp)
      sim.prev[i].copy(p)
      p.add(v)
      p.y += GRAVITY * 0.35 * dt * dt
    }
    {
      const v = tmp.d.subVectors(sim.c, sim.pc).multiplyScalar(damp)
      sim.pc.copy(sim.c)
      sim.c.add(v)
      sim.c.y += GRAVITY * dt * dt
      // the faintest breeze
      sim.c.x += Math.sin(sim.time * 0.8) * 0.0000045
      sim.c.z += Math.cos(sim.time * 0.6) * 0.000003
    }
    // solve
    for (let k = 0; k < 14; k++) {
      sim.pts[0].copy(anchor)
      for (let i = 0; i < ROPE_POINTS - 1; i++) {
        constrain(sim.pts[i], sim.pts[i + 1], seg, i === 0 ? 0 : 1, 1, true)
      }
      constrain(sim.pts[ROPE_POINTS - 1], sim.c, clipToCenter, 1, 0.35, false)
      if (sim.dragging) {
        // keep the card within reach of the rope
        tmp.d.subVectors(sim.dragTarget, anchor)
        const max = ropeLen + clipToCenter - 0.02
        if (tmp.d.length() > max) tmp.d.setLength(max)
        sim.c.copy(anchor).add(tmp.d)
      }
      sim.c.z = THREE.MathUtils.clamp(sim.c.z, -1.5, 1.5)
    }
    // spin: swinging sideways twists the card, a spring brings it back
    const vx = (sim.c.x - sim.pc.x) / dt
    const target = sim.face * Math.PI + Math.PI * 2 * Math.round((sim.yaw - sim.face * Math.PI) / (Math.PI * 2))
    const acc = -16 * (sim.yaw - target) - 2.2 * sim.yawV + vx * 0.9
    sim.yawV += acc * dt
    sim.yaw += sim.yawV * dt
  }

  useFrame((_, delta) => {
    if (!card.current) return
    if (sim.started) {
      // real-time down to ~10fps so a slow device never sees the card stuck mid-drop
      sim.acc += Math.min(delta, 1 / 10)
      const h = 1 / 120
      let n = 0
      while (sim.acc >= h && n < 12) {
        step(h)
        sim.acc -= h
        n++
      }
    }
    // orient the card from the rope
    const clip = sim.pts[ROPE_POINTS - 1]
    tmp.up.subVectors(clip, sim.c).normalize()
    tmp.right.crossVectors(tmp.up, tmp.z).normalize()
    tmp.fwd.crossVectors(tmp.right, tmp.up).normalize()
    tmp.m.makeBasis(tmp.right, tmp.up, tmp.fwd)
    tmp.q.setFromRotationMatrix(tmp.m)
    tmp.qy.setFromAxisAngle(new THREE.Vector3(0, 1, 0), sim.yaw)
    tmp.q.multiply(tmp.qy)
    card.current.position.copy(sim.c)
    card.current.quaternion.copy(tmp.q)
    card.current.scale.setScalar(layout.scale)
    if (shadow.current) {
      shadow.current.position.set(sim.c.x + 0.28, sim.c.y - 0.32, -1.2)
      shadow.current.rotation.z = Math.atan2(-tmp.up.x, tmp.up.y)
      const facing = Math.abs(Math.cos(sim.yaw))
      shadow.current.scale.set((0.35 + 0.65 * facing) * CARD_W * 1.7 * layout.scale, CARD_H * 1.45 * layout.scale, 1)
    }
  })

  const ropePoints = sim.pts

  const metal = (
    <meshStandardMaterial color="#c9ccd6" metalness={1} roughness={0.22} envMapIntensity={1.2} />
  )

  return (
    <>
      <Ribbon points={ropePoints} texture={tex.strap} />
      <mesh ref={shadow} renderOrder={-1}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={tex.shadow} transparent depthWrite={false} opacity={0.5} />
      </mesh>
      <group ref={card}>
        <group
          onPointerDown={onDown}
          onPointerOver={() => !sim.dragging && setCursor({ label: 'Drag', variant: 'drag' })}
          onPointerOut={() => !sim.dragging && setCursor(null)}
        >
          <mesh geometry={geo.body}>
            <meshStandardMaterial color="#f4f3ef" roughness={0.4} />
          </mesh>
          <mesh geometry={geo.face} position={[0, 0, CARD_D / 2 + 0.0008]}>
            <meshPhysicalMaterial map={tex.front} roughness={0.42} clearcoat={1} clearcoatRoughness={0.18} />
          </mesh>
          <mesh geometry={geo.face} position={[0, 0, -CARD_D / 2 - 0.0008]} rotation={[0, Math.PI, 0]}>
            <meshPhysicalMaterial map={tex.back} roughness={0.42} clearcoat={1} clearcoatRoughness={0.18} />
          </mesh>
        </group>
        {/* clip hardware */}
        <group position={[0, CARD_H / 2, 0]}>
          <mesh position={[0, -0.11, 0]}>
            <boxGeometry args={[0.14, 0.05, 0.045]} />
            {metal}
          </mesh>
          <mesh position={[0, 0.0, 0]}>
            <boxGeometry args={[0.07, 0.17, 0.03]} />
            {metal}
          </mesh>
          <mesh position={[0, CLIP_GAP - 0.04, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.05, 0.014, 12, 32]} />
            {metal}
          </mesh>
        </group>
      </group>
    </>
  )
}

export default function LanyardCanvas({ eventSource, active }: { eventSource: React.RefObject<HTMLElement | null>; active: boolean }) {
  const [ready, setReady] = useState(false)
  const handleReady = useMemo(() => () => setReady(true), [])
  return (
    <Canvas
      className={`transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
      dpr={[1, 2]}
      camera={{ position: [0, 0, 13], fov: 25 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      eventSource={eventSource as React.RefObject<HTMLElement>}
      eventPrefix="client"
      frameloop={active ? 'always' : 'never'}
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 6, 8]} intensity={1.6} />
      <directionalLight position={[-6, -2, 4]} intensity={0.5} color="#c8d8ff" />
      <Badge onReady={handleReady} />
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} position={[0, 4, 6]} scale={[12, 2, 1]} form="rect" />
        <Lightformer intensity={1.4} position={[-6, 0, 3]} rotation-y={Math.PI / 3} scale={[6, 8, 1]} form="rect" color="#ffe9f3" />
        <Lightformer intensity={1.4} position={[6, 1, 3]} rotation-y={-Math.PI / 3} scale={[6, 8, 1]} form="rect" color="#e3f3ff" />
        <Lightformer intensity={0.8} position={[0, -5, 2]} scale={[12, 2, 1]} form="rect" />
      </Environment>
    </Canvas>
  )
}
