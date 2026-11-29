#!/usr/bin/env python3
# CÚANDA — mapa territorial v1.1 (10 × 6 km ≈ 60 km²) — carta de decisão de design.
# Ordem de pintura: papel → MAR → continente (recorte) → regiões clipadas à costa → baía = buraco no continente
# → península/ilha/lagoa → linha de costa → estradas → grelha → labels/POIs → legenda.
from PIL import Image, ImageDraw, ImageFont

W, H = 2480, 1420
MAP = (30, 78, 1970, H - 40)
SX, SY = (MAP[2] - MAP[0]) / 10.0, (MAP[3] - MAP[1]) / 6.0
def P(x, y): return (MAP[0] + x * SX, MAP[1] + y * SY)

def chaikin(pts, iters=2, closed=True):
    out = [tuple(p) for p in pts]
    for _ in range(iters):
        nxt = []
        n = len(out)
        last = n if closed else n - 1
        for i in range(last):
            a, b = out[i], out[(i + 1) % n]
            nxt.append((a[0]*0.75 + b[0]*0.25, a[1]*0.75 + b[1]*0.25))
            nxt.append((a[0]*0.25 + b[0]*0.75, a[1]*0.25 + b[1]*0.75))
        if not closed:
            nxt.insert(0, out[0]); nxt.append(out[-1])
        out = nxt
    return out

def poly(d, pts, fill=None, outline=None, width=2):
    d.polygon([P(x, y) for x, y in pts], fill=fill, outline=outline)

def line(d, pts, fill, width):
    d.line([P(x, y) for x, y in pts], fill=fill, width=width, joint='curve')

def dot(d, x, y, r, fill):
    d.ellipse([P(x, y)[0]-r, P(x, y)[1]-r, P(x, y)[0]+r, P(x, y)[1]+r], fill=fill, outline='#101010', width=2)

def text(d, x, y, s, font, fill, anchor='mm', stroke=2, sfill='#141414'):
    d.text(P(x, y), s, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill)

F = lambda n, s: ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/{n}', s)
f_title, f_sub = F('DejaVuSans-Bold.ttf', 46), F('DejaVuSans.ttf', 17)
f_region, f_small, f_poi = F('DejaVuSans-Bold.ttf', 20), F('DejaVuSans.ttf', 14), F('DejaVuSans-Bold.ttf', 15)
f_water, f_leg_h, f_leg = F('DejaVuSans-Bold.ttf', 24), F('DejaVuSans-Bold.ttf', 16), F('DejaVuSans.ttf', 15)

img = Image.new('RGB', (W, H), '#e8dfc9')
d = ImageDraw.Draw(img, 'RGBA')

# ── moldura e título ─────────────────────────────────────────────────────────
d.rectangle([MAP[0]-10, MAP[1]-8, W-16, MAP[3]+10], outline='#2b2b2b', width=4)
d.text((58, 4), 'CÚANDA', font=f_title, fill='#20160e')
d.text((58, 46), 'ILHA DE CÚANDA · 10 × 6 km ≈ 60 km² · v1.3', font=f_sub, fill='#3c2f22')

SEA, BAY, LAGOON = '#274b63', '#30587a', '#2a4f66'

# ── 0) o MAR cobre tudo primeiro — a terra é quem se desenha por cima ───────
d.rectangle([MAP[0], MAP[1], MAP[2], MAP[3]], fill=SEA)
# baía: mancha interior um pouco mais clara (desenhada antes do continente, fica por baixo das regiões? não —
# depois do continente, como pano de fundo da baía)

