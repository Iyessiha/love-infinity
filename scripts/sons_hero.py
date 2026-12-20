#!/usr/bin/env python3
"""Génère la boucle d'ambiance du héros (public/sons/vagues.wav) : 16 kHz, mono, 16 bits.

La vidéo de plage de la landing sert de fond au hero. Si le clip n'embarque pas de piste son —
c'est le cas de la plupart des plans de banque vidéo —, le bouton « Activer le son » lit cette
boucle à la place : roulement grave de la houle, déferlante filtrée, écume aiguë.

Tout est synthétisé ici, rien n'est téléchargé : le fichier est à nous, aucune licence à suivre,
et il ne part pas d'un CDN étranger à la requête du visiteur.

La boucle est sans couture : les modulations ont une période égale à la durée de la boucle, et les
1,2 dernières secondes sont croisées avec les 1,2 premières. Sans dépendance (wave + math).

Lancer : python3 scripts/sons_hero.py
"""
import math
import random
import struct
import wave
from pathlib import Path

SR = 16000
DUREE = 9.0            # secondes de la boucle
FONDU = 1.2            # secondes croisées au point de reprise
HAUTEUR = 0.72         # crête visée, sur 1,0 : l'ambiance doit rester en fond

N = int(SR * DUREE)
M = int(SR * FONDU)


def boucle(nom: str, echantillons: list[float]) -> None:
    """Écrit une boucle sans fondu de début ni de fin (le croisement a déjà été fait)."""
    maximum = max(1e-9, max(abs(x) for x in echantillons))
    k = HAUTEUR / maximum
    sortie = Path(__file__).resolve().parent.parent / 'public' / 'sons' / f'{nom}.wav'
    with wave.open(str(sortie), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        trames = bytearray()
        for x in echantillons:
            v = max(-1.0, min(1.0, x * k))
            trames += struct.pack('<h', int(v * 32767))
        w.writeframes(bytes(trames))
    print(f'{sortie.name}: {len(echantillons) / SR:.2f} s, {sortie.stat().st_size} octets')


def vagues() -> list[float]:
    """Une déferlante = une grave + une lame + de l'écume, le tout piloté par la houle."""
    random.seed(11)
    total = N + M
    bruit = [random.random() * 2 - 1 for _ in range(total)]

    grave = [0.0] * total   # roulement bas
    lame = [0.0] * total    # corps de la vague
    ecume = [0.0] * total   # aigu, l'écume sur le sable
    g1 = g2 = l1 = l2 = e1 = 0.0
    for i in range(total):
        x = bruit[i]

        # Grave : deux passe-bas à ~180 Hz (un bruit blanc intégré deux fois).
        a = 2 * math.pi * 180 / SR
        g1 += min(1.0, a) * (x - g1)
        g2 += min(1.0, a) * (g1 - g2)
        grave[i] = g2 * 3.2

        # Lame : passe-bas à 1 600 Hz, puis le grave retiré = bande 200–1 600 Hz.
        b = 2 * math.pi * 1600 / SR
        l1 += min(1.0, b) * (x - l1)
        c = 2 * math.pi * 320 / SR
        l2 += min(1.0, c) * (l1 - l2)
        lame[i] = (l1 - l2) * 2.6

        # Écume : passe-haut à 2 600 Hz, donc le bruit moins sa version filtrée.
        d = 2 * math.pi * 2600 / SR
        e1 += min(1.0, d) * (x - e1)
        ecume[i] = (x - e1) * 1.15

    t2p = 2 * math.pi / N
    out = [0.0] * total
    for i in range(total):
        t = i / SR
        phase = t2p * i
        houle = 0.5 + 0.5 * math.sin(phase * 3 - 0.6)          # trois déferlantes par boucle
        lente = 0.5 + 0.5 * math.sin(phase * 2 + 1.1)          # respiration plus longue
        recul = 0.5 + 0.5 * math.sin(phase * 3 - 1.9)          # l'eau qui repart, décalée
        env = 0.22 + 0.78 * (houle ** 1.7) * (0.55 + 0.45 * lente)
        crash = houle ** 9                                      # la claque de la vague
        out[i] = (
            0.85 * grave[i] * (0.45 + 0.55 * env)
            + 1.05 * lame[i] * env
            + 0.55 * ecume[i] * (0.10 + 0.55 * recul + 0.90 * crash)
        )

    # Croisement : la fin (identique en enveloppe, le bruit seul change) fond dans le début.
    boucle_seule = out[:N]
    for j in range(M):
        f = j / M
        boucle_seule[j] = out[N + j] * f + boucle_seule[j] * (1 - f)
    return boucle_seule


if __name__ == '__main__':
    (Path(__file__).resolve().parent.parent / 'public' / 'sons').mkdir(parents=True, exist_ok=True)
    boucle('vagues', vagues())
