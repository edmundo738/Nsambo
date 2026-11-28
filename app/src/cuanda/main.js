// CÚANDA — voo livre sobre a geografia (blockout v0.3)
// PSX modernizado: cores planas, low-poly, névoa, sem sombras. 1 unid = 1 m.
import * as THREE from 'three'
import { MAP_W, MAP_H, DISTRICTS, ROADS, POIS, PENINSULA, ISLAND, RIVERS,
         mxToX, myToZ, xToMx, zToMy, pointInPoly, terrainHeight } from './geo.js'

const tH = (mx, my) => terrainHeight(mx, my)
const worldY = (x, z, off = 0) => tH(xToMx(x), zToMy(z)) + off

// ---------- renderer / cena / câmara ----------
const container = document.getElementById('app')
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.08
renderer.outputColorSpace = THREE.SRGBColorSpace
container.appendChild(renderer.domElement)

const scene = new THREE.Scene()
{
  const c = document.createElement('canvas'); c.width = 2; c.height = 512
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0.0, '#4f6f8e'); grad.addColorStop(0.4, '#7fa0b5'); grad.addColorStop(0.72, '#b9c9cd'); grad.addColorStop(1.0, '#b9c9cd')   // horizonte = névoa (sem costura)
  g.fillStyle = grad; g.fillRect(0, 0, 2, 512)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  scene.background = tex
}
scene.fog = new THREE.Fog(0xb9c9cd, 4500, 24000)

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 2, 34000)
const SPAWN = { pos: new THREE.Vector3(mxToX(1.6), 1750, myToZ(5.95)), look: new THREE.Vector3(mxToX(4.6), 20, myToZ(2.2)) }
camera.position.copy(SPAWN.pos)
camera.lookAt(SPAWN.look)

// ---------- luzes ----------
const sun = new THREE.DirectionalLight(0xffe2b8, 1.3)
sun.position.set(mxToX(1.2), 3400, myToZ(6.4))   // poente-alto, tardes de Luanda
scene.add(sun)
scene.add(new THREE.HemisphereLight(0xbdd5e2, 0x6f5740, 0.85))

// ---------- util: hash determinístico ----------
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }

// ---------- terreno ----------
{
  const SX = 220, SY = 132
  const geo = new THREE.PlaneGeometry(MAP_W, MAP_H, SX, SY)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  const colors = new Float32Array(pos.count * 3)
  const col = new THREE.Color(), sand = new THREE.Color(0xd9c793), seabed = new THREE.Color(0x223c4a), base = new THREE.Color(0x8a6b45)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const mx = xToMx(x), my = zToMy(z)
    let h = tH(mx, my)
    if (h >= 0) h += (hash(i) - 0.5) * 1.3   // micro-relevo PSX
    pos.setY(i, h)
    if (h < 0) {
      col.copy(seabed).multiplyScalar(0.85 + hash(i + 17) * 0.3)
    } else {
      col.copy(base)
      for (const d of DISTRICTS) if (pointInPoly(mx, my, d.pts)) col.setHex(d.color)
      if (h < 6.5) col.lerp(sand, (1 - h / 6.5) * 0.78)   // faixa de praia em toda a costa da ilha
      col.multiplyScalar(0.9 + hash(i + 31) * 0.2)
    }
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })
  scene.add(new THREE.Mesh(geo, mat))
}

// ---------- água (mar + baía + lagoa) ----------
let waterGeo, waterBase
{
  waterGeo = new THREE.PlaneGeometry(160000, 120000, 30, 20)   // para além do plano de corte — a borda nunca aparece
  waterGeo.rotateX(-Math.PI / 2)
  waterBase = waterGeo.attributes.position.array.slice()
  const mat = new THREE.MeshPhongMaterial({ color: 0x274b63, transparent: true, opacity: 0.92, shininess: 110, specular: 0x9fc0d0, emissive: 0x0a1620 })
  const w = new THREE.Mesh(waterGeo, mat)
  w.position.y = 0
  scene.add(w)
}

