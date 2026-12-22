"""
make_sounds.py — sintetizira zvoke igre (brez zunanjih virov, brez posnetkov).

Zagon (iz mape game/):   py assets/source/make_sounds.py
Potrebuje:               py -m pip install numpy

Vsak zvok je izračunan iz osnovnih oblik: sinusi z drsečo frekvenco (frequency
sweep), šum, ki ga filtriramo, in eksponentno pojemanje (envelope). Glasba je
zaporedje vzorcev z celim številom nihajev v 16 s, zato se zanka ne sliši.
Naključje je fiksno (seed): skripta vedno da iste datoteke.
Izhod: assets/sounds/*.wav (mono, 16 bit).
"""

import os
import wave
import numpy as np

OUT = os.path.join(os.path.dirname(__file__), "..", "sounds")
SR = 44100          # vzorčna frekvenca učinkov
SR_MUSIC = 22050    # glasba je temnejša, polovična frekvenca je dovolj
rng = np.random.default_rng(7)


def t_axis(d, sr=SR):
    return np.arange(int(sr * d)) / sr


def decay(t, tau, attack=0.002):
    """Hiter vzpon (brez klika) in eksponentno pojemanje."""
    return np.minimum(1.0, t / attack) * np.exp(-t / tau)


def sweep(t, f0, f1, tau=None):
    """Sinus z drsečo frekvenco od f0 do f1 (eksponentno ali linearno)."""
    f = f1 + (f0 - f1) * np.exp(-t / tau) if tau else np.linspace(f0, f1, len(t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def noise(n):
    return rng.standard_normal(n)


def lowpass(x, cutoff, sr=SR):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / sr)
    return np.fft.irfft(X / (1 + (f / cutoff) ** 4), n=len(x))


def highpass(x, cutoff, sr=SR):
    return x - lowpass(x, cutoff, sr)


def tone(t, f, harmonics=(1.0,)):
    return sum(a * np.sin(2 * np.pi * f * (i + 1) * t) for i, a in enumerate(harmonics))


def norm(x, peak=0.9):
    return x / (np.max(np.abs(x)) + 1e-9) * peak


def save(name, x, sr=SR, fade=0.01):
    os.makedirs(OUT, exist_ok=True)
    if fade:                                   # kratek fade-out: brez klika na koncu učinka
        k = int(fade * sr)
        x = x.copy()
        x[-k:] *= np.linspace(1, 0, k)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())
    print(f"{name}.wav  {len(x) / sr:.2f} s")


# --- Učinki -------------------------------------------------------------------

def shot_pistol():
    t = t_axis(0.18)
    crack = lowpass(noise(len(t)), 7000) * decay(t, 0.025)
    thump = sweep(t, 220, 60, 0.03) * decay(t, 0.05)
    return norm(0.7 * crack + 0.9 * thump)


def shot_shotgun():
    t = t_axis(0.5)
    blast = lowpass(noise(len(t)), 4000) * decay(t, 0.11)
    boom = sweep(t, 140, 35, 0.06) * decay(t, 0.16)
    tail = lowpass(noise(len(t)), 900) * decay(t, 0.25) * 0.35
    return norm(0.9 * blast + 1.0 * boom + tail)


def knife_slash():
    t = t_axis(0.22)
    env = np.sin(np.pi * np.clip(t / 0.22, 0, 1)) ** 2            # zamah: vzpon in padec
    air = highpass(lowpass(noise(len(t)), 7000), 1800) * env
    ring = tone(t, 2300, (1.0, 0.4)) * decay(t, 0.04, 0.01) * 0.15   # kovinski zven
    return norm(air + ring, 0.8)


def grenade_throw():
    t = t_axis(0.28)
    whoosh = lowpass(noise(len(t)), 1200) * np.sin(np.pi * np.clip(t / 0.28, 0, 1)) * 0.8
    thud = sweep(t, 260, 110, 0.04) * decay(t, 0.05)
    return norm(whoosh + 0.9 * thud, 0.8)


def explosion():
    t = t_axis(1.1)
    boom = sweep(t, 95, 24, 0.12) * decay(t, 0.3)
    blast = lowpass(noise(len(t)), 3000) * decay(t, 0.16)
    rumble = lowpass(noise(len(t)), 260) * decay(t, 0.45) * 0.9
    return norm(1.0 * boom + 0.8 * blast + rumble, 0.9)


def hit_enemy():
    t = t_axis(0.11)
    thud = sweep(t, 230, 90, 0.025) * decay(t, 0.035)
    slap = lowpass(noise(len(t)), 3000) * decay(t, 0.02)
    return norm(0.9 * thud + 0.5 * slap)


def hit_crit():
    t = t_axis(0.3)
    ping = (tone(t, 1250) + 0.6 * tone(t, 1870) + 0.3 * tone(t, 2790)) * decay(t, 0.09)
    thud = sweep(t, 260, 90, 0.025) * decay(t, 0.04)
    return norm(0.8 * ping + 0.7 * thud)


def enemy_die():
    t = t_axis(0.4)
    body = sweep(t, 330, 45, 0.12) * decay(t, 0.16) * (1 + 0.3 * np.sin(2 * np.pi * 28 * t))
    splat = lowpass(noise(len(t)), 1800) * decay(t, 0.1)
    return norm(0.8 * body + 0.6 * splat)


def orb_hit():
    t = t_axis(0.1)
    f = 900 - 300 * t / 0.1 + 60 * np.sin(2 * np.pi * 60 * t)
    zap = np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(t, 0.03)
    fizz = highpass(noise(len(t)), 4000) * decay(t, 0.02)
    return norm(0.8 * zap + 0.3 * fizz)


