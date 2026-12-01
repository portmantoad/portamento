#!/usr/bin/env python3
"""Writes demo/paris/index.html: the Paris page of Poison Cookie (Bearded
Ladies Cabaret, 2020), ported from its Gatsby/React source to portamento.

A hand port, kept as a script because the page is ~40 sections of the same
few pieces. How the original's parts map:

- ScrollSections (a perspective-3D scroll box) → a stack of <pt-frame scene>s,
  each at least min(120vw, 115vh) tall, as the original sized them.
- <Parallax speed> → an overlapping <pt-layer> with a <pt-anim parallax>.
  The original's speeds were depths in a perspective of 8px: its layers
  moved at 8 / (8 - speed) of the page, slower ones behind. portamento
  wants 1 and up in normal flow, so the depths are kept relative: the
  deepest layer moves with the page and the nearer ones faster.
- <Positioner x y padding> → the layer's align-x / align-y (the same
  fractions of the leftover space) and padding.
- <Postcard> → a card with its paper texture and mask, a small random tilt
  and margin (seeded, so the same every load).
- <Scrim> → a poster behind the section, cut with the torn-edge mask at a
  random offset, so no two tears match.
- <Curtains> → two curtains that open as the section comes into view: from
  the section's own --pt-in-view, timed, so no script.
- <CanvasBlend> (images blended into the page by canvas) → the same art
  unblended once into transparent WebP (clouds, the TV frame).
- <VideoPlayer> (react-player) → a thumbnail that becomes a YouTube player
  when clicked, and goes back to its thumbnail when scrolled away.

    python3 demo/paris/build.py
"""
import html
import os
import random

OUT = os.path.dirname(os.path.abspath(__file__))


def depth(speed):
    """The original's perspective speed as portamento parallax (see above)."""
    s = float(speed)
    return round(min(1.45, max(1.0, 1 + (s + 6) * 0.035)), 3)


rng = random.Random(7)


def attrs(**kw):
    return "".join(f' {k.replace("_", "-")}="{v}"' for k, v in kw.items() if v is not None)


def layer(content, speed=None, x=None, y=None, pad=None, offset=None, cols=None, style=""):
    """An overlapping layer: content placed at (x, y), moving at the depth's speed.
    On phones (below 700px, where the collages stack) it spans the screen, or
    the body width for text; `cols` are its desktop columns."""
    if offset:
        content = f'<div style="translate: 0 {float(offset) * 100:g}%">{content}</div>'
    if speed is not None:
        content = f'<pt-anim parallax="{depth(speed)}">{content}</pt-anim>'
    # a backdrop (a torn poster, a painted wall): behind the section, not a layer
    if 'class="scrim"' in content or 'class="aumagique"' in content:
        return f'<div class="backdrop">{content}</div>'
    text = 'class="paper"' in content or "fullscreen-quote" in content
    phone = (2, 13) if text else (1, 14)
    a, b = cols or (1, 14)
    col = {"col_start": f"phone:{phone[0]} phone:{a}", "col_end": f"phone:{phone[1]} phone:{b}"}
    # nearer layers over deeper ones, as the original's z-index by speed
    # (kept positive, so nothing drops behind the page's own backdrop)
    z = f"z-index: {round(100 + float(speed) * 10)};" if speed is not None else ""
    s = (f"padding: {pad};" if pad else "") + z + style
    return f'<pt-layer overlap{attrs(align_x=x, align_y=y, **col)}{attrs(style=s) if s else ""}>{content}</pt-layer>'


def flow(content, style=""):
    """A layer in the section's flow (its height counts)."""
    return f'<pt-layer{attrs(style=style) if style else ""}>{content}</pt-layer>'


def video(ids, thumb, aspect=1280 / 720, fullscreen=False, style=""):
    ids = [ids] if isinstance(ids, str) else ids
    cls = "video video--fullscreen" if fullscreen else "video"
    return (
        f'<div class="{cls}" data-ids="{",".join(ids)}" style="--aspect: {aspect:.4f};{style}">'
        f'<button class="video__play" type="button" aria-label="Play the video">'
        f'<img src="img/thumbs/{thumb}" alt="" loading="lazy"><span class="video__icon"></span></button></div>'
    )


