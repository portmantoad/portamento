#!/usr/bin/env python3
"""Ports the Rooster King SvelteKit pages to portamento custom elements.

Mechanical first pass: maps the old Layer / LayerWrap / SectionWrap components
and the old .anim custom properties to portamento, renders Textblock,
Clowntales, Video and NextPage as plain markup, drops the audio. Writes one
HTML file per page next to this script, and lists the images and videos the
pages use in .assets.json (copy those from the original's static/). Prints
warnings for anything it couldn't map; the MANUAL list fixes those by hand.
The shared rk.css and rk.js are written by hand, not by this script.
"""
import json, os, re, subprocess, sys

# python3 demo/rooster-king/port.py [path to the rooster-king-svelte checkout]
OUT = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(OUT, "../../../rooster-king-svelte")

PAGES = [
    ("index", "src/routes/+page.svelte", "Rooster King"),
    ("lighthouse", "src/routes/lighthouse/+page.svelte", "1. Lighthouse"),
    ("train", "src/routes/train/+page.svelte", "2. Sky Train"),
    ("cherry-coke", "src/routes/cherry-coke/+page.svelte", "3. Cherry Coke"),
    ("dog-bed", "src/routes/dog-bed/+page.svelte", "4. Dog Bed"),
    ("funnel", "src/routes/funnel/+page.svelte", "5. Funnel"),
    ("factory", "src/routes/factory/+page.svelte", "6. The Factory That Produces Factories"),
    ("sky", "src/routes/sky/+page.svelte", "7. Sky Writing"),
    ("about", "src/routes/about/+page.svelte", "/// about"),
]

warnings = []
def warn(page, msg):
    warnings.append(f"{page}: {msg}")

# ---------- old .anim custom properties -> portamento ----------
VAR_RENAMES = [
    (r"--transform-(x|y|scale|rotate|skew)-(start|end)\b", r"--pt-\1-\2"),
    (r"--transform-(range|ease|timeline|composition)\b", r"--pt-transform-\1"),
    (r"--filter-(start|end|range|ease|timeline|composition)\b", r"--pt-filter-\1"),
    (r"--parallax-speed\b", r"--pt-parallax"),
    (r"--parallax-(timeline|range)\b", r"--pt-parallax-\1"),
    (r"--bonus-animation-(range|timeline|composition)\b", r"--pt-keyframes-\1"),
    (r"--bonus-animation\b", r"--pt-keyframes"),
    (r"(?<![\w-])--range\b", r"--pt-range"),
    (r"(?<![\w-])--ease\b", r"--pt-ease"),
    (r"(?<![\w-])--timeline\b", r"--pt-timeline"),
    (r"--fade-duration\b", r"--pt-fade-duration"),
    (r"--isInView\b", r"--pt-in-view"),
]

def rename_vars(text):
    for a, b in VAR_RENAMES:
        text = re.sub(a, b, text)
    # the old named timeline was --section; portamento's is --pt-frame pt-frame--fade
    text = re.sub(r"(--pt-[\w-]*timeline\s*:\s*)--section\b", r"\1--pt-frame pt-frame--fade", text)
    return text

def fix_urls(text):
    text = re.sub(r"""(["'(\s])/img/""", r"\1img/", text)
    return text

def map_classes(tokens):
    out = []
    for t in tokens:
        if t == "anim": out.append("pt-anim")
        elif t == "fade": out.append("pt-fade")
        else: out.append(t)
    return out

OWN_TRANSFORM = re.compile(r"(?:^|[;\s])(transform|translate|filter)\s*:")

def style_props(style):
    """'a: b; c: d' -> ordered list of [name, value]; keeps values with ; inside parens."""
    props, depth, cur = [], 0, ""
    for ch in style:
        if ch == "(": depth += 1
        if ch == ")": depth -= 1
        if ch == ";" and depth == 0:
            if cur.strip(): props.append(cur)
            cur = ""
        else:
            cur += ch
    if cur.strip(): props.append(cur)
    out = []
    for p in props:
        if ":" not in p: continue
        k, v = p.split(":", 1)
        out.append([k.strip(), " ".join(v.split())])
    return out

def join_style(props):
    return "; ".join(f"{k}: {v}" for k, v in props)

