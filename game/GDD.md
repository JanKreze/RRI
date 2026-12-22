# Game Design Document — predloga (P16)

Izpolni med tednom 1 in dopolnjuj skozi semester.  
Tedni 01–08 (skupna baza): **Top-down Zombie Survival**
Projektna faza: **lastna igra**

---

## 1. Osnovni podatki

| Polje | Vsebina |
|-------|---------|
| Naslov igre | *Zombie Warfare* |
| Avtor / *Jan Kreže* | |
| Žanr | *top-down survival, roguelite arena* |
| Platforma | *brskalnik (HTML5 Canvas + JS)* |
| Ciljna dolžina ene seje | *5–10 min (običajno val 23–27)* |
| Datum / verzija GDD | *22.12.2026* |

## 2. Elevator pitch (2–3 stavki)

> Kaj igraš, zakaj je zabavno, kako “umreš” ali zmagaš?
*Roguelite arena: preživi čim več valov zombijev na nočni ulici. Po vsakem valu izbereš eno od treh nadgradenj, na vsakem 5. valu novo orožje, tako da je vsaka igra drugačna. Umreš, ko izgubiš vse HP; igra je endless, cilj je višji val in več točk.*

## 3. Fantazija / tema

- Svet in ton (npr. mesto ponoči, podzemlje …): *mesto ponoči*
- Referenčne igre (2–3): *SAS 4 Zombie Assault, Zombie Assault Resurgence*
- Zakaj Canvas / ta sklop mehanik ustreza temi: *zato ker ima večina zombie iger setting, da se dogaja v mestih*

## 4. Jedrne mehanike

Za vsako mehaniko: **vhod → pravilo → feedback**.

