#!/usr/bin/env python3
"""Builds the KARMEX site: content/*.json + src/* -> docs/ (GitHub Pages) and preview.html.
Run: python3 build.py"""
import json, math, pathlib, subprocess
from html import escape as e

ROOT = pathlib.Path(__file__).parent
LANGS = ["fr", "ar", "en", "de"]
SHORT = {"fr": "FR", "ar": "ع", "en": "EN", "de": "DE"}
T = {l: json.loads((ROOT / f"content/{l}.json").read_text("utf-8")) for l in LANGS}
CSS = (ROOT / "src/style.css").read_text("utf-8")
JS = (ROOT / "src/app.js").read_text("utf-8")
LOGO_FILE = (ROOT / "src/logo.svg").read_text("utf-8")
# The artwork is stored once per page, then reused in the header and footer.
SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="kmx" viewBox="0 0 2800 1252">' + LOGO_FILE.split(">", 1)[1].replace("</svg>", "") + "</symbol></svg>"
LOGO = '<svg viewBox="0 0 2800 1252" role="img" aria-label="KMX, Engineered for Performance"><use href="#kmx"/></svg>'
REFS = {"seal": ["35", "52", "7"], "bearing": ["62", "04", "2RS"], "belt": ["6", "PK", "1200"]}
BASE = "https://karmexkmx.github.io/karmex-group/"  # change here when a domain is bought
# (family in the request form, brands), same order as "brands.g" in content/*.json
BRANDS = [("seal", ["Corteco", "Elring", "Victor Reinz"]), ("bearing", ["SKF", "SNR", "NTN", "Fersa"]),
          ("belt", ["ContiTech", "Gates", "Hutchinson"]), ("filter", ["MANN-FILTER", "UFI"]), ("other", ["Valeo", "AS-PL", "Meyle"])]
ARROW = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 3l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
FAMILIES = ["seal", "bearing", "belt", "filter"]


