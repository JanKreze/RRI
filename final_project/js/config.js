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
export const HURT_COOLDOWN = 1.0; // s nedotakljivosti po zadetku (škoda je pri vsakem sovražniku: damage v KINDS)

// Palica zdravja (HUD, zgoraj desno)
export const HP_BAR_W = 160;
export const HP_BAR_H = 18; // dovolj visoka, da je v njej berljivo število HP
export const HP_BAR_BG = "#374151";
export const HP_BAR_FILL = "#22c55e";

// Tipi sovražnikov (teden 8). Seek je isti za vse, tip menja samo številke.
// Pištola naredi 10 škode: walker 20 HP = 2 zadetka, runner 10 HP = 1 zadetek.
export const FACING_THRESHOLD = 0.3; // sprite sovražnika gleda gor/dol, ko je navpična komponenta smeri > 30 %
export const ENEMY_BAR_MIN_HP = 10; // palico HP dobijo sovražniki z več HP kot to

// Kritični zadetek (izžreba se ob VSAKEM zadetku, tudi za vsako kroglico šibrovke).
// Vrednosti dobi igralec ob nastanku, zato jih lahko kasneje nadgradnje
// spremenijo (player.critChance ...).
export const CRIT_CHANCE = 0.05; // 5 % šansa
export const CRIT_MULTIPLIER = 1.5; // 150 % škode (10 -> 15)
export const CRIT_POPUP_COLOR = "#ef4444"; // številka krita je rdeča, navadna rumena
// Stopnje (tier): vsi sovražniki v valu so iste stopnje. Višja stopnja je hitrejša,
// ima več HP in močneje udari (damage = HP, ki ga odnese en stik z igralcem).
//   stopnja 1: valovi 1-10, stopnja 2: valovi 11-20, stopnja 3: val 21 in naprej.
export const TIER_FIRST_WAVES = [1, 11, 21]; // prvi val vsake stopnje
export function tierForWave(wave) {
  return TIER_FIRST_WAVES.filter((first) => wave >= first).length; // 1, 2 ali 3
}