def postcard(inner, card=1, mask=1, alt=None, caption=None, style=""):
    tilt = rng.uniform(-1.3, 1.3)
    margin = 4 + rng.random() * 4
    flip = {"1": "scale(-1, 1)", "2": "scale(1, -1)", "3": "scale(-1, -1)"}.get(str(alt), "none")
    m = "card2_mask.png" if str(mask) == "2" else "card_mask.png"
    cap = f"<figcaption>{caption}</figcaption>" if caption else ""
    return (
        f'<figure class="postcard" style="--tilt: {tilt:.2f}deg; --margin: {margin:.2f}%;{style}">'
        f'<img class="postcard__card" src="img/card{card}.jpg" alt="" style="mask-image: url(img/{m}); -webkit-mask-image: url(img/{m}); transform: {flip}">'
        f"{inner}{cap}</figure>"
    )


def picture(src, width=None, height=None, x=0.5, y=0.5, rotate=None, mask=None, fit="contain",
            background="#eeddbc", shadow=True, padding=None, alt="", style=""):
    if mask == 1:
        mask = "img/paper_mask.png"
    if mask == 2:
        mask = "img/paper-smooth_mask.png"
    x, y = float(x), float(y)
    # (fr can't be calculated, so the fractions are written out)
    box = ((f"width: {width};" if width else "") + (f"height: {height};" if height else "")
           + f"grid-template-columns: minmax(0, {x:g}fr) auto minmax(0, {1 - x:g}fr);"
           + f"grid-template-rows: minmax(0, {y:g}fr) auto minmax(0, {1 - y:g}fr);" + style)
    img = f"background: {background};" + (f"max-height: {height};" if height else "")
    if fit == "cover":
        img += "width: 100%;" + (f"height: {height};" if height else "")
    if mask:
        img += f"mask-image: url({mask}); -webkit-mask-image: url({mask}); mask-size: 100% 100%; -webkit-mask-size: 100% 100%;"
    else:
        img += "border-radius: 4px;" + ("box-shadow: 0 1px 5px rgba(0, 0, 0, 0.15);" if shadow else "")
    if padding:
        img += f"padding: {padding};"
    img += f"object-fit: {fit}; object-position: {float(x) * 100:g}% {float(y) * 100:g}%;"
    if rotate:
        img += f"rotate: {rotate}deg;"
    return f'<div class="picture" style="{box}"><img src="{src}" alt="{html.escape(alt)}" loading="lazy" style="{img}"></div>'


def title(src, width="calc(30vw + 150px)", alt=""):
    return picture(src, width=width, background="transparent", shadow=False, alt=alt)


def scrim(image=None, offset=None, style=""):
    o = rng.random() if offset is None else float(offset)
    img = image or "img/scrim.jpg"
    return f'<div class="scrim" style="background-image: url({img}); --offset: {o:.3f};{style}"></div>'


def paper(heading, text, style=""):
    return f'<div class="paper" style="{style}"><h2>{heading}</h2>{text}</div>'


def quote(text, who, light=False, border=False):
    b = '<div class="bigborder"></div>' if border else ""
    return (
        f'<div class="fullscreen-quote"><figure class="quote"{attrs(style="color: #fff" if light else None)}>'
        f"<q>{text}</q><figcaption>&mdash;&ensp;{who}</figcaption></figure>{b}</div>"
    )


CURTAINS = (
    '<div class="backdrop curtains" aria-hidden="true">'
    '<div class="curtain curtain--left"><img src="img/curtain-outer.png" alt=""></div>'
    '<div class="curtain curtain--right"><img src="img/curtain-outer.png" alt=""></div>'
    "</div>"
)


def section(*layers, min_height=None, max_height=None, timed=False, cls=""):
    # (on phones a collage's layers stack, in order, so they don't cover each
    # other; the section can then be as tall as they need)
    collage = sum(l.startswith("<pt-layer overlap") for l in layers) > 1
    style = (f"min-height: {min_height};" if min_height else "") + (f"max-height: {max_height};" if max_height else "")
    t = " timed trigger-inset=\"30dvh\" fade-duration=\"1.6s\"" if timed else ""
    t += ' stack-below="700px"' if collage else ""
    c = f' class="sect {cls}"'.replace(" \"", "\"")
    return f'<pt-frame scene{c}{t}{attrs(style=style) if style else ""}>\n  ' + "\n  ".join(layers) + "\n</pt-frame>"


SCREEN = "calc(100vh - 40px)"
# (the original's placeholder, where these two panels' text was still to come)
LOREM = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum"

# ---------------------------------------------------------------- the page --

S = []

