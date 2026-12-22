# Zombie Warfare — Roguelite Arena

Top-down roguelite arena v HTML Canvas 2D + vanilla JS (ES moduli, brez knjižnic). Avtor: Jan Kreže, predmet P16 Razvoj iger.

Preživi čim več valov zombijev na nočni ulici. Po vsakem valu izbereš eno od treh kartic (nadgradnja), na vsakem 5. valu novo orožje. Tri vrste sovražnikov (walker, runner, tank) v treh stopnjah (valovi 1–10, 11–20, 21+). Igra je endless; običajen izid je val 23–27.

## Kako zagnati

Igra uporablja ES module, zato jo odpri prek lokalnega strežnika (ne z dvoklikom na `index.html`):

```powershell
cd game
py -m http.server 8080
```

Nato odpri <http://localhost:8080>.

> Če se po spremembi kode nič ne spremeni, je v predpomnilniku stara različica.
> Odpri DevTools (F12) → Network → obkljukaj **Disable cache** in/ali osveži s **Ctrl+Shift+R**.

## Kontrole

| Tipka | Akcija |
|-------|--------|
| `W` `A` `S` `D` ali puščice | Premik |
| `Shift` (držati) | Sprint (1,6× hitrost) |
| Miška: leva tipka (držati) | Strel / zamah / met granate proti kazalcu (vsa orožja hkrati) |
| `Enter` / `Space` / klik | Začni igro (MENU) |
| `1`–`3` ali klik | Izbira kartice po valu |
| `P` | Pavza |
| `F` | Celoten zaslon |
| `Z` | Zvok vklop / izklop (shrani se) |
| `ESC` | Nastavitve: vklop/izklop orožij s tipkami `1`–`5` (za testiranje) |
| `R` / `M` | Po GAME OVER: nova igra / meni |
| `F3` | Debug izpis |
| `N`, `G`, `T` (samo v nastavitvah) | Testne tipke: preskoči val, vsa orožja, skok na stopnjo sovražnikov. **Se odstranijo pred demom.** |

## Orožja in nadgradnje

| Orožje | Delovanje |
|--------|-----------|
| Pištola | ena krogla, 10 škode, 0,3 s (začetno) |
| Šibrovka | 5 kroglic × 6, pahljača, doseg 360 px, 0,9 s |
| Orbite | 3 kroglice krožijo okoli igralca, pasivno |
| Nož | zamah 115° pred igralcem, doseg 85 px, 20 škode, 0,8 s |
| Granata | vržena na miško, po 0,6 s eksplozija v polmeru 90 px, 28 škode, 1,8 s |

Splošne nadgradnje: max HP, povoj, hitrost, krit šansa (osnova 5 %), krit škoda (osnova 150 %), škoda in hitrost vseh orožij. Vsako orožje ima še svoje nadgradnje. Vsi podatki so v `WEAPONS` in `UPGRADES` v `js/config.js`.

## Struktura projekta

```
game/
├── index.html, style.css, README.md, GDD.md
├── assets/         # slike, zvoki, README.md z viri in licencami
│   └── source/     # skripti, ki asset-e generirata (make_assets.py, make_sounds.py)
└── js/
    ├── config.js   # vse konstante in podatki (KINDS, WEAPONS, UPGRADES, SOUNDS, STATES)
    ├── main.js     # vstopna točka, game loop, tipke
    ├── world.js    # stanje igre (MENU/PLAYING/CHOICE/...), update(world, dt)
    ├── input.js    # tipkovnica in miška
    ├── player.js, enemies.js, bullets.js, collision.js, popups.js
    ├── weapons.js  # orožja (aimed / orbit / melee / lobbed)
    ├── combat.js   # skupna škoda: krit, številke, točke
    ├── upgrades.js # ponudba kartic in uporaba nadgradenj
    ├── assets.js, sound.js   # nalaganje slik / WebAudio
    └── render.js   # risanje
```

## Kaj je moje in kaj je naredil AI

Igro razvijam s pomočjo AI (Claude). Delitev dela:

