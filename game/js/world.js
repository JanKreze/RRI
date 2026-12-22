/**
 * world.js — stanje sveta in posodobitev (update).
 * Tukaj živi vse, kar se spreminja med igro: stanje igre, igralec, kasneje
 * sovražniki in strele. Loop (main.js) samo kliče update(world, dt).
 */

import {
  DEBUG_DEFAULT,
  STATES,
  WALLS,
  WEAPON_ORDER,
  CHOICE_INPUT_DELAY,
  TIER_FIRST_WAVES,
} from "./config.js"; // TIER_FIRST_WAVES: glej stopnje sovražnikov
import { createPlayer, updatePlayer } from "./player.js";
import { spawnWave, updateEnemy, hurtPlayerOnContact } from "./enemies.js";
import { updateBullets } from "./bullets.js";
import {
  createWeapons,
  updateWeapons,
  toggleWeapon,
  addWeapon,
} from "./weapons.js";
import { createOffer, applyOption } from "./upgrades.js";
import { updatePopups } from "./popups.js";
import { play } from "./sound.js";

/**
 * Ustvari svet.
 * @param {number} W — širina platna
 * @param {number} H — višina platna
 */
export function createWorld(W, H) {
  const world = {
    W,
    H,
    state: STATES.MENU, // MENU | PAUSED | PLAYING | GAME_OVER | SETTINGS | CHOICE (glej config.js)
    debug: DEBUG_DEFAULT,
    player: createPlayer(W, H),
    walls: WALLS,
    enemies: [], // napolni spawnWave
    score: 0,
    wave: 0, // spawnWave(world, 1) ga nastavi na 1
    mouse: { x: 0, y: 0, down: false }, // koordinate platna; listenerji v input.js
    bullets: [],
    popups: [], // lebdeče številke škode
    weapons: createWeapons(), // orožja igralca (weapons.js); vsa vklopljena delujejo hkrati
    upgrades: {}, // izbrane nadgradnje: id -> kolikokrat (upgrades.js)
    choice: null, // v stanju CHOICE: { kind, options } (createOffer)
    choiceDelay: 0, // s, med katerimi kartice še ne sprejmejo izbire
  };
  spawnWave(world, 1); // potrebuje world.player in world.walls
  return world;
}

/**
 * Nova igra brez osveževanja strani: nov igralec (max HP, začetna pozicija,
 * hurtTimer = 0, osnovne vrednosti brez nadgradenj), score = 0, prazne krogle,
 * samo začetno orožje (START_WEAPONS), brez nadgradenj, val 1 z novimi
 * sovražniki, state = PLAYING. Miška, debug, ovire in preklopi orožij
 * iz SETTINGS ostanejo. Kliče se ob začetku igre iz MENU in po GAME_OVER.
 */
export function resetGame(world) {
  world.player = createPlayer(world.W, world.H); // pred spawnom: spawn gleda igralca
  world.bullets = [];
  world.popups = [];
  const enabledById = Object.fromEntries(world.weapons.map((w) => [w.id, w.enabled]));
  world.weapons = createWeapons(enabledById);
  world.upgrades = {};
  world.choice = null;
  world.score = 0;
  spawnWave(world, 1); // nastavi wave = 1 in zamenja enemies
  world.state = STATES.PLAYING;
  play("start");
}

/** Nazaj v meni (npr. po GAME_OVER). Samo iz GAME_OVER; igra se začne šele z resetGame. */
export function backToMenu(world) {
  if (world.state === STATES.GAME_OVER) world.state = STATES.MENU;
}

/** Preklopi PLAYING <-> PAUSED. V drugih stanjih ne naredi nič. */
export function togglePause(world) {
  if (world.state === STATES.PLAYING) world.state = STATES.PAUSED;
  else if (world.state === STATES.PAUSED) world.state = STATES.PLAYING;
}

/** ESC: PLAYING <-> SETTINGS (preklop orožij za testiranje). V drugih stanjih ne naredi nič. */
export function toggleSettings(world) {
  if (world.state === STATES.PLAYING) world.state = STATES.SETTINGS;
  else if (world.state === STATES.SETTINGS) world.state = STATES.PLAYING;
}

/** V SETTINGS preklopi orožje z danim indeksom (tipke 1, 2, 3). */
export function toggleWeaponAt(world, index) {
  if (world.state !== STATES.SETTINGS) return;
  const weapon = world.weapons[index];
  if (weapon) toggleWeapon(weapon);
}

