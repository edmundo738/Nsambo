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

// linha de costa, de norte para sul, em coordenadas de mapa (km)
export const COAST = [[2.0,0],[2.55,0.7],[2.42,1.1],[3.2,1.35],[3.9,1.82],[4.28,2.42],[4.22,2.95],[3.82,3.5],[3.08,3.9],[2.62,4.24],[2.5,4.42],[2.66,4.8],[2.55,5.3],[2.3,6]]

export const PENINSULA = [[2.56,4.5],[1.5,4.92],[1.12,5.42],[1.62,5.88],[2.52,5.38],[2.66,4.9]]
export const ISLAND = [[1.9,1.62],[1.5,2.2],[1.34,2.9],[1.6,3.58],[1.9,3.32],[1.68,2.65],[1.98,2.0]]
export const LAGOON = [[2.5,4.55],[2.66,4.95],[2.5,5.6],[2.32,6.0],[1.6,6.0],[1.35,5.6],[1.75,5.08]]

// bairros — ordem de pintura da carta (os de cima ganham); no 3D só colorem vértices
export const DISTRICTS = [
  { name: 'MIRAMONTE', pts: [[1.7,0.03],[3.85,0.03],[3.5,0.78],[2.6,1.0],[1.95,0.72],[1.66,0.42]], color: 0x9aa3a8, label: [2.42, 0.3] },
  { name: 'CAMANGU NORTE', pts: [[3.8,0.03],[7.3,0.03],[7.28,0.72],[4.95,1.15],[3.5,0.72]], color: 0xa8834f, label: [5.15, 0.42] },
  { name: 'MATA KALUNGA + SERRAS', pts: [[7.3,0.02],[10.0,0.02],[10.0,1.35],[9.0,1.2],[8.0,1.4],[7.3,0.78]], color: 0x55654a, label: [8.58, 0.72] },
  { name: 'PORTO', pts: [[2.3,0.82],[3.0,1.02],[3.32,1.38],[2.95,1.68],[2.28,1.28]], color: 0x7d8a96, label: [2.62, 1.14] },
  { name: 'MARGINAL NORTE · TORRES', pts: [[2.4,1.1],[3.18,1.32],[3.92,1.8],[4.02,2.08],[3.3,1.88],[2.68,1.46],[2.34,1.3]], color: 0xb8bfc6, label: [3.05, 1.6] },
  { name: 'CAMANGU (musseques)', pts: [[4.9,1.2],[7.6,1.45],[7.75,2.5],[5.6,2.95],[4.62,2.4],[4.62,1.6]], color: 0xa8834f, label: [6.35, 1.95] },
  { name: 'VIA NOVA', pts: [[7.35,1.5],[10.0,1.35],[10.0,3.1],[8.62,3.2],[7.72,2.55]], color: 0xcfc39a, label: [8.9, 2.3] },
  { name: 'BAIXA · CENTRO HISTÓRICO', pts: [[3.88,1.82],[4.82,2.02],[4.7,2.9],[4.45,3.72],[3.35,3.82],[3.45,3.32],[3.88,2.82],[3.98,2.28]], color: 0xd8cbb2, label: [4.5, 2.88] },
  { name: 'KAZENGU', pts: [[4.82,2.4],[5.75,2.48],[5.85,3.42],[5.25,4.42],[4.6,4.28],[4.62,3.32],[4.72,2.46]], color: 0x8f7350, label: [5.3, 3.35] },
  { name: 'GOLFE NOVO', pts: [[3.35,3.92],[5.5,3.6],[5.65,4.75],[3.65,4.78],[2.62,4.28]], color: 0xc2a05f, label: [4.32, 4.3] },
  { name: 'RENGUELA · INDÚSTRIA', pts: [[5.5,3.55],[7.6,3.15],[8.7,3.6],[8.35,4.35],[6.2,4.68],[5.4,4.4]], color: 0x5f666e, label: [6.95, 4.0] },
  { name: 'KILANDA · CENTRALIDADE', pts: [[8.6,3.68],[10.0,3.52],[10.0,4.88],[8.9,4.98],[8.3,4.38]], color: 0xd9d4c0, label: [9.02, 4.22] },
  { name: 'TALAMORA', pts: [[2.6,5.35],[4.7,5.22],[5.6,6.0],[2.65,6.0],[2.5,5.62]], color: 0xb98d6b, label: [3.8, 5.62] },
  { name: 'BELASOMBRA', pts: [[8.5,5.05],[10.0,5.0],[10.0,6.0],[8.3,6.0],[8.15,5.45]], color: 0x7c6a4a, label: [9.1, 5.52] },
]

