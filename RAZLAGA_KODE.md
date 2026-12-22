# Razlaga kode — Zombie Warfare (Roguelite Arena)

Namen: da lahko pri zagovoru razložiš, **kaj** vsaka funkcija dela, **kako** (katera datoteka, katera funkcija) in da znaš narediti **majhno spremembo**. Pri vsakem razdelku je na koncu "Preizkusi sam".

---

## 0. Slika celote

Igra ima **en objekt `world`**, ki vsebuje vse stanje (igralec, sovražniki, krogle, orožja, točke, val, stanje igre …). Vsak frejm se zgodita samo dve stvari:

```
main.js: loop(timestamp)
   ├── update(world, dt)   ← world.js: spremeni stanje (premik, strel, škoda, valovi)
   └── draw(ctx, world)    ← render.js: samo nariše stanje (nič ne spreminja)
```

- **dt** (delta time) = sekunde od prejšnjega frejma. Vse premike množimo z `dt`, zato je igra enako hitra na 60 in 144 Hz zaslonu. `MAX_DT = 0.05` omeji dt, da po menjavi zavihka ne "skočimo" čez pol mape.
- **Podatki so ločeni od kode:** `config.js` vsebuje tabele `KINDS` (sovražniki), `WEAPONS`, `UPGRADES`, `SOUNDS`, `STATES`. Koda v ostalih datotekah jih samo bere. Zato je novo orožje ali nadgradnja predvsem nov vnos v tabelo.
- **Stanja igre** (`world.state`): `MENU → PLAYING → CHOICE → PLAYING → … → GAME_OVER → MENU`, poleg tega `PAUSED` (P) in `SETTINGS` (ESC). `update` dela samo v `PLAYING` (v `CHOICE` teče samo zakasnitev vhoda).

| Datoteka | Naloga |
|----------|--------|
| `config.js` | konstante in podatkovne tabele |
| `main.js` | platno, tipke, game loop |
| `input.js` | zapis tipkovnice in miške |
| `world.js` | stanje sveta + `update` + prehodi stanj |
| `player.js` | igralec in njegov premik |
| `enemies.js` | sovražniki, seek, škoda ob stiku, valovi |
| `collision.js` | trki (AABB, krog–pravokotnik) |
| `weapons.js` | vsa orožja |
| `bullets.js` | premik krogel in zadetki |
| `combat.js` | skupna funkcija za škodo (krit …) |
| `upgrades.js` | ponudba kartic in njihov učinek |
| `popups.js` | lebdeče številke škode |
| `assets.js`, `sound.js` | nalaganje slik, zvok |
| `render.js` | risanje |

---

## 1. Game loop — `main.js`

**`loop(timestamp)`** — se kliče vsak frejm prek `requestAnimationFrame`.
1. izračuna `dt = (timestamp − lastTime) / 1000` (ob prvem frejmu `lastTime = timestamp`, da dt ni ogromen),
2. omeji `dt` na `MAX_DT`,
3. pokliče `update(world, dt)` in `draw(ctx, world, …)`,
4. spet zaprosi za naslednji frejm.

Na koncu datoteke: `loadAssets(ctx).finally(() => requestAnimationFrame(loop))` — najprej naloži slike, in če se katera ne naloži, igra vseeno steče (render ima rezervo: barvne kvadrate).

**Tipke** (`onKeyPress`): `P` → `togglePause`, `F` → `toggleFullscreen`, `Z` → `toggleMute`, `ESC` → `toggleSettings`, `1–9` → `chooseOption` (v CHOICE) in `toggleWeaponAt` (v SETTINGS). Vsaka od teh funkcij sama preveri stanje, zato je pritisk v napačnem stanju neškodljiv. `Enter/Space` v MENU in `R` v GAME_OVER kličeta `resetGame`, `M` v GAME_OVER `backToMenu`.

**Klik** (`onClick`) v MENU začne igro, v CHOICE izbere kartico pod miško (`choiceCardAt`). Spremenljivka `pressedIn` zabeleži stanje ob *pritisku* tipke; klik šteje samo, če je stanje enako ob *spustitvi*. To je popravek za nehotno izbiro kartice, ko igralec med igranjem drži miško in se kartice pojavijo.

**`toggleFullscreen`** — `canvas.requestFullscreen()`; brskalnik sliko ohrani v razmerju (črni robovi), zato `mouseOnCanvas` v `input.js` robove odšteje.