// ---------- península do Mussolo + ilha do Sol ----------
function extrudePoly(pts, topY, color) {
  const shape = new THREE.Shape(pts.map(([mx, my]) => new THREE.Vector2(mxToX(mx), -myToZ(my))))
  const geo = new THREE.ExtrudeGeometry(shape, { depth: topY + 4, bevelEnabled: false })
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, -4, 0)
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true }))
  scene.add(mesh)
}
extrudePoly(PENINSULA, 4.6, 0xe3d3a3)
extrudePoly(ISLAND, 5.4, 0xddca8f)

// ---------- rios (fitas azul-escuras sobre o terreno) ----------
for (const river of RIVERS) {
  const c2d = river.pts.map(([mx, my]) => new THREE.Vector2(mxToX(mx), myToZ(my)))
  const curve = new THREE.CatmullRomCurve3(c2d.map((v) => new THREE.Vector3(v.x, 0, v.y)), false, 'catmullrom', 0.4)
  const N = Math.max(24, river.pts.length * 16)
  const positions = []
  const half = 5.5
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const p = curve.getPoint(t)
    const tan = curve.getTangent(t); tan.y = 0; tan.normalize()
    const nx = -tan.z, nz = tan.x
    for (const sgn of [-1, 1]) {
      const x = p.x + nx * half * sgn, z = p.z + nz * half * sgn
      positions.push(x, Math.max(0, tH(xToMx(x), zToMy(z))) + 0.6, z)
    }
  }
  const idx = []
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x2f5f7d, emissive: 0x0d2431, side: THREE.DoubleSide })))
}

// ---------- fronteiras dos bairros (linhas sobre o terreno) ----------
{
  const pts = []
  const pushClip = (ax, ay, bx, by) => {
    const STEPS = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.12))
    let prev = null
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS
      const mx = ax + (bx - ax) * t, my = ay + (by - ay) * t
      const h = tH(mx, my)
      const cur = h < 0 ? null : new THREE.Vector3(mxToX(mx), h + 1.1, myToZ(my))
      if (prev && cur) pts.push(prev, cur)
      prev = cur
    }
  }
  for (const d of DISTRICTS) {
    const p = d.pts
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) pushClip(p[j][0], p[j][1], p[i][0], p[i][1])
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts)
  scene.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x100d0a, transparent: true, opacity: 0.5 })))
}

// ---------- grelha de 1 km ----------
let gridLines
{
  const pts = []
  const addLine = (fixed, isV) => {
    let prev = null
    for (let t = 0; t <= 40; t++) {
      const u = (t / 40) * (isV ? 6 : 10)
      const mx = isV ? fixed : u, my = isV ? u : fixed
      const h = Math.max(0, tH(mx, my)) + 0.6
      const cur = new THREE.Vector3(mxToX(mx), h, myToZ(my))
      if (prev) pts.push(prev, cur)
      prev = cur
    }
  }
  for (let i = 0; i <= 10; i++) addLine(i, true)
  for (let j = 0; j <= 6; j++) addLine(j, false)
  gridLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 }))
  scene.add(gridLines)
}

// ---------- estradas (fitas sobre o terreno) ----------
const ROAD_STYLE = { main: { w: 13, color: 0x8f3a2e }, access: { w: 8, color: 0x5b5b58 }, trail: { w: 4, color: 0x4e3823 } }
for (const road of ROADS) {
  const { w, color } = ROAD_STYLE[road.cls]
  const c2d = road.pts.map(([mx, my]) => new THREE.Vector2(mxToX(mx), myToZ(my)))
  const curve = new THREE.CatmullRomCurve3(c2d.map((v) => new THREE.Vector3(v.x, 0, v.y)), false, 'catmullrom', 0.35)
  const N = Math.max(16, road.pts.length * 14)
  const positions = []
  const half = w / 2
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const p = curve.getPoint(t)
    const tan = curve.getTangent(t)
    tan.y = 0; tan.normalize()
    const nx = -tan.z, nz = tan.x
    for (const s of [-1, 1]) {
      const x = p.x + nx * half * s, z = p.z + nz * half * s
      positions.push(x, Math.max(0, tH(xToMx(x), zToMy(z))) + 0.75, z)
    }
  }
  const idx = []
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })))
}