# 1. Bienvenue à Paris, over drifting clouds
S.append(section(
    '<div class="backdrop clouds clouds--far"><div class="clouds__strip"><img src="img/clouds-tint.webp" alt=""><img src="img/clouds-tint.webp" alt=""></div></div>',
    '<div class="backdrop clouds clouds--near"><div class="clouds__strip"><img src="img/clouds-white.webp" alt=""><img src="img/clouds-white.webp" alt=""></div></div>',
    layer(picture("img/paris/bienvenue-a-paris.png", width="calc(200px + 20vw)", rotate=-25, shadow=False, background="transparent", alt="Bienvenue à Paris"), speed=2, x=0.1, y=0.1, pad="8vh 0 0"),
    layer(postcard(video("qdU_IKxIhAk", "cat_streeter.jpg")), speed=-2, x=0.6, y=0.6),
    min_height=SCREEN))

S.append(section(
    layer(scrim("img/paris/poster-kitties.jpg", style="background-position: center bottom")),
    layer(postcard(video("ZS8zlMNmTEU", "00_intro_cat-litter_V2.jpg"), card=1, mask=2, alt=3), speed=2)))

S.append(section(layer(title("img/paris/titles_firstcabaret.png", alt="The first cabaret"), speed=-4), min_height=SCREEN))

S.append(section(layer(postcard(video("LkdWOkpCuTw", "wig_shop.jpg"), card=2, mask=2), speed=-2, x=0.6, y=0.5)))

S.append(section(
    layer(scrim("img/paris/poster-2.jpg", style="background-position: right center"), speed=1),
    layer(postcard(video("9IJph4x7ySg", "00_CemetaryV3.jpg"), card=2, mask=2), speed=2, x=0.4, y=0.4)))

S.append(section(layer(postcard(video("T6nNI2Nw9a0", "00_strongman_chat_noir-v3.jpg"), card=1, mask=2, alt=3), speed=-5, x=0.7, y=0.4)))

S.append(section(
    layer('<img class="where" src="img/paris/wherearetheynow.png" alt="Where are they now?">', speed=-4, x=1, y=0.15, pad="3.5vh"),
    layer(picture("img/paris/famouspeople_eric-satie.jpg", height="110vh", width="25vw", y=0.3, rotate=-1, alt="Erik Satie"), speed=0, x=0, pad="3.5vh"),
    layer(picture("img/paris/famouspeople_toulouse-lautrec.jpg", height="90vh", width="45vw", y=0.8, rotate=2, alt="Henri de Toulouse-Lautrec"), speed=-2.5, x=1, pad="3.5vh"),
    layer(picture("img/paris/famouspeople_andre-gill.jpg", height="90vh", width="40vw", y=0.5, rotate=-2, alt="André Gill"), speed=-6, x=0.4, pad="3.5vh"),
    max_height=SCREEN))

S.append(section(
    layer(picture("img/paris/famouspeople_claude-debussy.jpg", height="90vh", width="35vw", y=0.3, rotate=2, alt="Claude Debussy"), speed=1, x=0.1, pad="3.5vh"),
    layer(picture("img/paris/famouspeople_paul-verlaine.jpg", height="90vh", width="50vw", y=0.0, rotate=2, alt="Paul Verlaine"), speed=-1, x=0.8, pad="3.5vh"),
    max_height=SCREEN))

S.append(section(layer(postcard(video("takA-zY-Tn8", "00_le_mirliton-v2_crop.jpg"), card=2, mask=1, alt=2), speed=-6, x=0.7)))

S.append(section(
    layer(scrim("img/paris/poster-1.jpg")),
    layer(picture("img/paris/bruant.jpg", height="90vh", width="37.5vw", rotate=0.25, x=1, alt="Aristide Bruant"), speed=2, x=0, pad="0 0 0 3.5vh"),
    layer(quote("Those who have come to the world with a silver spoon in their mouths, I revenge myself in insulting them, in "
                "treating them worse than dogs. That makes them laugh to tears; they believe I joke when, often enough, it is a "
                "breeze from the past, miseries submitted to, dirtiness seen, which remounts on my lips and makes me speak as I do.",
                "Aristide Bruant (translated by Richard D. Sonne)", light=True), cols=(7, 14))))

S.append(section(layer(title("img/paris/titles_masteringartoffrenchcabaret.png", width="calc(40vw + 200px)", alt="Mastering the art of French cabaret"), speed=-6, y=0.45), min_height=SCREEN))

