/**
 * weapons.js — orožja igralca (data-driven: podatki so v WEAPONS v config.js).
 * Vsa orožja, ki jih igralec ima in so vklopljena, delujejo ISTOČASNO.
 * world.weapons je seznam stanj { id, enabled, timer, angle, orbs, hitTimers };
 * id kaže na vnos v WEAPONS, "type" pa določa, katera funkcija ga posodobi.
 */

import { WEAPONS, WEAPON_ORDER, MIN_AIM_DISTANCE } from "./config.js";
import { circleRectOverlap } from "./collision.js";
import { damageEnemy } from "./combat.js";

/** Novo stanje orožja (časovnik 0 = lahko takoj strelja). */
function createWeaponState(id, enabled = true) {
  return {
    id,
    enabled, // preklop v SETTINGS (samo za testiranje)
    timer: 0, // aimed: sekunde do naslednjega strela
    angle: 0, // orbit: trenutni zasuk
    orbs: [], // orbit: položaji kroglic { x, y, r } (render jih samo nariše)
    hitTimers: new Map(), // orbit: sovražnik -> sekunde do naslednjega zadetka
  };
}

/**
 * Stanja vseh orožij. enabledById ohrani preklope iz SETTINGS pri novi igri.
 * @param {Object<string, boolean>} [enabledById]
 */
export function createWeapons(enabledById = {}) {
  return WEAPON_ORDER.map((id) => createWeaponState(id, enabledById[id] ?? true));
}

/** Preklopi vklop/izklop orožja. */
export function toggleWeapon(weapon) {
  weapon.enabled = !weapon.enabled;
  if (!weapon.enabled) {
    weapon.orbs = [];
    weapon.hitTimers.clear();
  }
}

/** Središče igralca. */
function centre(player) {
  return { x: player.x + player.w / 2, y: player.y + player.h / 2 };
}

/**
 * Ustvari kroglice enega strela (pahljača okoli smeri proti miški).
 * Vrne false, če je miška (skoraj) v središču igralca — smer ni določena.
 */
function fireAimed(world, def) {
  const c = centre(world.player);
  const dx = world.mouse.x - c.x;
  const dy = world.mouse.y - c.y;
  if (Math.hypot(dx, dy) < MIN_AIM_DISTANCE) return false;

  const base = Math.atan2(dy, dx);
  for (let i = 0; i < def.pellets; i++) {
    // kroglice enakomerno razporejene po kotu [-spread/2, +spread/2]
    const offset = def.pellets === 1 ? 0 : -def.spread / 2 + (def.spread * i) / (def.pellets - 1);
    world.bullets.push({
      x: c.x,
      y: c.y,
      vx: Math.cos(base + offset), // enotski vektor
      vy: Math.sin(base + offset),
      r: def.radius,
      speed: def.speed, // px/s
      damage: def.damage, // osnovna škoda (krit se izžreba ob zadetku)
      color: def.color,
      range: def.range, // preostali doseg v px
    });
  }
  return true;
}

/** Aimed: cooldown teče z dt; strelja samo, ko je <= 0 in je miška pritisnjena. */
function updateAimed(world, w, def, dt) {
  if (world.mouse.down && w.timer <= 0 && fireAimed(world, def)) {
    w.timer = def.cooldown;
  }
}

/** Orbit: kroglice krožijo okoli igralca in poškodujejo sovražnike ob dotiku. */
function updateOrbit(world, w, def, dt) {
  w.angle += def.angularSpeed * dt;
  const c = centre(world.player);

  w.orbs = [];
  for (let i = 0; i < def.count; i++) {
    const a = w.angle + (i * 2 * Math.PI) / def.count;
    w.orbs.push({
      x: c.x + Math.cos(a) * def.orbitRadius,
      y: c.y + Math.sin(a) * def.orbitRadius,
      r: def.radius,
    });
  }

  // Zadetki istega sovražnika so omejeni na enega na hitCooldown
  for (const [enemy, t] of w.hitTimers) {
    if (t - dt <= 0 || enemy.hp <= 0) w.hitTimers.delete(enemy);
    else w.hitTimers.set(enemy, t - dt);
  }

  for (const orb of w.orbs) {
    for (const e of world.enemies) {
      if (e.hp > 0 && !w.hitTimers.has(e) && circleRectOverlap(orb, e)) {
        damageEnemy(world, e, def.damage);
        w.hitTimers.set(e, def.hitCooldown);
      }
    }
  }
}

// Tip orožja -> funkcija, ki ga posodobi (novo orožje = nov tip tukaj + podatki)
const UPDATERS = { aimed: updateAimed, orbit: updateOrbit };

/** Posodobi vsa vklopljena orožja (pokliče update v world.js). */
export function updateWeapons(world, dt) {
  for (const w of world.weapons) {
    w.timer = Math.max(0, w.timer - dt);
    if (!w.enabled) continue;
    const def = WEAPONS[w.id];
    UPDATERS[def.type](world, w, def, dt);
  }
}