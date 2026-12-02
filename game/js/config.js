/**
 * config.js — konstante igre na enem mestu (lažje uravnavanje in GDD).
 */

// Velikost igralnega polja (1280x620: spodaj ostane prostor za navodila). main.js jo nastavi na platno, zato je
// width/height v index.html samo rezerva.
export const CANVAS_ID = "game";
export const CANVAS_W = 1280;
export const CANVAS_H = 620;

// Igralec
export const PLAYER_SIZE = 32;
export const PLAYER_SPEED = 320; // piksli na sekundo
export const SPRINT_MULTIPLIER = 1.6; // Shift = 1.6x hitrost
export const PLAYER_COLOR = "#16a34a";
export const PLAYER_MAX_HP = 30; // začetni HP (zapiši tudi v GDD)
export const CONTACT_DAMAGE = 10; // HP, ki ga odnese en stik s sovražnikom
export const HURT_COOLDOWN = 1.0; // s nedotakljivosti po zadetku (30 HP / 10 = 3 zadetki)

// Palica zdravja (HUD, zgoraj desno)
export const HP_BAR_W = 160;
export const HP_BAR_H = 18; // dovolj visoka, da je v njej berljivo število HP
export const HP_BAR_BG = "#374151";
export const HP_BAR_FILL = "#22c55e";

// Tipi sovražnikov (teden 8). Seek je isti za vse, tip menja samo številke.
// Pištola naredi 10 škode: walker 20 HP = 2 zadetka, runner 10 HP = 1 zadetek.
export const ENEMY_BAR_MIN_HP = 10; // palico HP dobijo sovražniki z več HP kot to

// Kritični zadetek (izžreba se ob VSAKEM zadetku, tudi za vsako kroglico šibrovke).
// Vrednosti dobi igralec ob nastanku, zato jih lahko kasneje nadgradnje
// spremenijo (player.critChance ...).
export const CRIT_CHANCE = 0.05; // 5 % šansa
export const CRIT_MULTIPLIER = 1.5; // 150 % škode (10 -> 15)
export const CRIT_POPUP_COLOR = "#ef4444"; // številka krita je rdeča, navadna rumena
export const KINDS = {
  walker: { speed: 60, hp: 20, size: 32, color: "#a3e635", points: 50 }, // počasen, vzdržljiv, limetno zelen
  runner: { speed: 150, hp: 10, size: 24, color: "#c084fc", points: 30 }, // hiter, krhek, manjši, vijoličen
};

// Lebdeče številke škode ("-10") nad sovražnikom
export const POPUP_LIFETIME = 0.7; // s
export const POPUP_RISE_SPEED = 45; // px/s navzgor
export const POPUP_COLOR = "#fef08a";

// Valovi (teden 7): krivulja težavnosti = število sovražnikov v valu n:
//   WAVE_START_ENEMIES + WAVE_ENEMY_STEP * (n - 1)   (2, 3, 4, ... pri koraku 1)
export const WAVE_START_ENEMIES = 2;
export const WAVE_ENEMY_STEP = 1; // +1 sovražnik na val (poskusi 2)
export const WAVE_RUNNERS_FROM = 2; // od vala 2 naprej so v valu tudi runnerji
export const WAVE_RUNNER_SHARE = 1 / 3; // približno tretjina sovražnikov v valu je runnerjev

// Palica nad sovražnikom
export const ENEMY_BAR_H = 4;
export const ENEMY_BAR_FILL = "#ef4444";
export const SPAWN_MIN_PLAYER_DISTANCE = 200; // px od središča igralca do sovražnika ob spawnu
export const SPAWN_GAP = 8; // px: min. razmik med sovražniki in do ovir ob spawnu
export const ENEMY_HIT_COLOR = "#f97316"; // sovražnik zatrepeta ob zadetku
export const ENEMY_HIT_FLASH = 0.15; // s
export const PLAYER_HIT_COLOR = "#ef4444"; // igralec je rdeč, dokler je hurtTimer > 0
// px: "dotik" = igralec je tik ob sovražniku. Ker resolve razveljavi cel korak,
// igralec obstane do ene dolžine koraka (~5 px, ~8 px s sprintom) od roba.
export const CONTACT_MARGIN = 8;

