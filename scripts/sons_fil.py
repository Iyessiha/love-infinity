#!/usr/bin/env python3
"""Génère les petits sons du Fil (public/sons/*.wav) : 16 kHz, mono, 16 bits, quelques Ko chacun.

    fleur   « pop » rond quand on pose une fleur
    react   « tick » bref pour une réaction rapide
    cadeau  « whoosh » + carillon à l'envoi d'un cadeau
    gain    « ding » de pièce quand un cadeau arrive sur le portefeuille

Sans dépendance (module wave + math). Lancer : python3 scripts/sons_fil.py
"""
import math
import random
import struct
import sys
import wave
from pathlib import Path

SR = 16000
random.seed(7)


def wav(nom: str, echantillons: list[float], pic: float = 0.6) -> None:
    maximum = max(1e-9, max(abs(x) for x in echantillons))
    k = pic / maximum
    n = len(echantillons)
    fondu = int(SR * 0.002)
    sortie = Path(__file__).resolve().parent.parent / 'public' / 'sons' / f'{nom}.wav'
    with wave.open(str(sortie), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        trames = bytearray()
        for i, x in enumerate(echantillons):
            v = x * k
            if i < fondu:
                v *= i / fondu
            if i > n - fondu:
                v *= (n - i) / fondu
            trames += struct.pack('<h', int(max(-1, min(1, v)) * 32767))
        w.writeframes(bytes(trames))
    print(f'{sortie.name}: {n / SR:.2f} s, {sortie.stat().st_size} octets')


def env_exp(t: float, tau: float) -> float:
    return math.exp(-t / tau)


def fleur() -> list[float]:
    # Pop : sinus qui descend de 520 à 180 Hz en 100 ms, décroissance rapide, un peu de 2e harmonique.
    duree, n = 0.14, int(SR * 0.14)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        f = 180 + 340 * math.exp(-t / 0.035)
        phase += 2 * math.pi * f / SR
        a = env_exp(t, 0.045) * (1 - math.exp(-t / 0.0015))
        out.append(a * (math.sin(phase) + 0.25 * math.sin(2 * phase)))
    return out


def react() -> list[float]:
    # Tick : 1 100 → 600 Hz en 60 ms, très court, un souffle de bruit au départ.
    duree, n = 0.09, int(SR * 0.09)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / SR
        f = 600 + 500 * math.exp(-t / 0.02)
        phase += 2 * math.pi * f / SR
        a = env_exp(t, 0.022) * (1 - math.exp(-t / 0.001))
        bruit = (random.random() * 2 - 1) * 0.15 * env_exp(t, 0.004)
        out.append(a * math.sin(phase) + bruit)
    return out


def cadeau() -> list[float]:
    # Whoosh : bruit filtré passe-bas dont la coupure monte, enveloppe en cloche ; carillon à 0,3 s.
    duree, n = 0.5, int(SR * 0.5)
    out = []
    y = 0.0
    for i in range(n):
        t = i / SR
        progression = t / 0.3 if t < 0.3 else 1.0
        coupure = 300 + 6500 * progression ** 2
        alpha = min(0.95, 2 * math.pi * coupure / SR)
        y += alpha * ((random.random() * 2 - 1) - y)
        if t < 0.3:
            a = 0.9 * math.sin(math.pi * t / 0.3) ** 1.5
        else:
            a = 0.9 * env_exp(t - 0.3, 0.06)
        v = y * a
        if t >= 0.3:
            u = t - 0.3
            v += 0.55 * env_exp(u, 0.09) * math.sin(2 * math.pi * 1318.5 * u)
            v += 0.35 * env_exp(u, 0.08) * math.sin(2 * math.pi * 1975.5 * u)
        out.append(v)
    return out


def gain() -> list[float]:
    # Ding de pièce : B5 puis F#6 (notes glissées façon pièce), décroissance douce.
    duree, n = 0.45, int(SR * 0.45)
    out = []
    for i in range(n):
        t = i / SR
        v = 0.6 * env_exp(t, 0.12) * math.sin(2 * math.pi * 987.8 * t)
        if t >= 0.07:
            u = t - 0.07
            v += 0.8 * env_exp(u, 0.16) * math.sin(2 * math.pi * 1479.98 * u)
            v += 0.15 * env_exp(u, 0.08) * math.sin(2 * math.pi * 2959.96 * u)
        out.append(v)
    return out


if __name__ == '__main__':
    (Path(__file__).resolve().parent.parent / 'public' / 'sons').mkdir(parents=True, exist_ok=True)
    wav('fleur', fleur())
    wav('react', react())
    wav('cadeau', cadeau())
    wav('gain', gain())
    sys.exit(0)
