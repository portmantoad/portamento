#!/usr/bin/env python3
"""Writes demo/wallcloud/index.html: Wall Cloud (Young Unknowns, 2013), a
"media book" that set the song "I Want to Lose" to a poem and still
images, turned from a book you click through into one you scroll.

The original advanced a page at a time (next, previous, arrow keys), two
tracks in step: pictures sliding in from the right, some with frames inside
them fading in turn, and the poem fading in a stanza at a time. 17 pages.
Here the two tracks part ways:

- The poem scrolls: each stanza is ordinary text in the page, a screen
  each, placed across it where the original's focal points put it, on Wall
  Cloud's own watercolor strokes, wiping in a line at a time as you scroll
  to them (<pt-text strokes="watercolor">).
- The pictures stay behind it and turn as the original's did, by
  themselves, once you reach them: each picture's span of pages is a timed
  <pt-frame scene> (a chapter), and its picture, a pinned layer, slides in from
  the right as the chapter crosses the middle of the screen, and out to the
  left as it leaves (from the left and back out to the right, scrolling
  up: a scroll-driven flag says which side of the chapter you're on). The
  frames inside a picture fade in on their own pages: each page is a timed
  section of its own, nested in its chapter.
- Its animations are <pt-filmstrip>s (the glitch strips shuffle).
- The poem's text, line breaks and indents are read from the original's
  HTML (WALLCLOUD, or ~/Downloads/wallcloud-master/wallcloud).

    python3 demo/wallcloud/build.py
"""
import os
import re

OUT = os.path.dirname(os.path.abspath(__file__))
SRC = os.environ.get("WALLCLOUD", os.path.expanduser("~/Downloads/wallcloud-master/wallcloud"))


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



def words(s):
    """A stanza: a screen of the page, placed across it as the original placed it."""
    color = 'color="#fff"' if s["light"] else 'color="rgb(8, 0, 57)"'
    cls = "stanza stanza--light" if s["light"] else "stanza"
    return (f'<pt-layer class="words" align-x="{s["x"]:g}" align-y="{s["y"]:g}" min-height="100lvh">'
            f'<pt-text class="{cls}" strokes="watercolor" {color} reveal="wipe" leading="0">{s["body"]}</pt-text>'
            "</pt-layer>")


def page(k, text="", over="", over_duration=None):
    """Page k: its words, scrolling, and anything that fades in over the picture on it."""
    o = ""
    if over:
        d = f' fade-duration="{over_duration}"' if over_duration else ""
        o = f'<pt-layer pinned class="over"{d}>{over}</pt-layer>'
    t = text or '<pt-layer class="words" min-height="100lvh"></pt-layer>'
    return f'<pt-frame triggered class="page" data-page="{k}">{o}{t}</pt-frame>'


def chapter(picture, pages, turn="slide"):
    """A picture and the pages it's behind: it turns (slides; or, turn="fade",
    fades in; "fadeout", slides in and fades out) as the chapter crosses the
    middle of the screen."""
    return (f'<pt-frame triggered class="chapter chapter--{turn}"><div class="side">'
            f'<pt-layer pinned class="pic">{picture}</pt-layer>' + "".join(pages) + "</div></pt-frame>")


S = stanzas
C = []
logo = '<pt-layer class="words" align-x="0.4" align-y="0.55" min-height="100lvh"><img class="logo" src="img/young-unknowns.png" alt="Young Unknowns: Wall Cloud"></pt-layer>'
credits = '<pt-layer class="words" min-height="100lvh"><img class="credits" src="img/credits.png" alt="Wall Cloud. Music by Meredith Meyer (mixing by Merritt Jacob). Poem by Matthew Price. Media book by Drew Schorno."></pt-layer>'

# 1–2: the glitch strip; Meredith's silhouette over it, then the sidewalk
C.append(chapter(film("glitch_strip.jpg", 8, shuffle=True), [
    page(1, logo, bg("meredith_silohuette.png", extra=" background-color: rgba(40, 30, 70, 0.6)"), "1.5s"),
    page(2, "", bg("meredith_sidewalk-bw.png")),
]))
C.append(chapter(film("window-strip.jpg", 5), [page(3, words(S[0]))]))
C.append(chapter(bg("carwash.jpg"), [page(4, words(S[1]))]))
C.append(chapter(bg("gate.jpg"), [page(5, words(S[2]))]))
C.append(chapter(
    '<div class="wok"><img src="img/wok-base.jpg" alt="">'
    '<pt-filmstrip src="img/wok-strip.jpg" frames="4" fps="6" class="wok__strip"></pt-filmstrip></div>',
    [page(6, words(S[3]))]))
# 7: Meredith, blurred, and a strange texture slowly coming up over her
C.append(chapter(bg("meredith_blurry.jpg"), [page(7, words(S[4]), bg("texture-optim.png"), "5s")]))
C.append(chapter(bg("halal.jpg"), [page(8, words(S[5]))]))
C.append(chapter(bg("street.jpg"), [page(9, words(S[6]))]))
# 10–13: snow falling, and over it in turn the gate, the water, the car
C.append(chapter(film("snowfall-strip.jpg", 5), [
    page(10, words(S[7])),
    page(11, words(S[8]), bg("meredith_gate.png", "80% 0%"), "2.5s"),
    page(12, words(S[9]), bg("meredith_gate-water.jpg", "80% 0%"), "2.5s"),
    page(13, words(S[10]), bg("auto-color.jpg"), "2.5s"),
]))
C.append(chapter(film("train-strip.jpg", 7), [page(14, words(S[11]))]))
# 15: the coloured buildings slide in, and fade away
C.append(chapter(bg("colorbuildings.jpg"), [page(15, words(S[12]))], turn="fadeout"))
# 16–17: the glitch, faint, fading in; darkening for the credits
C.append(chapter(film("glitch_strip.jpg", 8, shuffle=True, style="opacity: 0.2"), [
    page(16, words(S[13])),
    page(17, credits, '<div class="fill" style="background-color: rgba(50, 46, 51, 0.8)"></div>', "2.5s"),
], turn="fade"))

shell = open(os.path.join(OUT, "page.html"), encoding="utf-8").read()
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(shell.replace("<!-- PAGES -->", "\n".join(C)))
print(f"{len(C)} chapters, {sum(c.count('class=\"page\"') for c in C)} pages")