# ── 1) continente (terra-base) ───────────────────────────────────────────────
COAST = chaikin([(2.35,0.5),(2.55,0.82),(2.42,1.15),(3.12,1.4),(3.85,1.85),(4.22,2.42),(4.15,2.95),(3.75,3.5),(3.02,3.9),(2.58,4.25),(2.47,4.5),(2.6,4.9),(2.5,5.3),(2.32,5.62)], 2, False)
ARC = chaikin([(2.32,5.62),(3.0,5.62),(4.1,5.66),(5.2,5.68),(6.3,5.62),(7.4,5.5),(8.3,5.26),(8.95,4.95),(9.32,4.3),(9.5,3.4),(9.55,2.4),(9.5,1.55),(9.15,0.9),(8.5,0.6),(7.9,0.52),(7.3,0.62),(6.9,0.85),(6.2,0.97),(5.3,1.0),(4.5,0.98),(3.9,0.78),(3.4,0.5),(2.85,0.36),(2.35,0.5)], 2, False)
ISLAND = chaikin(COAST + ARC[1:], 1, True)
MUSSOLO = chaikin([(2.68,4.3),(2.78,4.56),(2.8,4.86),(2.74,5.1),(2.55,5.32),(2.25,5.46),(1.9,5.48),(1.6,5.44),(1.38,5.26),(1.44,5.04),(1.68,4.95),(2.0,5.0),(2.3,5.03),(2.43,4.74),(2.44,4.52),(2.56,4.42)], 1, True)
CAMANGU_PEN = chaikin([(3.98,0.84),(4.02,0.58),(4.42,0.44),(5.0,0.35),(5.7,0.29),(6.4,0.28),(6.95,0.33),(7.3,0.48),(7.16,0.66),(6.55,0.72),(5.8,0.7),(5.1,0.69),(4.55,0.74),(4.15,0.9)], 1, True)
SOL = [(1.9,1.62),(1.5,2.2),(1.34,2.9),(1.6,3.58),(1.9,3.32),(1.68,2.65),(1.98,2.0)]
FAROL = chaikin([(1.62,4.02),(1.78,3.9),(1.98,4.0),(2.02,4.22),(1.82,4.35),(1.58,4.24)], 1, True)
PESCADOR = chaikin([(7.52,0.33),(7.64,0.2),(8.0,0.2),(8.22,0.35),(8.0,0.48),(7.58,0.45)], 1, True)
LAGOON_POLY = [(2.42,4.52),(2.4,4.82),(2.18,5.0),(1.82,5.02),(1.56,4.78),(1.72,4.48),(2.15,4.5)]
land_mask = Image.new('L', img.size, 0)
md = ImageDraw.Draw(land_mask)
for pl in [ISLAND, MUSSOLO, CAMANGU_PEN, SOL, FAROL, PESCADOR]: md.polygon([P(x, y) for x, y in pl], fill=255)
poly(d, ISLAND, fill='#8a6b45')

