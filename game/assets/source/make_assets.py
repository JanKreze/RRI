"""
make_assets.py — generira pixel-art asete igre (brez zunanjih virov).

Zagon (iz mape game/):   py assets/source/make_assets.py
Potrebuje:               py -m pip install pillow   (Windows)  /  pip install pillow

Vsak sprite je narisan na majhno mrežo (npr. 16x16), obrobljen in povečan 2x
brez glajenja (nearest), zato igra sliko riše 1:1 in je ostra (pixel art).
Barve sovražnikov so enake kot v KINDS v js/config.js (barva stopnje).
Naključje je fiksno (seed), zato skripta vedno da iste slike.
"""

import os
import random
from PIL import Image, ImageDraw, ImageOps

OUT = os.path.join(os.path.dirname(__file__), "..")  # assets/
OUTLINE = (8, 10, 14, 255)
SCALE = 2


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c)


def outline(img):
    """1 px obroba okoli neprosojnih pikslov (4 sosedje)."""
    w, h = img.size
    src = img.load()
    out = img.copy()
    dst = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and src[nx, ny][3] > 0:
                        dst[x, y] = OUTLINE
                        break
    return out


def up(img, s=SCALE):
    return img.resize((img.width * s, img.height * s), Image.NEAREST)


def pixels(d, pts, col):
    for p in pts:
        d.point(p, fill=col)


EYES = [(248, 248, 190), (255, 154, 60), (255, 45, 45)]  # stopnja 1, 2, 3


def finish(img, back):
    """Sprite "gleda gor": isti lik prezrcaljen navpično (roke naprej gor, glava od zadaj)."""
    if back:
        img = ImageOps.flip(img)
    return up(outline(img))


# --- Sovražniki (pogled od zgoraj, obrnjeni navzdol, simetrični) -------------

def walker(color, tier, back=False):
    c = rgb(color)
    dark, light = shade(c, 0.55), shade(c, 1.25)
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((2, 7, 13, 13), fill=dark)                  # ramena / telo
    d.rectangle((2, 8, 3, 14), fill=c)                    # roki naprej
    d.rectangle((12, 8, 13, 14), fill=c)
    d.rectangle((2, 13, 3, 14), fill=light)               # dlani
    d.rectangle((12, 13, 13, 14), fill=light)
    d.ellipse((4, 2, 11, 9), fill=dark if back else c)    # glava (od zadaj: samo lasje)
    if not back:
        d.rectangle((5, 2, 10, 3), fill=dark)             # lasje
        pixels(d, [(5, 4), (6, 3)], light)                # odsev
        pixels(d, [(6, 6), (9, 6)], EYES[tier - 1])       # oči
        pixels(d, [(7, 8), (8, 8)], dark)                 # usta
    d.rectangle((6, 10, 9, 11), fill=shade(c, 0.4))       # raztrgana majica
    if tier >= 2:
        pixels(d, [(4, 10), (11, 11), (5, 12)], shade(c, 0.4))
    if tier >= 3:
        pixels(d, [(2, 7), (13, 7), (2, 6), (13, 6)], light)  # bodice na ramenih
    return finish(img, back)


