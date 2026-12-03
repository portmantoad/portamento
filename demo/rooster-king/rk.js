// Rooster King: nav, scroll hint, lyric videos, background audio + PJAX chapter navigation.
const nav = document.querySelector("nav");
const scrim = document.querySelector(".navScrim");
const mainEl = document.querySelector("main");
const nag = document.querySelector(".scrollnag");

const toggleNav = (open) => {
  nav.classList.toggle("open", open);
  scrim.classList.toggle("open", open);
};
document.querySelector(".hamburger").addEventListener("click", () => toggleNav(!nav.classList.contains("open")));
scrim.addEventListener("click", () => toggleNav(false));

// ---------- Scroll hint ----------
let scrollable = false;
let nagTimer = null;
const syncNag = () => nag.classList.toggle("visible", scrollable && window.scrollY === 0);
const resetNag = () => {
  clearTimeout(nagTimer);
  scrollable = false;
  nag.classList.remove("visible");
  nagTimer = setTimeout(() => {
    scrollable = document.documentElement.scrollHeight > window.innerHeight;
    syncNag();
  }, 3000);
};
window.addEventListener("scroll", syncNag, { passive: true });

// ---------- Mute button ----------
const ICON_MUTED = `<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>`;
const ICON_UNMUTED = `<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>`;

const muteBtn = document.createElement("button");
muteBtn.className = "muted";
muteBtn.type = "button";
muteBtn.setAttribute("aria-label", "Toggle sound");
document.body.appendChild(muteBtn);

// ---------- Persistent Safari-safe audio pool ----------
const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
const POOL_SIZE = 3;
const pool = Array.from({ length: POOL_SIZE }, () => {
  const a = document.createElement("audio");
  a.loop = true;
  a.hidden = true;
  a.preload = "auto";
  document.body.appendChild(a);
  return { el: a, role: null, src: null, active: false, trackMuted: false, unlocked: false };
});

let userMuted = true;
let mediaPlaying = false;

const pickSource = (decl) => {
  const probe = pool[0].el;
  for (const s of decl.querySelectorAll("source")) {
    const type = s.getAttribute("type") || "";
    if (!type || probe.canPlayType(type)) return s.getAttribute("src");
  }
  return decl.querySelector("source")?.getAttribute("src") || decl.getAttribute("src");
};

const renderMuteBtn = () => {
  muteBtn.innerHTML = userMuted ? ICON_MUTED : ICON_UNMUTED;
  muteBtn.setAttribute("aria-pressed", String(userMuted));
};

const syncPool = () => {
  renderMuteBtn();
  for (const slot of pool) {
    if (!slot.active) {
      slot.el.muted = true;
      slot.el.pause();
      continue;
    }
    const shouldMute = userMuted || mediaPlaying || slot.trackMuted;
    slot.el.muted = shouldMute;
    if (!shouldMute && slot.el.paused) {
      slot.el.play().catch(() => {
        userMuted = true;
        renderMuteBtn();
      });
    }
  }
};

// Synchronously unlock all pool slots inside a user gesture so Safari allows
// playback on subsequent PJAX chapter swaps (including factory's 3 tracks).
const unlockPool = () => {
  for (const slot of pool) {
    if (slot.unlocked) continue;
    slot.unlocked = true;
    if (slot.active) {
      slot.el.muted = userMuted || mediaPlaying || slot.trackMuted;
      slot.el.play().catch(() => {});
    } else {
      slot.el.src = SILENT_WAV;
      slot.el.muted = true;
      slot.el.play().then(() => {
        if (!slot.active) slot.el.pause();
      }).catch(() => {});
    }
  }
};

muteBtn.addEventListener("click", () => {
  userMuted = !userMuted;
  unlockPool();
  syncPool();
  if (!userMuted) playAutoplayVideos();
});

