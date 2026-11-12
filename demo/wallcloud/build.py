#!/usr/bin/env python3
"""Writes demo/wallcloud/index.html: Wall Cloud (Young Unknowns, 2013), a
"media book" that set the song "I Want to Lose" to a poem and still
images, turned from a book you click through into one you scroll.

The original advanced a page at a time (next, previous, arrow keys), two
tracks in step: the pictures sliding in from the right, some with frames
inside them fading in turn, and the poem fading a stanza at a time. 17
pages. Here each page is a screen of scrolling, gliding, not snapping:

- One <pt-section>, 17 screens tall. Everything is a pinned layer animated
  on the section's timeline, so the scroll is the page turn: page k rests
  at (k - 1)/16 of the way through, and the turn to the next happens over
  the middle 70% of the scroll between them, following the hand.
- Pictures slide in from the right and out to the left (x-start, x-hold,
  x-end); the frames inside them fade in and out on their pages.
- Stanzas fade in and out on theirs, on Wall Cloud's own watercolor strokes
  (<pt-text lines="watercolor">), placed where the original's focal points
  put them (align-x / align-y).
- Its filmstrips are <pt-filmstrip>s; the glitch strips shuffle.
- The poem's text, line breaks and indents are read from the original's
  HTML (WALLCLOUD, or ~/Downloads/wallcloud-master/wallcloud).

    python3 demo/wallcloud/build.py
"""
import html
import os
import re

OUT = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get("WALLCLOUD", os.path.expanduser("~/Downloads/wallcloud-master/wallcloud"))
PAGES = 17


def at(k, f=0.0):
    """How far through the book page k is (1 to 17), plus f of a page, as a contain range %."""
    return max(0.0, min(100.0, (k - 1 + f) / (PAGES - 1) * 100))


def turn(k):
    """The turn from page k to k + 1: the middle 70% of the scroll between them."""
    return f"contain {at(k, 0.15):.3f}% contain {at(k, 0.85):.3f}%"


def slide(content, first, last, cls="", out="slide"):
    """A picture on pages first to last: slides in from the right as `first`
    turns up (unless it's the first page), and out to the left after `last`
    (or fades, out="fade")."""
    anim = {"x-start": "0%" if first == 1 else "100%", "x-hold": "0%", "in-range": turn(max(1, first - 1))}
    if last < PAGES:
        if out == "fade":
            anim.update({"x-end": "0%", "opacity-start": "1", "opacity-hold": "1", "opacity-end": "0", "out-range": turn(last)})
        else:
            anim.update({"x-end": "-100%", "out-range": turn(last)})
    else:
        anim["x-end"] = "0%"
        anim["out-range"] = turn(PAGES)
    a = "".join(f' {k}="{v}"' for k, v in anim.items())
    return f'<pt-layer pinned class="pic {cls}"><pt-anim{a}>{content}</pt-anim></pt-layer>'


def fades(content, first, last, cls="", fade_in=True, style=""):
    """Something on pages first to last, fading in as `first` turns up and out after `last`."""
    a = {"opacity-start": "0" if fade_in and first > 1 else "1", "opacity-hold": "1",
         "opacity-end": "0" if last < PAGES else "1",
         "in-range": turn(max(1, first - 1)), "out-range": turn(min(last, PAGES))}
    attrs = "".join(f' {k}="{v}"' for k, v in a.items())
    s = f' style="{style}"' if style else ""
    return f'<pt-anim class="{cls}"{attrs}{s}>{content}</pt-anim>'


def bg(src, pos="center", extra=""):
    return f'<div class="fill" style="background-image: url(img/{src}); background-position: {pos};{extra}"></div>'


def film(src, frames, fps=10, shuffle=False, style=""):
    sh = " shuffle" if shuffle else ""
    s = f' style="{style}"' if style else ""
    return f'<pt-filmstrip class="fill" src="img/{src}" frames="{frames}" fps="{fps}" fit="cover"{sh}{s}></pt-filmstrip>'


# ---------------------------------------------------------------- the poem --