// estradas — [pontos, classe]
export const ROADS = [
  { pts: [[2.47,0.78],[2.42,1.1],[3.2,1.34],[3.88,1.8],[4.26,2.4],[4.2,2.95],[3.8,3.5],[3.08,3.9],[2.62,4.24],[2.5,4.72],[2.4,5.3],[2.22,6.0]], cls: 'main' },   // Marginal
  { pts: [[3.3,1.33],[4.4,1.68],[6.2,1.6],[7.9,1.75],[9.5,2.02]], cls: 'main' },                                                                          // eixo Camangu
  { pts: [[4.72,2.5],[5.6,2.8],[6.9,3.22],[8.35,3.75]], cls: 'main' },                                                                                    // eixo Kazengu → Renguela
  { pts: [[4.32,3.85],[5.4,4.3],[6.8,4.5],[8.2,4.4],[9.8,4.55]], cls: 'main' },                                                                            // via-expressa
  { pts: [[2.6,1.05],[3.0,1.28]], cls: 'access' },                                                                                                        // acesso ao Porto
  { pts: [[2.38,5.5],[2.28,5.8],[2.2,6.0]], cls: 'access' },                                                                                              // estrada do Mussolo
  { pts: [[5.35,0.62],[5.3,1.6],[5.28,2.45],[5.15,3.15]], cls: 'access' },                                                                                // eixo N–S Camangu
  { pts: [[8.6,4.42],[8.85,5.1],[9.1,5.6]], cls: 'access' },                                                                                              // ramal Kilanda–Belasombra
  { pts: [[6.05,1.12],[7.35,0.72],[8.5,0.9]], cls: 'trail' },                                                                                             // trilho da Mata
]

// POIs de decisão
export const POIS = [
  { name: 'BNC — a cúpula', at: [4.34, 3.34], color: '#ffd94a', em: 0xffd94a },
  { name: 'Fortaleza de São Matias', at: [2.62, 4.24], color: '#ff5f4a', em: 0xff5f4a },
  { name: 'Rodoviária Kinaxi', at: [4.44, 2.32], color: '#f2f2f2', em: 0xdadada },
  { name: 'Mercado Kinaxi', at: [4.4, 2.6], color: '#ffe9b0', em: 0xffe9b0 },
  { name: 'Portão de Kilanda', at: [8.55, 4.42], color: '#d0ffd0', em: 0xa8e6a0 },
  { name: 'Miradouro da Mata Kalunga', at: [8.6, 0.68], color: '#c0ffb0', em: 0x9fe080 },
]

// relevo autoral (gaussianas em km) — serra NE, colinas SE, altura poente
export const BUMPS = [
  [7.15, 0.12, 95, 0.90], [7.6, 0.45, 122, 1.15], [8.35, 0.28, 235, 1.25], [9.15, 0.25, 258, 1.35], [9.55, 0.85, 165, 1.05],
  [8.1, 1.15, 55, 1.0],
  [8.55, 5.5, 58, 0.85], [9.45, 5.35, 44, 1.0], [8.9, 5.9, 30, 0.8],
  [2.45, 0.32, 34, 0.95], [3.25, 0.18, 24, 0.75],
  [3.7, 5.65, 22, 1.25],
  [4.3, 4.35, 15, 1.15],
  [8.85, 2.25, 12, 1.3],
]

export function coastXAt(my) {
  const c = COAST
  if (my <= c[0][1]) return c[0][0]
  for (let i = 0; i < c.length - 1; i++) {
    const [x0, y0] = c[i], [x1, y1] = c[i + 1]
    if (my <= y1) { const t = (my - y0) / (y1 - y0); return x0 + (x1 - x0) * t }
  }
  return c[c.length - 1][0]
}

export function pointInPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// altura do terreno em metros (coorden. de mapa em km)
export function terrainHeight(mx, my) {
  if (mx < coastXAt(my)) return -3.2
  if (pointInPoly(mx, my, LAGOON)) return -2.4
  let h = 4.5
  for (const [bx, by, bh, br] of BUMPS) {
    const dx = mx - bx, dy = my - by
    h += bh * Math.exp(-(dx * dx + dy * dy) / (2 * br * br))
  }
  return h
}