# ── 2) regiões (cada uma recortada pela máscara do continente) ───────────────
RG = [
    ([(1.7,0.03),(3.85,0.03),(3.5,0.78),(2.6,1.0),(1.95,0.72),(1.66,0.42)],  '#9aa3a8', 'MIRAMONTE', 2.62, 0.68, '#241a10'),
    ([(2.3,0.82),(3.0,1.02),(3.32,1.38),(2.95,1.68),(2.28,1.28)],             '#7d8a96', 'PORTO', 2.62, 1.14, '#f2f2f2'),
    ([(2.4,1.1),(3.18,1.32),(3.92,1.8),(4.02,2.08),(3.3,1.88),(2.68,1.46),(2.34,1.3)], '#b8bfc6', 'MARGINAL NORTE · TORRES', 3.05, 1.6, '#f5f0e0'),
    ([(3.88,1.82),(4.82,2.02),(4.7,2.9),(4.45,3.72),(3.35,3.82),(3.45,3.32),(3.88,2.82),(3.98,2.28)], '#d8cbb2', 'BAIXA', 4.5, 2.98, '#241a10'),
    ([(3.85,0.78),(3.98,0.52),(4.42,0.42),(5.0,0.33),(5.7,0.275),(6.4,0.27),(6.98,0.32),(7.3,0.48),(7.17,0.65),(6.55,0.72),(5.8,0.7),(5.1,0.69),(4.5,0.73),(3.98,0.96),(3.6,0.83)], '#a8834f', 'CAMANGU NORTE', 4.35, 0.55, '#f5ecd8'),
    ([(4.9,1.2),(7.6,1.45),(7.75,2.5),(5.6,2.95),(4.62,2.4),(4.62,1.6)],      '#a8834f', 'CAMANGU (musseques)', 6.35, 1.95, '#f5ecd8'),
    ([(4.82,2.4),(5.75,2.48),(5.85,3.42),(5.25,4.42),(4.6,4.28),(4.62,3.32),(4.72,2.46)], '#8f7350', 'KAZENGU', 5.3, 3.35, '#f5ecd8'),
    ([(3.35,3.92),(5.5,3.6),(5.65,4.75),(3.65,4.78),(2.62,4.28)],             '#c2a05f', 'GOLFE NOVO', 4.32, 4.3, '#241a10'),
    ([(5.5,3.55),(7.6,3.15),(8.7,3.6),(8.35,4.35),(6.2,4.68),(5.4,4.4)],      '#5f666e', 'RENGUELA · INDÚSTRIA', 6.95, 4.0, '#f2f2f2'),
    ([(7.35,1.5),(10.0,1.35),(10.0,3.1),(8.62,3.2),(7.72,2.55)],              '#cfc39a', 'VIA NOVA', 8.9, 2.3, '#241a10'),
    ([(8.6,3.68),(10.0,3.52),(10.0,4.88),(8.9,4.98),(8.3,4.38)],              '#d9d4c0', 'KILANDA (centralidade)', 9.02, 4.22, '#241a10'),
    ([(2.6,5.35),(4.7,5.22),(5.6,6.0),(2.65,6.0),(2.5,5.62)],                 '#b98d6b', 'TALAMORA', 3.9, 5.38, '#241a10'),
    ([(7.92,5.32),(8.3,5.22),(8.55,5.0),(8.85,4.72),(9.05,4.62),(9.13,4.78),(8.85,5.08),(8.45,5.3),(8.02,5.36)], '#7c6a4a', 'BELASOMBRA', 8.6, 4.92, '#f5ecd8'),
    ([(7.35,0.78),(8.1,0.72),(8.85,0.8),(9.28,1.35),(8.95,1.78),(8.15,1.8),(7.45,1.35)], '#55654a', 'MATA KALUNGA + SERRAS', 8.28, 1.13, '#f5ecd8'),
    ([(5.1,0.43),(5.7,0.31),(6.4,0.28),(6.98,0.33),(7.25,0.47),(7.12,0.63),(6.5,0.7),(5.75,0.68),(5.2,0.58),(4.95,0.5)], '#e8e0c4', 'CENTRALIDADE DO CAMANGU', 6.25, 0.5, '#241a10'),
    ([(6.72,4.92),(7.3,4.7),(7.95,4.72),(8.1,5.1),(7.55,5.44),(6.85,5.3),(6.62,5.12)], '#46573b', 'MATA DO LOMBO', 7.32, 5.06, '#f5ecd8'),
    ([(8.38,1.42),(8.66,1.44),(8.74,1.6),(8.42,2.12),(8.28,2.44),(8.38,2.92),(8.64,3.42),(9.16,3.88),(9.52,3.96),(9.44,4.18),(8.84,3.82),(8.32,3.48),(7.92,2.62),(8.2,2.0),(8.5,1.55)], '#3f5232', 'MATA RIPÁRIA', 8.31, 2.68, '#f5ecd8'),
]
region_layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
rd = ImageDraw.Draw(region_layer)
for pts, color, name, lx, ly, tc in RG:
    rd.polygon([P(x, y) for x, y in pts], fill=color + 'd8')
region_layer.putalpha(Image.composite(region_layer.getchannel('A'), Image.new('L', img.size, 0), land_mask))
img.paste(region_layer, (0, 0), region_layer)

# ── 3) baía (pano de fundo azul sobre o recorte do continente, por baixo das regiões? não —
#          o continente já exclui a baía; basta pintar a baía como OCEANO no recorte e redesenhar marcas)
# (a baía é simplesmente o "buraco" no continente — já está azul do passo 0)

