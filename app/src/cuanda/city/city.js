// CÚANDA · MARGINAL — blockout urbano v0.1
// Formas simples, geografia real (costa de ../geo.js), escala 1 unidade = 1 m.
// NÃO é a cidade final: volumes, posicionamento e setores para revisão → depois vêm os módulos arquitetónicos.
import * as THREE from 'three'
import { COAST, mxToX, myToZ, xToMx, zToMy, chaikin } from '../geo.js'

const QUAY_Y = 4.0          // cota do passeio (aterro/muralha sobre o mar)
const SEA_Y = 0

const worldX = (mx) => mxToX(mx)
const worldZ = (my) => myToZ(my)

// ---------- costa densa desta fatia (Marginal: Porto → Golfe Novo) ----------
const coastPts = COAST.filter(([mx, my]) => my >= 0.52 && my <= 3.9)
function densify(pts, subdiv = 6) {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < subdiv; k++) {
      const t = k / subdiv
      out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t])
    }
  }
  out.push(pts[pts.length - 1])
  return out
}
const CD = densify(coastPts, 8)

// x (km) da costa num dado my (interpolação linear)
function coastXAt(my) {
  if (my <= CD[0][1]) return CD[0][0]
  for (let i = 1; i < CD.length; i++) {
    if (my <= CD[i][1]) {
      const [x0, y0] = CD[i - 1], [x1, y1] = CD[i]
      const t = (my - y0) / Math.max(1e-6, y1 - y0)
      return x0 + (x1 - x0) * t
    }
  }
  return CD[CD.length - 1][0]
}
// normal da costa (apontar para terra = este), por amostra
function normalAt(i, arr) {
  const p = arr[i], a = arr[Math.max(0, i - 1)], b = arr[Math.min(arr.length - 1, i + 1)]
  let tx = b[0] - a[0], ty = b[1] - a[1]
  const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l
  let nx = ty, ny = -tx
  if (nx < 0) { nx = -nx; ny = -ny }
  return [nx, ny]
}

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
  grad.addColorStop(0.0, '#4f6f8e'); grad.addColorStop(0.4, '#7fa0b5'); grad.addColorStop(0.72, '#c3ced0'); grad.addColorStop(1.0, '#c3ced0')
  g.fillStyle = grad; g.fillRect(0, 0, 2, 512)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  scene.background = tex
}
scene.fog = new THREE.Fog(0xc3ced0, 2600, 15000)

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 2, 24000)
const VIEWS = {
  geral:    { pos: [3.32, 1.62, 720], look: [4.15, 2.3, 4] },
  marginal: { pos: [coastXAt(2.96) + 0.007, 2.96, 7.5], look: [coastXAt(2.32) + 0.022, 2.32, 4.5] },
  baina:    { pos: [4.02, 2.78, 34],  look: [4.37, 2.5, 14] },
  baixa:    { pos: [2.72, 3.62, 150],  look: [4.3, 2.6, 10] },
  porto:    { pos: [coastXAt(1.2) + 0.14, 1.2, 60], look: [4.35, 1.22, 4] },
  rua:      { pos: [coastXAt(2.52) + 0.13, 2.52, 6.5], look: [coastXAt(2.52) + 0.62, 2.5, 7] },
}
function flyToView(name) {
  const v = VIEWS[name]; if (!v) return
  camera.position.set(mxToX(v.pos[0]), v.pos[2], myToZ(v.pos[1]))
  const dx = mxToX(v.look[0]) - camera.position.x
  const dy = v.look[2] - camera.position.y
  const dz = myToZ(v.look[1]) - camera.position.z
  yaw = Math.atan2(-dx, -dz)
  const horiz = Math.hypot(dx, dz)
  pitch = Math.max(-1.45, Math.min(1.45, Math.atan2(dy, horiz)))
}
window.__cityFlyTo = flyToView
const SPAWN = VIEWS.geral
camera.position.set(mxToX(SPAWN.pos[0]), SPAWN.pos[2], myToZ(SPAWN.pos[1]))
camera.lookAt(mxToX(SPAWN.look[0]), SPAWN.look[2], myToZ(SPAWN.look[1]))