def player_hurt():
    t = t_axis(0.4)
    thump = sweep(t, 120, 42, 0.1) * decay(t, 0.13)
    grit = lowpass(noise(len(t)), 900) * decay(t, 0.12)
    buzz = (np.sign(np.sin(2 * np.pi * 95 * t)) * 0.3) * decay(t, 0.08)  # nizek kvadrat
    return norm(1.0 * thump + 0.6 * grit + buzz)


def wave_clear():
    t = t_axis(0.9)
    out = np.zeros(len(t))
    for i, f in enumerate((392.0, 493.9, 587.3, 784.0)):   # G, H, D, G: vzpenjajoči akord
        start = int(i * 0.13 * SR)
        tt = t[: len(t) - start]
        out[start:] += tone(tt, f, (1.0, 0.3, 0.1)) * decay(tt, 0.3, 0.01) * 0.6
    return norm(out, 0.8)


def choice_pick():
    t = t_axis(0.3)
    out = np.zeros(len(t))
    for i, f in enumerate((660.0, 990.0)):
        start = int(i * 0.09 * SR)
        tt = t[: len(t) - start]
        out[start:] += tone(tt, f, (1.0, 0.4, 0.15)) * decay(tt, 0.1, 0.004)
    return norm(out, 0.8)


def game_over():
    t = t_axis(1.8)
    out = np.zeros(len(t))
    for f0, f1, a in ((220.0, 110.0, 1.0), (261.6, 123.5, 0.7), (329.6, 146.8, 0.5)):  # padajoč mol
        out += a * sweep(t, f0, f1, 0.9) * decay(t, 0.9, 0.02)
    out *= 1 + 0.25 * np.sin(2 * np.pi * 5 * t)
    rumble = lowpass(noise(len(t)), 200) * decay(t, 0.7) * 1.5
    return norm(out + rumble, 0.85)


def start():
    t = t_axis(0.45)
    whoosh = lowpass(noise(len(t)), 2500) * np.sin(np.pi * np.clip(t / 0.3, 0, 1)) * 0.4
    rise = sweep(t, 160, 520) * decay(t, 0.25, 0.02)
    hit = tone(t, 330, (1, 0.4)) * decay(np.clip(t - 0.28, 0, None), 0.08) * (t > 0.28)
    return norm(whoosh + 0.8 * rise + 0.7 * hit, 0.85)


# --- Glasba: temna ambientna zanka (16 s, brez šiva) --------------------------

def music():
    L = 16.0                                  # sekund; vse frekvence imajo celo št. nihajev v 16 s
    t = t_axis(L, SR_MUSIC)
    n = len(t)

    def lfo(periods, phase=0.0):              # počasno nihanje amplitude, perioda deli 16 s
        return 0.5 + 0.5 * np.sin(2 * np.pi * periods * t / L + phase)

    drone = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 110 * t)) * (0.7 + 0.3 * lfo(2))

    pad = np.zeros(n)
    for k, f in enumerate((110.0, 130.75, 164.75)):          # A, C, E (po 1/16 Hz natančni)
        for det in (0.0, 0.125):                              # rahlo razglašena para
            pad += tone(t, f + det, (1.0, 0.4, 0.2)) * lfo(2 + k, k * 2.1) * 0.22

    beat_len = int(2.0 * SR_MUSIC)                            # srčni utrip na 2 s (deli 16 s)
    tb = np.arange(beat_len) / SR_MUSIC
    beat = np.zeros(beat_len)
    for off, amp in ((0.0, 1.0), (0.38, 0.7)):
        m = tb >= off
        tt = tb[m] - off
        beat[m] += amp * np.sin(2 * np.pi * np.cumsum(55 + 40 * np.exp(-tt / 0.05)) / SR_MUSIC) * decay(tt, 0.11)
    pulse = np.tile(beat, int(L / 2.0))

    spec = np.fft.rfft(rng.standard_normal(n))                # šum je periodičen (FFT), zato brez šiva
    f = np.fft.rfftfreq(n, 1 / SR_MUSIC)
    spec *= 1 / (1 + (f / 500) ** 2) * (f > 40)
    wind = np.fft.irfft(spec, n=n)
    wind = wind / np.max(np.abs(wind)) * (0.35 + 0.65 * lfo(1, 1.0))

    bells = np.zeros(n)
    notes = (440.0, 523.25, 659.25, 784.0, 587.33)            # molova pentatonika
    for i, when in enumerate((1.0, 4.5, 7.25, 10.0, 13.5, 14.75)):
        f0 = notes[rng.integers(len(notes))]
        tt = np.arange(int(4.0 * SR_MUSIC)) / SR_MUSIC
        bell = (np.sin(2 * np.pi * f0 * tt) + 0.35 * np.sin(2 * np.pi * f0 * 2.76 * tt)) * decay(tt, 0.9, 0.003)
        idx = (int(when * SR_MUSIC) + np.arange(len(tt))) % n  # rep čez rob se zavije na začetek
        np.add.at(bells, idx, bell * 0.12)

    mix = 0.9 * drone + pad + 0.8 * pulse + 0.18 * wind + bells
    return norm(mix, 0.8)


def main():
    for name, fn in (
        ("shot_pistol", shot_pistol), ("shot_shotgun", shot_shotgun),
        ("knife_slash", knife_slash), ("grenade_throw", grenade_throw), ("explosion", explosion),
        ("hit_enemy", hit_enemy), ("hit_crit", hit_crit), ("enemy_die", enemy_die),
        ("orb_hit", orb_hit), ("player_hurt", player_hurt), ("wave_clear", wave_clear),
        ("choice_pick", choice_pick), ("game_over", game_over), ("start", start),
    ):
        save(name, fn())
    save("music", music(), SR_MUSIC, fade=0)    # zanka: brez fada


if __name__ == "__main__":
    main()
