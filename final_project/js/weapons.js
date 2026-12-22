/**
 * weapons.js — orožja igralca (data-driven: podatki so v WEAPONS v config.js).
 * Vsa orožja, ki jih igralec ima in so vklopljena, delujejo ISTOČASNO.
 * world.weapons je seznam stanj { id, enabled, mods, timer, angle, orbs, hitTimers };
 * id kaže na vnos v WEAPONS, "type" pa določa, katera funkcija ga posodobi.
 * Orožja, ki jih igralec še nima, v world.weapons ne obstajajo (dobi jih z addWeapon).
 */

import { WEAPONS, WEAPON_ORDER, START_WEAPONS, MIN_AIM_DISTANCE } from "./config.js";
import { circleRectOverlap } from "./collision.js";
import { damageEnemy } from "./combat.js";
import { play } from "./sound.js";

/** Novo stanje orožja (časovnik 0 = lahko takoj strelja). */
function createWeaponState(id, enabled = true) {
  return {
    id,
    enabled, // preklop v SETTINGS (samo za testiranje)
    // nadgradnje tega orožja (upgrades.js): prištejejo se podatkom iz WEAPONS
    mods: { damage: 0, pellets: 0, count: 0, reach: 0, radius: 0 },
    timer: 0, // aimed: sekunde do naslednjega strela
    angle: 0, // orbit: trenutni zasuk
    orbs: [], // orbit: položaji kroglic { x, y, r } (render jih samo nariše)
    hitTimers: new Map(), // orbit: sovražnik -> sekunde do naslednjega zadetka
    grenades: [], // lobbed: granate v zraku { sx, sy, tx, ty, t, dur }
    fx: [], // kratki učinki za izris { type: "slash" | "boom", ..., age, life }
  };
}

/**
 * Stanja začetnih orožij (START_WEAPONS). enabledById ohrani preklope iz
 * SETTINGS pri novi igri.
 * @param {Object<string, boolean>} [enabledById]
 */
export function createWeapons(enabledById = {}) {
  return START_WEAPONS.map((id) => createWeaponState(id, enabledById[id] ?? true));
}

/** Ali igralec to orožje že ima? */
export function hasWeapon(world, id) {
  return world.weapons.some((w) => w.id === id);
}

/** Igralec dobi orožje (če ga še nima); seznam ostane v vrstnem redu WEAPON_ORDER. */
export function addWeapon(world, id) {
  if (hasWeapon(world, id)) return;
  world.weapons.push(createWeaponState(id));
  world.weapons.sort((a, b) => WEAPON_ORDER.indexOf(a.id) - WEAPON_ORDER.indexOf(b.id));
}

/** Preklopi vklop/izklop orožja. */
export function toggleWeapon(weapon) {
  weapon.enabled = !weapon.enabled;
  if (!weapon.enabled) {
    weapon.orbs = [];
    weapon.hitTimers.clear();
    weapon.grenades = [];
    weapon.fx = [];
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
function fireAimed(world, w, def) {
  const c = centre(world.player);
  const dx = world.mouse.x - c.x;
  const dy = world.mouse.y - c.y;
  if (Math.hypot(dx, dy) < MIN_AIM_DISTANCE) return false;

  const pellets = def.pellets + w.mods.pellets;
  const base = Math.atan2(dy, dx);
  for (let i = 0; i < pellets; i++) {
    // kroglice enakomerno razporejene po kotu [-spread/2, +spread/2]
    const offset = pellets === 1 ? 0 : -def.spread / 2 + (def.spread * i) / (pellets - 1);
    world.bullets.push({
      x: c.x,
      y: c.y,
      vx: Math.cos(base + offset), // enotski vektor
      vy: Math.sin(base + offset),
      r: def.radius,
      speed: def.speed, // px/s
      damage: def.damage + w.mods.damage, // osnovna škoda (množilnik in krit ob zadetku)
      color: def.color,
      range: def.range, // preostali doseg v px
    });
  }
  play(def.sound); // en zvok na strel (ne na kroglico)
  return true;
}

/** Aimed: cooldown teče z dt; strelja samo, ko je <= 0 in je miška pritisnjena. */
function updateAimed(world, w, def, dt) {
  if (world.mouse.down && w.timer <= 0 && fireAimed(world, w, def)) {
    w.timer = def.cooldown / world.player.attackSpeedMult;
  }
}

/** Orbit: kroglice krožijo okoli igralca in poškodujejo sovražnike ob dotiku. */
function updateOrbit(world, w, def, dt) {
  const speedMult = world.player.attackSpeedMult;
  w.angle += def.angularSpeed * speedMult * dt;
  const c = centre(world.player);
  const count = def.count + w.mods.count;

  w.orbs = [];
  for (let i = 0; i < count; i++) {
    const a = w.angle + (i * 2 * Math.PI) / count;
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
        damageEnemy(world, e, def.damage + w.mods.damage, "orb_hit");
        w.hitTimers.set(e, def.hitCooldown / speedMult);
      }
    }
  }
}

