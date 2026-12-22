# Asseti — viri in licence

Vsi asseti so **izvirni** in so nastali v tem projektu. Zunanjih slik, zvokov in pisav ni.

| Datoteka | Opis | Velikost | Vir / licenca |
|----------|------|----------|---------------|
| `enemies/walker_1..3.png` | sprite walkerja, stopnje 1–3 (`*_up.png` = isti lik od zadaj, ko se premika navzgor) | 32×32 | generirano s `source/make_assets.py` (lastno delo, izdelano z AI pomočjo) |
| `enemies/runner_1..3.png` | sprite runnerja, stopnje 1–3 | 24×24 | enako |
| `enemies/tank_1..3.png` | sprite tanka, stopnje 1–3 | 48×48 | enako |
| `player.png` | sprite igralca (preživeli v zeleni jakni) | 32×32 | enako |
| `wall.png` | betonska ploščica zidu (ponavlja se) | 32×32 | enako |
| `background.png` | ozadje: mesto ponoči (cesta, pločnik, svetilke) | 1280×620 | enako |
| `sounds/*.wav` (14) | strel pištole/šibrovke, zamah noža, met granate, eksplozija, zadetek, krit, smrt, orbita, poškodba, konec vala, izbira, game over, start | 44,1 kHz mono | generirano s `source/make_sounds.py` (lastno delo, izdelano z AI pomočjo) |
| `sounds/music.wav` | 16 s glasbena zanka, tiha | 22,05 kHz mono | enako |

**Licenca:** brez tujih avtorskih pravic; uporabljeno samo v tej igri (P16 Razvoj iger).

## Kako so nastali

`source/make_assets.py` nariše vse slike s knjižnico Pillow: sprite na majhni mreži (npr. 16×16),
doda 1 px obrobo in poveča 2× brez glajenja (pixel art). Naključje je fiksno (seed), zato skripta
vedno da iste slike. Barve sovražnikov so barve stopenj iz `KINDS` v `js/config.js`.

Ponovna izdelava (iz mape `game/`):

```
py -m pip install pillow
py assets/source/make_assets.py
```

Zvoki (sinteza z numpy: sinusi, šum, ovojnice):

```
py -m pip install numpy
py assets/source/make_sounds.py
```

## Kje se uporabijo

`js/sound.js` zvoke naloži (WebAudio) ob prvi tipki/kliku; jakosti so v `SOUNDS` in `MUSIC` v `js/config.js`, tipka Z utiša. `js/assets.js` slike naloži ob zagonu, `js/render.js` jih nariše. Če slika manjka ali se ne
naloži, igra nariše barvne kvadrate kot prej (igra se vedno zažene).

## Avtorstvo in AI

Skripto je po navodilih avtorja napisal Claude (AI); avtor je določil temo (mesto ponoči),
barve sovražnikov in obseg. Pri zagovoru: sprite so narisani z `ImageDraw` (elipse, pravokotniki,
posamezni piksli), tako da je vsak del slike razložljiv iz skripte.