// ---------- luzes (sem sombras — PSX modernizado) ----------
const sun = new THREE.DirectionalLight(0xffe2b8, 1.35)
sun.position.set(-5200, 4300, 2600)   // poente alto, tardes de Luanda
scene.add(sun)
scene.add(new THREE.HemisphereLight(0xbdd5e2, 0x8a7460, 1.0))
const fillEast = new THREE.DirectionalLight(0x9fbdd0, 0.55)
fillEast.position.set(6000, 2200, -1200)
scene.add(fillEast)

// ---------- helpers de geometria ----------
// ribbon plana ao longo da costa: offsetA/offsetB (m, positivo = para terra), altura y
function coastRibbon(points, offsetA, offsetB, y, color, opts = {}) {
  const n = points.length
  const pos = [], idx = []
  for (let i = 0; i < n; i++) {
    const [nx, ny] = normalAt(i, points)
    for (const off of [offsetA, offsetB]) {
      pos.push(mxToX(points[i][0] + (nx * off) / 1000), y, myToZ(points[i][1] + (ny * off) / 1000))
    }
  }
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...opts })
  const mesh = new THREE.Mesh(geo, mat)
  scene.add(mesh)
  return mesh
}
// muralha vertical da baía (da cota do passeio até abaixo do mar)
function seawall(points, yTop, yBottom, color) {
  const n = points.length
  const pos = [], idx = []
  for (let i = 0; i < n; i++) {
    const [nx, ny] = normalAt(i, points)
    pos.push(mxToX(points[i][0]), yTop, myToZ(points[i][1]))          // topo
    pos.push(mxToX(points[i][0]), yBottom, myToZ(points[i][1]))       // base
    void nx; void ny
  }
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }))
  scene.add(mesh)
  return mesh
}

// ---------- água ----------
{
  const geo = new THREE.PlaneGeometry(60000, 42000)
  geo.rotateX(-Math.PI / 2)
  const mat = new THREE.MeshPhongMaterial({ color: 0x274b63, transparent: true, opacity: 0.96, shininess: 28, specular: 0x000000, emissive: 0x0a1620 })
  const w = new THREE.Mesh(geo, mat)
  w.position.y = SEA_Y
  scene.add(w)
}

// ---------- terreno (polígono: costa densa a poente, moldura a NE) ----------
{
  const shape = new THREE.Shape()
  shape.moveTo(mxToX(CD[0][0]), -myToZ(CD[0][1]))
  for (const [mx, my] of CD) shape.lineTo(mxToX(mx), -myToZ(my))
  const last = CD[CD.length - 1]
  shape.lineTo(mxToX(5.45), -myToZ(last[1]))
  shape.lineTo(mxToX(5.45), -myToZ(0.72))
  shape.closePath()
  const geo = new THREE.ShapeGeometry(shape, 8)
  geo.rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xa89478 }))   // saibro urbano
  mesh.position.y = QUAY_Y
  scene.add(mesh)
}
seawall(CD, QUAY_Y, -3.4, 0x6e6257)          // muralha de pedra/betão
coastRibbon(CD, -0.3, 0.15, QUAY_Y + 0.02, 0x8a8177)   // rebordo da muralha
coastRibbon(CD, 0.15, 12.5, QUAY_Y + 0.05, 0xd9c793)   // promenade (areia clara)
coastRibbon(CD, 12.5, 13.5, QUAY_Y + 0.06, 0xb9b3a6)   // lancil
coastRibbon(CD, 13.5, 17.0, QUAY_Y + 0.055, 0xb0432f)  // ciclovia avermelhada
coastRibbon(CD, 17.0, 18.0, QUAY_Y + 0.06, 0xb9b3a6)   // lancil
coastRibbon(CD, 18.0, 31.0, QUAY_Y + 0.045, 0x3a3a3d)  // AVENIDA MARGINAL (asfalto)
coastRibbon(CD, 31.0, 33.5, QUAY_Y + 0.06, 0xb9b3a6)   // passeio nascente

// guarda-corpo da muralha (linha fina escura)
{
  const pts = []
  const step = 4
  for (let i = 0; i < CD.length; i += step) pts.push(new THREE.Vector3(mxToX(CD[i][0]) + (normalAt(i, CD)[0] * 0.4 * 1000) / 1000, QUAY_Y + 0.75, myToZ(CD[i][1]) + (normalAt(i, CD)[1] * 0.4 * 1000) / 1000))
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x241f18 })))
}