const playAutoplayVideos = () => {
  for (const vid of document.querySelectorAll("video.autoplay")) {
    vid.setAttribute("playsinline", "true");
    vid.muted = true;
    vid.play().catch(() => {});
  }
};

// ---------- Factory scroll-linked audio ----------
let factorySlots = null;
const updateFactoryAudio = () => {
  if (!factorySlots) return;
  const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = totalScroll > 0 ? Math.min(Math.max(window.scrollY / totalScroll, 0), 1) : 0;
  const speed = Math.max(1 - progress, 0.1);
  let noiseVol = 0;
  let laughVol = 1;
  if (progress > 0.98) {
    noiseVol = 0;
    laughVol = 0;
  } else {
    noiseVol = Math.min(Math.max((progress - 0.5) * 2, 0), 1);
    laughVol = 1 - noiseVol;
  }
  const { holdmusic, clown, staticSlot } = factorySlots;
  if (holdmusic) {
    holdmusic.el.preservesPitch = false;
    holdmusic.el.playbackRate = speed;
    holdmusic.el.volume = laughVol;
    holdmusic.trackMuted = laughVol === 0;
  }
  if (clown) {
    clown.el.volume = laughVol;
    clown.trackMuted = laughVol === 0;
  }
  if (staticSlot) {
    staticSlot.el.volume = noiseVol;
    staticSlot.trackMuted = noiseVol === 0;
  }
  syncPool();
};
window.addEventListener("scroll", updateFactoryAudio, { passive: true });

// ---------- Page media & background track setup ----------
const initPage = () => {
  // 1. Background tracks declared in <main>
  const decls = [...mainEl.querySelectorAll("audio.rk-bg")];
  factorySlots = null;

  for (let i = 0; i < POOL_SIZE; i++) {
    const slot = pool[i];
    const decl = decls[i];
    if (!decl) {
      slot.active = false;
      slot.role = null;
      slot.trackMuted = false;
      slot.el.pause();
      continue;
    }
    const nextSrc = pickSource(decl);
    const role = decl.dataset.role || null;
    slot.active = true;
    slot.role = role;
    slot.trackMuted = false;
    slot.el.volume = 1;
    slot.el.playbackRate = 1;
    slot.el.preservesPitch = true;
    if (slot.src !== nextSrc) {
      slot.src = nextSrc;
      slot.el.src = nextSrc;
      slot.el.currentTime = 0;
    }
  }

  const byRole = (r) => pool.find((s) => s.active && s.role === r);
  if (byRole("holdmusic")) {
    factorySlots = {
      holdmusic: byRole("holdmusic"),
      clown: byRole("clown"),
      staticSlot: byRole("static"),
    };
    updateFactoryAudio();
  }

  // 2. Lyric videos & foreground <audio controls> songs (duck bg tracks while playing)
  mediaPlaying = false;
  const fgMedia = [...mainEl.querySelectorAll(".rk-video, audio[controls]")];
  const syncFg = () => {
    mediaPlaying = fgMedia.some((m) => !m.paused && !m.ended);
    syncPool();
  };
  for (const media of fgMedia) {
    media.addEventListener("play", syncFg);
    media.addEventListener("pause", syncFg);
    media.addEventListener("ended", syncFg);
  }

  for (const video of mainEl.querySelectorAll(".rk-video")) {
    const size = () => {
      video.style.setProperty("--w", video.videoWidth);
      video.style.setProperty("--h", video.videoHeight);
    };
    if (video.readyState >= 1) size();
    video.addEventListener("loadedmetadata", size);
    video.addEventListener("play", () => video.classList.add("playing"));
    video.addEventListener("pause", () => video.classList.remove("playing"));
  }

  syncPool();
  playAutoplayVideos();
  resetNag();
  portamento.initFallback();
};

// ---------- Apple click modal on deep links ----------
const isHomePage = () => {
  const p = location.pathname;
  return p.endsWith("/") || p.endsWith("/index.html");
};