def icon(k):
    """Flat product drawings: steel, graphite and one blue part each."""
    S, M, G, B, W = "#C9CCD1", "#8A8F98", "#1E2024", "#0865B4", "#F4F3F1"
    el = lambda x, r, f, x2="": f'<ellipse cx="{x:.1f}" cy="90" rx="{r * .74:.1f}" ry="{r}" fill="{f}" {x2}/>'
    def body(x1, x2, r, f):  # cylinder seen from the side, front face on the left
        return f'<path d="M{x1} {90 - r}H{x2}A{r * .74:.1f} {r} 0 0 1 {x2} {90 + r}H{x1}Z" fill="{f}"/>'
    if k == "seal":
        g = body(104, 138, 74, M) + el(104, 74, S) + el(104, 66, B) + el(104, 53, G)
        g += el(104, 48, "none", f'stroke="{W}" stroke-width="4" stroke-dasharray="4 3"') + el(104, 43, B) + el(104, 36, G)
        g += f'<g transform="translate(106 90) scale(.74 1)"><circle r="34" fill="{S}"/><g class="spin"><circle r="9" fill="{M}"/><path d="M-6 -34h12v11h-12zM-6 34h12v-5h-12z" fill="{G}"/></g></g>'
    elif k == "bearing":
        g = body(98, 146, 74, M) + el(98, 74, S) + el(98, 61, G)
        balls = "".join(f'<circle cx="{50 * math.cos(i * math.tau / 9):.1f}" cy="{50 * math.sin(i * math.tau / 9):.1f}" r="11" fill="{W}"/>' for i in range(9))
        g += f'<g transform="translate(98 90) scale(.74 1)"><g class="spin slow">{balls}</g></g>'
        g += el(98, 50, "none", f'stroke="{B}" stroke-width="5"') + el(98, 40, S) + el(98, 28, M) + el(106, 26, W)
    elif k == "belt":
        def loop(r1, r2, f):
            x1, x2, y = 78, 180, 90
            a = math.acos((r1 - r2) / (x2 - x1))
            p = lambda x, r, s: f"{x + r * math.cos(a):.1f} {y + s * r * math.sin(a):.1f}"
            return f'<path d="M{p(x1, r1, -1)}L{p(x2, r2, -1)}A{r2} {r2} 0 0 1 {p(x2, r2, 1)}L{p(x1, r1, 1)}A{r1} {r1} 0 1 1 {p(x1, r1, -1)}Z" {f}/>'
        c = lambda x, r, f: f'<circle cx="{x}" cy="90" r="{r}" fill="{f}"/>'
        g = loop(66, 46, f'fill="{G}"') + loop(61, 41, f'class="run" pathLength="100" fill="none" stroke="{B}" stroke-width="5" stroke-dasharray="7 3"') + loop(54, 34, f'fill="{W}"')
        g += c(78, 53, S) + c(78, 40, M) + c(78, 16, G) + c(78, 7, W) + c(180, 33, S) + c(180, 23, M) + c(180, 9, G)
        holes = lambda n, r, q: "".join(f'<circle cx="{r * math.cos(i * math.tau / n):.1f}" cy="{r * math.sin(i * math.tau / n):.1f}" r="{q}" fill="{W}"/>' for i in range(n))
        g += f'<g transform="translate(78 90)"><g class="spin">{holes(5, 28, 6)}</g></g><g transform="translate(180 90)"><g class="spin fast">{holes(3, 16, 4)}</g></g>'
    else:  # spin-on oil filter, thread side up
        g = f'<path d="M62 44V138C62 158 88 168 120 168S178 158 178 138V44Z" fill="{B}"/>'
        g += "".join(f'<path d="M{x} {y}V{y + 24}" stroke="{G}" stroke-width="5"/>' for x, y in [(73, 124), (88, 131), (104, 135), (120, 136), (136, 135), (152, 131), (167, 124)])
        g += f'<path d="M62 72C62 86 88 92 120 92S178 86 178 72V92C178 106 152 112 120 112S62 106 62 92Z" fill="{W}"/>'
        g += f'<ellipse cx="120" cy="42" rx="62" ry="26" fill="{G}"/><ellipse cx="120" cy="39" rx="60" ry="24" fill="{S}"/><ellipse cx="120" cy="39" rx="50" ry="19" fill="none" stroke="{G}" stroke-width="7"/>'
        g += "".join(f'<ellipse cx="{120 + 32 * math.cos(i * math.tau / 8):.1f}" cy="{39 + 11 * math.sin(i * math.tau / 8):.1f}" rx="4.5" ry="2.3" fill="{G}"/>' for i in range(8))
        g += f'<ellipse cx="120" cy="39" rx="17" ry="6.5" fill="{G}"/><ellipse cx="120" cy="40" rx="12" ry="4" fill="{M}"/>'
        flow = lambda x, y1, y2, f: f'<path class="flow" d="M{x} {y1}V{y2}" stroke="{f}" stroke-width="6" stroke-dasharray="8 6"/>'
        g = f'<g transform="translate(17 32) scale(.86)">{g}</g>' + flow(93, 8, 60, G) + flow(148, 8, 60, G) + flow(120, 64, 18, B) + f'<path d="M110 19h20L120 5z" fill="{B}"/>'
    return f'<svg viewBox="0 0 240 180" aria-hidden="true">{g}</svg>'