**Preizkusi sam:** v `config.js` spremeni `MAX_DT` na `0.5`, zaženi igro in preklopi na drug zavihek za nekaj sekund — ob vrnitvi se svet "skoči". Vrni na `0.05`.

---

## 2. Vhod — `input.js`

Pravilo: **listenerji samo zapišejo stanje**, logika je drugje.

- `keys` — objekt `{ w: true/false, … }`; `keydown` nastavi `true`, `keyup` `false`. `blur` (menjava okna) vse ponastavi, da igralec ne ostane "zataknjen".
- `world.mouse = { x, y, down }` — `mousemove` zapiše položaj, `mousedown`/`mouseup` zastavico `down`. `mouseup` je na `window`, da deluje tudi, če igralec spusti tipko zunaj platna.
- `mouseOnCanvas(e, canvas)` — pretvori koordinate miške iz okna v koordinate platna: `(clientX − rect.left) × (canvas.width / canvas.clientWidth)`. Brez tega bi bilo ciljanje zmaknjeno, če je platno v CSS-u povečano.
- `onKeyPress`, `onClick`, `onMouseDown` — registracija funkcij, ki jih main.js poda. Tipka se sporoči enkrat (`!e.repeat`).

**Preizkusi sam:** v `PREVENT_DEFAULT` dodaj `"q"` — nič vidnega, a razloži zakaj to seznam obstaja (brskalnik ne sme premakniti strani).

---

## 3. Svet — `world.js`

- **`createWorld(W, H)`** — sestavi objekt `world` z vsemi polji (igralec, `walls`, `enemies`, `weapons`, `upgrades`, `choice`, `choiceDelay`, …), začne v `MENU` in pokliče `spawnWave(world, 1)`.
- **`resetGame(world)`** — nova igra: nov igralec, prazne krogle in popupi, orožja nazaj na `START_WEAPONS` (preklopi iz SETTINGS ostanejo), brez nadgradenj, `score = 0`, val 1, `state = PLAYING`, zvok "start". Pokliče se iz MENU in po GAME_OVER.
- **`backToMenu`, `togglePause`, `toggleSettings`, `toggleWeaponAt`** — majhni prehodi stanj; vsak preveri, da je v pravem stanju.
- **`startChoice(world)`** — ko je val premagan: `createOffer` sestavi kartice, `choiceDelay = 0,6 s`, `state = CHOICE`.
- **`chooseOption(world, index)`** — če je stanje CHOICE in zakasnitev iztekla: `applyOption` uporabi kartico, `spawnWave(wave + 1)`, nazaj v PLAYING.
- **`update(world, dt)`** — srce igre. Vrstni red v PLAYING:
  1. `updatePlayer` (premik),
  2. `updateEnemy` za vsakega sovražnika (seek),
  3. `hurtPlayerOnContact` (škoda ob stiku),
  4. če `hp <= 0` → GAME_OVER,
  5. `updatePopups`, `updateBullets`,
  6. `updateWeapons` (orožja streljajo / zamahnejo / mečejo),
  7. odstrani mrtve sovražnike (`filter(e => e.hp > 0)`),
  8. **pravilo valov:** če ni več sovražnikov → `startChoice`,
  9. zatrepetanje (`flash`) sovražnikov usahne.

**Preizkusi sam (preprosto):** v `config.js` nastavi `PLAYER_MAX_HP` na `100` — igralec zdrži več. Ali `HURT_COOLDOWN` na `0.3` — nedotakljivost po zadetku je krajša, igra je težja.

---

## 4. Igralec — `player.js`

- **`createPlayer(W, H)`** — igralec na sredini: `{ x, y, w, h, speed, hp, maxHp, hurtTimer, critChance, critMultiplier, damageMult, attackSpeedMult }`. Zadnja štiri polja spreminjajo nadgradnje.
- **`updatePlayer(player, dt, W, H, solids)`**:
  1. `hurtTimer` se zmanjšuje z `dt` (ne pod 0),
  2. iz tipk sestavi smer `dx, dy` (WASD ali puščice),
  3. **normalizacija diagonale:** `dx /= len; dy /= len` z `len = Math.hypot(dx, dy)`, da diagonala ni 41 % hitrejša,
  4. hitrost = `speed` (× `SPRINT_MULTIPLIER`, če je Shift),
  5. `moveWithWalls(player, dx·speed·dt, dy·speed·dt, solids)` — premik skozi trke,
  6. `clamp` na rob platna.