// Vrste sovražnikov. Seek je isti za vse, vrsta in stopnja menjata samo številke.
//   size   — stranica kvadrata v px (ista za vse stopnje)
//   tiers  — [stopnja 1, 2, 3]: speed (px/s), hp, damage, points, color
// Walker: počasen, vzdržljiv; barve od limetne do oranžne (rumeno-oranžna smer).
// Runner: hiter, krhek, manjši; barve od vijoličaste do temno modre.
// Tank: počasen, HP = 3 × walker iste stopnje, 50 % večji od walkerja (48 px).
//   (Pištola naredi 10 škode: walker 1. stopnje 2 zadetka, runner 1 zadetek.)
export const KINDS = {
  walker: {
    size: 32,
    tiers: [
      { speed: 60, hp: 20, damage: 10, points: 50, color: "#a3e635" },
      { speed: 75, hp: 40, damage: 15, points: 100, color: "#facc15" },
      { speed: 90, hp: 70, damage: 20, points: 150, color: "#f97316" },
    ],
  },
  runner: {
    size: 24,
    tiers: [
      { speed: 150, hp: 10, damage: 10, points: 30, color: "#c084fc" },
      { speed: 180, hp: 20, damage: 15, points: 60, color: "#6366f1" },
      { speed: 210, hp: 35, damage: 20, points: 90, color: "#1d4ed8" },
    ],
  },
  tank: {
    size: 48,
    tiers: [
      { speed: 35, hp: 60, damage: 15, points: 120, color: "#fb7185" },
      { speed: 45, hp: 120, damage: 20, points: 240, color: "#e11d48" },
      { speed: 55, hp: 210, damage: 25, points: 360, color: "#9f1239" },
    ],
  },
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
export const WAVE_TANKS_FROM = 5; // od vala 5 naprej so v valu tudi tanki
export const WAVE_TANK_SHARE = 1 / 6; // približno šestina sovražnikov v valu so tanki (vsaj eden)
// Skupno število sovražnikov v valu se zaradi tankov ne spremeni: tanki nadomestijo walkerje.

// Palica nad sovražnikom
export const ENEMY_BAR_H = 4;
export const ENEMY_BAR_FILL = "#ef4444";
export const SPAWN_MIN_PLAYER_DISTANCE = 200; // px od središča igralca do sovražnika ob spawnu
export const SPAWN_GAP = 8; // px: min. razmik med sovražniki in do ovir ob spawnu
export const ENEMY_HIT_COLOR = "#ffffff"; // sovražnik zatrepeta ob zadetku (bela se loči od vseh barv stopenj)
export const ENEMY_OUTLINE = "rgba(255, 255, 255, 0.3)"; // tanek rob, da se temno modri in temno rdeči vidijo na temnem ozadju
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
// type "melee": ob držanju miške zamahne v smer miške (cooldown); zadene VSE sovražnike
//   v izseku kroga: reach = doseg od središča igralca (px), arc = kot izseka (rad).
//   Zamah ni krogla — zadetek se preveri takoj, izsek se samo nariše (kratek učinek).
// type "lobbed": ob držanju miške vrže granato na mesto miške (največ maxRange px),
//   po flightTime s eksplodira: poškoduje vse sovražnike v polmeru radius (skozi zidove).
//     Granata leti nad ovirami (ni krogla); exploziji se zadnji frejm vidi kot obroč.
// Približna škoda na sekundo (en cilj): pištola 33, šibrovka do 33 (od blizu,
// proti skupini manj na enega, več skupaj), orbite ~15 na vsakega sovražnika ob igralcu.
export const WEAPONS = {
  pistol: {
    name: "Pištola", type: "aimed",
    cooldown: 0.3, damage: 10, pellets: 1, spread: 0,
    speed: 700, radius: 5, color: "#fbbf24", range: Infinity,
    sound: "shot_pistol",
    desc: "Zanesljiva ena krogla v smer miške. Tvoje začetno orožje.",
  },
  shotgun: {
    name: "Šibrovka", type: "aimed",
    cooldown: 0.9, damage: 6, pellets: 5, spread: 0.3,
    speed: 600, radius: 3, color: "#f8fafc", range: 360,
    sound: "shot_shotgun",
    desc: "Pahljača kroglic za kratek doseg. Najboljša proti skupinam.",
  },
  orbs: {
    name: "Orbite", type: "orbit",
    damage: 8, count: 3, orbitRadius: 55, angularSpeed: 4, hitCooldown: 0.4,
    radius: 14, color: "#38bdf8",
    desc: "Kroglice krožijo okoli tebe in poškodujejo vse, česar se dotaknejo. Delujejo same.",
  },
  knife: {
    name: "Nož", type: "melee",
    cooldown: 0.8, damage: 20, reach: 85, arc: 2.0,
    color: "#e2e8f0", sound: "knife_slash",
    desc: "Širok zamah v smer miške, zadene vse pred teboj. Velika škoda, a samo od blizu.",
  },
  grenade: {
    name: "Granata", type: "lobbed",
    cooldown: 1.8, damage: 28, radius: 90, maxRange: 450, minRange: 70, flightTime: 0.6,
    color: "#fb923c", sound: "grenade_throw",
    desc: "Vržena na mesto miške in eksplodira po 0,6 s. Poškoduje vse v polmeru, tudi za zidovi.",
  },
};
// Zvoki (datoteke v assets/sounds/, glej assets/README.md). Ključ = ime, ki ga kliče
// play(ime) v sound.js. volume 0..1 (glasnost tega zvoka), minGap = najkrajši
// razmik med dvema predvajanjema istega zvoka v sekundah (da hitri zadetki ne
// ustvarijo hrupa). Vsako orožje ima v WEAPONS polje sound (ime iz te tabele).
export const SOUND_MASTER_VOLUME = 0.7; // skupna glasnost (tipka Z izklopi vse)
export const SOUND_PITCH_JITTER = 0.06; // ±6 % naključna višina, da se zvoki ne ponavljajo enako
export const SOUNDS = {
  shot_pistol: { file: "shot_pistol.wav", volume: 0.4 },
  shot_shotgun: { file: "shot_shotgun.wav", volume: 0.52 },
  knife_slash: { file: "knife_slash.wav", volume: 0.4 },
  grenade_throw: { file: "grenade_throw.wav", volume: 0.5 },
  explosion: { file: "explosion.wav", volume: 0.8, minGap: 0.05 },
  hit_enemy: { file: "hit_enemy.wav", volume: 0.5, minGap: 0.05 },
  hit_crit: { file: "hit_crit.wav", volume: 0.6, minGap: 0.05 },
  enemy_die: { file: "enemy_die.wav", volume: 0.6, minGap: 0.06 },
  orb_hit: { file: "orb_hit.wav", volume: 0.35, minGap: 0.08 },
  player_hurt: { file: "player_hurt.wav", volume: 0.9 },
  wave_clear: { file: "wave_clear.wav", volume: 0.6 },
  choice_pick: { file: "choice_pick.wav", volume: 0.6 },
  game_over: { file: "game_over.wav", volume: 0.8 },
  start: { file: "start.wav", volume: 0.6 },
};
export const MUSIC = { file: "music.wav", volume: 0.22 }; // temna ambientna zanka

export const WEAPON_ORDER = ["pistol", "shotgun", "orbs", "knife", "grenade"]; // vrstni red v HUD in nastavitvah (tipke 1-5)
export const START_WEAPONS = ["pistol"]; // orožja ob začetku igre (ostala dobiš z izbiro)

// Izbira po vsakem premaganem valu (stanje CHOICE): igralec izbere eno od kartic.
// Na vsakem WEAPON_CHOICE_EVERY-tem valu so kartice NOVA OROŽJA (tista, ki jih
// še nimaš; če jih ni več, so navadne nadgradnje), sicer NADGRADNJE.
export const CHOICE_OPTIONS = 3; // največ kartic naenkrat
export const WEAPON_CHOICE_EVERY = 5;
// Kartice se najprej ne odzivajo (s), da igralec, ki ob koncu vala še strelja ali
// tipka, ne izbere kartice po nesreči. Kartice so ta čas zatemnjene.
export const CHOICE_INPUT_DELAY = 0.6;

// Nadgradnje (data-driven, kodo ima upgrades.js). Polja:
//   stat  — kaj se spremeni; add = prištej, mul = pomnoži
//   weapon — nadgradnja velja samo za to orožje in se ponuja šele, ko ga imaš
//   max   — največ izbir te nadgradnje (brez: neomejeno, igra je endless)
// Splošne nadgradnje spremenijo igralca (player.<stat>); orožne vrednosti
// hranijo orožja same (weapon.mods.<stat>), osnovni podatki WEAPONS se ne spreminjajo.
export const UPGRADES = [
  { id: "maxHp", name: "Vitalnost", desc: "+10 največ HP in 10 HP zdravja", stat: "maxHp", add: 10, healToo: true },
  { id: "heal", name: "Povoj", desc: "Takoj pozdravi 15 HP", healAmount: 15 },
  { id: "speed", name: "Hitre noge", desc: "+10 % hitrosti premikanja", stat: "speed", mul: 1.1, max: 5 },
  { id: "critChance", name: "Ostro oko", desc: "+5 % šansa za kritični zadetek", stat: "critChance", add: 0.05, max: 10 },
  { id: "critDamage", name: "Smrtonosni udarec", desc: "+25 % kritične škode", stat: "critMultiplier", add: 0.25, max: 8 },
  { id: "damage", name: "Močnejši naboji", desc: "+15 % škode vseh orožij", stat: "damageMult", add: 0.15 },
  { id: "attackSpeed", name: "Hitrejše roke", desc: "+15 % hitrosti vseh orožij", stat: "attackSpeedMult", add: 0.15, max: 8 },
  { id: "pistolDamage", name: "Težki naboji", desc: "Pištola: +4 škode na strel", weapon: "pistol", stat: "damage", add: 4, max: 5 },
  { id: "shotgunPellets", name: "Širši curek", desc: "Šibrovka: +1 kroglica na strel", weapon: "shotgun", stat: "pellets", add: 1, max: 3 },
  { id: "knifeDamage", name: "Brušen nož", desc: "Nož: +6 škode na zamah", weapon: "knife", stat: "damage", add: 6, max: 5 },
  { id: "knifeReach", name: "Daljši rez", desc: "Nož: +15 dosega", weapon: "knife", stat: "reach", add: 15, max: 4 },
  { id: "grenadeDamage", name: "Močnejši eksploziv", desc: "Granata: +10 škode", weapon: "grenade", stat: "damage", add: 10, max: 5 },
  { id: "grenadeRadius", name: "Večja eksplozija", desc: "Granata: +15 polmera", weapon: "grenade", stat: "radius", add: 15, max: 4 },
  { id: "orbsCount", name: "Dodatna orbita", desc: "Orbite: +1 kroglica", weapon: "orbs", stat: "count", add: 1, max: 3 },
];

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
  CHOICE: "CHOICE", // po premaganem valu: izbira nadgradnje ali novega orožja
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