// linhas brancas da avenida (eixo + laterais)
coastRibbon(CD, 24.3, 24.55, QUAY_Y + 0.075, 0xe8e6da)
coastRibbon(CD, 18.4, 18.6, QUAY_Y + 0.075, 0xe8e6da)
coastRibbon(CD, 30.4, 30.6, QUAY_Y + 0.075, 0xe8e6da)

// ---------- estradas secundárias (perpendiculares à costa) ----------
const ROAD_N = 0x3a3a3d, SIDE_N = 0xb9b3a6
function street(pts, w, color, yOff = 0.05) {
  const p = pts.map(([mx, my]) => new THREE.Vector2(mxToX(mx), myToZ(my)))
  const curve = new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(v.x, 0, v.y)), false, 'catmullrom', 0.3)
  const N = Math.max(12, pts.length * 10)
  const half = w / 2
  const positions = [], idx = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const pt = curve.getPoint(t)
    const tan = curve.getTangent(t); tan.y = 0; tan.normalize()
    const nx = -tan.z, nz = tan.x
    for (const s of [-1, 1]) positions.push(pt.x + nx * half * s, QUAY_Y + yOff, pt.z + nz * half * s)
  }
  for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })))
}
const MARGINAL_EDGE = (my) => coastXAt(my) + 0.0322   // nascente do passeio
function secondary(my, toMx, w = 9) {
  const from = MARGINAL_EDGE(my)
  street([[from, my], [ (from + toMx) / 2 + 0.05, my - 0.008], [toMx, my - 0.015]], w, ROAD_N, 0.05)
  street([[from, my - 0.011], [toMx, my - 0.026]], 2.2, SIDE_N, 0.061)
  street([[from, my + 0.011], [toMx, my + 0.004]], 2.2, SIDE_N, 0.061)
}
secondary(1.32, 4.62)   // R. DO PORTO
secondary(2.02, 4.9)    // R. DAS TORRES
secondary(2.52, 4.94)   // AV. KINAXI
secondary(3.14, 4.85)   // R. DA BAIXA
// avenida interior (paralela à costa, a nascente dos quarteirões)
street([[4.52, 0.86], [4.62, 1.6], [4.78, 2.4], [4.86, 3.15], [4.88, 3.78]], 10.5, ROAD_N, 0.05)   // AV. DO CAZANGA
street([[4.44, 0.85], [4.54, 1.6], [4.7, 2.4], [4.78, 3.15], [4.8, 3.78]], 2.2, SIDE_N, 0.061)
street([[4.6, 0.87], [4.7, 1.6], [4.86, 2.4], [4.94, 3.15], [4.96, 3.78]], 2.2, SIDE_N, 0.061)

// ---------- util de instâncias ----------
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const unitBox = new THREE.BoxGeometry(1, 1, 1); unitBox.translate(0, 0.5, 0)
const pick = (arr, h) => arr[Math.floor(h * arr.length) % arr.length]

