// CÚANDA — geografia partilhada (carta territorial v1.1 → 3D)
// NÃO É GIS. Decisão de design. 10 × 6 km ≈ 60 km².
// 1 unidade = 1 metro. Origem no centro do mapa: x ∈ [-5000, 5000], z ∈ [-3000, 3000].
// Eixo do mapa (carta): mx ∈ [0,10] (→ este), my ∈ [0,6] (→ sul).
// Contém a mesma geometria da carta (draw_mapa.py) — ao mexer numa, mexer na outra.
export const MAP_W = 10000, MAP_H = 6000
export const mxToX = (mx) => (mx - 5) * 1000
export const myToZ = (my) => (my - 3) * 1000
export const xToMx = (x) => x / 1000 + 5
export const zToMy = (z) => z / 1000 + 3

// ILHA DE CÚANDA — tudo dentro do enquadramento; margens abaixo do nível do mar.
// Chaikin (corte de cantos) — extremidades suaves, nunca abruptas.
export function chaikin(pts, iters = 2, closed = true) {
  let out = pts.map(p => [p[0], p[1]])
  for (let k = 0; k < iters; k++) {
    const next = []
    const n = out.length
    const last = closed ? n : n - 1
    for (let i = 0; i < last; i++) {
      const a = out[i], b = out[(i + 1) % n]
      next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75])
    }
    if (!closed) next.unshift(out[0]), next.push(out[n - 1])
    out = next
  }
  return out
}
// costa poente (baía) — suave, nunca a encostar ao enquadramento
export const COAST = chaikin([[2.35,0.5],[2.55,0.82],[2.42,1.15],[3.12,1.4],[3.85,1.85],[4.22,2.42],[4.15,2.95],[3.75,3.5],[3.02,3.9],[2.58,4.25],[2.47,4.5],[2.6,4.9],[2.5,5.3],[2.32,5.62]], 2, false)
// arco poente→sul→este→norte (mar aberto no enquadramento); norte abatido — Baía do Camangu
export const ARC = chaikin([[2.32,5.62],[3.0,5.62],[4.1,5.66],[5.2,5.68],[6.3,5.62],[7.4,5.5],[8.3,5.26],[8.95,4.95],[9.32,4.3],[9.5,3.4],[9.55,2.4],[9.5,1.55],[9.15,0.9],[8.5,0.6],[7.9,0.52],[7.3,0.62],[6.9,0.85],[6.2,0.97],[5.3,1.0],[4.5,0.98],[3.9,0.78],[3.4,0.5],[2.85,0.36],[2.35,0.5]], 2, false)
// anel completo da ilha (poente + arco), suavizado
export const ISLAND_POLY = chaikin([...COAST, ...ARC.slice(1)], 1, true)

// PENÍNSULA DO MUSSOLO — J a começar na Fortaleza de São Matias; uma ponta ligada à terra, a outra livre
export const MUSSOLO = chaikin([[2.68,4.3],[2.78,4.56],[2.8,4.86],[2.74,5.1],[2.55,5.32],[2.25,5.46],[1.9,5.48],[1.6,5.44],[1.38,5.26],[1.44,5.04],[1.68,4.95],[2.0,5.0],[2.3,5.03],[2.43,4.74],[2.44,4.52],[2.56,4.42]], 1, true)
// PENÍNSULA DO CAMANGU — a norte, nascida da Baía do Camangu; ponta = CENTRALIDADE DO CAMANGU
export const CAMANGU_PEN = chaikin([[3.98,0.84],[4.02,0.58],[4.42,0.44],[5.0,0.35],[5.7,0.29],[6.4,0.28],[6.95,0.33],[7.3,0.48],[7.16,0.66],[6.55,0.72],[5.8,0.7],[5.1,0.69],[4.55,0.74],[4.15,0.9]], 1, true)
// ILHAS
export const ISLAND_SOL = [[1.9,1.62],[1.5,2.2],[1.34,2.9],[1.6,3.58],[1.9,3.32],[1.68,2.65],[1.98,2.0]]   // Ilha do Sol
export const ISLAND_FAROL = chaikin([[1.62,4.02],[1.78,3.9],[1.98,4.0],[2.02,4.22],[1.82,4.35],[1.58,4.24]], 1, true)     // Ilha do Farol (boca da baía)
export const ISLAND_PESCADOR = chaikin([[7.52,0.33],[7.64,0.2],[8.0,0.2],[8.22,0.35],[8.0,0.48],[7.58,0.45]], 1, true)    // Ilha do Pescador (norte)
// compatibilidade / lagoas
export const PENINSULA = MUSSOLO
export const ISLAND = ISLAND_SOL
export const LAGOON = [[2.42,4.52],[2.4,4.82],[2.18,5.0],[1.82,5.02],[1.56,4.78],[1.72,4.48],[2.15,4.5]]   // lagoa do Mussolo (dentro do J)

