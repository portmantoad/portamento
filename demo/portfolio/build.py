"""Writes index.html's project collages from the table below: python3 build.py

Each collage is a <pt-group> as tall as a multiple of the grid's body width,
holding one overlap layer per image. A layer's columns place the image on the
12-column grid (2 to 13 is the body), and translate-y sets its top as a share
of the collage's height (align-y 0 puts the image at the layer's top). Phone
values (below 651px, named "phone" on <html>) and desktop values become width
maps. A drifting image moves 75px either way as it crosses the screen, as
Rellax's speed 1.5 did.
"""
import re

PARALLAX = 'y-start="75px" y-end="-75px"'

# name: (desktop height, phone height) as multiples of the body width,
#       [(src, classes, (cs, ce, top), (phone cs, ce, top), drifts, alt)]
# top is a fraction of the body width; it becomes a share of the height.
COLLAGES = {
    "ganaz": ((0.75, 1.10), [
        ("ganaz_cover.jpg", "", (4, 13, 0.083), (4, 13, 0.0), False, "A farm worker using her phone"),
        ("ganaz_1.jpg", "website", (2, 9, 0.167), (2, 10, 0.40), False, "Ganaz's admin interface"),
        ("ganaz_2.png", "website", (5, 7, 0.361), (10, 13, 0.50), True, "Ganaz's mobile interface"),
    ]),
    "pinepoint": ((1.24, 2.62), [
        ("pinepoint-1.jpeg", "", (2, 7, 0.0), (2, 11, 0.0), False, "A watercolour of Pine Point's last sign"),
        ("pinepoint-2.jpeg", "website", (7, 12, 0.05), (6, 13, 0.45), False, "The project's title screen"),
        ("pinepoint-3.jpeg", "website", (3, 7, 0.30), (2, 9, 0.78), False, "A page about the town's planning"),
        ("pinepoint-4.jpeg", "website", (8, 13, 0.33), (7, 13, 1.05), True, "A collage of yearbook photos"),
        ("pinepoint-5.jpeg", "website", (2, 6, 0.56), (2, 8, 1.30), False, "A page of memories over a photo of an empty room"),
        ("pinepoint-6.jpeg", "website", (6, 10, 0.61), (7, 13, 1.55), False, "A freight train beside a burning sky"),
        ("pinepoint-7.jpeg", "website", (10, 13, 0.64), (2, 9, 1.80), False, "A grid of home-video stills"),
        ("pinepoint-10.jpg", "", (3, 12, 0.84), (2, 13, 2.13), False, "The project's festival laurels"),
    ]),
    "expertise": ((0.75, 1.16), [
        ("expertise_logo.svg", "", (2, 6, 0.083), (10, 13, 0.68), False, "Expertise"),
        ("expertise_1.jpg", "website", (7, 12, 0.0), (5, 12, 0.0), False, "An Expertise review page"),
        ("expertise_2.jpg", "website", (8, 13, 0.278), (3, 10, 0.46), True, "Another Expertise review page"),
    ]),
    "pitbull": ((0.785, 1.05), [
        ("pitbulls_lips.jpg", "", (5, 12, 0.167), (6, 13, 0.24), False, ""),
        ("pitbull_1.png", "", (3, 7, 0.0), (2, 7, 0.0), True, "Pitbull's Facebook post of the album cover"),
        # full width on phones, so the comment can be read
        ("pitbull_2.png", "", (8, 12, 0.056), (2, 13, 0.89), False, "A comment on the post"),
    ]),
    "echo": ((0.88, 1.42), [
        ("echo-2.png", "", (2, 9, 0.0), (2, 13, 0.0), False, "Echo extends your senses and allows you to reveal images and audio hidden on an alternate plane"),
        ("echo-1.jpg", "", (8, 13, 0.27), (5, 13, 0.38), True, "Light through blinds on a wall"),
        ("echo-3.jpg", "", (2, 10, 0.42), (2, 11, 0.70), False, "The gallery during the show"),
        ("echo-4.jpg", "", (8, 12, 0.58), (6, 13, 0.95), False, "Presenting at Tribeca Hacks"),
    ]),
    "orchard": ((0.632, 1.04), [
        ("orchard_1.jpg", "website", (2, 9, 0.0), (2, 11, 0.0), False, "The Orchard's homepage"),
        ("orchard_2.jpg", "website", (10, 13, 0.056), (9, 13, 0.12), False, "An Orchard sign-in page"),
        ("orchard_3.jpg", "website", (7, 13, 0.278), (4, 13, 0.42), True, "An Orchard profiles page"),
        ("orchard_style1.png", "", (2, 6, 0.444), (2, 7, 0.86), False, "Part of The Orchard's style guide"),
    ]),
    "localore": ((0.86, 1.22), [
        ("localore_1.gif", "website", (2, 10, 0.0), (2, 12, 0.0), False, "Localore's map of projects"),
        ("localore_2.gif", "website", (6, 13, 0.26), (4, 13, 0.40), True, "The map, with a region highlighted"),
        ("localore_3.gif", "website", (3, 9, 0.52), (2, 10, 0.80), False, "A project's page on the map"),
    ]),
    # Wall Cloud's embed is desktop-only; on phones its three stills overlap
    "wallcloud": ((None, 1.04), [
        ("wallcloud_1.gif", "website", None, (2, 10, 0.0), False, "Wall Cloud's title spread"),
        ("wallcloud_2.jpg", "website", None, (5, 13, 0.30), False, "A spread of a storefront at night"),
        ("wallcloud_3.gif", "website", None, (3, 9, 0.64), False, "A spread through a rainy window"),
    ]),
}


def mapped(phone, desktop):
    return str(desktop) if phone == desktop else f"phone:{phone} phone:{desktop}"


def pct(top, height):
    return f"{round(100 * top / height, 1)}%"


def collage(name):
    (dh, ph), items = COLLAGES[name]
    phone_only = dh is None
    height = (
        f"calc(var(--pt-body-width) * {ph})" if phone_only
        else f"phone:calc(var(--pt-body-width) * {ph}) phone:calc(var(--pt-body-width) * {dh})"
    )
    cls = "collage only-phone" if phone_only else "collage"
    out = [f'<pt-group class="{cls}" id="{name}" min-height="{height}">']
    for src, classes, d, p, drifts, alt in items:
        d = d or p
        attrs = [
            "overlap",
            f'col-start="{mapped(p[0], d[0])}"',
            f'col-end="{mapped(p[1], d[1])}"',
            'align-x="0" align-y="0"',
            f'translate-y="{mapped(pct(p[2], ph), pct(d[2], dh or ph))}"',
        ]
        if drifts:
            attrs.append(PARALLAX)
        img_cls = f' class="{classes}"' if classes else ""
        out.append(f'  <pt-layer {" ".join(attrs)}><img{img_cls} src="img/{src}" alt="{alt}" loading="lazy"></pt-layer>')
    out.append("</pt-group>")
    return "\n".join(out)


html = open("index.html").read()
for name in COLLAGES:
    html, n = re.subn(
        rf"<!-- collage:{name} -->.*?<!-- /collage:{name} -->",
        lambda m, name=name: f"<!-- collage:{name} -->\n{collage(name)}\n<!-- /collage:{name} -->",
        html,
        flags=re.S,
    )
    assert n == 1, f"no collage:{name} markers in index.html"
open("index.html", "w").write(html)
print("wrote", ", ".join(COLLAGES))