const buckets = { hist: [], histRoof: [], arcade: [], mid: [], midRoof: [], tower: [], ware: [], trunk: [], canopy: [], post: [], glow: [], bench: [] }
function addInst(bucket, x, z, w, h, d, rotY, color, yBase = QUAY_Y) {
  buckets[bucket].push({ x, z, w, h, d, rotY, color, yBase })
}
function bakeBuckets() {
  const boxMat = new THREE.MeshLambertMaterial({ color: 0xffffff })
  const defs = [
    ['hist', boxMat], ['histRoof', boxMat], ['arcade', boxMat], ['mid', boxMat],
    ['midRoof', boxMat], ['tower', new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x05080d })],
    ['ware', boxMat], ['bench', boxMat],
  ]
  for (const [name, mat] of defs) {
    const list = buckets[name]
    if (!list.length) continue
    const im = new THREE.InstancedMesh(unitBox, mat, list.length)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3()
    const c = new THREE.Color()
    list.forEach((b, i) => {
      e.set(0, b.rotY, 0); q.setFromEuler(e); s.set(b.w, b.h, b.d); p.set(b.x, b.yBase, b.z)
      m.compose(p, q, s); im.setMatrixAt(i, m); im.setColorAt(i, c.setHex(b.color))
    })
    im.instanceMatrix.needsUpdate = true
    if (im.instanceColor) im.instanceColor.needsUpdate = true
    scene.add(im)
  }
  // palmeiras: tronco cilíndrico + copa cónica
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.42, 1, 6); trunkGeo.translate(0, 0.5, 0)
  const canopyGeo = new THREE.ConeGeometry(2.35, 1.35, 7); canopyGeo.translate(0, -0.3, 0)
  const trunkIM = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x6f5840 }), buckets.trunk.length)
  const canopyIM = new THREE.InstancedMesh(canopyGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), buckets.canopy.length)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), cc = new THREE.Color()
  buckets.trunk.forEach((b, i) => {
    s.set(1, b.h, 1); p.set(b.x, b.yBase, b.z); m.compose(p, q.identity(), s); trunkIM.setMatrixAt(i, m)
  })
  buckets.canopy.forEach((b, i) => {
    s.set(1, 1, 1); p.set(b.x, b.yBase + b.h - 0.4, b.z); m.compose(p, q.identity(), s); canopyIM.setMatrixAt(i, m)
    canopyIM.setColorAt(i, cc.setHex(b.color))
  })
  scene.add(trunkIM); scene.add(canopyIM)
  // candeeiros: poste + globo
  const postGeo = new THREE.CylinderGeometry(0.09, 0.13, 6.4, 5); postGeo.translate(0, 3.2, 0)
  const postIM = new THREE.InstancedMesh(postGeo, new THREE.MeshLambertMaterial({ color: 0x2a2a2c }), buckets.post.length)
  buckets.post.forEach((b, i) => { p.set(b.x, b.yBase, b.z); s.set(1, 1, 1); m.compose(p, q.identity(), s); postIM.setMatrixAt(i, m) })
  scene.add(postIM)
  const glowGeo = new THREE.SphereGeometry(0.34, 6, 5)
  const glowIM = new THREE.InstancedMesh(glowGeo, new THREE.MeshLambertMaterial({ color: 0xffd9a0, emissive: 0xffc46a, emissiveIntensity: 1.6 }), buckets.glow.length)
  buckets.glow.forEach((b, i) => { p.set(b.x, b.yBase + 6.5, b.z); m.compose(p, q, s); glowIM.setMatrixAt(i, m) })
  scene.add(glowIM)
}

// ---------- palmeiras, candeeiros, bancos na promenade ----------
{
  let k = 7
  for (let my = 1.18; my <= 3.56; my += 0.0245) {
    const cx = coastXAt(my)
    const wob = hash(k++) * 1.6
    // fila do lado do mar + fila interior desfasada
    addInst('trunk', mxToX(cx + 0.0063 + wob / 1000), myToZ(my + wob * 0.0004), 1, 6.2 + hash(k * 3) * 2.2, 1, 0, 0x6f5840)
    buckets.canopy.push({ x: mxToX(cx + 0.0063 + wob / 1000), z: myToZ(my + wob * 0.0004), w: 1, h: 8.4 + hash(k * 3) * 2.2, color: pick([0x3f6b3f, 0x47764a, 0x38603a], hash(k * 5)), yBase: QUAY_Y })
    if (Math.floor(my / 0.0245) % 2 === 0) {
      const off2 = 0.0115 + hash(k * 7) * 0.001
      addInst('trunk', mxToX(cx + off2), myToZ(my + 0.011), 1, 5.6 + hash(k * 11) * 2, 1, 0, 0x6f5840)
      buckets.canopy.push({ x: mxToX(cx + off2), z: myToZ(my + 0.011), w: 1, h: 7.6 + hash(k * 11) * 2, color: pick([0x3f6b3f, 0x416b44], hash(k * 13)), yBase: QUAY_Y })
    }
  }
  // praças: Largo BNC (2.47) e Praça das Palmeiras (2.92)
  for (const cy of [2.47, 2.92]) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      const r = 0.0055 + hash(i * 17 + cy * 100) * 0.0035
      const x = coastXAt(cy) + 0.0085 + Math.cos(a) * r
      const y = cy + Math.sin(a) * r
      addInst('trunk', mxToX(x), myToZ(y), 1, 6.6, 1, 0, 0x6f5840)
      buckets.canopy.push({ x: mxToX(x), z: myToZ(y), w: 1, h: 8.6, color: 0x3f6b3f, yBase: QUAY_Y })
    }
  }
  // candeeiros e bancos
  for (let my = 1.2; my <= 3.55; my += 0.045) {
    const cx = coastXAt(my)
    addInst('post', mxToX(cx + 0.0093), myToZ(my), 1, 1, 1, 0, 0x2a2a2c)
    buckets.glow.push({ x: mxToX(cx + 0.0093), z: myToZ(my), yBase: QUAY_Y })
    if (Math.floor(my / 0.045) % 2 === 0) addInst('bench', mxToX(cx + 0.0035), myToZ(my + 0.02), 2.0, 0.62, 0.75, 0.15, 0x54402c)
  }
}