page = open(os.path.join(SRC, "index.html"), encoding="utf-8").read()
stanzas = []
for m in re.finditer(r'<p class="textBlock focalpoint pre([^"]*)"([^>]*)>(.*?)</p>', page, re.S):
    cls, attrs, body = m.group(1).split(), m.group(2), m.group(3)
    left = re.search(r'data-focus-left="([\d.]+)"', attrs)
    top = re.search(r'data-focus-top="([\d.]+)"', attrs)
    if "stroked" in cls:  # the whole paragraph is one stroked line
        body = f'<span class="stroked">{body.strip()}</span>'
    body = body.strip("\n")
    stanzas.append({
        "x": float(left.group(1)) if left else 0.5,
        "y": float(top.group(1)) if top else 0.5,
        "light": "hurricane" in cls,
        "body": re.sub(r'<span class="stroked">', "<span>", body),
    })
assert len(stanzas) == 14, len(stanzas)


def stanza(s, k):
    color = 'color="#fff"' if s["light"] else 'color="rgb(8, 0, 57)"'
    cls = "stanza stanza--light" if s["light"] else "stanza"
    text = f'<pt-text class="{cls}" lines="watercolor" {color} reveal="none" clip-text="false" leading="0">{s["body"]}</pt-text>'
    return (f'<pt-layer pinned align-x="{s["x"]:g}" align-y="{s["y"]:g}" class="words">'
            + fades(text, k, k) + "</pt-layer>")


# ------------------------------------------------------------ the pictures --

L = []
# 1–2: the glitch strip, Meredith's silhouette over it, then the sidewalk
L.append(slide(
    film("glitch_strip.jpg", 8, shuffle=True)
    + fades(bg("meredith_silohuette.png", extra=" background-color: rgba(40, 30, 70, 0.6)"), 1, 1, "fill")
    + fades(bg("meredith_sidewalk-bw.png"), 2, 2, "fill"),
    1, 2))
L.append(slide(film("window-strip.jpg", 5), 3, 3))
L.append(slide(bg("carwash.jpg"), 4, 4))
L.append(slide(bg("gate.jpg"), 5, 5))
L.append(slide(
    '<div class="wok"><img src="img/wok-base.jpg" alt="">'
    '<pt-filmstrip src="img/wok-strip.jpg" frames="4" fps="6" class="wok__strip"></pt-filmstrip></div>',
    6, 6))
# 7: Meredith, blurred, and a strange texture coming up over her
L.append(slide(bg("meredith_blurry.jpg") + fades(bg("texture-optim.png"), 7, 7, "fill"), 7, 7))
L.append(slide(bg("halal.jpg"), 8, 8))
L.append(slide(bg("street.jpg"), 9, 9))
# 10–13: snow falling (10–12), and over it in turn the gate, the water, the car
L.append(slide(
    fades(film("snowfall-strip.jpg", 5), 10, 12, "fill", fade_in=False)
    + fades(bg("meredith_gate.png", "80% 0%"), 11, 11, "fill")
    + fades(bg("meredith_gate-water.jpg", "80% 0%"), 12, 12, "fill")
    + fades(bg("auto-color.jpg"), 13, 13, "fill"),
    10, 13))
L.append(slide(film("train-strip.jpg", 7), 14, 14))
# 15: the coloured buildings slide in, and fade away
L.append(slide(bg("colorbuildings.jpg"), 15, 15, out="fade"))
# 16–17: the glitch, faint, fading in; darkening on the last page
L.append(f'<pt-layer pinned class="pic">'
         + fades(film("glitch_strip.jpg", 8, shuffle=True, style="opacity: 0.2")
                 + fades('<div class="fill" style="background-color: rgba(50, 46, 51, 0.8)"></div>', 17, 17, "fill"),
                 16, 17, "fill")
         + "</pt-layer>")

# --------------------------------------------------------------- the words --

W = []
# 1–2: the band's name
W.append('<pt-layer pinned align-x="0.4" align-y="0.55" class="words">'
         + fades('<img class="logo" src="img/young-unknowns.png" alt="Young Unknowns">', 1, 2) + "</pt-layer>")
for i, s in enumerate(stanzas):
    W.append(stanza(s, 3 + i))
# 17: the credits
W.append('<pt-layer pinned class="words">'
         + fades('<img class="credits" src="img/credits.png" alt="Wall Cloud: a media book by Young Unknowns. Poem, music, images.">', 17, 17)
         + "</pt-layer>")

assert 3 + len(stanzas) == 17

shell = open(os.path.join(OUT, "page.html"), encoding="utf-8").read()
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(
    shell.replace("<!-- PAGES -->", "\n".join(["<!-- the pictures -->", *L, "", "<!-- the words -->", *W])))
print(f"{len(L)} pictures, {len(W)} words")