S.append(section(
    layer(picture("img/paris/book-1.jpg", width="100vw", height=f"calc({SCREEN} * 1.2)", mask="img/paris/book-1_mask.png", shadow=False, alt="A cookbook"), speed=-4),
    layer(picture("img/paris/recipe_alexandre.jpg", width="calc(27vw + 100px)", rotate=-1, alt="A recipe"), speed=2, x=0.8, y=0.5)))

S.append(section(layer(postcard(video("j9ieAAvYpJU", "00_Musee_Montmartre-v2.jpg"), card=1, mask=2, alt=1), speed=-2)))

S.append(section(
    layer(scrim(offset=0)),
    flow(video("p3GpNMbGbEs", "00_julia_interview-v7.jpg", fullscreen=True)),
    CURTAINS,
    layer('<a class="museum" href="https://museedemontmartre.fr/en/"><span>Visit the Musee Montmartre in person or <u>virtually</u>!</span></a>', speed=2, x=1, offset=0.5),
    timed=True))

S.append(section(
    layer(picture("img/paris/book-2.jpg", width="100vw", height=f"calc({SCREEN} * 1.2)", mask="img/paris/book-2_mask.png", shadow=False, alt="A cookbook"), speed=-5),
    layer(picture("img/paris/recipe_neant.jpg", width="calc(27vw + 100px)", height="90vh", y=0.5, rotate=-1, alt="A recipe"), speed=2, x=0.8, y=0.7)))

S.append(section(layer(postcard(video("-995ptoiNjw", "00_strongman_Lapin-agile_v1.jpg"), card=2, mask=2, alt=3), speed=-2)))

S.append(section(
    layer(scrim()),
    flow(video("Lv5TdkvVx6s", "00_Lapin_agile_interview.jpg", fullscreen=True)),
    CURTAINS, timed=True))

S.append(section(
    layer(scrim("img/paris/poster-guilbert.jpg", style="background-position: center top"), speed=-4),
    layer(postcard(video("RnyJ8nwcuOE", "guilbert.jpg"), card=1, mask=1, alt=2,
                   caption="Madame Arthur is named after a song by one of fin-de-siecle’s most famous chanteuses: Yvette Guilbert"), speed=2, x=1, cols=(1, 8)),
    layer(paper("Yvette Guilbert",
                "Early cabaret was dominated by men. The women and queer artists who would come to dominate the stages in the 20th "
                "century were not yet. Except for one. Yvette Guilbert. She dressed in yellow and wore long black gloves, dyed her "
                "hair red and painted her face white. In a city used to seeing female entertainers as decorative (and silent) "
                "objects, Guilbert refused to be easily categorized. The first in a long line of cabaret women who would stand "
                "still while they performed, the most movement she allowed was a gesture of her arms. She sang more frequently in "
                "music halls (the Moulin Rouge, the Divan Japonois) than cabarets, but frequently took a turn on cabaret stages, and "
                "the intimate, word-driven method of her delivery fits perfectly into the cabaret vernacular. Guilbert wrote her "
                "own songs and sang the songs of others, raunchy ballads, and patter songs. Her poison was of the under-the-sink "
                "variety: songs about domestic disputes and the working class people she grew up with, songs about love, "
                "especially when it went wrong. And more than anything, her poison lay in the fact that men were conflicted about "
                "how to receive her. She was sometimes referred to as the Queen of Paris and sometimes as the Lean Witch. In "
                "cabaret, she was the first, but she wouldn't be the only.",
                style="max-width: 500px; rotate: 1deg"), speed=0, x=0, pad="3.5vh", cols=(9, 14))))

S.append(section(
    layer(postcard(video("bysHS5IqVdI", "00_Other-Minor-Cabarets_v2ab.jpg"), card=2, mask=1, alt=4), speed=2, x=1, cols=(1, 8)),
    layer(postcard(video("jRouAXIvDrw", "00_Other-Minor-Cabarets_v2b.jpg"), card=2, mask=2), speed=-0.5, x=0, cols=(8, 14))))

S.append(section(layer(picture("img/paris/book-3.jpg", width="98vw", height=f"calc({SCREEN} * 1.2)", mask="img/paris/book-3_mask.png", shadow=False, alt="A cookbook"), speed=-6, offset=-0.2)))

S.append(section(layer(title("img/paris/titles_betweenthewars.png", alt="Between the wars"), speed=-4), min_height=f"calc({SCREEN} * 1.5)"))

