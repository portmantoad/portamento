// Rooster King: the nav, the scroll hint and the lyric videos. (The original
// also managed audio and asked for a click to allow it; that's left out.)
const nav = document.querySelector("nav");
const scrim = document.querySelector(".navScrim");
const toggle = (open) => {
  nav.classList.toggle("open", open);
  scrim.classList.toggle("open", open);
};
document.querySelector(".hamburger").addEventListener("click", () => toggle(!nav.classList.contains("open")));
scrim.addEventListener("click", () => toggle(false));

const nag = document.querySelector(".scrollnag");
let scrollable = false;
const sync = () => nag.classList.toggle("visible", scrollable && window.scrollY === 0);
setTimeout(() => {
  scrollable = document.documentElement.scrollHeight > window.innerHeight;
  sync();
}, 3000);
window.addEventListener("scroll", sync, { passive: true });

for (const video of document.querySelectorAll(".rk-video")) {
  const size = () => {
    video.style.setProperty("--w", video.videoWidth);
    video.style.setProperty("--h", video.videoHeight);
  };
  if (video.readyState >= 1) size();
  video.addEventListener("loadedmetadata", size);
  video.addEventListener("play", () => video.classList.add("playing"));
  video.addEventListener("pause", () => video.classList.remove("playing"));
}

portamento.initScrollFallback();
portamento.keepPlaceOnResize();
