#!/usr/bin/env python3
"""Builds the KARMEX site: content/*.json + src/* -> docs/ (GitHub Pages) and preview.html.
Run: python3 build.py"""
import base64, json, pathlib, re, shutil
from html import escape as e

ROOT = pathlib.Path(__file__).parent
LANGS = ["fr", "ar", "en", "de"]
SHORT = {"fr": "FR", "ar": "ع", "en": "EN", "de": "DE"}
T = {l: json.loads((ROOT / f"content/{l}.json").read_text("utf-8")) for l in LANGS}
CSS = (ROOT / "src/style.css").read_text("utf-8")
JS = (ROOT / "src/app.js").read_text("utf-8")
LOGO_FILE = (ROOT / "src/logo.svg").read_text("utf-8")
IMG = ["bearing", "groove", "cage", "ball", "mark", "seal", "pulley", "pulley-turn", "filter", "filter-turn"]  # drawn by art/render.py
# The artwork is stored once per page, then reused in the header and footer.
SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="kmx" viewBox="0 0 2800 1252">' + LOGO_FILE.split(">", 1)[1].replace("</svg>", "").replace("fill: #F4F3F1", "fill:var(--ink,#F4F3F1)").replace("fill: #0865B4", "fill:var(--mark,#0865B4)") + "</symbol></svg>"
LOGO = '<svg viewBox="0 0 2800 1252" role="img" aria-label="KMX, Engineered for Performance"><use href="#kmx"/></svg>'
BASE = "https://karmexkmx.github.io/karmex-JFR/"  # change here when a domain is bought
# (family in the request form, brands), same order as "brands.g" in content/*.json
BRANDS = [("seal", ["Corteco", "Elring", "Victor Reinz"]), ("bearing", ["SKF", "SNR", "NTN", "Fersa"]),
          ("belt", ["ContiTech", "Gates", "Hutchinson"]), ("filter", ["MANN-FILTER", "UFI"]), ("other", ["Valeo", "AS-PL", "Meyle"])]
FAMILIES = ["seal", "bearing", "belt", "filter"]
CHAT = "https://wa.me/213770779901"
INLINE = {n: "data:image/webp;base64," + base64.b64encode((ROOT / f"src/img/{n}.webp").read_bytes()).decode() for n in IMG}
EXAMPLE = {"seal": "35x52x7", "bearing": "6204-2RS", "belt": "6PK1200", "filter": "W 712/75"}  # shown in the empty reference box


def part(k, src):
    """A part seen from the front, in layers: what turns is apart from what carries the light."""
    im = lambda n, c="": f'<img {src(n)} alt="" {f'class="{c}" ' if c else ""}decoding="async">'
    if k == "bearing":
        return im("groove") + '<span class="orbit">' + "".join(f'<img {src("ball")} alt="" style="--i:{i}">' for i in range(8)) + "</span>" + im("cage", "turn") + im("bearing") + im("mark", "roll")
    return im(k) + (im(f"{k}-turn", "turn") if k != "seal" else "")


BELT = '<svg class="strap" viewBox="-8 -8 172 90" aria-hidden="true"><path d="M37 -2.5H119A39.5 39.5 0 0 1 119 76.5H37A39.5 39.5 0 0 1 37 -2.5Z" pathLength="100"/><path class="run" d="M37 -2.5H119A39.5 39.5 0 0 1 119 76.5H37A39.5 39.5 0 0 1 37 -2.5Z" pathLength="100"/></svg>'


