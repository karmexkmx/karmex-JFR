#!/usr/bin/env python3
"""Builds the KARMEX site: content/*.json + src/* -> docs/ (GitHub Pages) and preview.html.
Run: python3 build.py"""
import json, math, pathlib, re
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
BASE = "https://karmexkmx.github.io/karmex-JFR/"  # change here when a domain is bought
# (family in the request form, brands), same order as "brands.g" in content/*.json
BRANDS = [("seal", ["Corteco", "Elring", "Victor Reinz"]), ("bearing", ["SKF", "SNR", "NTN", "Fersa"]),
          ("belt", ["ContiTech", "Gates", "Hutchinson"]), ("filter", ["MANN-FILTER", "UFI"]), ("other", ["Valeo", "AS-PL", "Meyle"])]
FAMILIES = ["seal", "bearing", "belt", "filter"]
CHAT = "https://wa.me/213770779901"
EXAMPLE = {"seal": "35x52x7", "bearing": "6204-2RS", "belt": "6PK1200", "filter": "W 712/75"}  # shown in the empty reference box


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


def rings():
    """The front of a ball bearing, drawn in thin lines behind the opening. The balls are a second drawing, so they can turn."""
    c = lambda r, x="": f'<circle r="{r}" {x}/>'
    axis = '<path d="M-490 0H490M0-490V490" stroke-dasharray="46 9 7 9"/>'
    balls = "".join(f'<g transform="rotate({i * 30}) translate(0 -292)">{c(47)}<path d="M-27 -14A30 30 0 0 1 4 -30"/></g>' for i in range(12))
    return f'<div class="rings" aria-hidden="true"><svg viewBox="-500 -500 1000 1000">{c(420)}{c(408)}{c(345)}{c(239)}{c(176)}{c(164)}{axis}</svg><svg class="balls" viewBox="-500 -500 1000 1000">{balls}</svg></div>'