/** Zamah noža: zadene vse sovražnike v izseku kroga pred igralcem. */
function updateMelee(world, w, def, dt) {
  if (!(world.mouse.down && w.timer <= 0)) return;
  const c = centre(world.player);
  const dx = world.mouse.x - c.x;
  const dy = world.mouse.y - c.y;
  if (Math.hypot(dx, dy) < MIN_AIM_DISTANCE) return;

  const angle = Math.atan2(dy, dx);
  const reach = def.reach + w.mods.reach;
  const damage = def.damage + w.mods.damage;
  for (const e of world.enemies) {
    if (e.hp <= 0) continue;
    const ex = e.x + e.w / 2 - c.x;
    const ey = e.y + e.h / 2 - c.y;
    if (Math.hypot(ex, ey) > reach + e.w / 2) continue; // predaleč
    // razlika kotov, normalizirana na [-PI, PI]
    let diff = Math.atan2(ey, ex) - angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (Math.abs(diff) <= def.arc / 2) damageEnemy(world, e, damage);
  }
  w.fx.push({ type: "slash", x: c.x, y: c.y, angle, reach, arc: def.arc, age: 0, life: 0.12 });
  play(def.sound);
  w.timer = def.cooldown / world.player.attackSpeedMult;
}

/** Granata: vržena na miško, v zraku flightTime s, nato eksplozija z area škodo. */
function updateLobbed(world, w, def, dt) {
  const c = centre(world.player);
  if (world.mouse.down && w.timer <= 0) {
    // cilj = miška, omejen med minRange in maxRange od igralca
    const dx = world.mouse.x - c.x;
    const dy = world.mouse.y - c.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= MIN_AIM_DISTANCE) {
      const d = Math.max(def.minRange, Math.min(def.maxRange, dist));
      w.grenades.push({
        sx: c.x, sy: c.y,
        tx: c.x + (dx / dist) * d, ty: c.y + (dy / dist) * d,
        t: 0, dur: def.flightTime,
      });
      play(def.sound);
      w.timer = def.cooldown / world.player.attackSpeedMult;
    }
  }

  const radius = def.radius + w.mods.radius;
  w.grenades = w.grenades.filter((g) => {
    g.t += dt;
    if (g.t < g.dur) return true;
    // eksplozija: vsi sovražniki, ki se dotikajo kroga
    const blast = { x: g.tx, y: g.ty, r: radius };
    for (const e of world.enemies) {
      if (e.hp > 0 && circleRectOverlap(blast, e)) {
        damageEnemy(world, e, def.damage + w.mods.damage);
      }
    }
    w.fx.push({ type: "boom", x: g.tx, y: g.ty, r: radius, age: 0, life: 0.35 });
    play("explosion");
    return false;
  });
}

// Tip orožja -> funkcija, ki ga posodobi (novo orožje = nov tip tukaj + podatki)
const UPDATERS = { aimed: updateAimed, orbit: updateOrbit, melee: updateMelee, lobbed: updateLobbed };

/** Posodobi vsa vklopljena orožja (pokliče update v world.js). */
export function updateWeapons(world, dt) {
  for (const w of world.weapons) {
    w.timer = Math.max(0, w.timer - dt);
    for (const f of w.fx) f.age += dt;
    w.fx = w.fx.filter((f) => f.age < f.life);
    if (!w.enabled) continue;
    const def = WEAPONS[w.id];
    UPDATERS[def.type](world, w, def, dt);
  }
}