# ---------- tag scanning ----------
def scan_tag(s, i):
    """s[i] == '<'. Returns end index (exclusive) of the tag, honouring quotes, braces, backticks."""
    j, depth, quote = i + 1, 0, None
    while j < len(s):
        c = s[j]
        if quote:
            if c == quote: quote = None
        elif c in "\"'`" and (depth > 0 or c == '"'):
            quote = c
        elif c == "{": depth += 1
        elif c == "}": depth -= 1
        elif c == ">" and depth == 0:
            return j + 1
        j += 1
    raise ValueError("unterminated tag")

def parse_attrs(text):
    """Svelte attributes -> list of (name, value or None, kind) where kind is 'str', 'expr' or 'bool'."""
    attrs, i = [], 0
    while i < len(text):
        m = re.match(r"\s*([\w:.-]+)", text[i:])
        if not m:
            i += 1
            continue
        name = m.group(1)
        i += m.end()
        m2 = re.match(r"\s*=\s*", text[i:])
        if not m2:
            attrs.append((name, None, "bool"))
            continue
        i += m2.end()
        if text[i] == '"':
            j = text.index('"', i + 1)
            # md="{`...`}" holds an expression in quotes; find the closing quote after the backticks
            if text[i + 1:i + 3] == "{`":
                j = text.index('`}"', i) + 2
            attrs.append((name, text[i + 1:j], "str"))
            i = j + 1
        elif text[i] == "{":
            depth, j, quote = 0, i, None
            while True:
                c = text[j]
                if quote:
                    if c == quote: quote = None
                elif c in "\"'`": quote = c
                elif c == "{": depth += 1
                elif c == "}":
                    depth -= 1
                    if depth == 0: break
                j += 1
            attrs.append((name, text[i + 1:j], "expr"))
            i = j + 1
        else:
            m3 = re.match(r"[^\s>]+", text[i:])
            attrs.append((name, m3.group(0), "str"))
            i += m3.end()
    return attrs

# ---------- components ----------
LENGTH_CLASSES = [f"small-{n}" for n in range(1, 16)] + [f"medium-{n}" for n in range(1, 16)] + [f"large-{n}" for n in range(1, 14)]

def length_class(n):
    k = len(LENGTH_CLASSES) - 1
    return LENGTH_CLASSES[min(int(n / 100 * k), k)]

def js_string(lit):
    lit = lit.strip()
    q = lit[0]
    body = lit[1:-1]
    if q != "`":
        body = body.replace("\\" + q, q)
    return body

def textblock(attrs, page):
    a = {k: v for k, v, _ in attrs}
    lines = re.findall(r"\{\s*indent:\s*(-?[\d.]+)\s*,\s*text:\s*(`[^`]*`|\"(?:[^\"\\]|\\.)*\"|'(?:[^'\\]|\\.)*')\s*,?\s*\}", a["lines"])
    cls = " ".join(["textblock"] + a.get("class", "").split())
    spans = []
    for indent, lit in lines:
        text = js_string(lit)
        kind = "spacer" if len(text) == 0 else "stroked"
        esc = text.replace("&", "&amp;").replace("<", "&lt;")
        spans.append(f'<span class="{kind} {length_class(len(text))}" style="--indent: calc({indent} * 2em)">{esc}</span>')
    if not lines:
        warn(page, "Textblock with no lines parsed")
    return f'<div class="{cls}">' + "".join(spans) + "</div>"

def markdown(md):
    js = "const {marked}=require('marked');process.stdout.write(marked.parse(require('fs').readFileSync(0,'utf8')))"
    return subprocess.run(["node", "-e", js], input=md, capture_output=True, text=True, cwd=SRC, check=True).stdout

def clowntales(attrs):
    a = {k: (v, kind) for k, v, kind in attrs}
    md = a["md"][0]
    md = md.strip()
    if md.startswith("{`"): md = md[2:-2]
    elif md.startswith("`"): md = md[1:-1]
    cls = "clowntext clowntales crazy" if "crazy" in a else "clowntext clowntales"
    return f'<div class="{cls}">' + markdown(md) + "</div>"

def video(attrs):
    a = {k: v for k, v, _ in attrs}
    ratio = a.get("minRatio", "0.75")
    return f'<video class="rk-video" src="{a["src"].lstrip("/")}" controls playsinline preload="metadata" style="--min-ratio: {ratio}"></video>'

def nextpage(attrs):
    a = {k: v for k, v, _ in attrs}
    link = a["link"].strip("/") or "index"
    return (f'<pt-layer overlap align-x="1" align-y="1" style="pointer-events: none; z-index: 1000">'
            f'<a href="{link}.html" class="link">{a["title"]}</a></pt-layer>')