# ── 4) penínsulas e ilhas (desenhadas mais acima; aqui só contornos) ─────────
poly(d, MUSSOLO, fill='#e3d3a3', outline='#241a10')
poly(d, CAMANGU_PEN, fill=None, outline='#241a10')
for pl, col in [(SOL,'#ddca8f'), (FAROL,'#d8c690'), (PESCADOR,'#ddca8f')]:
    poly(d, pl, fill=col, outline='#241a10')
poly(d, LAGOON_POLY, fill=LAGOON)

# ── 5) linha de costa da ilha (arco fechado) ──────────────────────────────────────
line(d, ISLAND, '#141414', 3)

# ── 5b) RIOS (autorais) ─────────────────────────────────────────────────────────
RIVERS = [
    ([(8.62,1.5),(8.32,2.0),(8.12,2.52),(8.3,3.05),(8.78,3.55),(9.49,4.02)], 'Rio Tumbua', 8.32, 1.92),
    ([(2.95,0.82),(3.22,1.15),(3.48,1.48),(3.82,1.8)],                        'Rio Massamá', 3.28, 1.18),
]
for pts, name, lx, ly in RIVERS:
    line(d, pts, '#4a90b8', 3)
    text(d, lx, ly, name, f_small, '#8fc8e8')

# ── 6) estradas principais ────────────────────────────────────────────────────
ROAD, ROAD2, TRAIL = '#a8352c', '#cf6a2f', '#5d3d28'
line(d, [(2.44,0.62),(2.47,0.95),(2.42,1.16),(3.18,1.4),(3.9,1.86),(4.22,2.44),(4.14,2.95),(3.74,3.5),(3.02,3.9),(2.58,4.27),(2.52,4.62),(2.58,5.1),(2.8,5.35),(3.15,5.5),(3.7,5.55),(4.3,5.6)], ROAD, 7)  # Marginal (contorna para sul)
line(d, [(2.6,1.05),(3.0,1.28)], ROAD2, 4)                                                 # acesso Porto
line(d, [(3.3,1.33),(4.4,1.68),(6.2,1.6),(7.9,1.75),(9.5,2.02)], ROAD, 6)                     # eixo Camangu
line(d, [(4.72,2.5),(5.6,2.8),(6.9,3.22),(8.35,3.75)], ROAD, 6)                              # eixo Kazengu→Renguela
line(d, [(4.32,3.85),(5.4,4.3),(6.8,4.5),(8.2,4.4),(9.8,4.55)], ROAD, 6)                       # via-expressa
line(d, [(2.52,4.58),(2.45,4.85),(2.25,5.02),(1.98,5.06),(1.7,5.12)], ROAD2, 4)                       # estrada do Mussolo (espinha do J)
line(d, [(6.05,1.12),(7.35,0.72),(8.5,0.9)], TRAIL, 4)                                          # trilho da Mata
line(d, [(6.9,0.42),(6.15,0.49),(5.45,0.56),(4.75,0.7),(4.35,1.05),(4.6,1.5),(4.9,2.0),(5.1,2.55),(5.15,3.15)], ROAD2, 4)   # eixo da Centralidade
line(d, [(8.6,4.42),(8.85,5.1),(9.1,5.6)], ROAD2, 4)                                            # ramal Kilanda–Belasombra
# ── 6b) PONTES ─────────────────────────────────────────────────────────────────
BRIDGES = [
    ([(2.62,1.12),(2.3,1.4),(2.06,1.58),(1.9,1.72)], 'PTE. ILHA DO SOL', 2.26, 1.3),
    ([(6.98,0.33),(7.3,0.32),(7.6,0.31)], 'PTE. CENTRALIDADE', 7.26, 0.18),
]
for pts, name, lx, ly in BRIDGES:
    line(d, pts, '#1a1a1a', 7)
    line(d, pts, '#dfe8ee', 4)
    text(d, lx, ly, name, f_small, '#eef4f8', stroke=2, sfill='#101418')

# ── 7) grelha de 1 km + números ──────────────────────────────────────────────
for i in range(11):
    x = MAP[0] + i * SX
    d.line([(x, MAP[1]), (x, MAP[3])], fill=(255, 255, 255, 30), width=1)
    if i < 10: d.text((x + 6, MAP[3] - 24), f'{i}', font=f_small, fill=(255,255,255,80))