| # | Mehanika | Vhod | Pravilo | Feedback |
|---|----------|------|---------|----------|
| 1 | Premikanje | *WASD, arrowkeys* | *clamp na robu play-area-je ter poševno premikanje* | *premikanje igralca* |
| 2 | Streljanje | *miška - leftclick (držanje)* | *0.3 secs cooldown, izstrelek leti 700 px/s proti kazalcu, 10 škode* | *rumen okrogel izstrelek, "-10" nad zadetim sovražnikom* |
| 2b | Kritični zadetek | */ (izžreba se ob vsakem strelu)* | *5 % šansa, krit naredi 150 % škode (15 namesto 10); vrednosti sta na igralcu (critChance, critMultiplier), zato ju lahko nadgradnje spremenijo* | *številka škode je ob kritu rdeča ("-15"), navadna je rumena* |
| 3 | Škoda / HP | *kontakt z sovražnikom* | *30 starting HP, škoda ob stiku je odvisna od sovražnika (10–25, glej §6), 1 sec invulnerability timer; če se dotika več sovražnikov, šteje najmočnejši udarec* | *igralec postane rdeč za 1 s, palica HP s številom* |
| 4 | Valovi / napredek | */* | *nov val, ko je arena prazna; val n ima n + 1 sovražnikov, od vala 2 tudi runnerji; točke glede na vrsto in stopnjo (§6)* | *HUD: val in točke, izpis točk ob smrti* |
| 5 | Orožja (več naenkrat, brez slotov) | *miška (držanje) za strelna orožja; pasivno orožje deluje samo* | *vsa vklopljena orožja delujejo istočasno, vsako ima svoj cooldown. Pištola: 10 škode, 0,3 s. Šibrovka: 5 kroglic × 6, 0,9 s, doseg 360 px, pahljača. Orbite: 3 kroglice okoli igralca, 8 škode, ista tarča največ na 0,4 s. Nož: zamah 115° v smer miške, doseg 85 px, 20 škode, 0,8 s, zadene vse v izseku. Granata: vržena na miško (največ 450 px), po 0,6 s eksplozija v polmeru 90 px, 28 škode, 1,8 s, zadene tudi za zidovi. Krit se izžreba za vsak zadetek posebej* | *vsako orožje ima svojo barvo in velikost krogle; seznam orožij v HUD spodaj levo* |
| 5b | Nastavitve orožij (test) | *ESC, nato tipke 1–N; N = preskoči val, G = vsa orožja (samo za testiranje)* | *vklop/izklop posameznega orožja, ki ga igralec ima; če so vsa izklopljena, igralec ne strelja* | *stanje SETTINGS: zatemnjena igra, seznam orožij z VKLOPLJENO/IZKLOPLJENO, seznam izbranih nadgradenj* |
| 5c | Izbira po valu (nadgradnje, nova orožja) | *tipke 1–3 ali klik na kartico* | *ko je val premagan, se igra zamrzne (stanje CHOICE) in ponudi 3 naključne kartice. Vsak 5. val (5, 10, …) so kartice nova orožja, ki jih igralec še nima (če jih ni več, nadgradnje), sicer nadgradnje: +10 max HP, povoj +15 HP, hitrost +10 %, krit šansa +5 %, krit škoda +25 %, škoda vseh orožij +15 %, hitrost vseh orožij +15 %, pištola +4 škode, šibrovka +1 kroglica, orbite +1 kroglica, nož +6 škode / +15 dosega, granata +10 škode / +15 polmera. Orožne nadgradnje se ponudijo šele, ko imaš orožje; večina ima zgornjo mejo izbir (max). Igralec začne samo s pištolo* | *3 kartice z barvo, imenom, opisom in številko tipke; kartica pod miško je poudarjena* |
| 6 | *power-upi (health regen, shields, movement speed boost), 1-2x na opravljen val, vsaki igri doda edinstvenost, zaenkrat so še neimplementirani* | */* | */* | */* |
| 7 | *ranged sovražniki, oteži preživetje igralca* | */* | */* | */* |
| 9 | Zvok | *tipka Z* | *vklop/izklop zvoka in glasbe; shrani se v brskalnik; zvok se odklene ob prvi tipki/kliku* | *obvestilo "Zvok: vklopljen/izklopljen"* |
| 8 | Celoten zaslon | *tipka F* | *preklop celozaslonskega načina; razmerje 16:9 ostane, ciljanje z miško se prilagodi* | *platno zapolni zaslon, črni robovi, če zaslon ni 16:9* |

## 5. Igralec

- Velikost / hitrost (začetne vrednosti): *32, 320*
- Zdravje: *starting HP 30*
- Kritični zadetek: *5 % šansa, 150 % škode*
- Orožje / cooldown: *pet orožij (podatki v WEAPONS v config.js): pištola 0,3 s, šibrovka 0,9 s, nož 0,8 s (zamah po izseku), granata 1,8 s (area škoda), orbite (pasivno). Začne samo s pištolo (START_WEAPONS), ostala dobi z izbiro na vsakem 5. valu (5, 10, 15, 20). Vsa, ki jih ima, delujejo hkrati; v SETTINGS jih lahko izklopiš*
- Nadgradnje: *shranjene na igralcu (damageMult, attackSpeedMult, critChance, speed …) in na orožju (mods); nova igra jih ponastavi*
- Omejitve: *trenutno neznane*

## 6. Sovražniki / ovire

| Tip | Vedenje | HP | Hitrost | Nagrada (score) |
|-----|---------|----|--------|-----------------|
| walker (1 / 2 / 3) | sledi; limetna → rumena → oranžna | *20 / 40 / 70* | *60 / 75 / 90 px/s* | *50 / 100 / 150* (škoda ob stiku 10 / 15 / 20, 32 px) |
| runner (1 / 2 / 3) | sledi hitro; vijolična → indigo → temno modra | *10 / 20 / 35* | *150 / 180 / 210 px/s* | *30 / 60 / 90* (škoda 10 / 15 / 20, 24 px) |
| tank (1 / 2 / 3) | sledi počasi; roza → rdeča → temno rdeča | *60 / 120 / 210* (3 × walker) | *35 / 45 / 55 px/s* | *120 / 240 / 360* (škoda 15 / 20 / 25, 48 px = 1,5 × walker) |
| *(opcijsko)* | *sledi počasi, počasno strelja v igralca* | *?* | *?* | *?* |

**Stopnje:** vsi sovražniki v valu so iste stopnje: 1. stopnja valovi 1–10, 2. stopnja valovi 11–20, 3. stopnja val 21 in naprej. Višja stopnja je hitrejša, ima več HP in močneje udari. **Sestava vala:** število sovražnikov ostane 2, 3, 4, …; od vala 2 je približno tretjina runnerjev, od vala 5 približno šestina tankov (vsaj eden), ostalo so walkerji.


Za **Dungeon Escape**: namesto valov opiši sobe, ključe, izhod.

## 7. Napredek in težavnost

- Score: *točke glede na vrsto in stopnjo sovražnika (walker 50 / 100 / 150, runner 30 / 60 / 90, tank 120 / 240 / 360)*
- Valovi / sobe: *trenutno endless; nov val, ko je arena prazna*
- Kako se otežuje: *več sovražnikov (2, 3, 4, …), od vala 2 runnerji, od vala 5 tanki; vsakih 10 valov nova stopnja sovražnikov (hitrejši, več HP, močnejši udarec). Igralec raste z nadgradnjami po vsakem valu. Običajen izid: val 23–27*
- Win condition (če obstaja) / lose condition: *zmage ni (endless); poraz = HP 0*

## 8. Stanja igre

- `MENU` → `PLAYING` → `CHOICE` (po vsakem valu) → `PLAYING` → … → `GAME_OVER` → `MENU` / nova igra; `PAUSE` (P); začasno `SETTINGS` (ESC, preklop orožij za testiranje)
- Kaj vidi igralec v vsakem stanju: *v MENU vidi naslov, kontrole in "Enter ali klik = igraj"; v CHOICE (zamrznjen svet) vidi "Val N premagan" in 2–3 kartice za izbiro; v PLAYING stanju vidi stanje igre + sebe + sovražnike, izstrelke etc. valove, score, svoj HP, enemy HP, v PAUSE vidi freeze frame + "PAUSE" text, v GAME_OVER vidi napis Game Over ter svoj score*

## 9. UI / HUD

- Med igro (HP, score, val …): *v PLAYING stanju vidi stanje igre + sebe + sovražnike, izstrelke, valove, score, svoj HP, enemy HP etc.*
- Meni / game over: *Obadva obstajata in delujeta kot napisano zgoraj*
- Dostopnost (kontrast, velikost besedila): *sans serif*

## 10. Asseti

| Asset | Opis | Vir / licenca | Status |
|-------|------|---------------|--------|
| sprite sovražnik (walker, runner, tank × 3 stopnje) | pixel art, pogled od zgoraj, barve stopenj kot v §6; vsak ima varianto "gleda gor" (`*_up.png`, od zadaj), ki se uporabi, ko se sovražnik premika navzgor | lastno delo, generirano s `assets/source/make_assets.py` (AI pomoč); `assets/enemies/` | narejeno |
| ploščica zidu | betonski bloki | enako; `assets/wall.png` | narejeno |
| ozadje | mesto ponoči: cesta, pločnik, svetilke | enako; `assets/background.png` | narejeno |
| sprite igralec | preživeli v zeleni jakni, ob zadetku utripa rdeče | enako; `assets/player.png` | narejeno |
| SFX (strel, zamah noža, granata, eksplozija, zadetek, smrt, poškodba, konec vala, izbira, …) | 14 kratkih .wav | lastno (skripta `make_sounds.py`) | narejeno |
| Glasba (16 s zanka, tiha) | `music.wav` | lastno (skripta) | narejeno |
| … | | | |

## 11. Tehnični okvir

- Datoteke: `index.html`, `style.css`, `assets/` (slike + `assets/README.md` z viri), `js/` (`assets.js` naloži slike; če manjkajo, igra nariše kvadrate)
- Brez Phaser / Three.js (dogovor predmeta)
- Znane omejitve: *brez pathfindinga (sovražnik se ob zidu ustavi); po 20. valu so vsa orožja pobrana, naprej so samo nadgradnje; ni lestvice rezultatov; testne tipke N/G/T so še v kodi; igralno polje je fiksnih 1280×620 (kamere ni), dve delilni steni (vsaka v dveh kosih z vrzeljo na sredini) delita polje na tri dele*

## 12. Lastna igra (projektna faza)

Po tednu 8: lastna igra, ne dodatni tedni polisha skupne baze kot glavni cilj. Glej `projekt/BRIEF.md`.

- Izhodišče: baza tedna 8 (pot A): isti loop, input, trki, sovražniki in stanja, nova jedrna mehanika = roguelite izbira orožij/nadgradenj po vsakem valu
- Ideja / pitch: *glej §2: endless arena, po vsakem valu izbereš 1 od 3 kartic, na 5. valu novo orožje; 5 orožij z različnim načinom delovanja*
- Zakaj je doable v preostanku semestra: *vse je podatkovno vodeno (WEAPONS, UPGRADES, KINDS v config.js), zato je novo orožje / nadgradnja en vnos + največ ena funkcija; asseti so generirani s skriptom*
- Merilo “končano” (vertical slice + demo): *MENU → igra → CHOICE po vsakem valu → GAME_OVER → nazaj; 5 orožij, 3 stopnje sovražnikov, sprite-i in zvok; igralno do vala 20+*
- Asseti (sprite/zvok, vir, licenca): *vsi lastni, generirani s skriptama v `assets/source/` (Pillow, numpy), glej §10 in `assets/README.md`*

## 13. Tveganja in plan B

- Kaj lahko odpade, če zmanjka časa: *lestvica rezultatov, sovražnik, ki ignorira zidove, ranged sovražnik*
- Minimalni igrivi rez (MVP): *narejen (teden 8): premik, strel, HP, valovi, seek in dva tipa sovražnikov*

## 14. Dnevnik sprememb GDD

| Datum | Spremeba |
|-------|----------|
| 14.10.2026 | Prva verzija |
| 21.10.2026 | Game + js mapa |
| 28.10.2026 | Časovne mehanike |
| 4.11.2026 | Ovire, entiteta sovražnik |
| 11.11.2026 | Bullets, streljanje |
| 18.11.2026 | HP, škoda, game over |
| 18.11.2026 | Score, valovi, HUD |
| 25.11.2026 | Runnerji, premik proti igralcu |
| 25.11.2026 | Stabilizacija, README skupne baze, GDD uskladen z igro |
| 2.12.2026 | Projekt (Roguelite Arena): krit (5 % / 150 %) z drugo barvo številke, polje 1280×620 z novimi zidovi, F = celoten zaslon |
| 2.12.2026 | Sistem orožij (pištola, šibrovka, orbite), SETTINGS stanje (ESC) za vklop/izklop orožij |
| 2.12.2026 | Krit številka rdeča, polje nižje (620), delilne stene razdeljene na dva kosa z vrzeljo, da se sredina ne da "campati" |
| 16.12.2026 | MENU (naslovni zaslon), stanje CHOICE: po vsakem valu izbira nadgradnje, vsak 5. val novo orožje; začetno samo pištola; nadgradnje igralca in orožij |
| 16.12.2026 | Tri stopnje sovražnikov (valovi 1–10 / 11–20 / 21+) z močnejšimi številkami in drugimi barvami, nova vrsta tank, škoda ob stiku na sovražniku; kartice po valu se 0,6 s ne odzivajo (popravek nehotne izbire) |
| 22.12.2026 | Pixel-art asseti: sprite sovražnikov (9), zid, ozadje "mesto ponoči"; nalaganje slik z rezervo na kvadrate |
| 22.12.2026 | Zvok (WebAudio): 11 učinkov + glasbena zanka, generirano s skripto; tipka Z = vklop/izklop (shranjeno); zvok se odklene ob prvi tipki/kliku |
| 22.12.2026 | Dve novi orožji: Nož (zamah po izseku, zadene vse pred teboj) in Granata (vržena na miško, eksplozija z area škodo); 4 nove nadgradnje; sprite igralca; pištola in šibrovka 20 % tišji |
| 22.12.2026 | Nož počasnejši (cooldown 0,8 s, 20 škode), blažji učinek zamaha in 20 % tišji zvok; sovražniki imajo sprite "gleda gor", ko se premikajo navzgor |
| 22.12.2026 | Sinhronizacija GDD z igro: pitch, 5 orožij, napredek, znane omejitve, §12 (lastna igra) izpolnjen; README dopolnjen (kontrole, kaj je moje / kaj AI, znane napake) |
---

*Oddaja: ta GDD + povezava do repozitorija. Posodobi pred demom lastne igre (`projekt/`).*