def runner(color, tier, back=False):
    c = rgb(color)
    dark, light = shade(c, 0.55), shade(c, 1.3)
    img = Image.new("RGBA", (12, 12), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((3, 5, 8, 9), fill=dark)                    # ozko telo
    d.rectangle((2, 6, 2, 10), fill=c)                    # tanke roke naprej
    d.rectangle((9, 6, 9, 10), fill=c)
    pixels(d, [(2, 10), (9, 10)], light)
    d.ellipse((3, 1, 8, 6), fill=dark if back else c)     # glava
    if not back:
        pixels(d, [(4, 2)], light)
        pixels(d, [(4, 4), (7, 4)], EYES[tier - 1])
        pixels(d, [(5, 6), (6, 6)], dark)
    if tier >= 2:
        pixels(d, [(5, 8), (6, 8)], light)                # trak čez prsi
    if tier >= 3:
        pixels(d, [(5, 0), (6, 0)], light)                # greben
    return finish(img, back)


def tank(color, tier, back=False):
    c = rgb(color)
    dark, light = shade(c, 0.5), shade(c, 1.3)
    plate = shade(c, 0.8)
    img = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((3, 8, 20, 20), radius=3, fill=dark)   # široka ramena
    d.rectangle((1, 10, 4, 21), fill=c)                        # debele roke
    d.rectangle((19, 10, 22, 21), fill=c)
    d.rectangle((1, 19, 4, 22), fill=light)                    # pesti
    d.rectangle((19, 19, 22, 22), fill=light)
    d.rectangle((5, 9, 9, 14), fill=plate)                     # oklepne plošče
    d.rectangle((14, 9, 18, 14), fill=plate)
    d.line((5, 9, 9, 9), fill=light)
    d.line((14, 9, 18, 9), fill=light)
    d.rectangle((10, 12, 13, 19), fill=shade(c, 0.35))         # pas / trak
    d.ellipse((8, 2, 15, 9), fill=dark if back else c)         # majhna glava
    d.rectangle((8, 2, 15, 4), fill=dark)                      # čelada
    if not back:
        pixels(d, [(10, 6), (13, 6)], EYES[tier - 1])
        pixels(d, [(11, 8), (12, 8)], dark)
    if tier >= 2:
        pixels(d, [(6, 11), (7, 12), (16, 12), (17, 11)], light)   # zakovice
    if tier >= 3:
        for x in (4, 7, 16, 19):                                   # bodice na ramenih
            pixels(d, [(x, 7), (x, 6)], light)
    return finish(img, back)


# --- Igralec (preživeli v zeleni jakni, pogled od zgoraj, obrnjen navzdol) ---

def player():
    c = rgb("#16a34a")                                    # PLAYER_COLOR iz config.js
    dark, light = shade(c, 0.55), shade(c, 1.3)
    skin = (240, 196, 150, 255)
    img = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((2, 7, 13, 14), fill=dark)                  # ramena / jakna
    d.rectangle((2, 8, 3, 13), fill=c)                    # roki naprej
    d.rectangle((12, 8, 13, 13), fill=c)
    d.rectangle((2, 13, 3, 14), fill=skin)                # dlani
    d.rectangle((12, 13, 13, 14), fill=skin)
    d.rectangle((7, 9, 8, 13), fill=shade(c, 0.4))        # zadrga jakne
    pixels(d, [(4, 9), (11, 9)], light)                   # odsev na ramenih
    d.ellipse((4, 2, 11, 9), fill=skin)                   # glava
    d.rectangle((4, 1, 11, 4), fill=(70, 50, 38, 255))    # lasje
    pixels(d, [(4, 5), (11, 5)], (70, 50, 38, 255))
    pixels(d, [(6, 6), (9, 6)], (20, 24, 32, 255))        # oči
    pixels(d, [(7, 8), (8, 8)], (190, 120, 100, 255))     # usta
    return up(outline(img))


# --- Zid (ploščica 16x16, ponavlja se s createPattern) ------------------------

def wall_tile(rng):
    base = (84, 91, 104)
    mortar = (52, 58, 68)
    img = Image.new("RGBA", (16, 16), base + (255,))
    px = img.load()
    for y in range(16):
        for x in range(16):
            n = rng.randint(-7, 7)
            px[x, y] = tuple(max(0, min(255, v + n)) for v in base) + (255,)
    d = ImageDraw.Draw(img)
    # betonski bloki 16x8, drugi red zamaknjen
    for row in range(2):
        y0 = row * 8
        d.line((0, y0, 15, y0), fill=mortar)
        x_joint = 0 if row == 0 else 8
        d.line((x_joint, y0, x_joint, y0 + 7), fill=mortar)
        # svetel zgornji rob, temen spodnji rob bloka
        for x in range(16):
            if (x - x_joint) % 16 != 0:
                px[x, y0 + 1] = tuple(min(255, v + 18) for v in px[x, y0 + 1][:3]) + (255,)
                px[x, y0 + 7] = tuple(max(0, v - 14) for v in px[x, y0 + 7][:3]) + (255,)
    for _ in range(6):                                          # madeži
        px[rng.randrange(16), rng.randrange(16)] = (60, 66, 76, 255)
    return up(img)


# --- Ozadje: mesto ponoči (320x155 -> 1280x620 z 2x povečavo -> 640x310 mreža) --

def background(rng):
    W, H = 640, 310                                    # mreža; igra jo vidi 2x (1280x620)
    img = Image.new("RGB", (W, H))
    px = img.load()
    asphalt = (21, 24, 30)
    side = (28, 33, 41)
    curb = (40, 46, 56)
    road_l, road_r = 215, 425                          # cesta = x 430..850 v igri

    for y in range(H):
        for x in range(W):
            n = rng.randint(-2, 2)
            if road_l <= x < road_r:
                base = asphalt
            elif road_l - 15 <= x < road_l or road_r <= x < road_r + 15:
                base = curb                            # robnik pod zidovi
            else:
                base = side
                # tlakovane plošče 16x16 z rego
                if x % 16 == 0 or y % 16 == 0:
                    base = shade(side, 0.72)
            px[x, y] = tuple(max(0, min(255, v + n)) for v in base)

    d = ImageDraw.Draw(img)
    # cestne črte: rob (polna) in sredinska črtkana (medlo rumena)
    d.line((road_l + 3, 0, road_l + 3, H), fill=(58, 63, 72))
    d.line((road_r - 4, 0, road_r - 4, H), fill=(58, 63, 72))
    for y in range(0, H, 24):
        d.rectangle((319, y, 320, y + 11), fill=(78, 72, 46))

    # jaški, mlake, razpoke, drobir
    for cx, cy in ((285, 70), (355, 245)):
        d.ellipse((cx - 8, cy - 8, cx + 8, cy + 8), fill=(30, 34, 41), outline=(12, 14, 18))
        d.line((cx - 6, cy, cx + 6, cy), fill=(14, 16, 20))
        d.line((cx, cy - 6, cx, cy + 6), fill=(14, 16, 20))
    for cx, cy, rx, ry in ((250, 190, 11, 4), (385, 110, 9, 3), (90, 170, 12, 4), (520, 60, 10, 3)):
        d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(24, 34, 48))
        d.line((cx - rx + 3, cy - 1, cx - 1, cy - 1), fill=(46, 62, 84))
    for _ in range(34):                                # razpoke (naključen sprehod)
        x, y = rng.randrange(W), rng.randrange(H)
        for _ in range(rng.randint(6, 16)):
            d.point((x, y), fill=(11, 13, 17))
            x += rng.choice((-1, 0, 1)); y += rng.choice((-1, 1))
    for _ in range(140):                               # drobir
        x, y = rng.randrange(W), rng.randrange(H)
        v = rng.randint(44, 66)
        d.point((x, y), fill=(v, v, v + 4))

    # ulične svetilke: topli sij s tresenjem (dither), da ostane pixel art
    bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
    for lx, ly, r in ((60, 60, 62), (165, 235, 58), (490, 70, 60), (585, 240, 62)):
        for y in range(max(0, ly - r), min(H, ly + r)):
            for x in range(max(0, lx - r), min(W, lx + r)):
                dist = ((x - lx) ** 2 + (y - ly) ** 2) ** 0.5
                if dist >= r:
                    continue
                k = (1 - dist / r) ** 2 * 26           # največ +26 svetlosti
                k = int(k + bayer[y % 4][x % 4] / 16)
                r0, g0, b0 = px[x, y]
                px[x, y] = (min(255, r0 + k), min(255, g0 + int(k * 0.8)), min(255, b0 + int(k * 0.4)))
        d.rectangle((lx - 1, ly - 1, lx + 1, ly + 1), fill=(255, 214, 130))
        d.point((lx, ly), fill=(255, 245, 210))
    return up(img)


def main():
    rng = random.Random(1234)
    os.makedirs(os.path.join(OUT, "enemies"), exist_ok=True)

    # Barve stopenj: enake kot v KINDS (js/config.js)
    colors = {
        "walker": ["#a3e635", "#facc15", "#f97316"],
        "runner": ["#c084fc", "#6366f1", "#1d4ed8"],
        "tank": ["#fb7185", "#e11d48", "#9f1239"],
    }
    makers = {"walker": walker, "runner": runner, "tank": tank}
    for kind, cols in colors.items():
        for tier, col in enumerate(cols, start=1):
            makers[kind](col, tier).save(os.path.join(OUT, "enemies", f"{kind}_{tier}.png"))
            makers[kind](col, tier, back=True).save(os.path.join(OUT, "enemies", f"{kind}_{tier}_up.png"))

    player().save(os.path.join(OUT, "player.png"))
    wall_tile(rng).save(os.path.join(OUT, "wall.png"))
    background(rng).save(os.path.join(OUT, "background.png"))
    print("asseti zapisani v", os.path.abspath(OUT))


if __name__ == "__main__":
    main()