def root_margin_to_inset(rm, page):
    parts = rm.split()
    def inset(p):
        m = re.match(r"^(-?[\d.]+)(%|px)$", p)
        if not m:
            warn(page, f"rootMargin {rm!r} not understood")
            return "50dvh"
        n = -float(m.group(1))
        n = int(n) if n == int(n) else n
        return f"{n}{'dvh' if m.group(2) == '%' else 'px'}"
    if len(parts) == 1:
        return None if parts[0] == "-50%" else inset(parts[0])
    top, bottom = parts[0], parts[2] if len(parts) > 2 else parts[0]
    if inset(top) == inset(bottom):
        return inset(top)
    return f"{inset(top)} {inset(bottom)}"

def wrap_attrs(attrs, page, is_section):
    out, rm = [], None
    for k, v, kind in attrs:
        if k == "class": out.append(f'class="{" ".join(map_classes(v.split()))}"')
        elif k == "style": out.append(f'style="{fix_urls(rename_vars(" ".join(v.split())))}"')
        elif k == "minHeight": out.append(f'min-height="{v}"')
        elif k == "rootMargin": rm = v
        elif k in ("toggleVis",): pass
        else: warn(page, f"wrap attribute {k} dropped")
    if is_section and rm is not None:
        t = root_margin_to_inset(rm, page)
        if t: out.insert(0, f'trigger-inset="{t}"')
    return out

# The old Layer went full width below 900px unless told otherwise; the pages
# set --pt-full-width-below to match, so phone columns are written out only
# for layers that aren't simply full width there (both edges then, since a
# width map opts a layer out of the full-width rule).
def columns(a):
    cs, ce = a.get("colStart", "1"), a.get("colEnd", "14")
    mcs, mce = a.get("mColStart", "1"), a.get("mColEnd", "14")
    if (mcs, mce) == ("1", "14"):
        pairs = [(cs, "1"), (ce, "14")]
        return [None if v == d else v for v, d in pairs]
    return [v if v == m else f"mobile:{m} mobile:{v}" for v, m in ((cs, mcs), (ce, mce))]

# The animation options, as the attributes a layer takes (from src/props.js).
_props = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/props.js")).read()
ANIM_ATTRS = {
    "--pt-" + re.sub(r"[A-Z]", lambda m: "-" + m.group(0).lower(), k)
    for k in re.findall(r'"(\w+)"', _props[_props.index("export const ANIM_KEYS"):_props.index("];", _props.index("export const ANIM_KEYS"))])
    if k != "blend"
}

def layer(attrs, page, inside_pinned_count):
    a = {}
    for k, v, kind in attrs:
        a[k] = v if kind != "bool" else True
    out = []
    pinned = bool(a.get("fixed"))
    if pinned: out.append("pinned")
    if a.get("overlap"): out.append("overlap")
    cs, ce = columns(a)
    if cs: out.append(f'col-start="{cs}"')
    if ce: out.append(f'col-end="{ce}"')
    if "x" in a: out.append(f'align-x="{a["x"]}"')
    if "y" in a: out.append(f'align-y="{a["y"]}"')
    if "minHeight" in a: out.append(f'min-height="{a["minHeight"]}"')
    classes = map_classes(a.get("class", "").split())
    style = fix_urls(rename_vars(" ".join(str(a.get("style", "")).split())))
    props = style_props(style)
    if "pt-anim" in classes:
        props = anim_fixups(props, pinned, page, "pinned layer" if pinned else "layer")
        # a layer takes the animation options as attributes, and animates itself
        anim = [(k, v) for k, v in props if k in ANIM_ATTRS]
        if anim:
            classes.remove("pt-anim")
            props = [p for p in props if p[0] not in ANIM_ATTRS]
            out += [f'{k[len("--pt-"):]}="{v}"' for k, v in anim]
    if classes: out.append(f'class="{" ".join(classes)}"')
    if props: out.append(f'style="{join_style(props)}"')
    for k in a:
        if k not in ("fixed", "overlap", "colStart", "colEnd", "mColStart", "mColEnd", "x", "y", "minHeight", "class", "style"):
            warn(page, f"layer attribute {k} dropped")
    return "<pt-layer" + "".join(" " + o for o in out) + ">"