def view(l, preview=False):
    t = T[l]
    href = (lambda k: f"#{k}") if preview else (lambda k: ("./" if l == "fr" else "../") + T[k]["path"])
    aid = (lambda s: f"{s}-{l}") if preview else (lambda s: s)
    f, b = t["f"], t["brands"]
    langs = "".join(f'<a href="{href(k)}" lang="{k}" hreflang="{k}" title="{T[k]["name"]}" aria-label="{T[k]["name"]}"{" aria-current=true" if k == l else ""}>{SHORT[k]}</a>' for k in LANGS)
    nav = "".join(f'<a href="#{aid(k)}">{e(v)}</a>' for k, v in t["nav"].items())
    whole = lambda x: re.sub(r"[^\W\d_]+-[^\W\d_]+", r"<i>\g<0></i>", e(x))  # a word with a hyphen stays on one line
    sheet = "".join(f"<div><dt>{e(a)}</dt><dd>{whole(x)}</dd></div>" for a, x in t["brief"]["rows"])
    names = "".join(f"<span>{n}</span>" for _, ns in BRANDS for n in ns)
    wall = "".join(f'<li><button type="button" data-brand="{k}" data-name="{n}"><b dir="ltr">{n}</b><span>{e(b["what"][n])}</span></button></li>' for k, ns in BRANDS for n in ns)
    wall += f'<li class="other"><a href="#{aid("quote")}" data-ask="other"><b>{e(b["another"][0])}</b><span>{e(b["another"][1])}</span></a></li>'
    rows = "".join(f'<article class="row">{icon(k)}<h3>{e(t["products"][k]["n"])}</h3><p>{e(t["products"][k]["t"])}</p><p class="by" dir="ltr">{", ".join(f"<span>{n}</span>" for n in dict(BRANDS)[k])}</p><a href="#{aid("quote")}" data-ask="{k}" aria-label="{e(t["ask"])}: {e(t["products"][k]["n"])}">{e(t["ask"])}</a></article>' for k in FAMILIES)
    fld = lambda k, cls, x="": f'<label class="{cls}">{e(f[k])}<input id="{aid("f-" + k)}" data-f="{k}" {x}></label>'
    hint = {k: f["refph"].format(x.replace("x", "×") if l == "ar" else x) for k, x in EXAMPLE.items()} | {"other": f["refother"]}
    opts = "".join(f'<option value="{k}" data-ph="{e(hint[k])}">{e(t["products"][k]["n"] if k in t["products"] else b["other"])}</option>' for k in [*FAMILIES, "other"])
    makes = "".join(f'<button type="button" dir="ltr" aria-pressed="false">{n}</button>' for n in dict(BRANDS)["seal"])  # app.js changes them with the family
    chat = "واتساب" if l == "ar" else "WhatsApp"
    long = e(f["long"]).replace(chat, f'<a href="{CHAT}">{chat}</a>')
    reach = "".join(f"<div><dt>{e(a)}</dt><dd>{x}</dd></div>" for a, x in [
        (t["dz"] + " (WhatsApp)", '<a dir="ltr" href="tel:+213770779901">+213 770 77 99 01</a>'),
        (t["de"], '<a dir="ltr" href="tel:+4915213921100">+49 152 13921100</a>'),
        (t["mail"], '<a dir="ltr" href="mailto:karmex.kmx@gmail.com">karmex.kmx@gmail.com</a>'),
        (t["addr"], f'<span>{e(t["addrv"])}</span>'),
        *((a, f"<span>{e(x)}</span>") for a, x in (t["hours"], t["speak"]) if x)])  # shown once they are filled in
    data = json.dumps({**t["msg"], "qty": f["qty"]}, ensure_ascii=False).replace("<", "\\u003c")
    return f'''<div class="site" lang="{l}" dir="{t["dir"]}"{" hidden" if preview and l != "fr" else ""}>
<a class="skip" href="#{aid("main")}">{e(t["skip"])}</a>
<header class="top"><div class="in">
<a class="logo" href="{href(l)}" aria-label="KARMEX">{LOGO}</a>
<nav>{nav}</nav>
<div class="lang" role="group" aria-label="{e(t["langs"])}">{langs}</div>
<a class="btn alt" href="#{aid("quote")}">{e(t["cta1"])}</a>
</div></header>
<main id="{aid("main")}">
<section class="hero">{rings()}<div class="in">
<div class="say"><h1>{e(t["h1"])}</h1><p class="lead">{e(t["lead"])}</p>
<div class="acts"><a class="btn" href="#{aid("quote")}">{e(t["cta1"])}</a><a class="btn alt" href="#{aid("brands")}">{e(t["cta2"])}</a></div></div>
<div class="sheet"><h2>{e(t["brief"]["h"])}</h2><dl>{sheet}</dl><a class="chat" href="{CHAT}"><span>WhatsApp</span><b dir="ltr">+213 770 77 99 01</b></a></div>
</div></section>
<div class="strip" aria-hidden="true"><div class="in" dir="ltr">{names}</div></div>
<section class="brands" id="{aid("brands")}"><div class="in"><div class="split"><h2>{e(b["h"])}</h2><p>{e(b["p"])}</p></div>
<ul class="wall">{wall}</ul></div></section>
<section class="products" id="{aid("products")}"><div class="in"><div class="split"><h2>{e(t["ph"])}</h2><p>{e(t["pl"])}</p></div>
<div class="rows">{rows}</div></div></section>
<section class="how"><div class="in"><h2>{e(t["how"])}</h2><ol>{"".join(f"<li>{e(x)}</li>" for x in t["steps"])}</ol></div></section>
<section class="origin"><div class="in"><h2>{e(t["origin"]["h"])}</h2><dl>{"".join(f"<div><dt>{e(a)}</dt><dd>{e(x)}</dd></div>" for a, x in t["origin"]["s"])}</dl></div></section>
<section class="company" id="{aid("company")}"><div class="in">
<div><h2>{e(t["ch"])}</h2>{"".join(f"<p>{e(p)}</p>" for p in t["cp"])}</div>
<div class="maker"><h3>{e(t["sh"])}</h3><p>{e(t["sp"])}</p><a class="btn alt" href="mailto:karmex.kmx@gmail.com?subject=KARMEX">{e(t["sb"])}</a></div>
</div></section>
<section class="quote" id="{aid("quote")}"><div class="in">
<div class="head"><h2>{e(t["qh"])}</h2><p class="intro">{e(t["ql"])}</p></div>
<div class="reach"><i class="spot" id="{aid("contact")}"></i><h3>{e(t["oh"])}</h3><dl>{reach}</dl></div>
<div class="form">
<fieldset class="items" data-makes='{json.dumps(dict(BRANDS))}'><legend>{e(f["items"])}</legend>
<div class="item"><label><span>{e(f["family"])}</span><select data-i="family">{opts}</select></label><label><span>{e(f["ref"])}</span><input data-i="ref" placeholder="{e(hint["seal"])}" autocomplete="off"></label><label><span>{e(f["qty"])}</span><input data-i="qty" inputmode="numeric" autocomplete="off"></label><button type="button" data-rem aria-label="{e(f["rem"])}" title="{e(f["rem"])}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4L16 16M16 4L4 16" stroke="currentColor" stroke-width="2"/></svg></button><div class="makes" role="group" aria-label="{e(f["brand"])}"><span>{e(f["brand"])}</span>{makes}</div></div>
</fieldset>
<button class="add" type="button" data-add>+ {e(f["add"])}</button><p class="long">{long}</p>
{fld("note", "w6", f'placeholder="{e(f["noteph"])}" autocomplete="off"')}{fld("who", "w2 name", 'autocomplete="organization"')}{fld("city", "w2", 'autocomplete="address-level2"')}{fld("tel", "w2", 'type="tel" dir="ltr" autocomplete="tel"')}
<div class="prev"><b>{e(f["prev"])}</b><pre></pre></div>
<a class="btn" data-wa href="{CHAT}">{e(f["wa"])}</a><a class="btn alt" data-mail href="mailto:karmex.kmx@gmail.com">{e(f["mail"])}</a>
<p class="sent">{e(f["sent"])}</p>
</div>
</div></section>
</main>
<footer class="end"><div class="in"><div class="logo">{LOGO}</div><p>{e(b["note"])}</p><span dir="ltr">© KARMEX</span></div></footer>
<div class="bar"><a class="btn" href="{CHAT}">WhatsApp</a><a class="btn alt" href="tel:+213770779901">{e(t["call"])}</a></div>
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
<meta property="og:title" content="{e(t["title"])}"><meta property="og:description" content="{e(t["meta"])}"><meta property="og:type" content="website"><meta property="og:url" content="{BASE}{t["path"]}"><meta property="og:image" content="{BASE}share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#080707">
<link rel="icon" href="{up}favicon.svg" type="image/svg+xml">{alts}<link rel="stylesheet" href="{up}style.css"></head>
<body>
{SPRITE}{view(l)}
<script src="{up}app.js"></script>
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
<title>Site KARMEX BNT</title><meta name="claude:search" content="Company website for KARMEX, an automotive parts distributor in Algeria, in French, Arabic, English and German. Wholesaler layout: key facts sheet, 15 brands, four product families, how to order, and a price request that opens WhatsApp. Black, off-white and blue.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@600;700&family=Cairo:wght@400;500;600;700&family=Inter:wght@400;500;600&display=swap">
<style>{CSS}</style></head><body>
{SPRITE}{"".join(view(l, True) for l in LANGS)}
<script>{JS}{SWITCH}</script></body></html>''', "utf-8")
print("ok")