// ---------- quarteirões ----------
const EXC = [
  [4.17, 4.42, 2.42, 2.66],   // BNC
  [4.46, 4.72, 2.4, 2.63],    // Mercado Kinaxi
  [4.38, 4.66, 2.12, 2.33],   // Rodoviária Kinaxi
  [4.2, 4.36, 1.99, 2.15], [4.38, 4.56, 1.95, 2.11], [4.22, 4.37, 2.15, 2.31], [4.58, 4.74, 2.01, 2.17], [4.42, 4.57, 2.15, 2.31],  // torres
]
const inRect = (mx, my, [x0, x1, y0, y1]) => mx >= x0 && mx <= x1 && my >= y0 && my <= y1
const nearStreet = (my) => [1.32, 2.02, 2.52, 3.14].some((s) => Math.abs(my - s) < 0.0135)

let cellK = 101
for (let mx = 2.6; mx <= 4.45; mx += 0.0245) {
  const col = Math.round(mx / 0.0245)
  if (col % 4 === 3) continue                       // rua vertical estreita
  for (let my = 1.02; my <= 3.72; my += 0.0345) {
    if (mx < coastXAt(my) + 0.0365) continue        // setback da avenida
    if (nearStreet(my)) continue
    if (EXC.some((r) => inRect(mx, my, r))) continue
    const h1 = hash(cellK++), h2 = hash(cellK * 7 + 13), h3 = hash(cellK * 13 + 7)
    const w = (0.0125 + h2 * 0.0085) * 1000, d = (0.011 + h3 * 0.008) * 1000
    const rot = (h1 - 0.5) * 0.06
    if (my < 1.33) {
      // ZONA PORTUÁRIA — armazéns grandes e parcos
      if (col % 3 === 0) addInst('ware', mxToX(mx), myToZ(my), w * 2.0, 6.5 + h1 * 4, d * 1.8, rot, pick([0x8d938f, 0x7d858a, 0xa8a89e], h2))
      continue
    }
    if (mx > 4.06 && my > 1.9 && my < 2.4) {
      // ZONA DAS TORRES — vidro, altura variada (as peças principais são à mão, mais abaixo)
      if (h1 < 0.45) {
        const hh = 40 + Math.pow(h2, 1.6) * 42
        addInst('tower', mxToX(mx), myToZ(my), w * 0.92, hh, d * 0.9, rot, pick([0x7d90a6, 0x8a9cb0, 0x6a7d92, 0x9aa8b6], h3))
      } else {
        addInst('mid', mxToX(mx), myToZ(my), w * 0.9, 26 + h2 * 16, d * 0.9, rot, pick([0xbdb4a4, 0xcfc8b8], h2))
        addInst('midRoof', mxToX(mx), myToZ(my), w * 0.96, 1.0, d * 0.96, rot, 0x6a6a68)
      }
      continue
    }
    if (my > 2.18 && mx > 4.02) {
      // BAIXA FRONTEIRIÇA — linha histórica (salmão/creme, arcada, telhado terracota)
      const hh = 11 + h1 * 8.5
      const colr = pick([0xc98a75, 0xd9a08a, 0xe3cdb4, 0xeadfc8, 0xd8b89a], h2)
      addInst('arcade', mxToX(mx), myToZ(my), w + 1.6, 3.4, d + 1.6, rot, 0x8f6f5c)
      addInst('hist', mxToX(mx), myToZ(my), w, hh, d, rot, colr)
      addInst('histRoof', mxToX(mx), myToZ(my), w + 1.2, 0.9 + h3 * 0.5, d + 1.2, rot, pick([0xb0563a, 0xa04c33, 0xc06a44], h3), QUAY_Y + hh)
      continue
    }
    // MÉDIA ALTURA — residencial/comercial claro
    const hh = 13 + h1 * 24
    const colr = pick([0xcfc8b8, 0xbdb4a4, 0xa8a092, 0xd9d2c2, 0x9d9385], h2)
    addInst('mid', mxToX(mx), myToZ(my), w, hh, d, rot, colr)
    addInst('midRoof', mxToX(mx), myToZ(my), w * 0.9, 0.8, d * 0.9, rot, 0x76726c, QUAY_Y + hh)
  }
}