// bairros — ordem de pintura da carta (os de cima ganham); no 3D só colorem vértices
export const DISTRICTS = [
  { name: 'MIRAMONTE', pts: [[1.7,0.03],[3.85,0.03],[3.5,0.78],[2.6,1.0],[1.95,0.72],[1.66,0.42]], color: 0x9aa3a8, label: [2.6, 0.66] },
  { name: 'CAMANGU NORTE', pts: [[3.85,0.78],[3.98,0.52],[4.42,0.42],[5.0,0.33],[5.7,0.275],[6.4,0.27],[6.98,0.32],[7.3,0.48],[7.17,0.65],[6.55,0.72],[5.8,0.7],[5.1,0.69],[4.5,0.73],[3.98,0.96],[3.6,0.83]], color: 0xa8834f, label: [4.35, 0.55] },
  { name: 'MATA KALUNGA + SERRAS', pts: [[7.35,0.78],[8.1,0.72],[8.85,0.8],[9.28,1.35],[8.95,1.78],[8.15,1.8],[7.45,1.35]], color: 0x55654a, label: [8.3, 1.13] },
  { name: 'CENTRALIDADE DO CAMANGU', pts: [[5.1,0.43],[5.7,0.31],[6.4,0.28],[6.98,0.33],[7.25,0.47],[7.12,0.63],[6.5,0.7],[5.75,0.68],[5.2,0.58],[4.95,0.5]], color: 0xe8e0c4, label: [6.25, 0.5] },
  { name: 'MATA DO LOMBO', pts: [[6.72,4.92],[7.3,4.7],[7.95,4.72],[8.1,5.1],[7.55,5.44],[6.85,5.3],[6.62,5.12]], color: 0x46573b, label: [7.32, 5.06] },
  { name: 'PORTO', pts: [[2.3,0.82],[3.0,1.02],[3.32,1.38],[2.95,1.68],[2.28,1.28]], color: 0x7d8a96, label: [2.62, 1.14] },
  { name: 'MARGINAL NORTE · TORRES', pts: [[2.4,1.1],[3.18,1.32],[3.92,1.8],[4.02,2.08],[3.3,1.88],[2.68,1.46],[2.34,1.3]], color: 0xb8bfc6, label: [3.05, 1.6] },
  { name: 'CAMANGU (musseques)', pts: [[4.9,1.2],[7.6,1.45],[7.75,2.5],[5.6,2.95],[4.62,2.4],[4.62,1.6]], color: 0xa8834f, label: [6.35, 1.95] },
  { name: 'VIA NOVA', pts: [[7.35,1.5],[10.0,1.35],[10.0,3.1],[8.62,3.2],[7.72,2.55]], color: 0xcfc39a, label: [8.9, 2.3] },
  { name: 'BAIXA · CENTRO HISTÓRICO', pts: [[3.88,1.82],[4.82,2.02],[4.7,2.9],[4.45,3.72],[3.35,3.82],[3.45,3.32],[3.88,2.82],[3.98,2.28]], color: 0xd8cbb2, label: [4.5, 2.88] },
  { name: 'KAZENGU', pts: [[4.82,2.4],[5.75,2.48],[5.85,3.42],[5.25,4.42],[4.6,4.28],[4.62,3.32],[4.72,2.46]], color: 0x8f7350, label: [5.3, 3.35] },
  { name: 'GOLFE NOVO', pts: [[3.35,3.92],[5.5,3.6],[5.65,4.75],[3.65,4.78],[2.62,4.28]], color: 0xc2a05f, label: [4.32, 4.3] },
  { name: 'RENGUELA · INDÚSTRIA', pts: [[5.5,3.55],[7.6,3.15],[8.7,3.6],[8.35,4.35],[6.2,4.68],[5.4,4.4]], color: 0x5f666e, label: [6.95, 4.0] },
  { name: 'KILANDA · CENTRALIDADE', pts: [[8.6,3.68],[10.0,3.52],[10.0,4.88],[8.9,4.98],[8.3,4.38]], color: 0xd9d4c0, label: [9.02, 4.22] },
  { name: 'TALAMORA', pts: [[2.6,5.35],[4.7,5.22],[5.6,6.0],[2.65,6.0],[2.5,5.62]], color: 0xb98d6b, label: [3.9, 5.36] },
  { name: 'MATA RIPÁRIA DO TUMBUA', pts: [[8.38,1.42],[8.66,1.44],[8.74,1.6],[8.42,2.12],[8.28,2.44],[8.38,2.92],[8.64,3.42],[9.16,3.88],[9.52,3.96],[9.44,4.18],[8.84,3.82],[8.32,3.48],[7.92,2.62],[8.2,2.0],[8.5,1.55]], color: 0x3f5232, label: [8.02, 2.62] },
  { name: 'BELASOMBRA', pts: [[7.92,5.32],[8.3,5.22],[8.55,5.0],[8.85,4.72],[9.05,4.62],[9.13,4.78],[8.85,5.08],[8.45,5.3],[8.02,5.36]], color: 0x7c6a4a, label: [8.6, 4.92] },
]

