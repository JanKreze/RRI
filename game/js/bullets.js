/**
 * bullets.js — premik krogel igralca (nastanejo v weapons.js).
 * Krogla je krog { x, y, vx, vy, r, speed, damage, color, range }:
 *  - x, y  = SREDIŠČE kroga (ne levi zgornji kot, ker gre za krog),
 *  - vx, vy = ENOTSKI vektor smeri (hitrost speed se doda pri premiku),
 *  - r      = polmer, speed = px/s, damage = osnovna škoda (krit v combat.js),
 *  - range  = preostali doseg v px (Infinity = brez omejitve).
 */

import { circleRectOverlap } from "./collision.js";
import { damageEnemy } from "./combat.js";

/** Ali je krogla celotna zunaj platna? */
function isOutside(b, W, H) {
  return b.x + b.r < 0 || b.x - b.r > W || b.y + b.r < 0 || b.y - b.r > H;
}

/**
 * Premakne vse krogle in jih nadomesti z NOVIM seznamom brez tistih, ki so
 * izginile (zunaj platna, zadele zid ali sovražnika). Array.filter ne spreminja
 * polja med iteracijo, zato ne more preskočiti sosednje krogle (za razliko
 * od splice v zanki naprej).
 * Zadetek: sovražnik izgubi škodo krogle (damageEnemy); ob hp <= 0 se odstrani iz
 * world.enemies, igralec dobi sovražnikove točke (world.score += points).
 * @param {object} world — { bullets, enemies, walls, W, H, score }
 * @param {number} dt — sekunde
 */
export function updateBullets(world, dt) {
  const { W, H, walls, enemies } = world;

  world.bullets = world.bullets.filter((b) => {
    // Premik (px/s * dt)
    const step = b.speed * dt;
    b.x += b.vx * step;
    b.y += b.vy * step;
    b.range -= step; // Infinity - step ostane Infinity

    if (b.range <= 0 || isOutside(b, W, H)) return false;

    // Zid: krogla izgine (isti detect kot pri igralcu, samo krog proti pravokotniku)
    if (walls.some((wall) => circleRectOverlap(b, wall))) return false;

    // Sovražnik: krogla izgine, sovražnik izgubi HP in zatrepeta.
    // (hp > 0: že uničenega sovražnika v tem frejmu krogla ne zadene še enkrat)
    const hit = enemies.find((e) => e.hp > 0 && circleRectOverlap(b, e));
    if (hit) {
      damageEnemy(world, hit, b.damage); // krit, številka, flash, točke
      return false;
    }

    return true; // krogla ostane
  });

  // Uničeni sovražniki izginejo (nov seznam, kot pri kroglah)
  world.enemies = enemies.filter((e) => e.hp > 0);
}
