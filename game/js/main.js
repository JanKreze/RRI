/**
 * main.js — vstopna točka: platno, vhod in game loop.
 * Stanje in posodobitev sta v world.js, risanje v render.js.
 *
 * Uporabljam delta time; max dt = 0.05 s (MAX_DT v config.js).
 * dt je v sekundah. Prvi frejm in vrnitev iz skritega zavihka bi dala
 * ogromen dt, zato ga omejimo — igralec tako ne preskoči čez pol mape.
 */

import { CANVAS_ID, CANVAS_W, CANVAS_H, MAX_DT, STATES } from "./config.js";
import { initInput, onKeyPress } from "./input.js";
import {
  createWorld,
  update,
  togglePause,
  toggleSettings,
  toggleWeaponAt,
  resetGame,
} from "./world.js";
import { draw } from "./render.js";

// --- Platno ---------------------------------------------------------------
const canvas = document.getElementById(CANVAS_ID);
const ctx = canvas.getContext("2d");
canvas.width = CANVAS_W; // velikost polja je v config.js (ne glede na index.html)
canvas.height = CANVAS_H;

// --- Celozaslonski način (tipka F) ------------------------------------------
// Brskalnik v celem zaslonu raztegne element čez cel zaslon in sliko prikaže
// z ohranjenim razmerjem (object-fit: contain), ostalo so črni robovi.
// Zato mouseOnCanvas (input.js) v tem načinu upošteva tudi robove.
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else canvas.requestFullscreen().catch(() => {}); // brskalnik lahko zavrne
}

// --- Svet -----------------------------------------------------------------
const world = createWorld(canvas.width, canvas.height);

// --- Vhod -----------------------------------------------------------------
initInput(canvas, world.mouse);
onKeyPress((key) => {
  if (key === "f3") world.debug = !world.debug;
  if (key === "p") togglePause(world);
  if (key === "f") toggleFullscreen();
  if (key === "escape") toggleSettings(world); // nastavitve orožij (test)
  // V SETTINGS tipke 1, 2, 3 vklopijo/izklopijo orožje
  if (/^[1-9]$/.test(key)) toggleWeaponAt(world, Number(key) - 1);
  // R = nova igra, samo po koncu igre (da je ne sprožimo po nesreči med igranjem)
  if (key === "r" && world.state === STATES.GAME_OVER) resetGame(world);
});

// --- Game loop (delta time) -----------------------------------------------
let lastTime = 0;

function loop(timestamp) {
  // Prvi frejm: nastavi lastTime, da dt ni ogromen
  if (!lastTime) lastTime = timestamp;

  let dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (dt > MAX_DT) dt = MAX_DT;

  update(world, dt);
  draw(ctx, world, world.W, world.H);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);