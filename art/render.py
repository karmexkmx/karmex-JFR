"""Draws the parts seen from the front, as light falls on turned steel, paint and rubber. Run: python3 art/render.py
No photo and no outside picture: every pixel is computed here from the shape of the part."""
import pathlib, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

OUT = pathlib.Path(__file__).parent.parent / "src/img"
SS = 2  # drawn twice as large, then reduced, for clean edges
STEEL, BLUE, RUBBER = np.array([.90, .92, .95]), np.array([.031, .396, .706]), np.array([.035, .037, .042])
# soft lamps: direction, strength, tightness
LAMPS = [((-.55, .62, .56), 1.55, 9), ((.72, .38, .58), .75, 14), ((.1, -.75, .65), .32, 7), ((-.9, -.15, .4), .35, 12), ((-.18, .30, .94), .42, 5)]


def grid(px):
    n = px * SS
    a = (np.arange(n, dtype=np.float32) + .5) / n * 2 - 1
    x, y = np.meshgrid(a, -a)
    return x, y, np.hypot(x, y), np.arctan2(y, x)


def env(nx, ny, tight=1.0):
    """Light seen in a surface whose normal leans by (nx, ny)."""
    k = 1 / np.sqrt(1 + nx * nx + ny * ny)
    nx, ny, nz = nx * k, ny * k, k
    rx, ry, rz = 2 * nz * nx, 2 * nz * ny, 2 * nz * nz - 1
    out = .22 + .17 * ry + .16 * rz
    for (a, b, c), s, t in LAMPS:
        out = out + s * np.exp((rx * a + ry * b + rz * c - 1) * t * tight)
    return out


def lathe(x, y, r, slope, rough=.30, steps=21, grain=.022, seed=1):
    """A surface turned on a lathe: the fine circular grooves spread the light across the radius."""
    c, s = x / np.maximum(r, 1e-4), y / np.maximum(r, 1e-4)
    rng = np.random.default_rng(seed)
    rings = np.interp(r, np.linspace(0, 1, 2600), np.convolve(rng.normal(size=2600), np.ones(3) / 3, "same")).astype(np.float32)
    rough = rough * (1 - .62 * np.clip(np.abs(slope) * 1.6, 0, 1))  # flat faces are brushed, bevels are polished
    total, weight = 0, 0
    for t in np.linspace(-2.2, 2.2, steps):
        w = np.exp(-t * t / 2)
        m = -(slope + t * rough)
        total = total + w * env(m * c, m * s)
        weight += w
    return total / weight * (1 + grain * rings)


def steps_of(r, *bands, soft=.0035):
    """Slope of the profile, band by band, with slightly rounded corners."""
    out = np.zeros_like(r)
    for a, b, v in bands:
        out += v * (1 / (1 + np.exp(-(r - a) / soft)) - 1 / (1 + np.exp(-(r - b) / soft)))
    return out


def edge(r, a, b, px):
    w = 1 / (px * SS)
    return np.clip((r - a) / w + .5, 0, 1) * np.clip((b - r) / w + .5, 0, 1)


def paint(light, colour, gloss=.3):
    l = light[..., None]
    return colour * (.28 + .78 * np.clip(l, 0, 1.3)) + gloss * np.clip(l - .55, 0, 1.5) ** 1.6


def steel(light, k=1.0):
    return STEEL * np.clip(light, 0, 1.6)[..., None] ** 1.12 * k


