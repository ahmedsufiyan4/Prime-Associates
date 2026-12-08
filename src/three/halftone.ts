import * as THREE from 'three'

/**
 * Interactive halftone paper.
 *
 * The page sits on a sheet of "paper" printed with a fine halftone screen. Moving the
 * pointer lays down ink into a low-res trail buffer, cyan, magenta and yellow are
 * deposited slightly behind one another (like plates slightly out of register) and
 * slowly bleed back into the paper. The display pass turns that ink field into real
 * rotated halftone screens (C 15°, M 75°, Y 0°, K 45°) that overprint by multiplying,
 * exactly like a four-colour press.
 */

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const trailFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D uPrev;
  uniform vec2 uMouse;
  uniform vec2 uPrevMouse;
  uniform vec2 uVel;
  uniform float uAspect;
  uniform float uStrength;
  uniform float uRadius;
  uniform float uTime;
  uniform vec2 uGhost;
  uniform float uGhostStrength;
  uniform vec3 uSplash;   // xy = uv, z = strength
  varying vec2 vUv;

  float segDist(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
    return length(pa - ba * h);
  }
  vec2 asp(vec2 v) { return vec2(v.x * uAspect, v.y); }

  void main() {
    vec2 uv = vUv;
    // a slow swirl so ink appears to bleed into the fibres as it fades
    vec2 flow = vec2(sin(uv.y * 9.0 + uTime * 0.6), cos(uv.x * 7.0 - uTime * 0.5)) * 0.0009;
    vec3 prev = texture2D(uPrev, uv - flow).rgb;
    prev = max(prev * 0.962 - 0.0012, 0.0);

    vec2 p = asp(uv);
    vec2 a = asp(uPrevMouse);
    vec2 b = asp(uMouse);
    vec2 v = asp(uVel);
    float r2 = uRadius * uRadius;

    float c = exp(-pow(segDist(p, a, b), 2.0) / r2);
    float m = exp(-pow(segDist(p, a - v * 2.6, b - v * 2.6), 2.0) / r2);
    float y = exp(-pow(segDist(p, a - v * 5.2, b - v * 5.2), 2.0) / r2);
    vec3 ink = vec3(c, m, y) * uStrength;

    float g = exp(-pow(length(p - asp(uGhost)), 2.0) / (r2 * 3.0)) * uGhostStrength;
    ink += g * vec3(0.5 + 0.5 * sin(uTime * 0.7), 0.5 + 0.5 * sin(uTime * 0.7 + 2.1), 0.5 + 0.5 * sin(uTime * 0.7 + 4.2));

    float s = exp(-pow(length(p - asp(uSplash.xy)), 2.0) / (r2 * 2.2)) * uSplash.z;
    ink += vec3(s, s * 0.85, s * 0.7);

    gl_FragColor = vec4(min(prev + ink, vec3(1.0)), 1.0);
  }
`

const displayFrag = /* glsl */ `
  precision highp float;
  uniform sampler2D uTrail;
  uniform vec2 uRes;
  uniform float uCell;
  uniform vec2 uMouse;
  uniform float uHover;
  uniform float uHoverR;
  uniform float uScroll;
  uniform float uTime;
  uniform vec3 uPaper;
  uniform vec3 uDot;
  uniform vec3 uNavy;
  uniform vec3 uInkC;
  uniform vec3 uInkM;
  uniform vec3 uInkY;
  varying vec2 vUv;

  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  float lens(vec2 px) {
    float d = length(px - uMouse) / uHoverR;
    return uHover * exp(-d * d);
  }

  // Coverage of one rotated halftone screen. ch selects the trail channel (3 = none).
  float plate(vec2 px, vec2 off, float ang, int ch, float base, float lensAmt, float maxR, out float field) {
    vec2 q = rot(ang) * (px + off) / uCell;
    vec2 cell = floor(q) + 0.5;
    vec2 centerPx = rot(-ang) * (cell * uCell) - off;
    vec3 t = texture2D(uTrail, centerPx / uRes).rgb;
    float I = ch == 0 ? t.r : ch == 1 ? t.g : ch == 2 ? t.b : ch == 4 ? max(max(t.r, t.g), t.b) : 0.0;
    // capped low so the paper only ever 'breathes' under the pointer, never inks over the copy
    I = clamp(base + min(I, 0.12) + lens(centerPx) * lensAmt, 0.0, 0.16);
    field = I;
    float r = sqrt(I) * maxR;
    float d = length(q - cell);
    float aa = 1.1 / uCell;
    return 1.0 - smoothstep(r - aa, r + aa, d);
  }

  void main() {
    vec2 px = gl_FragCoord.xy;
    vec2 off = vec2(0.0, uScroll * 0.18);
    float fk;
    // a single, quiet screen: dots swell a touch and take on a soft navy tint where the pointer passes
    float k = plate(px, off, radians(45.0), 4, 0.012, 0.08, 0.42, fk);
    vec3 tint = mix(uDot, uNavy, 0.32);
    vec3 kInk = mix(uDot, tint, smoothstep(0.02, 0.14, fk));
    vec3 col = uPaper;
    col *= mix(vec3(1.0), kInk, k * 0.8);

    // paper tooth
    col += (hash(floor(px) + fract(uTime)) - 0.5) * 0.014;
    gl_FragColor = vec4(col, 1.0);
  }