// ---------- TORRES (5 peças principais, à mão) ----------
const towers = [
  { x: 4.28, y: 2.06, w: 15, d: 13, h: 78, c: 0x6f8298 },
  { x: 4.47, y: 2.03, w: 13, d: 12, h: 96, c: 0x7d8ea0 },
  { x: 4.29, y: 2.23, w: 12, d: 12, h: 56, c: 0x5b6b80 },
  { x: 4.66, y: 2.08, w: 13, d: 11, h: 88, c: 0x8a97a5 },
  { x: 4.50, y: 2.23, w: 11, d: 10, h: 48, c: 0x6f8298 },
]
for (const t of towers) addInst('tower', mxToX(t.x), myToZ(t.y), t.w, t.h, t.d, 0, t.c)

// ---------- BNC — palacete do Banco Nacional de Cúanda ----------
{
  const bx = mxToX(4.30), bz = myToZ(2.54)
  const mk = (w, h, d, color, x, z, yBase = QUAY_Y) => {
    const m = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color }))
    m.scale.set(w, h, d); m.position.set(x, yBase, z)
    scene.add(m)
  }
  mk(26.5, 4.4, 15.5, 0xe8dcc4, bx, bz)                    // piso térreo (arcada)
  mk(24, 13.5, 14, 0xd9a88a, bx, bz, QUAY_Y + 4.4)         // corpo principal (salmão)
  mk(24.6, 1.1, 14.6, 0xf3ead8, bx, bz, QUAY_Y + 17.9)     // cornija
  mk(7, 10.5, 13, 0xe3d0b4, bx - 15.2, bz)                 // ala poente
  mk(7, 10.5, 13, 0xe3d0b4, bx + 15.2, bz)                 // ala nascente
  mk(7.6, 1.0, 13.6, 0xb0563a, bx - 15.2, bz, QUAY_Y + 10.5)  // telhados das alas
  mk(7.6, 1.0, 13.6, 0xb0563a, bx + 15.2, bz, QUAY_Y + 10.5)
  // corpo cilíndrico + cúpula terracota + lanterna
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.3, 17.5, 14), new THREE.MeshLambertMaterial({ color: 0xdba48c }))
  cyl.position.set(bx, QUAY_Y + 4.4 + 8.75, bz)
  scene.add(cyl)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xb4552e, flatShading: true }))
  dome.scale.y = 0.62
  dome.position.set(bx, QUAY_Y + 21.9, bz)
  scene.add(dome)
  const lant = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.7, 8), new THREE.MeshLambertMaterial({ color: 0xf3ead8 }))
  lant.position.set(bx, QUAY_Y + 26.6, bz)
  scene.add(lant)
  const lantDome = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xb4552e }))
  lantDome.position.set(bx, QUAY_Y + 28.1, bz)
  scene.add(lantDome)
  // escadaria a poente (para a Marginal)
  for (let i = 0; i < 3; i++) mk(7 - i * 1.6, 0.42, 1.1, 0xcfc4ae, bx - 14.6 - i * 1.05, bz, QUAY_Y + i * 0.42)
}

// ---------- Mercado Kinaxi (bloco grande de fachada) ----------
{
  const m = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: 0xbdb4a4 }))
  m.scale.set(26, 9.5, 13); m.position.set(mxToX(4.59), QUAY_Y, myToZ(2.51))
  scene.add(m)
  for (let i = -1; i <= 1; i++) {
    const roof = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: 0xa0563c }))
    roof.scale.set(20, 1.1, 2.6); roof.position.set(mxToX(4.59), QUAY_Y + 9.5, myToZ(2.51) + i * 4.2)
    scene.add(roof)
  }
}

// ---------- Rodoviária Kinaxi (disco sobre pilares) ----------
{
  const bx = mxToX(4.52), bz = myToZ(2.22)
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 1.15, 14), new THREE.MeshLambertMaterial({ color: 0xe3d8c2, flatShading: true }))
  disc.position.set(bx, QUAY_Y + 8, bz)
  scene.add(disc)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 8, 6), new THREE.MeshLambertMaterial({ color: 0xcfc4ae }))
    col.position.set(bx + Math.cos(a) * 8.6, QUAY_Y + 4, bz + Math.sin(a) * 8.6)
    scene.add(col)
  }
  const office = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: 0xd0c6b2 }))
  office.scale.set(6.5, 3.4, 6.5); office.position.set(bx, QUAY_Y, bz)
  scene.add(office)
}