**Moje (odločitve, načrt, preverjanje):**
- izbira smeri (roguelite arena, pot A), mehanik in ciljev: izbira treh kartic po valu, novo orožje na vsakem 5. valu, endless valovi, krit (5 % / 150 %), tri stopnje sovražnikov in tank;
- načrt po korakih; vsak korak sem sam preizkusil v brskalniku in vračal popravke (npr. nehotna izbira kartic ob držanju miške, orbite predaleč/preblizu, zidovi, ki preveč razdelijo polje, prenizka polje, glasnost orožij, nož prehiter, sprite sovražnikov, ki naj gleda gor);
- izbira orožij (pištola, šibrovka, orbite; nož in granata sta izbrana skupaj z AI), barve sovražnikov in tema "mesto ponoči";
- balans: igro igram do vala 23–27 in po tem nastavljam težavnost;
- baza tednov 2–8 (premik, trki, strel, HP, valovi, seek), ki sem jo gradil po tednih.

**AI (Claude):**
- pisanje večine kode projektne faze (podatkovno voden sistem orožij, stanja CHOICE/SETTINGS/MENU, krit, stopnje sovražnikov, zvok);
- skripti, ki generirata pixel-art slike in zvoke (`assets/source/`); asseti so zato "lastni", a izdelani z AI pomočjo;
- avtomatski testi (Node in headless brskalnik), ki jih AI poganja po vsakem koraku; osnutki dokumentacije.

**Kako razumem kodo:** vsaka funkcija ima komentar v slovenščini; orožje je vnos v `WEAPONS` + funkcija v `weapons.js` glede na `type`; škoda gre vedno skozi `damageEnemy` v `combat.js`; po valu `world.js` preide v CHOICE, `upgrades.js` sestavi kartice, `chooseOption` začne naslednji val.

## Asseti

Vsi asseti so lastni (generirani s skriptama v `assets/source/`), brez tujih avtorskih pravic. Seznam, viri, licenca in ukazi za ponovno izdelavo: `assets/README.md`.

## Znane napake in omejitve

- **Brez pathfindinga:** sovražniki gredo naravnost proti igralcu; ob zidu se ustavijo (po oseh še drsijo), dokler se igralec ne premakne.
- **Orožja zmanjka:** po 20. valu so vsa orožja pobrana, naprej so samo nadgradnje.
- **Ni lestvice rezultatov** (točke se po GAME OVER ne shranijo).
- **Zvok se vklopi šele po prvi tipki/kliku** (omejitev brskalnika). Glasnosti so nastavljene po občutku (`SOUNDS`, `MUSIC` v `config.js`).
- **Celozaslonski način:** pri ne-16:9 zaslonu so črni robovi.
- **Testne tipke** N/G/T so še v kodi (v nastavitvah).

## Zgodovina: teden 2 — kaj sem naredil

- **Normalizacija diagonale:** `dx`/`dy` delim z `Math.hypot(dx, dy)`, da je diagonalni premik enako hiter kot ravni (brez tega ~41 % hitrejši).
- **Puščice** poleg WASD (isti `dx`/`dy`).
- **Sprint** s Shiftom: začasna hitrost `speed * SPRINT_MULTIPLIER`, `player.speed` se ne spreminja.
- **Konstante** (`PLAYER_SPEED`, `SPRINT_MULTIPLIER`, ...) premaknjene v `js/config.js`.
- **Debug izpis** pozicije igralca (F3).
- **Reset tipk ob `blur`**, da igralec ne ostane "zataknjen" po menjavi okna.
- **Modularna struktura** v mapi `js/` (input / player / render / main).

## Zgodovina: teden 3 — loop, delta, stanje

- **Uporabljam delta time; max dt = 0,05 s** (`MAX_DT` v `config.js`). `dt` je v sekundah; prvi frejm in vrnitev iz skritega zavihka sta zaščitena z `lastTime` in zgornjo mejo.
- **Stanja** v `config.js` (`STATES`: MENU, PAUSED, PLAYING, GAME_OVER); `world.state` v `world.js`. `update` ne premika igralca, če stanje ni PLAYING.
- **Pavza** s tipko `P`: svet je zamrznjen, a se še riše, z napisom PAUZA.

## Zgodovina: teden 4 — ovire, AABB, sovražnik