def view(l, preview=False):
    t = T[l]
    href = (lambda k: f"#{k}") if preview else (lambda k: ("./" if l == "fr" else "../") + T[k]["path"])
    aid = (lambda s: f"{s}-{l}") if preview else (lambda s: s)
    langs = "".join(f'<a href="{href(k)}" lang="{k}" hreflang="{k}" title="{T[k]["name"]}" aria-label="{T[k]["name"]}"{" aria-current=true" if k == l else ""}>{SHORT[k]}</a>' for k in LANGS)
    nav = "".join(f'<a href="#{aid(k)}">{e(v)}</a>' for k, v in t["nav"].items())
    rows = ""
    for k in FAMILIES:
        p = t["products"][k]
        if k in REFS:
            right = '<div class="ref">' + "".join(f'<div><b>{a}</b><span dir="auto">{e(s)}</span></div>' for a, s in zip(REFS[k], p["s"])) + "</div>"
        else:
            right = '<ul class="kinds">' + "".join(f"<li>{e(x)}</li>" for x in t["filterlist"]) + "</ul>"
        rows += f'<article class="row">{icon(k)}<div><h3>{e(p["n"])}</h3><p>{e(p["t"])}</p><a href="#{aid("quote")}" data-ask="{k}" aria-label="{e(t["ask"])}: {e(p["n"])}">{e(t["ask"])}</a></div>{right}</article>'
    f, dr = t["f"], t["draw"]
    dim = lambda k, v: f'<label>{e(dr[k])}<input id="{aid("dim-" + ("outer" if k == "D" else k))}" data-f="{k}" type="number" inputmode="decimal" min="1" step="any" value="{v}"></label>'
    fld = lambda k, cls, x="": f'<label class="{cls}">{e(f[k])}<input id="{aid("f-" + k)}" data-f="{k}" data-l="{e(f[k])}" {x}></label>'
    opts = "".join(f'<option value="{k}">{e(t["products"][k]["n"])}</option>' for k in FAMILIES) + f'<option value="other">{e(t["brands"]["other"])}</option>'
    brands = "".join(f'<div><dt>{e(g)}</dt><dd>' + "".join(f'<button type="button" dir="ltr" data-brand="{k}">{b}</button>' for b in bs) + "</dd></div>" for g, (k, bs) in zip(t["brands"]["g"], BRANDS))
    cards = "".join(f'<div class="card" data-card="{k}"{"" if k == "seal" else " hidden"}>' + ('<div class="ref">' + "".join(f'<div><b>{a}</b><span dir="auto">{e(s)}</span></div>' for a, s in zip(REFS[k], t["products"][k]["s"])) + "</div>" if k in REFS else f'<p class="kindline">{e(", ".join(t["filterlist"]) if l != "ar" else "، ".join(t["filterlist"]))}</p>') + "</div>" for k in FAMILIES)
    abouts = "".join(f'<div class="about" data-about="{k}"><h2>{e(t["products"][k]["n"])}</h2><p>{e(t["products"][k]["t"])}</p><a class="btn" href="#{aid("quote")}" data-ask="{k}">{e(t["ask"])}</a></div>' for k in FAMILIES)
    tabs = "".join(f'<button type="button" data-go="{k}" aria-pressed="{"true" if k == "seal" else "false"}">{e(t["products"][k]["n"])}</button>' for k in FAMILIES)
    data = json.dumps({**t["msg"], "qty": f["qty"]}, ensure_ascii=False).replace("<", "\\u003c")
    return f'''<div class="site" lang="{l}" dir="{t["dir"]}"{" hidden" if preview and l != "fr" else ""}>
<a class="skip" href="#{aid("main")}">{e(t["skip"])}</a>
<header class="top dark"><div class="in">
<a class="logo" href="{href(l)}" aria-label="KARMEX">{LOGO}</a>
<nav>{nav}</nav>
<div class="lang" role="group" aria-label="{e(t["langs"])}">{langs}</div>
</div></header>
<main id="{aid("main")}">
<div class="tour"><section class="hall dark" data-parts='{e(json.dumps(t["hall"]["parts"], ensure_ascii=False))}' data-names='{e(json.dumps({k: t["products"][k]["n"] for k in FAMILIES}, ensure_ascii=False))}'>
<div class="still-part">{icon("seal")}</div><canvas aria-hidden="true"></canvas><div class="marks" aria-hidden="true"><svg></svg></div>
<div class="in"><div class="say"><h1>{e(t["h1"])}</h1>
<div class="acts"><a class="btn" href="#{aid("quote")}">{e(t["cta1"])}</a><a class="btn alt" href="#{aid("products")}">{e(t["cta2"])}</a></div></div>{abouts}
<div class="desk"><p class="hint">{e(t["hall"]["scroll"])}</p>{cards}
<div class="tools"><button class="round prevp" type="button" aria-label="{e(t["hall"]["prev"])}" title="{e(t["hall"]["prev"])}">{ARROW}</button><button class="open" type="button" data-close="{e(t["hall"]["close"])}">{e(t["hall"]["open"])}</button><button class="round nextp" type="button" aria-label="{e(t["hall"]["next"])}" title="{e(t["hall"]["next"])}">{ARROW}</button><button class="motion" type="button" aria-label="{e(t["motion"][0])}" title="{e(t["motion"][0])}" data-off="{e(t["motion"][1])}"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="pa" d="M4 3h4v14H4zM12 3h4v14h-4z" fill="currentColor"/><path class="pl" d="M5 3l12 7-12 7z" fill="currentColor"/></svg></button></div></div>
<div class="tabs">{tabs}</div></div></section></div>
<section class="lede light"><div class="in"><p>{e(t["lead"])}</p></div></section>
<section class="origin light"><div class="in"><h2>{e(t["origin"]["h"])}</h2><dl>{"".join(f"<div><dt>{e(a)}</dt><dd>{e(x)}</dd></div>" for a, x in t["origin"]["s"])}</dl></div></section>
<section class="products light" id="{aid("products")}"><div class="in"><h2>{e(t["ph"])}</h2><p class="intro">{e(t["pl"])}</p><div class="rows">{rows}</div></div></section>
<section class="measure dark" id="{aid("measure")}"><div class="in"><div><h2>{e(t["measure"]["h"])}</h2><p class="intro">{e(t["measure"]["p"])}</p><dl>{"".join(f'<div><dt><b dir="ltr">{a}</b></dt><dd><strong>{e(n)}</strong>{e(x)}</dd></div>' for a, n, x in t["measure"]["s"])}</dl></div>
<div class="draw"><svg viewBox="0 0 720 440" role="img" aria-label="{e(dr["alt"])}" direction="ltr"><g class="fixed"></g><g class="shaft"><g class="spin slow"><path d="M-.13 -1V-.76H.13V-1" fill="#080707" stroke="#F4F3F1" stroke-width="3"/><circle r=".16" fill="none" stroke="#8A8F98" stroke-width="2"/><path d="M-.3 0H.3M0 -.3V.3" stroke="#8A8F98" stroke-width="2"/></g></g></svg>
<fieldset class="dims"><legend>{e(dr["title"])} (mm)</legend>{dim("d", 35)}{dim("D", 52)}{dim("b", 7)}</fieldset>
<p class="err" role="alert" hidden>{e(dr["err"])}</p>
<button class="btn" type="button" data-seal>{e(dr["go"])}</button></div></div></section>
<section class="brands light" id="{aid("brands")}"><div class="in"><h2>{e(t["brands"]["h"])}</h2><p class="intro">{e(t["brands"]["p"])}</p><dl>{brands}</dl><p class="note">{e(t["brands"]["note"])}</p></div></section>
<section class="quote dark" id="{aid("quote")}"><div class="in">
<div><h2>{e(t["qh"])}</h2><p class="intro">{e(t["ql"])}</p><ol class="steps">{"".join(f"<li>{e(s)}</li>" for s in t["steps"])}</ol></div>
<div class="form">
<fieldset class="items"><legend>{e(f["items"])}</legend>
<div class="item"><label><span>{e(f["family"])}</span><select data-i="family">{opts}</select></label><label><span>{e(f["ref"])}</span><input data-i="ref" placeholder="{e(f["refph"])}" autocomplete="off"></label><label><span>{e(f["qty"])}</span><input data-i="qty" inputmode="numeric" autocomplete="off"></label><button type="button" data-rem aria-label="{e(f["rem"])}" title="{e(f["rem"])}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16" stroke="currentColor" stroke-width="2"/></svg></button></div>
</fieldset>
<button class="add" type="button" data-add>+ {e(f["add"])}</button>
{fld("who", "w3", 'autocomplete="organization"')}{fld("city", "w3", 'autocomplete="address-level2"')}
<div class="prev"><b>{e(f["prev"])}</b><pre></pre></div>
<a class="btn" data-wa href="https://wa.me/213770779901">{e(f["wa"])}</a><a class="btn alt" data-mail href="mailto:karmex.kmx@gmail.com">{e(f["mail"])}</a>
</div></div></section>
<section class="company light" id="{aid("company")}"><div class="in">
<div><h2>{e(t["ch"])}</h2>{"".join(f"<p>{e(p)}</p>" for p in t["cp"])}</div>
<div class="maker"><h3>{e(t["sh"])}</h3><p>{e(t["sp"])}</p><a class="btn alt" href="mailto:karmex.kmx@gmail.com?subject=KARMEX">{e(t["sb"])}</a></div>
</div></section>
</main>
<footer class="contact dark" id="{aid("contact")}"><div class="in"><h2>{e(t["oh"])}</h2>
<dl><div><dt>{e(t["dz"])} (WhatsApp)</dt><dd><a dir="ltr" href="tel:+213770779901">+213 770 77 99 01</a></dd></div>
<div><dt>{e(t["de"])}</dt><dd><a dir="ltr" href="tel:+4915213921100">+49 152 13921100</a></dd></div>
<div><dt>{e(t["mail"])}</dt><dd><a dir="ltr" href="mailto:karmex.kmx@gmail.com">karmex.kmx@gmail.com</a></dd></div>
<div><dt>{e(t["addr"])}</dt><dd><span>{e(t["addrv"])}</span></dd></div></dl>
<div class="foot"><div class="logo">{LOGO}</div><span>© KARMEX</span></div>
</div></footer>
<div class="bar"><a class="btn" href="https://wa.me/213770779901">WhatsApp</a><a class="btn alt" href="tel:+213770779901">{e(t["call"])}</a></div>
<script type="application/json">{data}</script>
</div>'''