// ---------- gruas (2, amarelas, nas obras das torres) ----------
function crane(mx, my, h) {
  const x = mxToX(mx), z = myToZ(my)
  const yel = new THREE.MeshLambertMaterial({ color: 0xd8b13a })
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a2a2c })
  const mast = new THREE.Mesh(unitBox, yel); mast.scale.set(1.25, h, 1.25); mast.position.set(x, QUAY_Y, z); scene.add(mast)
  const jib = new THREE.Mesh(unitBox, yel); jib.scale.set(15.5, 0.85, 0.85); jib.position.set(x + 6.4, QUAY_Y + h, z); scene.add(jib)
  const cjib = new THREE.Mesh(unitBox, yel); cjib.scale.set(4.6, 0.85, 0.85); cjib.position.set(x - 3.6, QUAY_Y + h, z); scene.add(cjib)
  const cw = new THREE.Mesh(unitBox, dark); cw.scale.set(1.7, 1.7, 1.7); cw.position.set(x - 5.6, QUAY_Y + h - 1.2, z); scene.add(cw)
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x + 13.6, QUAY_Y + h, z), new THREE.Vector3(x + 13.6, QUAY_Y + h - 11, z)])
  scene.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x1a1712 })))
  const hook = new THREE.Mesh(unitBox, dark); hook.scale.set(0.6, 0.6, 0.6); hook.position.set(x + 13.6, QUAY_Y + h - 11.6, z); scene.add(hook)
}
crane(4.34, 2.035, 40)
crane(4.615, 2.115, 34)

// ---------- quiosques na promenade ----------
for (const my of [2.32, 2.88, 3.28]) {
  const cx = coastXAt(my) + 0.0082
  const k = new THREE.Mesh(unitBox, new THREE.MeshLambertMaterial({ color: 0xe8e0c8 }))
  k.scale.set(2.3, 2.5, 2.3); k.position.set(mxToX(cx), QUAY_Y, myToZ(my))
  scene.add(k)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.15, 4), new THREE.MeshLambertMaterial({ color: 0xb0563a, flatShading: true }))
  roof.rotation.y = Math.PI / 4
  roof.position.set(mxToX(cx), QUAY_Y + 3.1, myToZ(my))
  scene.add(roof)
}

// ---------- pátio portuário + pórticos ----------
{
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(1900, 330), new THREE.MeshLambertMaterial({ color: 0x8f8a80 }))
  apron.rotation.x = -Math.PI / 2
  apron.position.set(mxToX(3.5), QUAY_Y + 0.02, myToZ(1.15))
  scene.add(apron)
  for (const mx of [3.15, 3.85]) {
    const x = mxToX(mx), z = myToZ(1.07)
    const gcol = new THREE.MeshLambertMaterial({ color: 0x33302e })
    for (const legOff of [-5.5, 5.5]) {
      const leg = new THREE.Mesh(unitBox, gcol); leg.scale.set(1.4, 13, 1.4); leg.position.set(x + legOff, QUAY_Y, z); scene.add(leg)
    }
    const beam = new THREE.Mesh(unitBox, gcol); beam.scale.set(14.6, 1.35, 1.9); beam.position.set(x, QUAY_Y + 13, z); scene.add(beam)
    const cab = new THREE.Mesh(unitBox, gcol); cab.scale.set(1.9, 1.6, 1.6); cab.position.set(x + 2.2, QUAY_Y + 11.6, z); scene.add(cab)
  }
}

// ---------- forno de instâncias ----------
bakeBuckets()