- **`clamp(v, min, max)`** — `Math.max(min, Math.min(max, v))`.

**Preizkusi sam:** `SPRINT_MULTIPLIER` iz `1.6` v `2.5` — sprint je veliko hitrejši.

---

## 5. Trki — `collision.js`

- **`aabbOverlap(a, b)`** — dva pravokotnika se prekrivata, če se prekrivata **na obeh oseh hkrati**: `a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y`.
- **`circleRectOverlap(c, rect)`** — za krogle, orbite in eksplozije (krog). Najbližja točka pravokotnika središču kroga: `nearestX = clamp(c.x, rect.x, rect.x + rect.w)` (isto za y); če je razdalja do nje manjša od polmera, se prekrivata. Primerja kvadrate (brez korena).
- **`hitsWall(rect, walls)`** — ali pravokotnik zadene katero koli oviro.
- **`moveWithWalls(entity, dx, dy, solids)`** — **detect + resolve**: najprej premakne po osi x; če zadene, x vrne. Nato enako po osi y. Zaradi ločenih osi igralec **drsi** ob zidu namesto da obstane.

**Preizkusi sam:** v `WALLS` (`config.js`) dodaj ovire `{ x: 600, y: 250, w: 80, h: 80 }` — nov zid na sredini ceste; igralec in sovražniki ga upoštevajo brez dodatne kode.

---

## 6. Sovražniki — `enemies.js`

- **`createEnemy(x, y, kind, tier)`** — iz `KINDS[kind].tiers[tier−1]` prebere `hp`, `speed`, `damage`, `points`, `color`. Vrne objekt `{ kind, tier, x, y, w, h, speed, hp, maxHp, damage, points, flash }`.
- **`updateEnemy(e, dt, world)`** — **seek**: vektor od središča sovražnika do središča igralca, `dist = Math.hypot(dx, dy)`, enotski vektor `(dx/dist, dy/dist)` × `speed × dt` → `moveWithWalls` (trdni so zidovi, igralec, drugi sovražniki). Poleg tega nastavi `e.facingUp` (sprite gleda gor/dol; `FACING_THRESHOLD` prepreči utripanje pri vodoravnem gibanju). Brez pathfindinga: ob zidu se sovražnik ustavi.
- **`hurtPlayerOnContact(player, enemies)`** — če `hurtTimer <= 0` in se igralec dotika sovražnika (`isTouching` = AABB z majhno rezervo `CONTACT_MARGIN`): odštej največjo `damage` med dotikajočimi, `hurtTimer = HURT_COOLDOWN`, zvok.
- **`spawnWave(world, n)`** — število = `2 + (n−1)`; od vala 2 ~1/3 runnerjev, od vala 5 ~1/6 tankov (vsaj 1), ostalo walkerji; stopnja = `tierForWave(n)`. Za vsakega sovražnika `findSpawnPosition` poišče točko na robu (`randomEdgePosition`), ki ni v zidu, ni preblizu igralca (`SPAWN_MIN_PLAYER_DISTANCE`) in ni na drugem sovražniku; do 200 poskusov.

**Preizkusi sam:** v `KINDS.walker.tiers[0]` spremeni `speed: 60` v `120` — walkerji v prvih 10 valih so dvakrat hitrejši. Ali v `config.js` `WAVE_ENEMY_STEP` iz `1` v `2` — vsak val ima 2 sovražnika več.

---

## 7. Orožja — `weapons.js`

Vsako orožje je vnos v `WEAPONS` z `type`; `UPDATERS` preslika tip v funkcijo.