S.append(section(
    layer(scrim("img/paris/poster-5.jpg"), speed=-1.5),
    layer(paper("Marie Dubas", LOREM,
                style="width: 500px; max-width: 100%; rotate: 1deg"), x=1, pad="3.5vh", cols=(1, 5)),
    layer(picture("img/paris/mary-dubas.jpg", width="40vw", height="90vh", y=0.3, alt="Marie Dubas"), speed=2, x=0.5, y=0.3, pad="3.5vh", cols=(9, 14)),
    layer(picture("img/paris/mary-dubas2.jpg", width="25vw", height="90vh", y=0.6, mask="img/paris/mary-dubas2_mask.png", alt="Marie Dubas"), speed=4, x=0.25, y=0.6, pad="3.5vh", cols=(6, 9))))

S.append(section(
    layer(picture("img/paris/bricktop.jpg", width="40vw", padding="3%", mask=1, x=0.75, alt="Ada Bricktop Smith"), speed=-4, x=0.05),
    layer(picture("img/paris/josephine2.jpg", width="40vw", height="102vh", padding="0.5%", background="#efefef", x=0.25, rotate=1, alt="Josephine Baker"), speed=-2, x=0.95),
    layer(paper("Jazz in Paris",
                "After WWI, African American soldiers weighed their options between staying in Europe or returning home. A number "
                "of them stayed, and settled in Paris. Jazz fever swept France, bringing with it a new appreciation for Americans "
                "generally and African Americans specifically. Musicians, writers, and visual artists all made their way across "
                "the ocean for opportunities denied them at home. All of them remarked on how welcome they seemed in France: "
                "“They had a freedom you didn’t get [in America]. Over there you didn’t have to hide away,” remembered jazz "
                "musician Elliot Carpenter. These expats included dancer Josephine Baker, who became a European sensation, poet "
                "Langston Hughes, who washed dishes in Montmartre cabarets while honing his writer’s voice, and cabaret owner Ada "
                "Bricktop Smith whose nightclub Bricktop’s was the gathering place for American expats. This cross-cultural "
                "exchange would have a lasting impact on cabaret in Paris, Berlin, and America.",
                style="width: 400px; max-width: 100%; rotate: -1deg"))))

S.append(section(
    layer(scrim("img/paris/poster-3.jpg"), speed=-1),
    layer(postcard(video("mco73mfFUgo", "bricktop.jpg", aspect=4 / 3), card=1, mask=1, alt=2), speed=2, x=1, cols=(1, 8)),
    layer(paper("Ada Bricktop Smith",
                "“Bricktop’s was a combination mail-drop, bank, rehearsal hall, club house—even a neighborhood bar. But it was "
                "always chic.” Bricktop on her cabaret. People who frequented Bricktop’s: F. Scott & Zelda Fitzgerald, Ernest "
                "Hemingway, Gertrude Stein, the Duke and Duchess of Windsor, Evelyn Waugh, and T. S. Eliot. People who performed "
                "there: Django Reinhardt, Fred and Adele Astaire, Jascha Heifetz, Duke Ellington, and Josephine Baker (whose son "
                "alleges that Baker told him she and Bricktop had an affair). Mabel Mercer was her assistant and Cole Porter her "
                "patron.", style="width: 500px; max-width: 100%; rotate: 1deg"), speed=0, x=0, pad="3.5vh", cols=(9, 14)),
    max_height=SCREEN))

S.append(section(
    layer(picture("img/paris/josephine.jpg", height="120vh", width="37.5vw", x=0.3, fit="cover", alt="Josephine Baker"), speed=2, x=1, pad="0 2.5% 0 0"),
    layer(quote("One day I realized I was living in a country where I was afraid to be black. It was only a country for white "
                "people. Not black. So I left. I had been suffocating in the United States… A lot of us left, not because we wanted "
                "to leave, but because we couldn’t stand it anymore… I felt liberated in Paris.", "Josephine Baker", border=True),
          cols=(1, 9))))

S.append(section(
    layer(scrim("img/paris/poster-4.jpg"), speed=-1.5),
    layer(paper("Edith Piaf", LOREM,
                style="width: 500px; max-width: 100%; rotate: 1deg"), x=1, pad="3.5vh", cols=(9, 14)),
    layer(picture("img/paris/edith-piaf.jpg", width="60vw", height="90vh", y=0.6, mask="img/paris/edith-piaf_mask.png", alt="Edith Piaf"), speed=4, x=0, y=0.5, pad="3.5vh", cols=(1, 9))))