// ---------- rótulos ----------
function makeLabel(text, fg = '#f5efdf', scale = 1) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 128
  const g = c.getContext('2d')
  g.font = '800 44px system-ui, sans-serif'
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.lineWidth = 10; g.strokeStyle = 'rgba(12,10,8,0.9)'
  g.strokeText(text, 320, 64); g.fillStyle = fg; g.fillText(text, 320, 64)
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true, opacity: 0.96 }))
  spr.scale.set(300 * scale, 60 * scale, 1)
  spr.renderOrder = 20
  return spr
}
const labelGroup = new THREE.Group()
const CITY_LABELS = [
  ['BAÍA DE CÚANDA', 2.52, 2.05, 7, '#bcd8e8', 1.15],
  ['AVENIDA MARGINAL', coastXAt(1.62) + 0.0245, 1.62, 13, '#f5efdf', 0.8],
  ['LARGO BNC', 4.30, 2.52, 30, '#ffd94a', 0.85],
  ['TORRES', 4.47, 2.09, 118, '#cfe0ee', 0.9],
  ['BAIXA · CENTRO HISTÓRICO', 4.32, 3.2, 26, '#f5efdf', 0.85],
  ['ZONA PORTUÁRIA', 3.55, 1.16, 15, '#dfe5ea', 0.8],
  ['AV. KINAXI', 4.28, 2.505, 9, '#e8e2d4', 0.62],
  ['AV. DO CAZANGA', 4.78, 2.6, 13, '#e8e2d4', 0.68],
]
for (const [txt, mx, my, y, fg, sc] of CITY_LABELS) {
  const spr = makeLabel(txt, fg, sc)
  spr.position.set(mxToX(mx), y, myToZ(my))
  labelGroup.add(spr)
}
scene.add(labelGroup)

// ---------- HUD / legenda ----------
{
  const el = document.getElementById('legend-items')
  if (el) {
    const rows = [
      ['#d9a08a', 'Arquitetura histórica (arcada + terracota)'],
      ['#6f8298', 'Torres contemporâneas (vidro)'],
      ['#cfc8b8', 'Média altura (residencial/comercial)'],
      ['#8d938f', 'Zona portuária (armazéns)'],
      ['#e8dcc4', 'BNC — palacete (marco)'],
      ['#d9c793', 'Promenade'], ['#b0432f', 'Ciclovia'],
      ['#3a3a3d', 'Viário'], ['#274b63', 'Água (baía)'],
      ['#3f6b3f', 'Palmeiras'],
    ]
    el.innerHTML = rows.map(([c, n]) => `<div class="leg-row"><span class="chip" style="background:${c}"></span>${n}</div>`).join('')
  }
  const panel = document.getElementById('panel')
  document.getElementById('panel-toggle')?.addEventListener('click', () => panel.classList.toggle('closed'))
}

// ---------- câmara livre (igual à ilha) ----------
let yaw = Math.atan2(SPAWN.pos[0] - SPAWN.look[0], SPAWN.pos[1] - SPAWN.look[1])
let pitch = Math.atan2(SPAWN.look[2] - SPAWN.pos[2], Math.hypot(mxToX(SPAWN.pos[0]) - mxToX(SPAWN.look[0]), myToZ(SPAWN.pos[1]) - myToZ(SPAWN.look[1])))
const SPEEDS = [3, 8, 20, 55, 160, 380]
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
  else if (e.code === 'KeyC' || e.code === 'Home') flyToView('geral')
})
window.addEventListener('keyup', (e) => keys.delete(e.code))

let labelsOn = true
function toggleLabels() {
  labelsOn = !labelsOn
  labelGroup.visible = labelsOn
}
window.toggleLabels = toggleLabels

const fwd = new THREE.Vector3(), right = new THREE.Vector3(), vel = new THREE.Vector3()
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
  if (camera.position.y < QUAY_Y + 1.3) camera.position.y = QUAY_Y + 1.3
  if (camera.position.y > 1400) camera.position.y = 1400
  camera.rotation.order = 'YXZ'
  camera.rotation.set(pitch, yaw, 0)
}

const hudCoords = document.getElementById('hud-coords')
const hudSpeed = document.getElementById('hud-speed')
function updateHud() {
  if (hudCoords) hudCoords.textContent = `x ${xToMx(camera.position.x).toFixed(2)} km · y ${zToMy(camera.position.z).toFixed(2)} km · alt ${Math.round(camera.position.y)} m`
  if (hudSpeed) hudSpeed.textContent = `velocidade ${SPEEDS[speedIdx]} m/s (roda do rato · Shift = boost)`
}

// ---------- loop ----------
const clock = new THREE.Clock()
function fadeLabels() {
  for (const spr of labelGroup.children) {
    const d = spr.position.distanceTo(camera.position)
    spr.material.opacity = Math.max(0, Math.min(0.96, (d - 250) / 500))
  }
}
function tick() {
  requestAnimationFrame(tick)
  const dt = Math.min(0.05, clock.getDelta())
  updateCamera(dt)
  fadeLabels()
  updateHud()
  renderer.render(scene, camera)
}
tick()

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})