def anim_fixups(props, pinned, page, what):
    d = dict((k, v) for k, v in props)
    # the old .anim added its transform, filter and parallax to the element's own
    own = any(k in ("transform", "translate", "filter") for k, _ in props)
    if own and "--pt-composition" not in d:
        props.append(["--pt-composition", "add"])
    if pinned and "--pt-parallax" in d:
        # the old fixed-layer parallax moved relative to the section, not at an exact speed
        props = [["--pt-drift" if k == "--pt-parallax" else k, v] for k, v in props]
    return props

def element_tag(tag, page, pinned_depth):
    """A plain HTML start tag: map anim/fade classes and vars."""
    m = re.match(r"<([\w-]+)", tag)
    name = m.group(1)
    tag = fix_urls(rename_vars(tag))
    cm = re.search(r'class="([^"]*)"', tag)
    if cm:
        classes = map_classes(cm.group(1).split())
        tag = tag[:cm.start()] + f'class="{" ".join(classes)}"' + tag[cm.end():]
        if "pt-anim" in classes:
            sm = re.search(r'style="([^"]*)"', tag, re.S)
            props = style_props(sm.group(1)) if sm else []
            if pinned_depth and not any(k in ("--pt-timeline", "--pt-transform-timeline") for k, _ in props):
                # inside a fixed layer the old .anim still ran on its own view() timeline
                props.append(["--pt-timeline", "view()"])
                if any(k == "--pt-parallax" for k, _ in props):
                    warn(page, f"<{name}> with parallax inside a pinned layer; check by hand")
            props = anim_fixups(props, False, page, f"<{name}>")
            new = f'style="{join_style(props)}"'
            if sm:
                tag = tag[:sm.start()] + new + tag[sm.end():]
            elif props:
                tag = tag.replace(f"<{name}", f"<{name} {new}", 1)
    # Svelte-only attributes
    tag = re.sub(r"\s(on|bind|class):[\w-]+(=\{[^}]*\})?", "", tag)
    if "{" in re.sub(r'style="[^"]*"', "", tag):
        warn(page, f"expression left in {tag[:80]}")
    return tag

def convert(page, svelte):
    s = re.sub(r"<!--.*?-->", "", svelte, flags=re.S)
    s = re.sub(r"<script[^>]*>.*?</script>", "", s, flags=re.S)
    s = re.sub(r"<svelte:head>.*?</svelte:head>", "", s, flags=re.S)
    s = re.sub(r"<svelte:window[^>]*/>", "", s)
    s = re.sub(r"<audio\b.*?</audio>", "", s, flags=re.S)
    # page-level <style> (Svelte-scoped) becomes a head style
    head_styles = []
    out, i, stack, pinned_depth = [], 0, [], 0
    while i < len(s):
        if s[i] != "<":
            j = s.find("<", i)
            j = len(s) if j < 0 else j
            out.append(s[i:j])
            i = j
            continue
        if s.startswith("<style", i):
            j = s.index("</style>", i) + len("</style>")
            block = s[i:j]
            css = re.sub(r":global\(([^)]*)\)", r"\1", block)
            css = css.replace("@keyframes -global-", "@keyframes ")
            css = fix_urls(rename_vars(css))
            if not stack:
                head_styles.append(re.sub(r"</?style[^>]*>", "", css))
            else:
                out.append(css)
            i = j
            continue
        j = scan_tag(s, i)
        tag = s[i:j]
        m = re.match(r"</?([\w:-]+)", tag)
        name = m.group(1)
        closing = tag.startswith("</")
        selfclosing = tag.endswith("/>")
        inner = tag[len(name) + 1: -2 if selfclosing else -1]
        if name in ("BgTrack",):
            pass
        elif name == "Textblock":
            out.append(textblock(parse_attrs(inner), page))
        elif name == "Clowntales":
            out.append(clowntales(parse_attrs(inner)))
        elif name == "Video":
            out.append(video(parse_attrs(inner)))
        elif name == "NextPage":
            out.append(nextpage(parse_attrs(inner)))
        elif name in ("SectionWrap", "LayerWrap"):
            if closing:
                out.append(f"</{stack.pop()}>")
            else:
                attrs = parse_attrs(inner)
                names = [k for k, _, _ in attrs]
                timed = name == "SectionWrap" or "toggleVis" in names
                el = "pt-frame pt-frame--fade" if timed else "pt-frame"
                extra = wrap_attrs(attrs, page, timed)
                out.append(f"<{el}{' timed' if timed else ''}" + "".join(" " + e for e in extra) + ">")
                stack.append(el)
        elif name == "Layer":
            if closing:
                out.append("</pt-layer>")
                if stack.pop() == "pinned": pinned_depth -= 1
            else:
                attrs = parse_attrs(inner)
                pinned = any(k == "fixed" for k, _, _ in attrs)
                out.append(layer(attrs, page, pinned_depth))
                if selfclosing:
                    out.append("</pt-layer>")
                else:
                    stack.append("pinned" if pinned else "layer")
                    if pinned: pinned_depth += 1
        elif name[0].isupper():
            warn(page, f"unknown component <{name}>")
            out.append(tag)
        else:
            out.append(element_tag(tag, page, pinned_depth) if not closing else tag)
        i = j
    body = "".join(out)
    body = re.sub(r"\n\s*\n\s*\n+", "\n\n", body)
    return body.strip(), "\n".join(h.strip("\n") for h in head_styles)