// estradas — [pontos, classe]
export const ROADS = [
  { pts: [[2.47,0.78],[2.42,1.1],[3.2,1.34],[3.88,1.8],[4.26,2.4],[4.2,2.95],[3.8,3.5],[3.08,3.9],[2.62,4.24],[2.52,4.62],[2.58,5.1],[2.8,5.35],[3.15,5.5],[3.7,5.55],[4.3,5.6]], cls: 'main' },   // Marginal (contorna para sul)
  { pts: [[3.3,1.33],[4.4,1.68],[6.2,1.6],[7.9,1.75],[9.5,2.02]], cls: 'main' },                                                                          // eixo Camangu
  { pts: [[4.72,2.5],[5.6,2.8],[6.9,3.22],[8.35,3.75]], cls: 'main' },                                                                                    // eixo Kazengu → Renguela
  { pts: [[4.32,3.85],[5.4,4.3],[6.8,4.5],[8.2,4.4],[9.8,4.55]], cls: 'main' },                                                                            // via-expressa
  { pts: [[2.6,1.05],[3.0,1.28]], cls: 'access' },                                                                                                        // acesso ao Porto
  { pts: [[2.52,4.58],[2.45,4.85],[2.25,5.02],[1.98,5.06],[1.7,5.12]], cls: 'access' },                                                                             // estrada do Mussolo (espinha do J)
  { pts: [[6.9,0.42],[6.15,0.49],[5.45,0.56],[4.75,0.7],[4.35,1.05],[4.6,1.5],[4.9,2.0],[5.1,2.55],[5.15,3.15]], cls: 'access' },                                     // eixo da Centralidade
  { pts: [[8.6,4.42],[8.85,5.1],[9.1,5.6]], cls: 'access' },                                                                                              // ramal Kilanda–Belasombra
  { pts: [[6.05,1.12],[7.35,0.72],[8.5,0.9]], cls: 'trail' },                                                                                             // trilho da Mata
]

// PONTES — estruturas elevadas, de mão própria (nunca procedurais)
export const BRIDGES = [
  // Miramonte (planalto ~37 m) → garganta → praia norte da Ilha do Sol (~9 m): viaduto a descer sobre o mar
  { name: 'Ponte Ilha do Sol', pts: [[2.62,1.12],[2.3,1.4],[2.06,1.58],[1.9,1.72]], deckFrom: 36.5, deckTo: 9, width: 9 },
  { name: 'Ponte da Centralidade', pts: [[6.98,0.33],[7.32,0.32],[7.6,0.31]], deckFrom: 10, deckTo: 10, width: 10 },        // península → Ilha do Pescador
]

