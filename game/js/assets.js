/**
 * assets.js — nalaganje slik iz mape assets/ (sprite, ploščica zidu, ozadje).
 * Če slike ni ali se ne naloži, ostane vnos prazen in render.js nariše
 * barvne kvadrate kot prej (igra se vedno zažene).
 * Viri in licence: assets/README.md.
 */

import { ENEMY_HIT_COLOR, KINDS, PLAYER_HIT_COLOR } from "./config.js";

// Naložene slike (render.js jih samo bere):
//   background   — celo polje (Image) ali null
//   wallPattern  — CanvasPattern ploščice zidu ali null
//   player       — { img, hurt } (hurt = rdeča silhueta ob zadetku) ali null
//   enemies      — enemies[kind][tier] = { img, flash, up: { img, flash } } (flash = bela silhueta ob zadetku)
export const assets = { background: null, wallPattern: null, enemies: {}, player: null };

/** Naloži eno sliko; ob napaki vrne null (in izpiše opozorilo). */
function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      console.warn(`Asset se ni naložil: ${src}`);
      resolve(null);
    };
    img.src = src;
  });
}

/** Silhueta sprita v barvi ENEMY_HIT_COLOR (sovražnik zatrepeta ob zadetku). */
function makeFlash(img, color = ENEMY_HIT_COLOR) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in"; // obdrži samo neprosojne piksle
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

/**
 * Naloži vse slike (vzporedno). Pokliči enkrat pred zagonom loopa.
 * @param {CanvasRenderingContext2D} ctx — za createPattern
 */
export async function loadAssets(ctx) {
  const jobs = [];

  jobs.push(loadImage("assets/background.png").then((img) => (assets.background = img)));
  jobs.push(
    loadImage("assets/wall.png").then((img) => {
      assets.wallPattern = img ? ctx.createPattern(img, "repeat") : null;
    })
  );

  jobs.push(
    loadImage("assets/player.png").then((img) => {
      if (img) assets.player = { img, hurt: makeFlash(img, PLAYER_HIT_COLOR) };
    })
  );

  for (const kind of Object.keys(KINDS)) {
    assets.enemies[kind] = {};
    KINDS[kind].tiers.forEach((_, i) => {
      const tier = i + 1;
      jobs.push(
        loadImage(`assets/enemies/${kind}_${tier}.png`).then((img) => {
          if (img) assets.enemies[kind][tier] = { img, flash: makeFlash(img) };
        })
      );
      // varianta "gleda gor" (sovražnik se premika navzgor); če je ni, ostane navadna
      jobs.push(
        loadImage(`assets/enemies/${kind}_${tier}_up.png`).then((img) => {
          const base = assets.enemies[kind][tier];
          if (img && base) base.up = { img, flash: makeFlash(img) };
        })
      );
    });
  }

  await Promise.all(jobs);
}