NAV = [(p, t) for p, _, t in PAGES if p != "index"]

def page_html(slug, title, body, css):
    nav = "\n".join(f'        <li><a{" class=\"active\"" if p == slug else ""} href="{p}.html">{t}</a></li>' for p, t in NAV)
    return f"""<!doctype html>
<html lang="en" data-pt-widths="mobile:900.02" style="--pt-full-width-below: 900px"{' class="pt-page-progress"' if slug == 'factory' else ''}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{'Rooster King' if slug == 'index' else title + ' · Rooster King'}</title>
    <link rel="stylesheet" href="../../src/index.css" />
    <link rel="stylesheet" href="rk.css" />
    <style>
{css}
    </style>
  </head>
  <body class="page-{slug}">
    <div class="navScrim"></div>
    <nav>
      <a href="index.html">ROOSTER KING</a>
      <ul>
{nav}
      </ul>
      <button class="hamburger" aria-label="Menu"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960"><path fill="currentColor" d="M120-240v-80h720v80H120Zm0-200v-80h720v80H120Zm0-200v-80h720v80H120Z" /></svg></button>
    </nav>

    <main>
{body}
    </main>

    <div class="scrollnag">Scroll<span class="arrow" style="--duration: 900ms"></span><span class="arrow" style="--duration: 800ms"></span><span class="arrow" style="--duration: 700ms"></span></div>

    <script src="../../dist/portamento.js"></script>
    <script src="rk.js"></script>
  </body>
</html>
"""

# Things the converter can't map, fixed by hand (applied after converting).
NOISE_CSS = """
/* The original set the noise level from the scroll position in JS (and
   faded the soundtrack with it): nothing until halfway, then up to almost
   full, and off again at the very end. From the page's progress: */
html {
  --rk-noise: calc(clamp(0, (var(--pt-page-progress) - 0.5) * 2, 1) * clamp(0, (0.98 - var(--pt-page-progress)) * 1e5, 1));
}
"""
MANUAL = {
    # Svelte's scoped selectors weighed differently; this one won there
    "about": [(".signature__name {", ".clowntext .signature__name {")],
    "factory": [
        ('style={`--fps:36; --width:3rem; image-rendering: pixelated; mix-blend-mode: hard-light; opacity:${noiseLevel}; ${!noiseLevel ? "display:none;" : ""}`}',
         'style="--fps: 36; --width: 3rem; image-rendering: pixelated; mix-blend-mode: hard-light; opacity: var(--rk-noise)"'),
        ('style="` z-index: 9; background: rgba(127,127,127, ${noiseLevel})"', 'style="z-index: 9; background: rgb(127 127 127 / var(--rk-noise))"'),
        ("img/factory/Family Photos.jpg", "img/factory/Family%20Photos.jpg"),
    ],
}

def main():
    os.makedirs(OUT, exist_ok=True)
    assets = set()
    for slug, path, title in PAGES:
        svelte = open(os.path.join(SRC, path)).read()
        body, css = convert(slug, svelte)
        for old, new in MANUAL.get(slug, []):
            if old not in body + css:
                warn(slug, f"manual fix not applied: {old[:60]}")
            body, css = body.replace(old, new), css.replace(old, new)
        if slug == "factory":
            css = NOISE_CSS + css
        html = page_html(slug, title, body, css)
        open(os.path.join(OUT, f"{slug}.html"), "w").write(html)
        for m in re.finditer(r"""(?:src=["']|url\(["']?)(img/[^"')]+?)["')]""", html):
            assets.add(m.group(1).replace("%20", " "))
    json.dump(sorted(assets), open(os.path.join(OUT, ".assets.json"), "w"), indent=0)
    print(f"{len(assets)} assets referenced")
    print("\n".join(warnings) or "no warnings")

main()