S.append(section(layer(postcard(video("nqgnmYe-o-8", "00_Edith_Piaf_Chanson_Realiste_V4.jpg"), card=2, mask=2), speed=2, x=0.6)))

S.append(section(layer(title("img/paris/titles_contemporaryparis.png", alt="Contemporary Paris"), speed=-4, offset=-0.2), min_height=SCREEN))

S.append(section(layer(postcard(video("vrvVpZsKVYk", "cafe_streeter.jpg"), card=2, mask=1, alt=4), speed=-5, x=0.35)))

S.append(section(layer(postcard(video("mO8tjnfsgqE", "00_strongman_limonaire_v2.jpg")), speed=-3, x=0.65), min_height=SCREEN))

S.append(section(
    layer(scrim()),
    flow(video("NHC-gkfr61Y", "00_limonaire_interview_with_closing_v1.jpg", fullscreen=True)),
    CURTAINS, timed=True))

S.append(section(
    layer('<div class="aumagique"></div>', speed=-10),
    layer(picture("img/paris/aumagiquetitle.png", width="100%", height="calc(15vh + 100px)", x=0.575, shadow=False, background="transparent", alt="Au Magique"), speed=-6, y=0, offset=0.2),
    layer(postcard(video("ZoqKiCB40Dk", "00_Interview_Natalie_au_Magique_v2.jpg"), card=1, mask=1, alt=1), speed=1, x=1, y=0.9, cols=(1, 8)),
    layer(postcard(video("5sS94fQ0zRo", "00_interview-at-Au-Magique.jpg"), card=2, mask=2), speed=2, x=0, y=0.9, cols=(8, 14)),
    min_height=f"calc({SCREEN} * 1.4)"))

S.append(section(
    layer(scrim()),
    flow(video(["yufGrVm2sMc", "0KzUzFwpp2U"], "00_interview_with_gosia-v6.jpg", fullscreen=True)),
    CURTAINS, timed=True))

S.append(section(layer(postcard(video("az8ftb3NgNw", "00_interview_with_michel_v4.jpg"), card=1, mask=1, alt=3), speed=-5, x=0.65), min_height=SCREEN))

S.append(section(layer(postcard(video("_7kQh0ot5Kc", "00_strongman_divan-japanois.jpg"), card=1, mask=2, alt=1), speed=-3, x=0.35), min_height=SCREEN))

S.append(section(
    layer(scrim()),
    flow(video("stTQeQuWA_Y", "00_monsieur_K.jpg", fullscreen=True)),
    CURTAINS, timed=True))

S.append(section(layer(postcard(video("dqLS2IFEL18", "00_Edith_Piafs_Grave.jpg")), speed=-4, x=0.3, offset=-0.1)))

S.append(section(layer(title("img/paris/titles_makingcookies.png", alt="Making cookies"), speed=-4), min_height=SCREEN))

S.append(section(layer(postcard(video("1T1T3coj6BI", "cooking_show.jpg"), mask=2, alt=3), x=0.7)))

S.append(section(layer(
    '<div class="tv"><img class="tv__frame" src="img/tv-frame.webp" alt="">'
    + video(["y-CQeCRA0mU", "p0Oi-M1ltlI"], "00_Chat-Noir-Multicam-cooking-v1.jpg", style="position: absolute; bottom: 9.25%; left: 5.25%; width: 75%")
    + "</div>", speed=-4)))

S.append(section(layer(postcard(video("ZsjrIQY16aQ", "asshole_streeter.jpg"), card=2, alt=2), speed=0, x=0.35)))

S.append(section(layer(postcard(video("7Unp0PL2m8Q", "00_asshole-singalong.jpg"), card=1, mask=2, alt=1), speed=-3, x=0.65, offset=-0.15), min_height=SCREEN))

S.append(section(flow(
    '<a class="berlin" href="#top"><video src="img/paris/john-runs.mp4" autoplay muted loop playsinline></video>'
    '<img src="img/paris/see-you.png" alt="See you in Berlin"></a>'), min_height=SCREEN))

page = open(os.path.join(OUT, "page.html")).read()
open(os.path.join(OUT, "index.html"), "w").write(page.replace("<!-- SECTIONS -->", "\n\n".join(S)))
print(f"{len(S)} sections")