- **`createWeaponState(id)`** — stanje enega orožja: `timer` (cooldown), `mods` (nadgradnje), `orbs`, `grenades`, `fx` (kratki vizualni učinki).
- **`createWeapons`, `hasWeapon`, `addWeapon`, `toggleWeapon`** — začetna orožja, ali ga imaš, dodaj orožje (urejeno po `WEAPON_ORDER`), vklop/izklop (SETTINGS).
- **`updateWeapons(world, dt)`** — za vsako orožje: zmanjša `timer`, postara učinke, in če je vklopljeno, pokliče `UPDATERS[def.type]`.
- **`updateAimed` + `fireAimed`** (pištola, šibrovka) — ko je miška pritisnjena in `timer <= 0`: smer = `Math.atan2(miška − igralec)`; za `pellets` kroglic izračuna kot v pahljači `[−spread/2, +spread/2]`, doda kroglo `{ x, y, vx, vy, r, speed, damage, color, range }` v `world.bullets`; `timer = cooldown / attackSpeedMult`.
- **`updateOrbit`** (orbite) — `angle += angularSpeed·dt`; položaj vsake kroglice `središče + (cos, sin)·orbitRadius`, enakomerno razporejene; za zadetek uporabi `circleRectOverlap` in `hitTimers` (isti sovražnik največ na `hitCooldown`).
- **`updateMelee`** (nož) — ob zamahu za vsakega sovražnika preveri **razdaljo** (`≤ reach + e.w/2`) in **kot** (razlika kotov, normalizirana z `atan2(sin, cos)`, `≤ arc/2`). Zadene vse v izseku.
- **`updateLobbed`** (granata) — ob metu zapiše `{ start, cilj, t, dur }` (cilj = miška, omejen med `minRange` in `maxRange`); vsak frejm `t += dt`; ko `t >= dur`, eksplodira: vsak sovražnik, ki ga krog polmera `radius` zadene (`circleRectOverlap`), dobi škodo.
- Nadgradnje orožij so v `w.mods` (`damage`, `pellets`, `count`, `reach`, `radius`) in se **prištejejo** osnovnim podatkom iz `WEAPONS`: `def.damage + w.mods.damage`.

**`bullets.js` → `updateBullets`** — za vsako kroglo: `x += vx·speed·dt`, zmanjša `range`; izgine, če je zunaj platna, zadene zid ali sovražnika. Uporablja `Array.filter` (nov seznam), zato se med iteracijo ne spreminja polje.

**`combat.js` → `damageEnemy(world, enemy, baseDamage, hitSound)`** — **vsa orožja kličejo to funkcijo**: žreb krita `Math.random() < critChance`, škoda = `baseDamage × damageMult × (crit ? critMultiplier : 1)` zaokroženo, odštej HP, `flash`, številka (`addPopup`, rdeča ob kritu), ob smrti točke + zvok.

**Preizkusi sam:**
- pištola: v `WEAPONS.pistol` `cooldown: 0.3` → `0.1` (mitraljez);
- šibrovka: `pellets: 5` → `9`, `spread: 0.3` → `0.6`;
- nož: `arc: 2.0` → `6.28` (zamah okoli celega igralca).

---

## 8. Nadgradnje in izbira — `upgrades.js`

- **`createOffer(world)`** — če je `wave % 5 === 0` in obstajajo še neprevzeta orožja → 3 naključna nova orožja (`kind: "weapon"`); sicer 3 naključne **dosegljive** nadgradnje. `shuffled` je Fisher–Yates premešanje.
- **`isAvailable(world, u)`** — nadgradnja se ponudi, če: za orožje, ki ga imaš; nisi dosegel `max`; povoj ne pri polnem HP.
- **`applyOption(world, opt)`** — orožje: `addWeapon`. Nadgradnja: poveča števec v `world.upgrades`; nato glede na tip: povoj (`hp += healAmount`), orožna (`weapon.mods[stat] += add`) ali igralčeva (`player[stat] = round2(mul ? × : +)`).
- **`describeOption`** — besedilo in barva kartice za `render.js`.

Zakaj je to "roguelite": vsaka igra dobi drugačno kombinacijo kartic.

**Preizkusi sam (nova nadgradnja v enem vnosu):** v `UPGRADES` (`config.js`) dodaj
```js
{ id: "armor", name: "Železna koža", desc: "+20 največ HP", stat: "maxHp", add: 20, healToo: true, max: 3 },
```
Ni treba spremeniti nobene druge datoteke: `createOffer` jo ponudi, `applyOption` jo uporabi.

---

## 9. Popups in zvok

- **`popups.js`** — `addPopup(world, x, y, text, color)` doda `{ x, y, text, color, age }` (rahlo naključen x); `updatePopups` jih dviga (`y -= POPUP_RISE_SPEED·dt`), stara in z `filter` odstrani iztekle (`POPUP_LIFETIME`). Risanje: `render.js`, s prosojnostjo `1 − age/LIFETIME`.
- **`sound.js`** — brskalnik dovoli zvok šele po vhodu, zato `unlockAudio()` (poklican ob prvi tipki/kliku) ustvari `AudioContext`, glavni `GainNode` (`master`), naloži in dekodira `.wav` datoteke in zažene glasbo v zanki. **`play(name, rate)`**: preveri, da je zvok pripravljen in ne utišan; `minGap` prepreči, da bi hitri zadetki naredili šum; ustvari `BufferSource` z naključno višino (±6 %), glasnost iz `SOUNDS[name].volume`. `toggleMute` (tipka Z) nastavi `master.gain` na 0 in shrani v `localStorage`.

