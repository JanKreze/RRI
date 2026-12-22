/**
 * sound.js — zvok (Web Audio): učinki in glasba v zanki.
 * Ostali moduli kličejo samo play("ime"); tukaj so nalaganje, glasnost in mute.
 *
 *  - Brskalnik zvok dovoli šele po prvi tipki ali kliku, zato se AudioContext
 *    ustvari v unlockAudio() (pokliče ga main.js ob prvem vhodu).
 *  - Zvok je vedno "najboljši poskus": če ga ni (Node, nalaganje ni uspelo,
 *    mute), play() ne naredi nič in igra teče naprej.
 *  - soundStats šteje zahtevke za zvok (tudi brez zvočne kartice), zato ga
 *    uporabljamo pri testih.
 */

import { SOUNDS, MUSIC, SOUND_MASTER_VOLUME, SOUND_PITCH_JITTER } from "./config.js";

const AudioCtx =
  typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;

let ctx = null; // AudioContext
let master = null; // glavna glasnost (mute = 0)
let ready = false; // vsi zvoki naloženi
const buffers = {}; // ime -> AudioBuffer
const lastPlayed = {}; // ime -> čas (ctx.currentTime) zadnjega predvajanja

export const soundStats = {}; // ime -> kolikokrat je bil zahtevan
let muted = readMuted();
let toastAt = -Infinity; // čas zadnjega preklopa mute (za napis v render.js)

function readMuted() {
  try {
    return localStorage.getItem("muted") === "1";
  } catch {
    return false; // brez localStorage (zasebno okno ...) začnemo z zvokom
  }
}

/** Za testiranje in debug: stanje zvoka (kontekst, naloženi zvoki, glasnost). */
export function audioStatus() {
  return {
    state: ctx ? ctx.state : "ni konteksta",
    ready,
    loaded: Object.keys(buffers).filter((k) => buffers[k]),
    master: master ? master.gain.value : null,
  };
}

/** Ali je zvok izklopljen (tipka Z)? */
export function isMuted() {
  return muted;
}

/** ms, odkar je igralec zadnjič preklopil zvok (render pokaže kratek napis). */
export function sinceToggle() {
  return typeof performance !== "undefined" ? performance.now() - toastAt : Infinity;
}

/** Tipka Z: vklop / izklop vsega zvoka (shrani se v localStorage). */
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : SOUND_MASTER_VOLUME;
  if (typeof performance !== "undefined") toastAt = performance.now();
  try {
    localStorage.setItem("muted", muted ? "1" : "0");
  } catch {
    /* ni pomembno */
  }
}

/** Naloži in dekodira eno datoteko iz assets/sounds/; ob napaki vrne null. */
async function loadBuffer(file) {
  try {
    const res = await fetch(`assets/sounds/${file}`);
    if (!res.ok) throw new Error(res.status);
    return await ctx.decodeAudioData(await res.arrayBuffer());
  } catch (err) {
    console.warn(`Zvok se ni naložil: ${file}`, err);
    return null;
  }
}

/** Zagon glasbe v zanki (po nalaganju). */
function startMusic() {
  const buffer = buffers.music;
  if (!buffer) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const gain = ctx.createGain();
  gain.gain.value = MUSIC.volume;
  src.connect(gain).connect(master);
  src.start();
}

/**
 * Pokliči ob prvem pritisku tipke ali miške (brskalnik šele takrat dovoli zvok).
 * Ustvari AudioContext in naloži zvoke; naslednji klici samo nadaljujejo kontekst.
 */
export function unlockAudio() {
  if (!AudioCtx) return;
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  ctx = new AudioCtx();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : SOUND_MASTER_VOLUME;
  master.connect(ctx.destination);

  const jobs = Object.entries(SOUNDS).map(async ([name, def]) => {
    buffers[name] = await loadBuffer(def.file);
  });
  jobs.push(
    loadBuffer(MUSIC.file).then((b) => {
      buffers.music = b;
    })
  );
  Promise.all(jobs).then(() => {
    ready = true;
    startMusic();
  });
}

/**
 * Predvaja zvok iz SOUNDS.
 * @param {string} name — ključ v SOUNDS
 * @param {number} [rate=1] — višina (npr. 0.7 = nižji, težji zvok)
 */
export function play(name, rate = 1) {
  soundStats[name] = (soundStats[name] ?? 0) + 1;
  const def = SOUNDS[name];
  if (!ctx || !ready || muted || !def || !buffers[name]) return;

  const now = ctx.currentTime;
  if (now - (lastPlayed[name] ?? -Infinity) < (def.minGap ?? 0.02)) return; // omeji hrup
  lastPlayed[name] = now;

  const src = ctx.createBufferSource();
  src.buffer = buffers[name];
  src.playbackRate.value = rate * (1 + (Math.random() * 2 - 1) * SOUND_PITCH_JITTER);
  const gain = ctx.createGain();
  gain.gain.value = def.volume;
  src.connect(gain).connect(master);
  src.start();
}