// Orožja (data-driven): vsako orožje je vnos v WEAPONS, kodo ima weapons.js.
// type "aimed": strelja proti miški, dokler držiš levo tipko (vsako orožje ima
//   svoj cooldown). Vsaka krogla je krog { x, y, vx, vy, r, speed, damage,
//   color, range }; x, y = SREDIŠČE, vx/vy = enotski vektor smeri.
//     cooldown  s med dvema streloma     pellets  kroglic na strel
//     spread    skupni kot pahljače (rad) range    doseg v px (Infinity = brez)
//     damage    osnovna škoda ene kroglice (krit jo pomnoži)
// type "orbit": pasivno, vedno aktivno: krogle krožijo okoli igralca in
//   poškodujejo vsakega sovražnika, ki se jih dotakne (največ enkrat na hitCooldown).
//     count število kroglic, orbitRadius polmer kroženja (px, od središča igralca),
//     angularSpeed rad/s, hitCooldown s med dvema zadetkoma istega sovražnika
// Približna škoda na sekundo (en cilj): pištola 33, šibrovka do 33 (od blizu,
// proti skupini manj na enega, več skupaj), orbite ~15 na vsakega sovražnika ob igralcu.
export const WEAPONS = {
  pistol: {
    name: "Pištola", type: "aimed",
    cooldown: 0.3, damage: 10, pellets: 1, spread: 0,
    speed: 700, radius: 5, color: "#fbbf24", range: Infinity,
  },
  shotgun: {
    name: "Šibrovka", type: "aimed",
    cooldown: 0.9, damage: 6, pellets: 5, spread: 0.3,
    speed: 600, radius: 3, color: "#f8fafc", range: 360,
  },
  orbs: {
    name: "Orbite", type: "orbit",
    damage: 8, count: 3, orbitRadius: 55, angularSpeed: 4, hitCooldown: 0.4,
    radius: 10, color: "#38bdf8",
  },
};
export const WEAPON_ORDER = ["pistol", "shotgun", "orbs"]; // vrstni red v HUD in nastavitvah (tipke 1-3)

export const MIN_AIM_DISTANCE = 1; // px: bližje od tega miška ne določa smeri
export const SHOW_MOUSE_MARKER = false; // true = spet pokaži testni kvadratek
export const MOUSE_MARKER_SIZE = 6; // testni kvadratek na položaju miške
export const MOUSE_MARKER_COLOR = "#f472b6";

// Stanja igre (world.state)
export const STATES = Object.freeze({
  MENU: "MENU",
  PAUSED: "PAUSED",
  PLAYING: "PLAYING",
  GAME_OVER: "GAME_OVER", // teden 6
  SETTINGS: "SETTINGS", // ESC: vklop/izklop orožij za testiranje
});

// Game loop
export const MAX_DT = 0.05; // omejitev dt (ob zavihku v ozadju ne "skoči")

// Barve
export const BG_COLOR = "#1a1d23";
export const EYE_COLOR = "#93c5fd";

// Ovire (teden 4): { x, y, w, h } v pikslih. Clamp na rob platna ostane posebej.
export const WALL_COLOR = "#6b7280";
// Polje 1280x620: večinoma odprto. Dve delilni steni (x = 400 in x = 850) sta
// vsaka razdeljeni na dva kosa z veliko vrzeljo na sredini (200-220 px) in
// ozkima prehodoma ob zgornjem in spodnjem robu, da zombiji hitro pridejo
// skozi. Manjše ovire so v levem in desnem delu. Sredina je prosta.
export const WALLS = [
  // leva delilna stena (x = 400): kosa y 60-210 in 410-560
  { x: 400, y: 60, w: 30, h: 150 },
  { x: 400, y: 410, w: 30, h: 150 },
  // desna delilna stena (x = 850): kosa y 40-200 in 420-580
  { x: 850, y: 40, w: 30, h: 160 },
  { x: 850, y: 420, w: 30, h: 160 },
  // ovire v levem delu
  { x: 100, y: 440, w: 160, h: 30 },
  { x: 220, y: 100, w: 60, h: 60 },
  // ovire v desnem delu
  { x: 1020, y: 160, w: 160, h: 30 },
  { x: 1040, y: 480, w: 60, h: 60 },
];

// Debug (pozicija igralca na zaslonu) — preklop s tipko F3
export const DEBUG_DEFAULT = false;