def number(k, notes, src):
    """A part number whose zeros are the part itself. Each group is a line of its own on a phone."""
    z = f'<span class="z {k}"><span class="in-z">{part({"belt": "pulley"}.get(k, k), src)}</span></span>'
    d = lambda x: "".join(f'<b data-c="{c}"></b>' for c in x)
    groups = {"seal": [d("3") + z + "<b class=x data-c=×></b>", d("52") + "<b class=x data-c=×></b>", d("1") + z],
              "bearing": [d("62"), z + d("4")],
              "belt": [d("6PK"), d("12"), f'<span class="loop">{z}{z}{BELT}</span>'],
              "filter": [d("W"), d("92") + z, d("/21")]}[k]
    notes = dict(zip({"seal": [0, 1, 2], "bearing": [0, 1], "belt": [0, 1], "filter": [0, 2]}[k], notes))
    full = {"seal": "30x52x10", "bearing": "6204", "belt": "6PK1200", "filter": "W 920/21"}[k]
    return full, "".join(f'<span class="g"><span class="ln">{g}</span>' + (f'<small dir="auto">{e(notes[i])}</small>' if i in notes else "") + "</span>" for i, g in enumerate(groups))


def view(l, preview=False):
    t = T[l]
    href = (lambda k: f"#{k}") if preview else (lambda k: ("./" if l == "fr" else "../") + T[k]["path"])
    aid = (lambda s: f"{s}-{l}") if preview else (lambda s: s)
    src = (lambda n: f'data-n="{n}"') if preview else (lambda n: f'src="{"" if l == "fr" else "../"}img/{n}.webp"')
    f, b, zt = t["f"], t["brands"], t["zero"]
    langs = "".join(f'<a href="{href(k)}" lang="{k}" hreflang="{k}" title="{T[k]["name"]}" aria-label="{T[k]["name"]}"{" aria-current=true" if k == l else ""}>{SHORT[k]}</a>' for k in LANGS)
    nav = "".join(f'<a href="#{aid(k)}">{e(v)}</a>' for k, v in t["nav"].items())
    chaps = ""
    for k, tone in zip(FAMILIES, ["light", "graphite", "blue", "black"]):
        line, notes = zt["chap"][k]
        full, num = number(k, notes, src)
        names = "".join(f"<span>{n}</span>" for n in dict(BRANDS)[k])
        chaps += f'''<section class="chap {k}" data-tone="{tone}" data-chap="{k}"{f' id="{aid("parts")}"' if k == "seal" else ""}><div class="stage"><div class="in">
<p class="vh">{e(zt["num"])} <span dir="ltr">{full}</span></p><div class="num" dir="ltr" aria-hidden="true">{num}</div>
<div class="tell"><h2>{e(t["products"][k]["n"])}</h2><p>{e(line)}</p></div>
<div class="with"><p dir="ltr">{names}</p><a href="#{aid("quote")}" data-ask="{k}" aria-label="{e(t["ask"])}: {e(t["products"][k]["n"])}">{e(t["ask"])}</a></div>
</div></div></section>
'''
    names = "".join(f'<div><dt>{e(g)}</dt><dd dir="ltr">' + "".join(f'<button type="button" data-brand="{k}" data-name="{n}">{n}</button>' for n in ns) + "</dd></div>" for g, (k, ns) in zip(b["g"], BRANDS))
    zero = f'<button type="button" class="z bearing" aria-label="{e(zt["spin"])}" title="{e(zt["spin"])}"><span class="in-z">{part("bearing", src)}</span></button>'
    mean = "".join(f'<li><h3>{e(w)}<img class="stop" {src("ball")} alt="" decoding="async"></h3><p>{e(x)}</p></li>' for w, x in t["origin"]["s"])  # the full stop is a steel ball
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
<header class="top" data-tone="blue"><div class="in">
<a class="logo" href="{href(l)}" aria-label="KARMEX">{LOGO}</a>
<nav>{nav}</nav>
<details class="menu"><summary>{e(zt["menu"])}</summary><div>{nav}</div></details>
<div class="lang" role="group" aria-label="{e(t["langs"])}">{langs}</div>
<a class="btn alt" href="#{aid("quote")}">{e(t["cta1"])}</a>
</div></header>
<main id="{aid("main")}">
<section class="hero" data-tone="blue"><div class="stage"><div class="scene"><div class="giant"><span class="vh">{e(zt["say"])}</span><span class="n" dir="ltr"><b aria-hidden="true" data-c="1"></b>{zero}{zero.replace("</button>", '<span class="bore"></span></button>')}<b aria-hidden="true" data-c="%"></b></span><span class="word" aria-hidden="true" data-c="{e(zt["word"])}"></span></div></div>
<div class="in foot"><div><h1>{e(t["h1"])}</h1><p class="lead">{e(t["lead"])}</p><p class="aud">{e(t["aud"])}</p></div><a class="btn" href="#{aid("quote")}">{e(t["cta1"])}</a></div>
<div class="in look"><p>{"".join(f"<span>{e(x)}</span> " for x in zt["look"])}</p></div></div></section>
{chaps}<section class="brands" data-tone="light" id="{aid("brands")}"><div class="in"><div class="split"><h2>{e(b["h"])}</h2><p>{e(b["p"])}</p></div><dl>{names}</dl></div></section>
<section class="mean" data-tone="blue"><div class="in"><h2>{e(t["origin"]["h"])}</h2><ul>{mean}</ul></div></section>
<section class="company" data-tone="graphite" id="{aid("company")}"><div class="in">
<div><h2>{e(t["ch"])}</h2>{"".join(f"<p>{e(p)}</p>" for p in t["cp"])}</div>
<div class="maker"><h3>{e(t["sh"])}</h3><p>{e(t["sp"])}</p><a class="btn alt" href="mailto:karmex.kmx@gmail.com?subject=KARMEX">{e(t["sb"])}</a></div>
</div></section>
<section class="quote" data-tone="black" id="{aid("quote")}"><div class="in">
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
@font-face{font-family:"Narrow Stand-in";src:local("Arial Bold"),local("Arial-BoldMT"),local("Roboto Bold"),local("Roboto-Bold"),local("Liberation Sans Bold"),local("Arial");size-adjust:76%;ascent-override:131%;descent-override:26%;line-gap-override:0%}
'''
# The stand-in has the width of the real letters: the giant words keep their place while the font loads.
# Cairo here only holds Arabic letters: Latin text inside Arabic falls through to the next family.
CSS_SITE = FONTS + CSS.replace('--head:"Cairo",Arial', '--head:"Cairo","Barlow Semi Condensed",Arial')
docs = ROOT / "docs"
(docs / "img").mkdir(parents=True, exist_ok=True)
for n in IMG:
    shutil.copy(ROOT / f"src/img/{n}.webp", docs / "img")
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

CSS_PREVIEW = re.sub(r"url\((fonts/[^)]+)\)", lambda m: "url(data:font/woff2;base64," + base64.b64encode((docs / m[1]).read_bytes()).decode() + ")", CSS_SITE)
SWITCH = '''
{ // preview only: the four languages live in one page
const views=[...document.querySelectorAll('.site')];
const show=()=>{const h=location.hash.slice(1),v=views.find(x=>x.lang===h)||views.find(x=>h&&x.querySelector('#'+CSS.escape(h)));if(v){views.forEach(x=>x.hidden=x!==v);document.documentElement.lang=v.lang;if(v.lang===h)scrollTo(0,0);else document.getElementById(h).scrollIntoView()}};
addEventListener('hashchange',show);show();}'''
(ROOT / "preview.html").write_text(f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Site KARMEX Zéro</title><meta name="claude:search" content="Company website for KARMEX, an automotive parts distributor in Algeria, in French, Arabic, English and German. Opens on 100% original, where the two zeros are bearings; then four part numbers whose zeros are the real part: an oil seal, a bearing, two pulleys with their belt, an oil filter. 15 brands, price request that opens WhatsApp. Blue, black and off-white.">
<style>{CSS_PREVIEW}</style></head><body>
{SPRITE}{"".join(view(l, True) for l in LANGS)}
<script>{{const I={json.dumps(INLINE)};document.querySelectorAll("img[data-n]").forEach(i=>i.src=I[i.dataset.n])}}</script><script>{JS}{SWITCH}</script></body></html>''', "utf-8")
print("ok")
