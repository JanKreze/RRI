/**
 * upgrades.js — ponudba in uporaba izbire po valu (stanje CHOICE).
 * Podatki so v config.js (UPGRADES, WEAPONS); tukaj je samo logika:
 *   createOffer  — katere kartice se ponudijo (nadgradnje ali nova orožja),
 *   describeOption — besedilo in barva kartice za render,
 *   applyOption  — učinek izbrane kartice na igralca / orožja.
 * Kartica (option) je { type: "upgrade" | "weapon", id }.
 */

import {
  UPGRADES,
  WEAPONS,
  WEAPON_ORDER,
  CHOICE_OPTIONS,
  WEAPON_CHOICE_EVERY,
} from "./config.js";
import { addWeapon, hasWeapon } from "./weapons.js";

/** Kopija seznama v naključnem vrstnem redu (Fisher–Yates). */
function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Podatki nadgradnje po id. */
function upgradeById(id) {
  return UPGRADES.find((u) => u.id === id);
}

/** Kolikokrat je igralec že izbral to nadgradnjo. */
export function upgradeCount(world, id) {
  return world.upgrades[id] ?? 0;
}

/**
 * Ali se nadgradnja lahko ponudi: orožna samo, če orožje imaš; ne čez max;
 * povoj ne, če je HP poln.
 */
function isAvailable(world, u) {
  if (u.weapon && !hasWeapon(world, u.weapon)) return false;
  if (u.max !== undefined && upgradeCount(world, u.id) >= u.max) return false;
  if (u.healAmount && world.player.hp >= world.player.maxHp) return false;
  return true;
}

/**
 * Kartice po premaganem valu world.wave. Vsak WEAPON_CHOICE_EVERY-ti val
 * (5, 10, ...) so to nova orožja (ki jih še nimaš), sicer nadgradnje.
 * Če novih orožij ni več, so tudi na 5. valu nadgradnje.
 * @returns {{ kind: "weapon" | "upgrade", options: Array<{type: string, id: string}> }}
 */
export function createOffer(world) {
  const unowned = WEAPON_ORDER.filter((id) => !hasWeapon(world, id));
  if (world.wave % WEAPON_CHOICE_EVERY === 0 && unowned.length > 0) {
    return {
      kind: "weapon",
      options: shuffled(unowned)
        .slice(0, CHOICE_OPTIONS)
        .map((id) => ({ type: "weapon", id })),
    };
  }
  return {
    kind: "upgrade",
    options: shuffled(UPGRADES.filter((u) => isAvailable(world, u)))
      .slice(0, CHOICE_OPTIONS)
      .map((u) => ({ type: "upgrade", id: u.id })),
  };
}

/** Besedilo in barva kartice za izris: { tag, title, lines[], color }. */
export function describeOption(opt) {
  if (opt.type === "weapon") {
    const def = WEAPONS[opt.id];
    const stats =
      def.type === "orbit"
        ? `Škoda ${def.damage} · ${def.count} kroglice`
        : `Škoda ${def.damage}${def.pellets > 1 ? ` × ${def.pellets}` : ""} · ${def.cooldown} s`;
    return { tag: "NOVO OROŽJE", title: def.name, lines: [def.desc, stats], color: def.color };
  }
  const u = upgradeById(opt.id);
  return {
    tag: u.weapon ? `NADGRADNJA · ${WEAPONS[u.weapon].name.toUpperCase()}` : "NADGRADNJA",
    title: u.name,
    lines: [u.desc],
    color: u.weapon ? WEAPONS[u.weapon].color : "#a78bfa",
  };
}

/** Zaokroži na 2 decimalki (da se 1.15 + 0.15 ne razleze v 1.2999999). */
const round2 = (x) => Math.round(x * 100) / 100;

/** Uporabi izbrano kartico: novo orožje ali nadgradnja igralca / orožja. */
export function applyOption(world, opt) {
  if (opt.type === "weapon") {
    addWeapon(world, opt.id);
    return;
  }

  const u = upgradeById(opt.id);
  const { player } = world;
  world.upgrades[u.id] = upgradeCount(world, u.id) + 1;

  if (u.healAmount) {
    player.hp = Math.min(player.maxHp, player.hp + u.healAmount);
  } else if (u.weapon) {
    const w = world.weapons.find((x) => x.id === u.weapon);
    w.mods[u.stat] += u.add;
  } else {
    player[u.stat] = round2(u.mul ? player[u.stat] * u.mul : player[u.stat] + u.add);
    if (u.healToo) player.hp = Math.min(player.maxHp, player.hp + u.add);
  }
}