for j in range(7):
    y = MAP[1] + j * SY
    d.line([(MAP[0], y), (MAP[2], y)], fill=(255, 255, 255, 30), width=1)
    if j < 6: d.text((MAP[0] + 6, y + 4), f'{j}', font=f_small, fill=(255,255,255,80))

# ── 8) labels de regiões ─────────────────────────────────────────────────────
for pts, color, name, lx, ly, tc in RG:
    text(d, lx, ly, name, f_region, tc, stroke=2, sfill='#d8cbb2' if tc == '#241a10' else '#141414')
text(d, 2.92, 2.42, 'baía de Cúanda', f_water, '#bcd8e8')
text(d, 4.5, 3.28, 'centro histórico', f_small, '#241a10', stroke=2, sfill='#d8cbb2')
text(d, 1.05, 2.62, 'ILHA DO SOL', f_poi, '#e9ddba', 'rt')
text(d, 0.55, 1.45, 'mar', f_region, '#9db8c9')
text(d, 2.60, 4.93, 'MUSSOLO', f_poi, '#2a1f10', stroke=2, sfill='#e3d3a3')
text(d, 1.98, 4.82, 'lagoa', f_small, '#a8c4d4')

# ── 9) POIs ──────────────────────────────────────────────────────────────────
dot(d, 4.34, 3.34, 7, '#ffd94a');  text(d, 4.34, 3.5, 'BNC — a cúpula', f_poi, '#fff2b0', anchor='ma', sfill='#3a2a08')
dot(d, 2.6, 4.22, 6, '#ff5f4a');  text(d, 2.6, 4.36, 'Fortaleza de São Matias', f_poi, '#ffd9c9', anchor='ma')
dot(d, 4.44, 2.32, 6, '#f2f2f2');  text(d, 4.52, 2.18, 'Rodoviária Kinaxi', f_poi, '#f2f2f2', anchor='ls')
dot(d, 4.4, 2.6, 5, '#ffe9b0');    text(d, 5.0, 2.44, 'Mercado Kinaxi', f_poi, '#ffe9b0', anchor='mm')
dot(d, 8.55, 4.42, 5, '#d0ffd0'); text(d, 8.48, 4.62, 'Portão de Kilanda', f_poi, '#d0ffd0', anchor='mm')
dot(d, 8.5, 1.35, 5, '#c0ffb0');  text(d, 8.5, 1.62, 'Miradouro da Mata Kalunga', f_poi, '#c0ffb0', anchor='mm')
dot(d, 7.0, 3.9, 5, '#c8c8c8');   text(d, 7.0, 4.18, 'Distrito industrial', f_poi, '#c8c8c8', anchor='mm')
dot(d, 1.40, 5.18, 5, '#ffd0a0'); text(d, 0.98, 5.66, 'Praia do Mussolo', f_poi, '#ffd9a8', anchor='mm')
dot(d, 1.8, 4.12, 6, '#ffb060'); text(d, 1.8, 3.86, 'Farol de Cúanda', f_poi, '#ffd9a0', anchor='mm')

# ── 10) rosa dos ventos + escala ─────────────────────────────────────────────
cx, cy, r = MAP[0] + 74, MAP[1] + 96, 38
d.ellipse([cx - r, cy - r, cx + r, cy + r], outline='#f2e9d8', width=2)
d.polygon([(cx, cy - r + 4), (cx - 8, cy + 7), (cx + 8, cy + 7)], fill='#f2e9d8')
d.text((cx, cy + r + 15), 'N', font=f_poi, fill='#f2e9d8', anchor='mm', stroke_width=2, stroke_fill='#111')
sb_y = MAP[3] - 48
d.line([(MAP[0] + 20, sb_y), (MAP[0] + 20 + 2 * SX, sb_y)], fill='#f2e9d8', width=4)
for i in range(3):
    x = MAP[0] + 20 + i * SX
    d.line([(x, sb_y - 8), (x, sb_y + 8)], fill='#f2e9d8', width=3)
