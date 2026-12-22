/**
 * main.js — vstopna točka: platno, vhod in game loop.
 * Stanje in posodobitev sta v world.js, risanje v render.js.
 *
 * Uporabljam delta time; max dt = 0.05 s (MAX_DT v config.js).
 * dt je v sekundah. Prvi frejm in vrnitev iz skritega zavihka bi dala
 * ogromen dt, zato ga omejimo — igralec tako ne preskoči čez pol mape.
 */

import { CANVAS_ID, CANVAS_W, CANVAS_H, MAX_DT, STATES } from "./config.js";
import { initInput, onKeyPress, onClick, onMouseDown } from "./input.js";
import {
  createWorld,
  update,
  togglePause,
  toggleSettings,
  toggleWeaponAt,
  chooseOption,
  debugSkipWave,
  debugSkipTier,
  debugGiveAllWeapons,
  resetGame,
  backToMenu,
} from "./world.js";
import { draw, choiceCardAt } from "./render.js";
import { loadAssets } from "./assets.js";
import { unlockAudio, toggleMute } from "./sound.js";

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
  if (key === "z") toggleMute(); // zvok vklop / izklop
  if (key === "escape") toggleSettings(world); // nastavitve orožij (test)
  // Tipke 1-9: v CHOICE izberejo kartico, v SETTINGS preklopijo orožje
  // (vsaka funkcija sama preveri stanje, zunaj svojega stanja ne naredi nič)
  if (/^[1-9]$/.test(key)) {
    chooseOption(world, Number(key) - 1);
    toggleWeaponAt(world, Number(key) - 1);
  }
  // SETTINGS, samo za testiranje: N = preskoči val, G = vsa orožja
  if (key === "n") debugSkipWave(world);
  if (key === "g") debugGiveAllWeapons(world);
  if (key === "t") debugSkipTier(world);
  // MENU: Enter ali preslednica začne igro
  if ((key === "enter" || key === " ") && world.state === STATES.MENU) resetGame(world);
  // R = nova igra, M = meni; samo po koncu igre (da ju ne sprožimo po nesreči med igranjem)
  if (key === "r" && world.state === STATES.GAME_OVER) resetGame(world);
  if (key === "m") backToMenu(world);
});

// Klik šteje samo, če se je pritisk tipke začel v ISTEM stanju, v katerem se je
// tipka spustila, in ko so bile kartice že pripravljene. Brez tega bi igralec,
// ki med igro drži levo tipko (strelja), ob pojavu kartic ob spustitvi
// nehote izbral kartico pod kazalcem ("click" pride ob spustitvi tipke).
let pressedIn = null; // stanje ob pritisku, ali null, če kartice še niso bile pripravljene
onMouseDown(() => {
  const waiting = world.state === STATES.CHOICE && world.choiceDelay > 0;
  pressedIn = waiting ? null : world.state;
});

onClick((pos) => {
  if (pressedIn !== world.state) return;
  pressedIn = null;
  if (world.state === STATES.MENU) resetGame(world);
  else if (world.state === STATES.CHOICE) {
    const index = choiceCardAt(world, pos.x, pos.y);
    if (index >= 0) chooseOption(world, index);
  }
});

// Brskalnik dovoli zvok šele po vhodu igralca: ob prvi tipki ali kliku ustvarimo
// AudioContext (sound.js), pri naslednjih vhodih ga samo nadaljujemo
for (const type of ["keydown", "mousedown"]) {
  window.addEventListener(type, unlockAudio);
}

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

// Najprej naložimo slike; tudi če se katera ne naloži, igra steče (render ima rezervo)
loadAssets(ctx).finally(() => requestAnimationFrame(loop));