FONTS = '''@font-face{font-family:"Barlow Semi Condensed";font-weight:600;font-display:swap;src:url(fonts/barlow-semi-condensed-latin-600-normal.woff2)}
@font-face{font-family:"Barlow Semi Condensed";font-weight:700;font-display:swap;src:url(fonts/barlow-semi-condensed-latin-700-normal.woff2)}
@font-face{font-family:"Inter";font-weight:100 900;font-display:swap;src:url(fonts/inter-latin-wght-normal.woff2)}
@font-face{font-family:"Cairo";font-weight:200 1000;font-display:swap;src:url(fonts/cairo-arabic-wght-normal.woff2);unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF}
'''
# Cairo here only holds Arabic letters: Latin text inside Arabic falls through to the next family.
CSS_SITE = FONTS + CSS.replace('--head:"Cairo",Arial', '--head:"Cairo","Barlow Semi Condensed",Arial')
docs = ROOT / "docs"
(docs / "style.css").write_text(CSS_SITE, "utf-8")
(docs / "app.js").write_text(JS, "utf-8")
# three.js and the hall go out as one small file (needs Node: npm install)
subprocess.run(["npx", "esbuild", "src/hall.js", "--bundle", "--minify", "--format=esm", "--outfile=docs/hall.js", "--log-level=warning"], cwd=ROOT, check=True)
(docs / "favicon.svg").write_text(LOGO_FILE.replace("<svg ", '<svg style="background:#080707" ', 1).replace('viewBox="0 0 2800 1252"', 'viewBox="-200 -1100 3200 3200"'), "utf-8")
(docs / ".nojekyll").write_text("")
for l in LANGS:
    t, up = T[l], "" if l == "fr" else "../"
    alts = "".join(f'<link rel="alternate" hreflang="{k}" href="{BASE}{T[k]["path"]}">' for k in LANGS) + f'<link rel="canonical" href="{BASE}{t["path"]}">'
    out = docs / t["path"]
    out.mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(f'''<!DOCTYPE html>
<html lang="{l}" dir="{t["dir"]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(t["title"])}</title><meta name="description" content="{e(t["meta"])}">
<meta property="og:title" content="{e(t["title"])}"><meta property="og:description" content="{e(t["meta"])}"><meta property="og:type" content="website"><meta property="og:url" content="{BASE}{t["path"]}"><meta property="og:image" content="{BASE}share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#080707">
<link rel="icon" href="{up}favicon.svg" type="image/svg+xml">{alts}<link rel="stylesheet" href="{up}style.css"></head>
<body>
{SPRITE}{view(l)}
<script src="{up}app.js"></script>
<script type="module" src="{up}hall.js"></script>
</body></html>''', "utf-8")