def save(name, rgb, alpha, px, q=86):
    rgb = np.clip(rgb, 0, 1) ** (1 / 1.12)
    a = np.dstack([rgb * alpha[..., None], alpha]).astype(np.float32)
    n = px
    a = a.reshape(n, SS, n, SS, 4).mean((1, 3))
    a[..., :3] = a[..., :3] / np.maximum(a[..., 3:], 1e-4)
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), "RGBA").save(OUT / f"{name}.webp", quality=q, method=6, alpha_quality=92)
    print(name, px, (OUT / f"{name}.webp").stat().st_size // 1024, "KB")


def engraved(px, text, radius, size, start):
    """Text that follows the ring, as a mask."""
    n = px * SS
    m = Image.new("L", (n, n))
    f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(size * n / 2))
    for i, ch in enumerate(text):
        t = Image.new("L", (n // 8, n // 8))
        ImageDraw.Draw(t).text((n // 16, n // 16), ch, fill=255, font=f, anchor="mm")
        a = start + i * size * .86 / radius
        t = t.rotate(-np.degrees(a), resample=Image.BICUBIC)
        cx, cy = n / 2 + radius * n / 2 * np.sin(a), n / 2 - radius * n / 2 * np.cos(a)
        m.paste(255, (int(cx - n / 16), int(cy - n / 16)), t)
    return np.asarray(m, dtype=np.float32) / 255


def bearing(px=1200):
    x, y, r, th = grid(px)
    s = steps_of(r, (.972, 1.01, -1.15), (.858, .880, 1.0), (.905, .909, -.7), (.909, .913, .7), (.597, .615, -1.0), (.42, .447, 1.15))
    l = lathe(x, y, r, s)
    shade = 1 - .35 * np.exp(-((r - .86) / .012) ** 2) - .3 * np.exp(-((r - .613) / .010) ** 2)
    rgb = steel(l * shade)
    mark = engraved(px, "6204", .945, .052, -.10)
    save("mark", np.zeros((*r.shape, 3), np.float32) + .06, mark * .7, px, 60)
    save("bearing", rgb, edge(r, .4255, .613, px) + edge(r, .86, .999, px), px)
    # what lies behind the balls: the grooves of the two rings, in the dark
    d = np.clip(np.abs(r - .7365) / .1235, 0, 1)
    l = lathe(x, y, r, np.sign(r - .7365) * d * 1.6, rough=.2, steps=9, seed=3)
    save("groove", steel(l * (.10 + .30 * d ** 3)), edge(r, .600, .872, px), px, 70)


def cage(px=900, n=8):
    x, y, r, th = grid(px)
    step = np.pi * 2 / n
    a = (th + step / 2) % step - step / 2  # angle from the nearest ball
    rc, bx, by = .7365, r * np.sin(a), r - .7365
    half = .046 + .020 * np.exp(-(np.abs(bx) / .13) ** 4)
    over = np.abs(bx) < .178
    hump = np.clip(bx / .182, -1, 1)
    lx = np.where(over, hump / np.sqrt(np.maximum(1 - hump ** 2, .06)), 0) * .9
    ly = by / half * .35
    c, s = np.cos(np.pi / 2 - th + a), np.sin(np.pi / 2 - th + a)  # turn the local lean to the page
    nx, ny = lx * c + ly * s, -lx * s + ly * c
    l = env(nx, ny, .8) * .62
    w = 1 / (px * SS) * 1.5
    alpha = np.clip((half - np.abs(by)) / w + .5, 0, 1)
    rim = np.exp(-((half - np.abs(by)) / .007) ** 2)
    l = l * (1 - .45 * rim) * np.where(np.abs(np.abs(bx) - .180) < .006, .45, 1)
    rgb = np.array([.80, .84, .90]) * np.clip(l, 0, 1.4)[..., None]
    b = (th + step) % step - step / 2  # rivets, half way between two balls
    qx, qy = r * np.sin(b), r * np.cos(b) - rc
    q = np.hypot(qx, qy) / .026
    cap = np.clip(1 - q, 0, 1) > 0
    ql = env(qx / .026 * 1.1, qy / .026 * 1.1, 1) * .95
    rgb = np.where(cap[..., None], STEEL * np.clip(ql, 0, 1.3)[..., None], rgb * (1 - .5 * np.exp(-((q - 1.05) / .16) ** 2))[..., None])
    save("cage", rgb, alpha * edge(r, .6, .88, px), px, 80)


def ball(px=300):
    x, y, r, th = grid(px)
    z = np.sqrt(np.maximum(1 - r * r, 1e-3))
    l = env(x / z, y / z, 1.7)
    l = l * (1 - .55 * r ** 6) + .9 * np.exp(-(((x + .36) ** 2 + (y - .42) ** 2) / .012))
    save("ball", STEEL * np.clip(l, 0, 1.5)[..., None], edge(r, -1, .995, px), px, 84)


def seal(px=1100):
    x, y, r, th = grid(px)
    bead = np.clip((r - .935) / .065, 0, 1)
    s = steps_of(r, (.775, .800, 1.5), (.700, .775, .55), (.577, .645, .75), (.870, .876, -.8), (.876, .882, .8)) + np.where(r > .935, .9 - 2.1 * bead, 0)
    l = lathe(x, y, r, s, rough=.24, grain=.008, seed=5) * 1.12
    deep = np.interp(r, [.577, .60, .64, .70, .775, .80, 1], [.75, .55, .30, .42, .70, 1, 1]).astype(np.float32)
    rgb = paint(l, BLUE * 1.02, .34) * deep[..., None]
    lip = edge(r, .577, .645, px)[..., None]
    rgb = rgb * (1 - lip) + (paint(l, RUBBER * 2.2, .30) * np.interp(r, [.577, .592, .62, .645], [1.5, 1.0, .8, .4]).astype(np.float32)[..., None]) * lip
    # the garter spring: a fine coil all the way round
    q = (r - .672) / .029
    coil = .5 + .5 * np.cos(th * 190 + q * 1.3)
    c, sn = np.cos(th), np.sin(th)
    sl = env(q / np.sqrt(np.maximum(1 - q * q, .08)) * c * .8, q / np.sqrt(np.maximum(1 - q * q, .08)) * sn * .8, 1)
    on = edge(r, .643, .701, px)[..., None]
    rgb = rgb * (1 - on) + STEEL * (np.clip(sl, 0, 1.5) * (.30 + .85 * coil ** 1.6))[..., None] * on
    save("seal", rgb, edge(r, .577, .999, px), px)


def holes(px, n, rad, size, alpha_r, hub=None):
    """Openings drawn apart, so they can turn while the light on the steel stays where it is."""
    x, y, r, th = grid(px)
    step = np.pi * 2 / n
    a = (th + step / 2) % step - step / 2
    bx, by = r * np.sin(a), r * np.cos(a) - rad
    q = np.hypot(bx, by) / size
    w = 1 / (px * SS) / size
    alpha = np.clip((1.10 - q) / w + .5, 0, 1)
    ring = np.exp(-((q - 1.03) / .05) ** 2)
    lit = .5 + .5 * np.cos(np.arctan2(bx, by) + .9)
    rgb = np.zeros((*r.shape, 3), np.float32) + np.array([.018, .020, .024]) + (ring * (.25 + .75 * lit))[..., None] * .85
    return x, y, r, th, rgb, alpha


def pulley(px=700):
    x, y, r, th = grid(px)
    s = steps_of(r, (.965, 1.01, -1.2), (.915, .935, 1.3), (.36, .40, -1.2), (.17, .19, 1.2)) + np.where((r > .40) & (r < .915), .16, 0)
    l = lathe(x, y, r, s, seed=7)
    k = np.interp(r, [0, .19, .36, .40, .44, .88, .915, .935, 1], [1, 1, 1, .62, .78, .78, .42, 1, 1]).astype(np.float32)
    save("pulley", steel(l, 1) * k[..., None], edge(r, -1, .999, px), px)
    x, y, r, th, rgb, alpha = holes(px, 5, .66, .165, 1)
    six = np.max([np.abs(x * np.cos(t) + y * np.sin(t)) for t in np.arange(3) * np.pi / 3], axis=0) / .115
    hexa = six < 1
    rgb[hexa] = np.array([.02, .022, .026])
    rim = (six >= 1) & (six < 1.12)
    rgb[rim] = .62
    save("pulley-turn", rgb, np.maximum(alpha, (six < 1.12).astype(np.float32)), px, 82)


def filt(px=1100):
    x, y, r, th = grid(px)
    bead = np.clip((r - .925) / .075, 0, 1)
    gq = np.clip((r - .667) / .096, 0, 1)
    s = steps_of(r, (.905, .925, 1.6), (.765, .80, -.5), (.195, .225, -1.2)) + np.where(r > .925, 1.0 - 2.3 * bead, 0) + np.where((r > .667) & (r < .763), (.5 - gq) * -2.6, 0)
    l = lathe(x, y, r, s, seed=9)
    rgb = steel(l, .96) * np.interp(r, [0, .19, .225, .63, .667, .763, .80, .88, .925, 1], [1, 1, .9, 1, .35, .35, .8, .95, .25, 1]).astype(np.float32)[..., None]
    can = edge(r, .925, 1.01, px)[..., None]
    rgb = rgb * (1 - can) + paint(lathe(x, y, r, s, rough=.10, grain=0, seed=9), BLUE, .42) * can
    gas = edge(r, .667, .763, px)[..., None]
    rgb = rgb * (1 - gas) + paint(l, RUBBER * 1.5, .20) * gas
    t = np.clip(r / .195, 0, 1)
    thread = .5 + .5 * np.cos(r * 2 * np.pi / .0235 + th)
    core = edge(r, -1, .195, px)[..., None]
    rgb = rgb * (1 - core) + (STEEL * (.05 + .55 * thread * t ** 5)[..., None]) * core
    save("filter", rgb, edge(r, -1, .999, px), px)
    *_, rgb, alpha = holes(px // 2, 8, .445, .068, 1)
    save("filter-turn", rgb, alpha, px // 2, 82)


if __name__ == "__main__":
    for f in [bearing, cage, ball, seal, pulley, filt]:
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]:
            f()
