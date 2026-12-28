"""Makes the music bed from scratch, so there is nothing to license. usage: music.py <seconds> <second the circles appear> <out.wav>"""
import sys
import wave

import numpy as np

length, hit, out = float(sys.argv[1]), float(sys.argv[2]), sys.argv[3]
SR, BEAT = 44100, 60 / 84
rng = np.random.default_rng(7)
dry, wet = np.zeros((2, int(SR * (length + 6)))), np.zeros((2, int(SR * (length + 6))))
hz = lambda n: 440 * 2 ** ((n - 69) / 12)


def put(bus, t, sound, pan=0.0, gain=1.0):
    i = int(t * SR)
    if i >= bus.shape[1]:
        return
    s = sound[:bus.shape[1] - i] * gain
    bus[0, i:i + len(s)] += s * np.cos((pan + 1) * np.pi / 4)
    bus[1, i:i + len(s)] += s * np.sin((pan + 1) * np.pi / 4)


def piano(note, secs=3.2):
    t = np.arange(int(SR * secs)) / SR
    f = hz(note)
    tone = sum(a * np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (1.1 + 0.9 * k)) for k, a in ((1, 1), (2, .42), (3, .2), (4, .1), (5, .04)))
    return tone * np.minimum(t / .006, 1)


def pad(note, secs):
    t = np.arange(int(SR * secs)) / SR
    tone = sum(np.sin(2 * np.pi * hz(note) * d * t + p) for d, p in ((.997, 0), (1, 1), (1.003, 2))) / 3
    return tone * np.minimum(t / 1.4, 1) * np.minimum((secs - t) / 1.4, 1)


def bass(note, secs):
    t = np.arange(int(SR * secs)) / SR
    return (np.sin(2 * np.pi * hz(note) * t) + .25 * np.sin(4 * np.pi * hz(note) * t)) * np.exp(-t * 1.6) * np.minimum(t / .01, 1)


def thump():
    t = np.arange(int(SR * .28)) / SR
    return np.sin(2 * np.pi * (46 * t + 34 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 15)


# Before the reveal, one note over a low drone, so the question hangs.
t = 0.0
while t < hit - .3:
    put(wet, t, piano(69), .2, .16)
    t += BEAT * 2
put(wet, 0, pad(45, hit + 1), 0, .14)

chords = [(50, 57, 62, 66, 69), (47, 54, 62, 66, 69), (43, 55, 59, 62, 66), (45, 57, 59, 64, 69)]
bar, n = BEAT * 4, 0
t = hit
while t < length - 5:
    c = chords[n % 4]
    for note in c[1:]:
        put(wet, t, pad(note, bar + 1.4), rng.uniform(-.5, .5), .035)
    put(dry, t, bass(c[0] - 12, bar), 0, .22)
    for i, k in enumerate((1, 3, 2, 4, 3, 2, 4, 3)):
        if n % 8 >= 4 or i % 2 == 0:
            put(wet, t + i * BEAT / 2 + rng.normal(0, .004), piano(c[k] + (12 if n % 8 >= 4 and k == 4 else 0)), (k - 2.5) / 5, rng.uniform(.085, .12))
    if n >= 4:
        for b in (0, 2):
            put(dry, t + b * BEAT, thump(), 0, .28)
    t, n = t + bar, n + 1
for note in (38, 50, 57, 62, 66):
    put(wet, t, piano(note, 5), 0, .15)

room = rng.normal(size=(2, int(SR * 2.4))) * np.exp(-np.arange(int(SR * 2.4)) / SR * 2.6)
room /= np.sqrt((room ** 2).sum(axis=1, keepdims=True))
size = wet.shape[1] + room.shape[1]
tail = np.fft.irfft(np.fft.rfft(wet, size) * np.fft.rfft(room, size), size)[:, :wet.shape[1]]
mix = (dry + wet * .8 + tail * .3)[:, :int(SR * length)]
fade = int(SR * 2.5)
mix[:, -fade:] *= np.linspace(1, 0, fade) ** 1.5
mix = np.tanh(mix / np.abs(mix).max() * 1.1) * .8
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix.T * 32767).astype('<i2').tobytes())
