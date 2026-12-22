/**
 * combat.js — skupna škoda sovražniku (vsako orožje pokliče isto funkcijo).
 * Tukaj je krit, številka škode, zatrepetanje in točke ob smrti, da jih
 * ni treba podvajati v vsakem orožju.
 */

import { CRIT_POPUP_COLOR, ENEMY_HIT_FLASH } from "./config.js";
import { addPopup } from "./popups.js";
import { play } from "./sound.js";

/**
 * Sovražniku odvzame škodo; izžreba krit.
 * Math.random() je v [0, 1), zato je "manj kot critChance" natanko s to verjetnostjo.
 * Kdor kliče, mora preveriti enemy.hp > 0 (mrtev sovražnik ne dobi točk dvakrat).
 * @param {object} world — { player, popups, score }
 * @param {object} enemy
 * @param {number} baseDamage — osnovna škoda orožja (pred množilnikom in kritom)
 * @param {string} [hitSound] — zvok navadnega zadetka (privzeto hit_enemy; orbite imajo svojega)
 */
export function damageEnemy(world, enemy, baseDamage, hitSound = "hit_enemy") {
  const { player } = world;
  const crit = Math.random() < player.critChance;
  const damage = Math.round(
    baseDamage * player.damageMult * (crit ? player.critMultiplier : 1)
  );

  enemy.hp -= damage;
  enemy.flash = ENEMY_HIT_FLASH;
  // številka nad sovražnikom; ob kritu druge barve (undefined = privzeta)
  addPopup(world, enemy.x + enemy.w / 2, enemy.y, `-${damage}`, crit ? CRIT_POPUP_COLOR : undefined);
  if (enemy.hp <= 0) {
    world.score += enemy.points;
    play("enemy_die", 32 / enemy.w); // večji sovražnik = nižji zvok (tank 0,67, runner 1,33)
  } else {
    play(crit ? "hit_crit" : hitSound);
  }
}