d.text((MAP[0] + 20 + SX, sb_y - 18), '2 km', font=f_small, fill='#f2e9d8', anchor='mm')

# ── 11) legenda lateral ──────────────────────────────────────────────────────
lx0 = 2010
d.text((lx0, 88), 'TERRITÓRIO', font=f_leg_h, fill='#20160e')
legend = [
    (BAY, 'Água (mar · baía · lagoa) ≈ 12 km²'),
    ('#b8bfc6', 'Marginal Norte — torres'),
    ('#d8cbb2', 'Baixa — centro histórico'),
    ('#9aa3a8', 'Miramonte — vivendas brancas'),
    ('#7d8a96', 'Porto — contentores e petróleo'),
    ('#a8834f', 'Camangu — musseques (N e E)'),
    ('#8f7350', 'Kazengu — anel orgânico'),
    ('#c2a05f', 'Golfe Novo — musseque denso'),
    ('#5f666e', 'Renguela — indústria'),
    ('#cfc39a', 'Via Nova — satélite este'),
    ('#d9d4c0', 'Kilanda — centralidade planeada'),
    ('#b98d6b', 'Talamora — litoral afluente'),
    ('#e3d3a3', 'Mussolo — península e praia'),
    ('#7c6a4a', 'Belasombra — colinas'),
    ('#55654a', 'Mata Kalunga + serras (NE)'),
    ('#e8e0c4', 'Centralidade do Camangu — planeada'),
    ('#46573b', 'Mata do Lombo — floresta SE'),
    ('#3f5232', 'Mata Ripária do Tumbua — galeria'),
    ('#ddca8f', 'Ilhas — Sol · Farol · Pescador'),
    ('#dfe8ee', 'Pontes — Ilha do Sol · Centralidade'),
    (RIVER if (RIVER := '#4a90b8') else '', 'Rios — Tumbua (este) · Massamá (norte)'),
]
y = 118
for color, t in legend:
    d.rectangle([lx0, y, lx0 + 26, y + 17], fill=color, outline='#241a10')
    d.text((lx0 + 36, y - 1), t, font=f_leg, fill='#241a10')
    y += 32
d.text((lx0, y + 14), 'EIXOS VIÁRIOS', font=f_leg_h, fill='#20160e')
y += 40
d.line([(lx0, y + 8), (lx0 + 40, y + 8)], fill=ROAD, width=7); d.text((lx0 + 52, y), 'Marginal / eixos principais', font=f_leg, fill='#241a10'); y += 28
d.line([(lx0, y + 8), (lx0 + 40, y + 8)], fill=ROAD2, width=4); d.text((lx0 + 52, y), 'Acessos e ramais', font=f_leg, fill='#241a10'); y += 28
d.line([(lx0, y + 8), (lx0 + 40, y + 8)], fill=TRAIL, width=4); d.text((lx0 + 52, y), 'Trilho da Mata (sem asfalto)', font=f_leg, fill='#241a10'); y += 42
d.text((lx0, y + 10), 'POIs DE DECISÃO', font=f_leg_h, fill='#20160e')
y += 40
for t in ['★ BNC — a cúpula (ícone turístico)', 'Fortaleza de São Matias (poente)', 'Rodoviária Kinaxi (chegada, Fase 0)', 'Mercado Kinaxi (vida / horror)', 'Portão de Kilanda (fim da linha este)', 'Miradouro da Mata Kalunga (vista)']:
    d.text((lx0, y), t, font=f_leg, fill='#241a10'); y += 24
d.text((lx0, H - 182), 'Cúanda é Luanda comprimida:\nmesma baía, mesmos musseques —\nagora uma ILHA aberta: mar em volta,\nmargens abaixo do nível do mar, o J\ndo Mussolo (Fortaleza → ponta livre),\ne a CENTRALIDADE DO CAMANGU na\nponta da nova península, a norte.\n10 × 6 km · v1.3 — rever em ciclo.', font=f_leg, fill='#241a10')

img.save('/home/user/Nsambo/cuanda/docs/cuanda-mapa-v1.png', optimize=True)
print('mapa v1.3 desenhado')
