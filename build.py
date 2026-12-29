#!/usr/bin/env python3
"""Builds the KARMEX site: content/*.json + src/* -> docs/ (GitHub Pages) and preview.html.
Run: python3 build.py"""
import json, math, pathlib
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
REFS = {"seal": ["35", "52", "7"], "bearing": ["62", "04", "2RS"], "belt": ["6", "PK", "1200"], "hose": ["25", "400"]}
BASE = "https://karmexkmx.github.io/karmex-site/"  # change here when a domain is bought
FAMILIES = ["seal", "bearing", "belt", "hose", "filter"]


def icon(k):
    c = lambda x, y, r: f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}"/>'
    if k == "seal":
        g = c(100, 80, 70) + c(100, 80, 58) + c(100, 80, 46) + c(100, 80, 40)
    elif k == "bearing":
        g = c(100, 80, 70) + c(100, 80, 57) + c(100, 80, 37) + c(100, 80, 25)
        g += "".join(c(100 + 47 * math.cos(i * math.tau / 9), 80 + 47 * math.sin(i * math.tau / 9), 10) for i in range(9))
    elif k == "belt":
        def loop(r1, r2):  # outer tangents of two pulleys
            x1, x2, y = 58, 154, 80
            a = math.acos((r1 - r2) / (x2 - x1))
            p = lambda x, r, s: f"{x + r * math.cos(a):.1f} {y + s * r * math.sin(a):.1f}"
            return f'<path d="M{p(x1, r1, -1)}L{p(x2, r2, -1)}A{r2} {r2} 0 0 1 {p(x2, r2, 1)}L{p(x1, r1, 1)}A{r1} {r1} 0 1 1 {p(x1, r1, -1)}Z"/>'
        g = loop(50, 32) + loop(44, 26) + loop(38, 20) + c(58, 80, 12) + c(154, 80, 7)
    elif k == "hose":
        d = "M20 122H78C112 122 104 42 142 42H180"
        g = f'<path d="{d}" stroke-width="50"/><path d="{d}" stroke="#fff" stroke-width="44"/>'
        g += '<path d="M20 97V147M180 17V67M44 97V147M52 97V147M148 17V67M156 17V67"/>'
    else:
        g = '<path d="M58 36H142V128L132 142H68L58 128ZM50 22H150V36H50ZM80 22V10H120V22M58 52H142M58 118H142"/>'
        g += "".join(f'<path d="M{x} 52V118"/>' for x in range(72, 142, 14))
    return f'<svg viewBox="0 0 200 160" fill="none" stroke="#080707" stroke-width="3" aria-hidden="true">{g}</svg>'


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
    opts = "".join(f'<option value="{k}">{e(t["products"][k]["n"])}</option>' for k in FAMILIES)
    data = json.dumps({**t["msg"]}, ensure_ascii=False).replace("<", "\\u003c")
    return f'''<div class="site" lang="{l}" dir="{t["dir"]}"{" hidden" if preview and l != "fr" else ""}>
<a class="skip" href="#{aid("main")}">{e(t["skip"])}</a>
<header class="top dark"><div class="in">
<a class="logo" href="{href(l)}" aria-label="KARMEX">{LOGO}</a>
<nav>{nav}</nav>
<div class="lang" role="group" aria-label="{e(t["langs"])}">{langs}</div>
</div></header>
<main id="{aid("main")}">
<section class="hero dark"><div class="in">
<div><h1>{e(t["h1"])}</h1><p class="lead">{e(t["lead"])}</p>
<div class="acts"><a class="btn" href="#{aid("quote")}">{e(t["cta1"])}</a><a class="btn alt" href="#{aid("products")}">{e(t["cta2"])}</a></div></div>
<div class="draw"><svg viewBox="0 0 720 440" role="img" aria-label="{e(dr["alt"])}" direction="ltr"></svg>
<fieldset class="dims"><legend>{e(dr["title"])} (mm)</legend>{dim("d", 35)}{dim("D", 52)}{dim("b", 7)}</fieldset>
<p class="err" role="alert" hidden>{e(dr["err"])}</p>
<button class="btn" type="button" data-seal>{e(dr["go"])}</button></div>
</div></section>
<section class="products light" id="{aid("products")}"><div class="in"><h2>{e(t["ph"])}</h2><p class="intro">{e(t["pl"])}</p><div class="rows">{rows}</div></div></section>
<section class="quote dark" id="{aid("quote")}"><div class="in">
<div><h2>{e(t["qh"])}</h2><p class="intro">{e(t["ql"])}</p><ol class="steps">{"".join(f"<li>{e(s)}</li>" for s in t["steps"])}</ol></div>
<div class="form">
<label class="w3">{e(f["family"])}<select id="{aid("f-family")}" data-f="family" data-l="{e(f["family"])}">{opts}</select></label>
{fld("ref", "w3", f'placeholder="{e(f["refph"])}" autocomplete="off"')}
{fld("qty", "half", 'inputmode="numeric" autocomplete="off"')}{fld("city", "half", 'autocomplete="address-level2"')}{fld("who", "", 'autocomplete="organization"')}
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
<meta property="og:title" content="{e(t["title"])}"><meta property="og:description" content="{e(t["meta"])}"><meta name="theme-color" content="#080707">
<link rel="icon" href="{up}favicon.svg" type="image/svg+xml">{alts}<link rel="stylesheet" href="{up}style.css"></head>
<body>
{SPRITE}{view(l)}
<script src="{up}app.js"></script>
</body></html>''', "utf-8")

SWITCH = '''
{ // preview only: the four languages live in one page
const views=[...document.querySelectorAll('.site')];
const show=()=>{const h=location.hash.slice(1),v=views.find(x=>x.lang===h)||views.find(x=>h&&x.querySelector('#'+CSS.escape(h)));if(v){views.forEach(x=>x.hidden=x!==v);document.documentElement.lang=v.lang;if(v.lang===h)scrollTo(0,0);else document.getElementById(h).scrollIntoView()}};
addEventListener('hashchange',show);show();}'''
(ROOT / "preview.html").write_text(f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Site KARMEX</title><meta name="claude:search" content="Company website for KARMEX, an automotive parts distributor in Algeria, in French, Arabic, English and German. Shows oil seals, bearings, belts, hoses and filters, an oil seal drawing that follows typed dimensions, and a price request that opens WhatsApp. Black, off-white and blue.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@600;700&family=Cairo:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>
{SPRITE}{"".join(view(l, True) for l in LANGS)}
<script>{JS}{SWITCH}</script></body></html>''', "utf-8")
print("ok")