- **`aabbOverlap(a, b)`** zazna prekrivanje dveh pravokotnikov (detect); **`moveWithWalls`** premakne po oseh ločeno in razveljavi os, ki zadene zid (resolve), zato igralec drsi ob zidu.
- **Ovire** so tabela `WALLS` v `config.js`; clamp na rob platna ostane posebej (meje sveta).
- **Sovražnik** je entiteta `{ x, y, w, h, color }` v `world.enemies` (brez AI, stoji na fiksni točki). Je trden (igralec ne more čez); ko je igralec tik ob njem, se obarva rdeče (samo feedback; HP pride v tednu 6).

## Zgodovina: teden 5 — strel proti miški

- **Miška v koordinatah platna:** `world.mouse = { x, y, down }`; listenerji so v `input.js`. Pretvorba `mouseOnCanvas` upošteva CSS povečavo in obrobo platna (`clientWidth`, `clientLeft`). Testni roza kvadratek na kazalcu je izklopljen (`SHOW_MOUSE_MARKER` v `config.js`).
- **Strel:** držanje leve tipke ustvari kroglo `{ x, y, vx, vy, r }` v središču igralca; `vx, vy` je enotski vektor proti kazalcu (`Math.hypot`). Če je kazalec skoraj v središču igralca, krogle ni.
- **Cooldown:** `shotTimer` se zmanjšuje z `dt`; strel je možen, ko je `<= 0`, nato se nastavi na `SHOT_COOLDOWN` (0,2 s, torej 5 strelov na sekundo).
- **Premik in izginotje:** `updateBullets` premakne kroglo za `vx * BULLET_SPEED * dt` (700 px/s) in z `Array.filter` odstrani tiste, ki zapustijo platno ali zadanejo zid ali sovražnika.
- **Sovražnik** ob zadetku za 0,15 s zasveti oranžno (kill/score pride v tednu 7).

## Zgodovina: teden 6 — HP, škoda, game over

- **HP:** igralec ima `hp`, `maxHp` (30) in `hurtTimer`; palica zdravja zgoraj desno (`drawHpBar` v `render.js`) se krajša sorazmerno z `hp / maxHp`.
- **Škoda:** stik s sovražnikom odvzame `CONTACT_DAMAGE` (10) HP (`hurtPlayerOnContact` v `enemies.js`). Nato je igralec `HURT_COOLDOWN` (1 s) nedotakljiv in rdeč, zato škoda ni vsak frejm. Ob stiku ~2 s igralec umre.
- **Game over:** ko `hp <= 0`, `world.state = GAME_OVER`; update sveta se ustavi, na platnu je napis GAME OVER. Tipka `R` kliče `resetGame` (nov igralec in sovražnik, prazne krogle, `state = PLAYING`).
- **Pavza** in `GAME_OVER` ne povzročata škode (update se ne izvaja).

## Zgodovina: teden 7 — točke, valovi, HUD

- **Sovražnik ima HP**; krogla odvzame `BULLET_DAMAGE` (10). Ob `hp <= 0` sovražnik izgine in `world.score` zraste za njegove točke. Ob zadetku se nad njim pokaže `-10` (`popups.js`).
- **Valovi:** `spawnWave(world, n)` postavi sovražnike na rob (ne v zid, ne blizu igralca). Ko je `world.enemies.length === 0`, se začne val `wave + 1`. Val n ima `WAVE_START_ENEMIES + WAVE_ENEMY_STEP * (n - 1)` sovražnikov (2, 3, 4, …).
- **HUD:** palica HP s številom, val in točke na temni plošči; majhna palica nad sovražnikom z več HP; na GAME OVER so vidne končne točke. `resetGame` ponastavi `score`, `wave` in sovražnike.

## Zgodovina: teden 8 — seek in dva tipa

- **`KINDS` v `config.js`:** `walker` (hitrost 60, 20 HP, 50 točk) in `runner` (hitrost 150, 10 HP, 30 točk, manjši in vijoličen). Val 1 so sami walkerji; od vala 2 je približno tretjina runnerjev.
- **Seek:** `updateEnemy` v `enemies.js` vzame enotski vektor od središča sovražnika do središča igralca in ga pomnoži s `speed * dt`. Isti za oba tipa; tip menja samo številke.
- **Trki:** premik gre skozi `moveWithWalls`. Trdni so zidovi, igralec in drugi sovražniki, zato se ne prekrivajo.
- **Palica HP** nad sovražnikom je samo pri tistih, ki zdržijo več kot en zadetek (walker).
