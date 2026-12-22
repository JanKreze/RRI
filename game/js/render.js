/**
 * render.js — vse risanje na platno.
 */

import {
  BG_COLOR,
  EYE_COLOR,
  STATES,
  WALL_COLOR,
  PLAYER_HIT_COLOR,
  ENEMY_HIT_COLOR,
  ENEMY_OUTLINE,
  ENEMY_BAR_MIN_HP,
  WEAPONS,
  UPGRADES,
  WEAPON_CHOICE_EVERY,
  ENEMY_BAR_H,
  ENEMY_BAR_FILL,
  POPUP_LIFETIME,
  POPUP_COLOR,
  SHOW_MOUSE_MARKER,
  MOUSE_MARKER_SIZE,
  MOUSE_MARKER_COLOR,
  HP_BAR_W,
  HP_BAR_H,
  HP_BAR_BG,
  HP_BAR_FILL,
} from "./config.js";
import { describeOption } from "./upgrades.js";
import { assets } from "./assets.js";
import { isMuted, sinceToggle } from "./sound.js";

/**
 * Nariše en frejm.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} world — { state, player, debug }
 * @param {number} W
 * @param {number} H
 */
export function draw(ctx, world, W, H) {
  const { player, debug, state } = world;

  // Počisti platno
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, W, H);

  // Meni: samo naslovni zaslon, igre za njim ne rišemo
  if (state === STATES.MENU) {
    drawMenu(ctx, W, H);
    drawSoundToast(ctx, W);
    return;
  }

  // Ozadje: mesto ponoči (če slike ni, ostane enobarvno BG_COLOR)
  ctx.imageSmoothingEnabled = false; // pixel art ostane oster
  if (assets.background) ctx.drawImage(assets.background, 0, 0, W, H);

  // Ovire: senca, betonska ploščica (ponavlja se) in temen rob
  for (const wall of world.walls) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.fillRect(wall.x + 4, wall.y + 4, wall.w, wall.h);

    ctx.save();
    ctx.translate(wall.x, wall.y); // vzorec se začne v kotu vsake ovire
    ctx.fillStyle = assets.wallPattern ?? WALL_COLOR;
    ctx.fillRect(0, 0, wall.w, wall.h);
    ctx.restore();

    ctx.strokeStyle = "rgba(8, 10, 14, 0.9)";
    ctx.lineWidth = 2;
    ctx.strokeRect(wall.x + 1, wall.y + 1, wall.w - 2, wall.h - 2);
  }

  // Sovražniki (vidni vsak frejm, tudi v PAUSED)
  for (const enemy of world.enemies) {
    const set = assets.enemies[enemy.kind]?.[enemy.tier];
    const sprite = set && enemy.facingUp && set.up ? set.up : set; // gor/dol glede na premik
    if (sprite) {
      // sprite je velik kot sovražnik (32, 24, 48 px); ob zadetku bela silhueta
      ctx.drawImage(enemy.flash > 0 ? sprite.flash : sprite.img, enemy.x, enemy.y);
    } else {
      // rezerva brez slike: barvni kvadrat s tankim robom
      ctx.fillStyle = enemy.flash > 0 ? ENEMY_HIT_COLOR : enemy.color;
      ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h);
      ctx.strokeStyle = ENEMY_OUTLINE; // temne barve stopenj 3 se vidijo
      ctx.lineWidth = 1;
      ctx.strokeRect(enemy.x + 0.5, enemy.y + 0.5, enemy.w - 1, enemy.h - 1);
    }

    // Palica HP samo, če sovražnik vzdrži več kot en zadetek pištole (walker; runner je nima)
    if (enemy.maxHp > ENEMY_BAR_MIN_HP) {
      const barY = enemy.y - 8 >= 0 ? enemy.y - 8 : enemy.y + enemy.h + 4;
      ctx.fillStyle = HP_BAR_BG;
      ctx.fillRect(enemy.x, barY, enemy.w, ENEMY_BAR_H);
      ctx.fillStyle = ENEMY_BAR_FILL;
      ctx.fillRect(enemy.x, barY, enemy.w * (enemy.hp / enemy.maxHp), ENEMY_BAR_H);
    }
  }

  // Igralec (v PAUSED se še vedno nariše — zamrznjen svet);
  // rdeč, dokler je nedotakljiv po zadetku (hurtTimer > 0)
  const sprite = assets.player;
  if (sprite) {
    // sprite; ob zadetku utripa rdeče (silhueta) ves čas nedotakljivosti
    const blink = player.hurtTimer > 0 && Math.floor(player.hurtTimer * 12) % 2 === 0;
    ctx.drawImage(blink ? sprite.hurt : sprite.img, player.x, player.y, player.w, player.h);
  } else {
    ctx.fillStyle = player.hurtTimer > 0 ? PLAYER_HIT_COLOR : player.color;
    ctx.fillRect(player.x, player.y, player.w, player.h);
    // Majhen "obraz" — vizualni hint
    ctx.fillStyle = EYE_COLOR;
    ctx.fillRect(player.x + 8, player.y + 8, 6, 6);
    ctx.fillRect(player.x + 18, player.y + 8, 6, 6);
  }

  // Krogle (krog s središčem x, y; barva in velikost sta odvisni od orožja)
  for (const b of world.bullets) {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Orbite (pasivno orožje): kroglice, ki krožijo okoli igralca
  for (const w of world.weapons) {
    ctx.fillStyle = WEAPONS[w.id].color;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = 2;
    for (const orb of w.orbs) {
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Nož in granata: granate v zraku (senca + lok), zamah in eksplozija (kratki učinki)
  for (const w of world.weapons) {
    for (const g of w.grenades) {
      const p = g.t / g.dur; // 0..1
      const gx = g.sx + (g.tx - g.sx) * p;
      const gy = g.sy + (g.ty - g.sy) * p;
      const lift = Math.sin(p * Math.PI) * 40; // lok leta
      ctx.strokeStyle = "rgba(251, 146, 60, 0.35)"; // označba cilja
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(g.tx, g.ty, WEAPONS[w.id].radius + w.mods.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(0, 0, 0, 0.4)"; // senca na tleh
      ctx.beginPath();
      ctx.ellipse(gx, gy + 4, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4d7c0f"; // telo granate
      ctx.strokeStyle = "#0b0f14";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, gy - lift, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const f of w.fx) {
      const k = f.age / f.life; // 0..1
      if (f.type === "slash") {
        ctx.globalAlpha = 0.5 * (1 - k); // nežen, kratek zamah (ne bode v oči)
        ctx.fillStyle = "rgba(226, 232, 240, 0.25)";
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.arc(f.x, f.y, f.reach, f.angle - f.arc / 2, f.angle + f.arc / 2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.reach, f.angle - f.arc / 2, f.angle + f.arc / 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = "rgba(251, 146, 60, 0.45)";
        ctx.strokeStyle = "#fde68a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * (0.5 + 0.5 * Math.min(1, k * 3)), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }

  // Lebdeče številke škode (bledijo skozi življenjsko dobo)
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
  for (const p of world.popups) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / POPUP_LIFETIME);
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color ?? POPUP_COLOR; // krit ima svojo barvo
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  // Test: kvadratek na položaju miške (izklopljen; SHOW_MOUSE_MARKER v config.js)
  if (SHOW_MOUSE_MARKER) {
    const m = world.mouse;
    ctx.fillStyle = MOUSE_MARKER_COLOR;
    ctx.fillRect(
      m.x - MOUSE_MARKER_SIZE / 2,
      m.y - MOUSE_MARKER_SIZE / 2,
      MOUSE_MARKER_SIZE,
      MOUSE_MARKER_SIZE
    );
  }

  // Trenutno stanje igre
  ctx.fillStyle = "#e8eaed";
  ctx.font = "14px monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(state, 12, 12);

  // Palica zdravja med igro (in v pavzi, ko je svet zamrznjen)
  if (
    state === STATES.PLAYING ||
    state === STATES.PAUSED ||
    state === STATES.SETTINGS ||
    state === STATES.CHOICE
  ) {
    drawHud(ctx, world, W); // najprej temna plošča in besedilo
    drawHpBar(ctx, player, W);
    drawWeaponList(ctx, world, H);
  }

  drawSoundToast(ctx, W); // kratek napis ob preklopu zvoka (tipka Z)

  if (debug) drawDebug(ctx, world);
  if (state === STATES.PAUSED) drawPause(ctx, W, H);
  if (state === STATES.SETTINGS) drawSettings(ctx, world, W, H);
  if (state === STATES.CHOICE) drawChoice(ctx, world, W, H);
  if (state === STATES.GAME_OVER) drawGameOver(ctx, world, W, H);
}

/** Kratek napis "Zvok: vklopljen / izklopljen" 1,5 s po pritisku tipke Z. */
function drawSoundToast(ctx, W) {
  if (sinceToggle() >= 1500) return;
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(W / 2 - 90, 10, 180, 30);
  ctx.fillStyle = "#e8eaed";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(isMuted() ? "Zvok: izklopljen" : "Zvok: vklopljen", W / 2, 26);
}

/** HUD pod palico zdravja: val in točke, desno poravnano. */
function drawHud(ctx, world, W) {
  // Temna plošča za palico, val in točke, da se berejo na kateremkoli ozadju
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(W - HP_BAR_W - 24, 4, HP_BAR_W + 20, 82);

  ctx.fillStyle = "#e8eaed";
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillText(`Val: ${world.wave}`, W - 12, 38);
  ctx.fillText(`Točke: ${world.score}`, W - 12, 60);
}

/** Seznam orožij spodaj levo: barvna pika + ime; izklopljena so zatemnjena. */
function drawWeaponList(ctx, world, H) {
  const rowH = 22;
  const x = 12;
  const top = H - 12 - world.weapons.length * rowH;

  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(x - 6, top - 6, 150, world.weapons.length * rowH + 8);

  ctx.font = "bold 14px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  world.weapons.forEach((w, i) => {
    const def = WEAPONS[w.id];
    const y = top + i * rowH + rowH / 2 - 2;
    ctx.globalAlpha = w.enabled ? 1 : 0.35;
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(x + 6, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8eaed";
    ctx.fillText(`${i + 1}  ${def.name}`, x + 20, y);
  });
  ctx.globalAlpha = 1;
}

/** Nastavitve (test): preklop orožij s tipkami 1-3, ESC nazaj v igro. */
function drawSettings(ctx, world, W, H) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#e8eaed";
  ctx.font = "bold 40px system-ui, sans-serif";
  ctx.fillText("NASTAVITVE", W / 2, H / 2 - 120);
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText(
    `Orožja (test): tipke 1–${world.weapons.length} vklopijo / izklopijo`,
    W / 2,
    H / 2 - 84
  );

  world.weapons.forEach((w, i) => {
    const def = WEAPONS[w.id];
    const y = H / 2 - 40 + i * 44;
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(W / 2 - 200, y, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = w.enabled ? "#e8eaed" : "#6b7280";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`[${i + 1}] ${def.name}`, W / 2 - 178, y);
    ctx.textAlign = "right";
    ctx.fillStyle = w.enabled ? "#22c55e" : "#ef4444";
    ctx.fillText(w.enabled ? "VKLOPLJENO" : "IZKLOPLJENO", W / 2 + 200, y);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#e8eaed";
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("ESC = nazaj v igro", W / 2, H / 2 + 120);
  ctx.fillStyle = "#9ca3af";
  ctx.fillText("Test: N = preskoči val · T = skok na val 11 / 21 · G = vsa orožja", W / 2, H / 2 + 148);

  // Kaj je igralec do zdaj izbral
  const picked = UPGRADES.filter((u) => world.upgrades[u.id]).map(
    (u) => `${u.name} ×${world.upgrades[u.id]}`
  );
  ctx.fillText(
    picked.length ? `Nadgradnje: ${picked.join(", ")}` : "Nadgradnje: še nobene",
    W / 2,
    H / 2 + 176
  );

  if (world.weapons.every((w) => !w.enabled)) {
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("Vsa orožja so izklopljena: igralec ne strelja.", W / 2, H / 2 + 204);
  }
}

/** Naslovni zaslon (stanje MENU). */
function drawMenu(ctx, W, H) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#a3e635";
  ctx.font = "bold 72px system-ui, sans-serif";
  ctx.fillText("ZOMBIE WARFARE", W / 2, 130);
  ctx.fillStyle = "#9ca3af";
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillText("Roguelite arena: preživi čim več valov zombijev", W / 2, 186);

  // Navodila
  const rows = [
    ["WASD / puščice", "premik"],
    ["Shift", "sprint"],
    ["Miška (drži levo tipko)", "strel proti kazalcu"],
    ["ESC", "nastavitve (test orožij)"],
    ["P", "pavza"],
    ["F", "celoten zaslon"],
    ["Z", "zvok vklop / izklop"],
  ];
  const top = 240;
  ctx.font = "18px system-ui, sans-serif";
  rows.forEach(([key, what], i) => {
    const y = top + i * 28;
    ctx.textAlign = "right";
    ctx.fillStyle = "#e8eaed";
    ctx.fillText(key, W / 2 - 14, y);
    ctx.textAlign = "left";
    ctx.fillStyle = "#9ca3af";
    ctx.fillText(what, W / 2 + 14, y);
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#9ca3af";
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText(
    `Po vsakem valu izbereš nadgradnjo, na vsakem ${WEAPON_CHOICE_EVERY}. valu novo orožje.`,
    W / 2,
    450
  );

  ctx.fillStyle = "#e8eaed";
  ctx.font = "bold 28px system-ui, sans-serif";
  ctx.fillText("Enter ali klik = igraj", W / 2, 520);
}

// --- Izbira nadgradnje / orožja (stanje CHOICE) ---------------------------------

const CARD_W = 300;
const CARD_H = 250;
const CARD_GAP = 40;

/** Pravokotniki kartic, poravnani na sredino (n = 1..3). */
export function choiceCardRects(W, H, n) {
  const total = n * CARD_W + (n - 1) * CARD_GAP;
  const x0 = (W - total) / 2;
  const y = (H - CARD_H) / 2 + 24;
  return Array.from({ length: n }, (_, i) => ({
    x: x0 + i * (CARD_W + CARD_GAP),
    y,
    w: CARD_W,
    h: CARD_H,
  }));
}

/** Indeks kartice pod točko (koordinate platna) ali -1. Za klik v main.js. */
export function choiceCardAt(world, px, py) {
  if (!world.choice) return -1;
  const rects = choiceCardRects(world.W, world.H, world.choice.options.length);
  return rects.findIndex(
    (r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h
  );
}

/** Razbije besedilo v vrstice, ki ne presežejo maxWidth (ctx.font mora biti že nastavljen). */
function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Zatemnjen zamrznjen svet + kartice za izbiro. */
function drawChoice(ctx, world, W, H) {
  const { choice, mouse } = world;
  ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#e8eaed";
  ctx.font = "bold 40px system-ui, sans-serif";
  ctx.fillText(`Val ${world.wave} premagan`, W / 2, 70);
  ctx.fillStyle = "#9ca3af";
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillText(
    choice.kind === "weapon" ? "Izberi novo orožje" : "Izberi nadgradnjo",
    W / 2,
    112
  );

  const rects = choiceCardRects(W, H, choice.options.length);
  const waiting = world.choiceDelay > 0; // kartice še ne sprejmejo izbire
  const hovered = waiting ? -1 : choiceCardAt(world, mouse.x, mouse.y);
  ctx.globalAlpha = waiting ? 0.4 : 1; // zatemnjene, dokler ne dobijo vhoda

  choice.options.forEach((opt, i) => {
    const r = rects[i];
    const info = describeOption(opt);
    const hot = i === hovered;

    // Kartica: temno ozadje, barvna obroba (debelejša pod miško)
    ctx.fillStyle = hot ? "#2b3341" : "#1f2937";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = info.color;
    ctx.lineWidth = hot ? 5 : 2;
    ctx.strokeRect(r.x, r.y, r.w, r.h);

    // Barvni trak na vrhu in oznaka vrste
    ctx.fillStyle = info.color;
    ctx.fillRect(r.x, r.y, r.w, 8);
    ctx.textAlign = "left";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.fillStyle = info.color;
    ctx.fillText(info.tag, r.x + 20, r.y + 34);

    // Številka tipke
    ctx.textAlign = "right";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillStyle = "#6b7280";
    ctx.fillText(String(i + 1), r.x + r.w - 20, r.y + 36);

    // Naslov in opis
    ctx.textAlign = "left";
    ctx.fillStyle = "#e8eaed";
    ctx.font = "bold 26px system-ui, sans-serif";
    ctx.fillText(info.title, r.x + 20, r.y + 84);

    ctx.font = "17px system-ui, sans-serif";
    let y = r.y + 128;
    info.lines.forEach((text, li) => {
      ctx.fillStyle = li === 0 ? "#cbd5e1" : info.color;
      for (const line of wrapText(ctx, text, r.w - 40)) {
        ctx.fillText(line, r.x + 20, y);
        y += 24;
      }
      y += 10;
    });
  });

  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.fillStyle = "#9ca3af";
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText(
    `Tipke 1–${choice.options.length} ali klik`,
    W / 2,
    H - 36
  );
}

/** Temnejši overlay in veliko besedilo GAME OVER čez zamrznjen svet. */
function drawGameOver(ctx, world, W, H) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = PLAYER_HIT_COLOR;
  ctx.font = "bold 56px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GAME OVER", W / 2, H / 2);

  ctx.fillStyle = "#e8eaed";
  ctx.font = "20px system-ui, sans-serif";
  ctx.fillText(`Val ${world.wave} · Točke ${world.score}`, W / 2, H / 2 + 44);
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("R = nova igra · M = meni", W / 2, H / 2 + 74);
}

/** Palica zdravja zgoraj desno: temno ozadje + zelen del širine hp / maxHp. */
function drawHpBar(ctx, player, W) {
  const x = W - 12 - HP_BAR_W;
  const y = 12;

  ctx.fillStyle = HP_BAR_BG;
  ctx.fillRect(x, y, HP_BAR_W, HP_BAR_H);

  ctx.fillStyle = HP_BAR_FILL;
  ctx.fillRect(x, y, HP_BAR_W * (player.hp / player.maxHp), HP_BAR_H);

  // Številčni prikaz HP na sredini palice (z obrobo, da je berljiv na obeh barvah)
  const label = `${player.hp} / ${player.maxHp}`;
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
  ctx.strokeText(label, x + HP_BAR_W / 2, y + HP_BAR_H / 2 + 1);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, x + HP_BAR_W / 2, y + HP_BAR_H / 2 + 1);
}

/** Debug: pozicija igralca, miška in zadnja krogla pod oznako stanja. */
function drawDebug(ctx, world) {
  const { player, mouse, bullets } = world;
  const last = bullets[bullets.length - 1];
  ctx.fillStyle = "#e8eaed";
  ctx.font = "14px monospace";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(
    `x: ${player.x.toFixed(1)}  y: ${player.y.toFixed(1)}`,
    12,
    32
  );
  ctx.fillText(
    `miška: ${mouse.x.toFixed(0)}, ${mouse.y.toFixed(0)}  down: ${mouse.down}`,
    12,
    50
  );
  ctx.fillText(
    `krogle: ${bullets.length}` +
      (last ? `  zadnja v: ${last.vx.toFixed(2)}, ${last.vy.toFixed(2)}` : ""),
    12,
    68
  );
  ctx.fillText(
    `hp: ${player.hp}/${player.maxHp}  hurtTimer: ${player.hurtTimer.toFixed(2)}`,
    12,
    86
  );
  ctx.fillText(
    `val: ${world.wave}  točke: ${world.score}  sovražniki: ${world.enemies.length}`,
    12,
    104
  );
  ctx.fillText("F3 = skrij debug", 12, 122);
}

/** Zatemnitev in napis PAUZA čez zamrznjen svet. */
function drawPause(ctx, W, H) {
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#e8eaed";
  ctx.font = "bold 48px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PAUZA", W / 2, H / 2);

  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("P = nadaljuj", W / 2, H / 2 + 40);
}