// ---------- etiquetas (sprites) ----------
function makeLabel(text, fg = '#f5efdf', scale = 1) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 128
  const g = c.getContext('2d')
  g.font = '800 46px system-ui, sans-serif'
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.lineWidth = 10; g.strokeStyle = 'rgba(12,10,8,0.9)'
  g.strokeText(text, 320, 64); g.fillStyle = fg; g.fillText(text, 320, 64)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, opacity: 0.96 }))
  spr.scale.set(720 * scale, 144 * scale, 1)
  spr.renderOrder = 20
  return spr
}
const labelGroup = new THREE.Group()
for (const d of DISTRICTS) {
  const [mx, my] = d.label
  const spr = makeLabel(d.name, '#f5efdf', 0.92)
  spr.position.set(mxToX(mx), Math.max(0, tH(mx, my)) + 60, myToZ(my))
  labelGroup.add(spr)
}
for (const poi of POIS) {
  const [mx, my] = poi.at
  const spr = makeLabel(poi.name, poi.color, 0.62)
  spr.position.set(mxToX(mx), Math.max(0, tH(mx, my)) + 42, myToZ(my))
  labelGroup.add(spr)
}
for (const [txt, mx, my] of [['mar', 1.0, 1.45], ['baía de Cúanda', 2.95, 2.42], ['lagoa', 2.2, 5.5],
                              ['Rio Tumbua', 8.32, 2.0], ['Rio Massamá', 3.28, 1.12]]) {
  const spr = makeLabel(txt, '#bcd8e8', 1.05)
  spr.position.set(mxToX(mx), 26, myToZ(my))
  labelGroup.add(spr)
}
scene.add(labelGroup)

// ---------- POIs (octaedros luminosos) ----------
const poiGroup = new THREE.Group()
for (const poi of POIS) {
  const [mx, my] = poi.at
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(16),
    new THREE.MeshLambertMaterial({ color: poi.em, emissive: poi.em, emissiveIntensity: 0.9 }))
  m.position.set(mxToX(mx), Math.max(0, tH(mx, my)) + 26, myToZ(my))
  poiGroup.add(m)
}
scene.add(poiGroup)

// ---------- câmara livre (pointer lock + arrasto) ----------
let yaw = Math.atan2(SPAWN.pos.x - SPAWN.look.x, SPAWN.pos.z - SPAWN.look.z)
let pitch = Math.asin((SPAWN.look.y - SPAWN.pos.y) / SPAWN.pos.distanceTo(SPAWN.look))
const SPEEDS = [40, 110, 280, 650, 1400, 3200]
let speedIdx = 3
const keys = new Set()
const canvas = renderer.domElement
let dragging = false

canvas.addEventListener('click', () => { canvas.requestPointerLock?.() })
canvas.addEventListener('mousedown', () => { dragging = true })
window.addEventListener('mouseup', () => { dragging = false })
window.addEventListener('mousemove', (e) => {
  const locked = document.pointerLockElement === canvas
  if (!locked && !dragging) return
  yaw -= e.movementX * 0.0023
  pitch -= e.movementY * 0.0023
  pitch = Math.max(-1.45, Math.min(1.45, pitch))
})
window.addEventListener('wheel', (e) => { if (e.target === canvas) { speedIdx = Math.max(0, Math.min(SPEEDS.length - 1, speedIdx + (e.deltaY < 0 ? 1 : -1))) } }, { passive: true })
window.addEventListener('keydown', (e) => {
  keys.add(e.code)
  if (e.code === 'KeyL') toggleLabels()
  else if (e.code === 'KeyG') gridLines.visible = !gridLines.visible
  else if (e.code === 'KeyC' || e.code === 'Home') resetView()
})
window.addEventListener('keyup', (e) => keys.delete(e.code))

const fwd = new THREE.Vector3(), right = new THREE.Vector3(), vel = new THREE.Vector3()
function resetView() {
  camera.position.copy(SPAWN.pos)
  yaw = Math.atan2(SPAWN.pos.x - SPAWN.look.x, SPAWN.pos.z - SPAWN.look.z)
  pitch = Math.asin((SPAWN.look.y - SPAWN.pos.y) / SPAWN.pos.distanceTo(SPAWN.look))
}
let labelsOn = true
function toggleLabels() {
  labelsOn = !labelsOn
  labelGroup.visible = labelsOn; poiGroup.visible = labelsOn
  const b = document.getElementById('btn-labels'); if (b) b.textContent = `Rótulos: ${labelsOn ? 'ON' : 'OFF'}`
}
window.resetView = resetView; window.toggleLabels = toggleLabels