/**
 * Val je premagan: ponudi kartice (nadgradnje ali nova orožja) in zamrzni svet.
 * Naslednji val se začne šele, ko igralec izbere (chooseOption).
 */
function startChoice(world) {
  world.choice = createOffer(world);
  world.choiceDelay = CHOICE_INPUT_DELAY;
  world.state = STATES.CHOICE;
  play("wave_clear");
}

/**
 * Igralec izbere kartico z danim indeksom (tipke 1-3 ali klik): uporabi učinek,
 * začne naslednji val in nadaljuje igro. Zunaj CHOICE ali med zakasnitvijo
 * (choiceDelay) ne naredi nič.
 */
export function chooseOption(world, index) {
  if (world.state !== STATES.CHOICE || world.choiceDelay > 0) return;
  const option = world.choice.options[index];
  if (!option) return;

  applyOption(world, option);
  play("choice_pick");
  world.choice = null;
  spawnWave(world, world.wave + 1);
  world.state = STATES.PLAYING;
}

/** TEST (SETTINGS, tipka N): pobije vse sovražnike, da se takoj ponudi izbira. */
export function debugSkipWave(world) {
  if (world.state !== STATES.SETTINGS) return;
  world.enemies = [];
  world.state = STATES.PLAYING;
}

/**
 * TEST (SETTINGS, tipka T): naslednji val bo prvi val naslednje stopnje
 * sovražnikov (11, nato 21). Brez nadgradenj, samo za ogled stopenj.
 */
export function debugSkipTier(world) {
  if (world.state !== STATES.SETTINGS) return;
  const next = TIER_FIRST_WAVES.find((w) => w > world.wave + 1);
  if (next === undefined) return;
  world.wave = next - 1; // po izbiri se spawna val `next`
  world.enemies = [];
  world.state = STATES.PLAYING;
}

/** TEST (SETTINGS, tipka G): igralec dobi vsa orožja. */
export function debugGiveAllWeapons(world) {
  if (world.state !== STATES.SETTINGS) return;
  for (const id of WEAPON_ORDER) addWeapon(world, id);
}

/**
 * Posodobi svet za en frejm. Fizika/premik se dogaja samo med igranjem.
 * @param {object} world
 * @param {number} dt — čas od zadnjega frejma v sekundah
 */
export function update(world, dt) {
  // Svet je v CHOICE zamrznjen, teče samo zakasnitev vhoda
  if (world.state === STATES.CHOICE) {
    world.choiceDelay = Math.max(0, world.choiceDelay - dt);
    return;
  }
  if (world.state !== STATES.PLAYING) return;

  // Trdni objekti: ovire in sovražniki (igralec ne more skozi nobenega)
  const solids = [...world.walls, ...world.enemies];
  updatePlayer(world.player, dt, world.W, world.H, solids);

  // Seek: vsak sovražnik se premika proti igralcu (isti updateEnemy za vse tipe)
  for (const e of world.enemies) updateEnemy(e, dt, world);

  // Škoda ob stiku s sovražnikom (hurtTimer v updatePlayer že teče z dt)
  hurtPlayerOnContact(world.player, world.enemies);

  // Konec igre: update sveta se od naslednjega frejma ustavi (state != PLAYING)
  if (world.player.hp <= 0) {
    world.state = STATES.GAME_OVER;
    play("game_over");
    return;
  }

  // Krogle: premik + izginotje (zunaj platna, zid, sovražnik)
  updatePopups(world, dt); // pred krogli: nov popup se prvi frejm še ne premakne
  updateBullets(world, dt);

  // Orožja: vsa vklopljena delujejo hkrati (strel proti miški, orbite ...)
  updateWeapons(world, dt);
  // Sovražnike, ki jih je ubilo orožje (npr. orbite), odstrani pred pravilom valov
  world.enemies = world.enemies.filter((e) => e.hp > 0);

  // PRAVILO VALOV: ko je arena prazna (vsi sovražniki uničeni), je val premagan:
  // igralec izbere nadgradnjo / orožje (CHOICE), nato se začne naslednji val
  // z več sovražniki (chooseOption -> spawnWave(world, world.wave + 1))
  if (world.enemies.length === 0) {
    startChoice(world);
    return;
  }

  // Zatrepetanje sovražnika po zadetku usahne
  for (const e of world.enemies) e.flash = Math.max(0, e.flash - dt);
}