`

const hex = (h: string) => new THREE.Color(h).convertLinearToSRGB()

export class HalftonePaper {
  private renderer: THREE.WebGLRenderer
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  private trailMat: THREE.ShaderMaterial
  private displayMat: THREE.ShaderMaterial
  private rtA!: THREE.WebGLRenderTarget
  private rtB!: THREE.WebGLRenderTarget
  private scene = new THREE.Scene()
  private dpr = 1
  private w = 1
  private h = 1
  private raf = 0
  private clock = new THREE.Clock()
  private static = false

  private mouse = new THREE.Vector2(0.5, 0.5)
  private prevMouse = new THREE.Vector2(0.5, 0.5)
  private target = new THREE.Vector2(0.5, 0.5)
  private vel = new THREE.Vector2()
  private strength = 0
  private hover = 0
  private hoverTarget = 0
  private lastMove = -10
  private scrollY = 0
  private scrollVel = 0
  private splash = new THREE.Vector3(0, 0, 0)
  private touch: boolean

  constructor(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean; touch: boolean }) {
    this.static = opts.reducedMotion
    this.touch = opts.touch
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' })
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace

    this.trailMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: trailFrag,
      uniforms: {
        uPrev: { value: null },
        uMouse: { value: this.mouse },
        uPrevMouse: { value: this.prevMouse },
        uVel: { value: this.vel },
        uAspect: { value: 1 },
        uStrength: { value: 0 },
        uRadius: { value: 0.055 },
        uTime: { value: 0 },
        uGhost: { value: new THREE.Vector2(0.7, 0.6) },
        uGhostStrength: { value: 0 },
        uSplash: { value: this.splash },
      },
      depthTest: false,
      depthWrite: false,
    })

    this.displayMat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: displayFrag,
      uniforms: {
        uTrail: { value: null },
        uRes: { value: new THREE.Vector2(1, 1) },
        uCell: { value: 12 },
        uMouse: { value: new THREE.Vector2(-999, -999) },
        uHover: { value: 0 },
        uHoverR: { value: 120 },
        uScroll: { value: 0 },
        uTime: { value: 0 },
        uPaper: { value: hex('#faf8f4') },
        uDot: { value: hex('#d9d4c8') },
        uNavy: { value: hex('#3b3c95') },
        uInkC: { value: hex('#2aa6ee') },
        uInkM: { value: hex('#ea3d8f') },
        uInkY: { value: hex('#fbe63a') },
      },
      depthTest: false,
      depthWrite: false,
    })

    this.scene.add(this.quad)
    this.resize()
    this.bind()
    if (this.static) this.renderOnce()
    else this.loop()
  }

  private makeRT(w: number, h: number) {
    return new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    })
  }

  resize = () => {
    this.w = window.innerWidth
    this.h = window.innerHeight
    this.dpr = Math.min(window.devicePixelRatio || 1, this.w < 768 ? 1.5 : 1.25)
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setSize(this.w, this.h, false)
    const tw = Math.max(32, Math.round(this.w / 7))
    const th = Math.max(32, Math.round(this.h / 7))
    this.rtA?.dispose()
    this.rtB?.dispose()
    this.rtA = this.makeRT(tw, th)
    this.rtB = this.makeRT(tw, th)
    // clear both
    this.renderer.setRenderTarget(this.rtA)
    this.renderer.clear()
    this.renderer.setRenderTarget(this.rtB)
    this.renderer.clear()
    this.renderer.setRenderTarget(null)

    const u = this.displayMat.uniforms
    u.uRes.value.set(this.w * this.dpr, this.h * this.dpr)
    const cell = this.w < 640 ? 9 : this.w < 1100 ? 10 : 11
    u.uCell.value = cell * this.dpr
    u.uHoverR.value = (this.w < 640 ? 80 : 120) * this.dpr
    this.trailMat.uniforms.uAspect.value = this.w / this.h
    this.trailMat.uniforms.uRadius.value = this.w < 640 ? 0.07 : 0.06
    if (this.static) this.renderOnce()
  }

  private onMove = (e: PointerEvent) => {
    // a finger dragging on a phone is a scroll, not a brush stroke, taps still splash ink
    if (e.pointerType === 'touch') return
    const x = e.clientX / this.w
    const y = 1 - e.clientY / this.h
    if (this.lastMove < 0) {
      this.mouse.set(x, y)
      this.prevMouse.set(x, y)
    }
    this.target.set(x, y)
    this.lastMove = this.clock.elapsedTime
    this.hoverTarget = e.pointerType === 'mouse' ? 1 : 0
    const u = this.displayMat.uniforms
    u.uMouse.value.set(e.clientX * this.dpr, (this.h - e.clientY) * this.dpr)
  }

  private onDown = (e: PointerEvent) => {
    this.splash.set(e.clientX / this.w, 1 - e.clientY / this.h, e.pointerType === 'touch' ? 0.4 : 0.55)
  }

  private onLeave = () => {
    this.hoverTarget = 0
  }

  private onScroll = () => {
    const y = window.scrollY
    this.scrollVel = y - this.scrollY
    this.scrollY = y
  }

  private bind() {
    window.addEventListener('resize', this.resize)
    if (this.static) return
    window.addEventListener('pointermove', this.onMove, { passive: true })
    window.addEventListener('pointerdown', this.onDown, { passive: true })
    document.documentElement.addEventListener('pointerleave', this.onLeave)
    window.addEventListener('scroll', this.onScroll, { passive: true })
  }

  private renderOnce() {
    this.displayMat.uniforms.uTrail.value = this.rtA.texture
    this.quad.material = this.displayMat
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.scene, this.cam)
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop)
    const t = this.clock.getElapsedTime()

    // pointer smoothing & velocity
    this.prevMouse.copy(this.mouse)
    this.mouse.lerp(this.target, 0.35)
    this.vel.subVectors(this.mouse, this.prevMouse)
    const speed = this.vel.length() * this.h // px / frame
    const targetStrength = Math.min(speed / 26, 1) * 0.3
    this.strength += (targetStrength - this.strength) * 0.25
    this.hover += (this.hoverTarget - this.hover) * 0.08

    // ambient "ghost" brush keeps the paper alive when nobody's touching it
    const idle = t - this.lastMove
    const ghostOn = this.touch ? 1 : Math.min(Math.max((idle - 2.5) / 2, 0), 1)
    this.scrollVel *= 0.9
    // kept faint: the ghost wanders across the copy, so it must never compete with the text
    const scrollBoost = Math.min(Math.abs(this.scrollVel) / 60, 1) * (this.touch ? 0.006 : 0.014)
    const tu = this.trailMat.uniforms
    tu.uGhost.value.set(0.5 + 0.38 * Math.sin(t * 0.23), 0.5 + 0.32 * Math.sin(t * 0.31 + 1.2))
    tu.uGhostStrength.value = ghostOn * (this.touch ? 0.01 : 0.016) + scrollBoost
    tu.uStrength.value = this.strength
    tu.uTime.value = t

    // ink pass (ping-pong)
    tu.uPrev.value = this.rtA.texture
    this.quad.material = this.trailMat
    this.renderer.setRenderTarget(this.rtB)
    this.renderer.render(this.scene, this.cam)
    ;[this.rtA, this.rtB] = [this.rtB, this.rtA]
    this.splash.z = 0

    // display pass
    const du = this.displayMat.uniforms
    du.uTrail.value = this.rtA.texture
    du.uHover.value = this.hover
    du.uScroll.value = this.scrollY * this.dpr
    du.uTime.value = t
    this.quad.material = this.displayMat
    this.renderer.setRenderTarget(null)
    this.renderer.render(this.scene, this.cam)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.resize)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerdown', this.onDown)
    document.documentElement.removeEventListener('pointerleave', this.onLeave)
    window.removeEventListener('scroll', this.onScroll)
    this.rtA.dispose()
    this.rtB.dispose()
    this.trailMat.dispose()
    this.displayMat.dispose()
    this.quad.geometry.dispose()
    this.renderer.dispose()
  }
}