const velTarget = new THREE.Vector3()
function updateCamera(dt) {
  const boost = (keys.has('ShiftLeft') || keys.has('ShiftRight')) ? 3.5 : 1
  const sp = SPEEDS[speedIdx] * boost
  fwd.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
  right.set(Math.cos(yaw), 0, -Math.sin(yaw))
  velTarget.set(0, 0, 0)
  if (keys.has('KeyW') || keys.has('ArrowUp')) velTarget.add(fwd)
  if (keys.has('KeyS') || keys.has('ArrowDown')) velTarget.sub(fwd)
  if (keys.has('KeyD') || keys.has('ArrowRight')) velTarget.add(right)
  if (keys.has('KeyA') || keys.has('ArrowLeft')) velTarget.sub(right)
  if (keys.has('KeyR') || keys.has('Space')) velTarget.y += 1
  if (keys.has('KeyF') || keys.has('ControlLeft')) velTarget.y -= 1
  if (velTarget.lengthSq() > 0) velTarget.normalize().multiplyScalar(sp)
  vel.lerp(velTarget, 1 - Math.pow(0.0001, dt))
  camera.position.addScaledVector(vel, dt)
  // chão: nunca por baixo do terreno/água
  const minY = Math.max(0, worldY(camera.position.x, camera.position.z, 0)) + 2.2
  if (camera.position.y < minY) camera.position.y = minY
  if (camera.position.y > 5200) camera.position.y = 5200
  camera.rotation.order = 'YXZ'
  camera.rotation.set(pitch, yaw, 0)
}

// ---------- HUD ----------
const hudCoords = document.getElementById('hud-coords')
const hudSpeed = document.getElementById('hud-speed')
function updateHud() {
  if (hudCoords) hudCoords.textContent = `x ${xToMx(camera.position.x).toFixed(2)} km · y ${zToMy(camera.position.z).toFixed(2)} km · alt ${Math.round(camera.position.y)} m`
  if (hudSpeed) hudSpeed.textContent = `velocidade ${SPEEDS[speedIdx]} m/s (roda do rato · Shift = boost)`
}

// legenda (uma só fonte de verdade: geo.js)
{
  const el = document.getElementById('legend-items')
  if (el) {
    const hex = (n) => '#' + n.toString(16).padStart(6, '0')
    el.innerHTML = DISTRICTS.map((d) => `<div class="leg-row"><span class="chip" style="background:${hex(d.color)}"></span>${d.name}</div>`).join('') +
      `<div class="leg-row"><span class="chip" style="background:#274b63"></span>ÁGUA (mar · baía · lagoa)</div>` +
      `<div class="leg-row"><span class="chip" style="background:#e3d3a3"></span>MUSSOLO · península</div>` +
      `<div class="leg-row"><span class="chip" style="background:#8f3a2e"></span>Eixos principais</div>` +
      `<div class="leg-row"><span class="chip" style="background:#5b5b58"></span>Acessos e ramais</div>` +
      `<div class="leg-row"><span class="chip" style="background:#4e3823"></span>Trilho da Mata</div>`
  }
  const panel = document.getElementById('panel')
  document.getElementById('panel-toggle')?.addEventListener('click', () => panel.classList.toggle('closed'))
}

// ---------- loop ----------
const clock = new THREE.Clock()
function tick() {
  requestAnimationFrame(tick)
  const dt = Math.min(0.05, clock.getDelta())
  const t = clock.elapsedTime
  const pos = waterGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const bx = waterBase[i * 3], bz = waterBase[i * 3 + 2]
    pos.setY(i, Math.sin(bx * 0.0021 + t * 0.9) * 0.55 + Math.cos(bz * 0.0017 + t * 0.7) * 0.45)
  }
  pos.needsUpdate = true
  updateCamera(dt)
  updateHud()
  renderer.render(scene, camera)
}
tick()

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})