urls = "".join(f"<url><loc>{BASE}{T[l]['path']}</loc></url>" for l in LANGS)
(docs / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>', "utf-8")
(docs / "404.html").write_text('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KARMEX</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:18px;padding:24px;background:#080707;color:#F4F3F1;font:600 22px/1.4 "Arial Narrow",Arial,sans-serif}a{color:inherit}p{margin:0}</style></head><body>' + "".join(f'<p lang="{l}" dir="{T[l]["dir"]}">{e(T[l]["nf"]["h"])}. <a href="{BASE}{T[l]["path"]}">{e(T[l]["nf"]["b"])}</a></p>' for l in LANGS) + "</body></html>", "utf-8")

SWITCH = '''
{ // preview only: the four languages live in one page
const views=[...document.querySelectorAll('.site')];
const show=()=>{const h=location.hash.slice(1),v=views.find(x=>x.lang===h)||views.find(x=>h&&x.querySelector('#'+CSS.escape(h)));if(v){views.forEach(x=>x.hidden=x!==v);document.documentElement.lang=v.lang;if(v.lang===h)scrollTo(0,0);else document.getElementById(h).scrollIntoView()}};
addEventListener('hashchange',show);show();}'''
(ROOT / "preview.html").write_text(f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Site KARMEX 3D</title><meta name="claude:search" content="Company website for KARMEX, an automotive parts distributor in Algeria, in French, Arabic, English and German. Shows oil seals, bearings, belts and filters, a 3D hall where an oil seal, bearing, belt and filter turn and come apart, an oil seal drawing that follows typed dimensions, and a price request that opens WhatsApp. Black, off-white and blue.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@600;700&family=Cairo:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>
{SPRITE}{"".join(view(l, True) for l in LANGS)}
<script>{JS}{SWITCH}</script>
<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"}}}}</script>
<script type="module">{(ROOT / "src/hall.js").read_text("utf-8")}</script></body></html>''', "utf-8")
print("ok")
