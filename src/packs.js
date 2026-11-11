// The packs built in: strokes made by hand, shipped in packs/ beside src/
// and dist/, and found relative to this file (or to wherever setPackBase()
// says, for a site that serves them itself). Docs: README.md.

/** The packs built in, by name. */
// marker: Rooster King's 43 white marker strokes; watercolor: Wall Cloud's
// paint; pen: Wall Cloud's pen. All drawn by hand by Drew Schorno.
export const BUILT_IN_PACKS = ["marker", "watercolor", "pen"];

// where this file is: as dist/text.js in a script tag, the script's own
// address (there's no import.meta in a classic script); as a module, its
// import.meta.url. Kept in a variable so bundlers leave it alone (they only
// rewrite new URL("…", import.meta.url) written out), and the packs are
// fetched at run time rather than inlined into the bundle.
const here = (typeof document !== "undefined" && document.currentScript?.src) || import.meta.url;
let base = null;

/**
 * Where the built-in packs are served from, if not beside portamento's own
 * files: a URL ending in "/", with marker/, watercolor/ and pen/ in it
 * (copied from node_modules/portamento/packs).
 */
export function setPackBase(url) {
  base = url;
}

/** A built-in pack's manifest URL. */
export function packURL(name) {
  return new URL(`${name}/pack.json`, base ?? new URL("../packs/", here)).href;
}

/** A paper tile's URL (packs/paper/: blank sheets rendered with patina), or the papers' figures with "papers.json". */
export function paperURL(file) {
  return new URL(`paper/${file}`, base ?? new URL("../packs/", here)).href;
}