const showClickModal = () => {
  let dismissable = false;
  let escalations = 0;
  setTimeout(() => { dismissable = true; }, 900);

  const modal = document.createElement("div");
  modal.className = "clickModal";
  const inner = document.createElement("div");
  inner.className = "clickModal__inner";
  modal.appendChild(inner);

  const render = () => {
    inner.innerHTML = escalations === 0
      ? `<p>Halt! By virtue of the divine edict set forth by the Apple Corporation, you must surrender one click.</p><button type="button">Of course, my leige...</button><button type="button">Away, scoundrel!</button>`
      : `<p>Another!</p><button type="button">fiend, is ${escalations} not enough!?</button>`;
  };
  render();

  modal.addEventListener("click", () => {
    if (dismissable) {
      userMuted = false;
      unlockPool();
      syncPool();
      playAutoplayVideos();
      modal.classList.add("rk-hiding");
      setTimeout(() => modal.remove(), 220);
    } else {
      escalations += 1;
      render();
    }
  });

  document.body.appendChild(modal);
};

// ---------- PJAX chapter navigation ----------
const BASE_DIR = location.pathname.replace(/[^/]*$/, "");
const isChapterLink = (a) => {
  if (!a || !a.href || a.target || a.hasAttribute("download")) return false;
  const u = new URL(a.href, location.href);
  if (u.origin !== location.origin) return false;
  if (!u.pathname.startsWith(BASE_DIR)) return false;
  const rest = u.pathname.slice(BASE_DIR.length);
  return rest === "" || /^[^/]+\.html$/.test(rest);
};

const updateActiveNav = (url) => {
  const target = new URL(url, location.href).pathname;
  for (const a of nav.querySelectorAll("ul a")) {
    const ap = new URL(a.href, location.href).pathname;
    a.classList.toggle("active", ap === target);
  }
};

let navToken = 0;
const navigate = async (url, push = true) => {
  const token = ++navToken;
  toggleNav(false);
  mainEl.classList.add("rk-fading");

  const [res] = await Promise.all([
    fetch(url).catch(() => null),
    new Promise((r) => setTimeout(r, 200)),
  ]);
  if (token !== navToken) return;
  if (!res || !res.ok) {
    location.href = url;
    return;
  }

  const html = await res.text();
  if (token !== navToken) return;
  const doc = new DOMParser().parseFromString(html, "text/html");
  const nextMain = doc.querySelector("main");
  if (!nextMain) {
    location.href = url;
    return;
  }

  document.title = doc.title;
  document.documentElement.className = doc.documentElement.className;

  // Swap the page-specific <style> in <head>
  const curStyle = document.head.querySelector("style");
  const nextStyle = doc.head.querySelector("style");
  if (curStyle && nextStyle) curStyle.textContent = nextStyle.textContent;
  else if (nextStyle) document.head.appendChild(nextStyle.cloneNode(true));
  else if (curStyle) curStyle.remove();

  mainEl.innerHTML = nextMain.innerHTML;
  if (push) history.pushState({}, "", url);
  updateActiveNav(url);
  window.scrollTo(0, 0);

  initPage();
  requestAnimationFrame(() => requestAnimationFrame(() => mainEl.classList.remove("rk-fading")));
};

document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const a = e.target.closest("a");
  if (!isChapterLink(a)) return;
  e.preventDefault();
  // Navigating from the homepage counts as the initial user gesture to start audio
  if (isHomePage() && !pool[0].unlocked) {
    userMuted = false;
  }
  unlockPool();
  navigate(a.href, true);
});

window.addEventListener("popstate", () => {
  navigate(location.href, false);
});

// ---------- Boot ----------
initPage();
portamento.keepPlaceOnResize();

if (!isHomePage()) {
  showClickModal();
} else {
  // On the homepage, try starting audio if allowed; otherwise any click unlocks it
  userMuted = false;
  syncPool();
}