// RIOS (autorais) — da serra para o mar
export const RIVERS = [
  { name: 'Rio Tumbua', pts: [[8.55,1.55],[8.3,2.05],[8.1,2.52],[8.28,3.05],[8.78,3.55],[9.49,4.02]] },  // serra → costa leste
  { name: 'Rio Massamá', pts: [[2.95,0.82],[3.22,1.15],[3.48,1.48],[3.82,1.8]] },                      // Miramonte → baía
]

// POIs de decisão
export const POIS = [
  { name: 'BNC — a cúpula', at: [4.34, 3.34], color: '#ffd94a', em: 0xffd94a },
  { name: 'Fortaleza de São Matias', at: [2.62, 4.24], color: '#ff5f4a', em: 0xff5f4a },
  { name: 'Rodoviária Kinaxi', at: [4.44, 2.32], color: '#f2f2f2', em: 0xdadada },
  { name: 'Mercado Kinaxi', at: [4.4, 2.6], color: '#ffe9b0', em: 0xffe9b0 },
  { name: 'Portão de Kilanda', at: [8.55, 4.42], color: '#d0ffd0', em: 0xa8e6a0 },
  { name: 'Miradouro da Mata Kalunga', at: [8.5, 1.35], color: '#c0ffb0', em: 0x9fe080 },
  { name: 'Farol de Cúanda', at: [1.82, 4.12], color: '#ffb060', em: 0xff9040 },
]

// relevo autoral (gaussianas em km) — serra NE, colinas SE, altura poente
export const BUMPS = [
  [7.45, 1.5, 88, 1.15], [8.0, 1.35, 172, 1.25], [8.6, 1.4, 192, 1.3], [9.15, 1.8, 110, 0.9], [8.2, 2.1, 46, 0.9],
  [8.15, 5.05, 44, 0.8], [8.7, 4.9, 32, 0.7],
  [2.7, 0.95, 26, 0.75], [3.35, 0.8, 17, 0.6],
  [3.9, 5.25, 18, 1.0],
  [4.3, 4.35, 14, 1.15],
  [8.85, 2.4, 12, 1.2],
  [7.45, 5.15, 38, 0.75],   // Lombo Seco (mata do Lombo)
  [6.7, 1.15, 24, 0.6],     // Monte Sengo (pé da serra)
  [5.0, 3.78, 17, 0.55],    // Colina das Almas (Golfe Novo)
  [8.65, 5.35, 33, 0.6],    // Pedra Alta (Belasombra)
]

export function pointInPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// relevo das penínsulas e das ilhas (gaussianas locais) — a ilha respira, o mar manda
export const LAND_BUMPS = [
  [1.62, 2.52, 21, 0.48],   // Ilha do Sol (cume)
  [1.48, 3.18, 11, 0.34],   // Ilha do Sol (sul)
  [1.80, 4.12, 10, 0.15],   // Ilha do Farol (farol em cima)
  [7.88, 0.33, 12, 0.19],   // Ilha do Pescador (morro)
  [6.35, 0.44, 4, 0.55],    // Centralidade (plataforma suave)
  [4.30, 0.68, 4, 0.42],    // Camangu (raiz da península)
  [2.60, 4.55, 9, 0.33],    // Mussolo (dunas da Fortaleza)
  [1.78, 5.22, 8, 0.36],    // Mussolo (dunas da ponta)
]

// altura do terreno em metros (coorden. de mapa em km)
const LAND = [ISLAND_POLY, MUSSOLO, CAMANGU_PEN, ISLAND_SOL, ISLAND_FAROL, ISLAND_PESCADOR]
export function terrainHeight(mx, my) {
  if (pointInPoly(mx, my, LAGOON)) return -2.4   // lagoa do Mussolo (dentro do J)
  const onMain = pointInPoly(mx, my, ISLAND_POLY)
  let land = onMain
  if (!land) for (const p of LAND) { if (p !== ISLAND_POLY && pointInPoly(mx, my, p)) { land = true; break } }
  if (!land) return -3.2
  let h = 4.5
  const src = onMain ? BUMPS : LAND_BUMPS   // serra só na ilha principal; penínsulas/ilhas têm o seu próprio relevo
  for (const [bx, by, bh, br] of src) {
    const dx = mx - bx, dy = my - by
    h += bh * Math.exp(-(dx * dx + dy * dy) / (2 * br * br))
  }
  if (!onMain) h = Math.min(h, 30)   // nunca serra fora da ilha principal
  return h
}