**Preizkusi sam:** `SOUND_MASTER_VOLUME` `0.7` → `0.3` — vse tišje. Ali `SOUND_PITCH_JITTER` `0.06` → `0` — zvoki se ne spreminjajo (slišiš, zakaj je jitter koristen).

---

## 10. Risanje — `render.js` (+ `assets.js`)

**`draw(ctx, world, W, H)`** — vrstni red = kar je kasneje, je zgoraj:
1. MENU → `drawMenu` in konec,
2. ozadje (slika), zidovi (vzorec `wall.png` + senca + obroba),
3. sovražniki: sprite (`facingUp` izbere varianto; ob `flash > 0` bela silhueta), sicer barvni kvadrat; palica HP, če imajo več kot `ENEMY_BAR_MIN_HP`,
4. igralec (sprite; ob zadetku utripa rdeče),
5. krogle (krogi), orbite, granate in učinki (zamah, eksplozija),
6. številke škode,
7. HUD (`drawHpBar`, `drawHud`, `drawWeaponList`),
8. glede na stanje prekrivni zasloni: `drawPause`, `drawSettings`, `drawChoice`, `drawGameOver`.

**`draw` ne spreminja sveta** — samo bere. To je ločitev update/draw.

Pomembnejše pomožne: `choiceCardRects` (položaj kartic) in `choiceCardAt` (katera kartica je pod miško; uporablja jo tudi `main.js` za klik), `wrapText` (prelom besedila v kartici), `drawDebug` (F3).

**`assets.js` → `loadAssets`** — naloži vse slike vzporedno (`Promise.all`); `makeFlash` iz sprita naredi belo/rdečo silhueto z `globalCompositeOperation = "source-in"`; če slike ni, ostane vnos prazen in render uporabi rezervo.

**Preizkusi sam:** v `render.js` pri risanju igralca spremeni `Math.floor(player.hurtTimer * 12)` v `* 4` — utripanje po zadetku je počasnejše. Ali v `config.js` `ENEMY_HIT_FLASH` — daljši blisk ob zadetku.

---

## 11. Ena zanka od začetka do konca (za zagovor)

1. Igralec drži miško → `mouse.down = true` (`input.js`).
2. `loop` → `update` → `updateWeapons` → `updateAimed`: `timer <= 0` → `fireAimed` doda kroglo v `world.bullets`, `play("shot_pistol")`.
3. Naslednji frejm: `updateBullets` premakne kroglo; `circleRectOverlap` zazna zadetek sovražnika.
4. `damageEnemy`: krit?, odštej HP, številka nad sovražnikom, flash.
5. `hp <= 0` → `score += points`, zvok smrti; `update` odstrani mrtve.
6. Zadnji sovražnik umre → `enemies.length === 0` → `startChoice` → stanje CHOICE, kartice.
7. Igralec izbere → `chooseOption` → `applyOption` (nadgradnja) → `spawnWave(wave + 1)` → PLAYING.
8. Sovražnik se dotakne igralca → `hurtPlayerOnContact` → HP pade; pri 0 → GAME_OVER → `R`/`M`.

## 12. Možna vprašanja pri zagovoru

- *Zakaj dt?* Hitrost neodvisna od frekvence frejmov; `MAX_DT` prepreči skok.
- *Zakaj osi ločeno pri trkih?* Da igralec drsi ob zidu (če bi preklical cel premik, bi obstal).
- *Zakaj je škoda v eni funkciji?* En kritični žreb, ena številka in en zvok za vsa orožja; novo orožje le pokliče `damageEnemy`.
- *Kako dodam novo orožje?* Vnos v `WEAPONS` + vnos v `WEAPON_ORDER`; če deluje kot obstoječi tip (`aimed`, `orbit`, `melee`, `lobbed`), druge kode ni treba; če ne, nov tip = nova funkcija v `weapons.js` in vnos v `UPDATERS`.
- *Zakaj Array.filter?* Naredi nov seznam; brisanje s `splice` med zanko lahko preskoči sosednji element.
- *Kaj je AI naredil in kaj ti?* Glej razdelek v `README.md`.
