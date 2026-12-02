from array import array
from math import exp, pi, sin
from pathlib import Path
import wave

ROOT = Path(__file__).resolve().parents[1]
SAMPLE_RATE = 48_000
DURATION = 30.0
TOTAL = int(SAMPLE_RATE * DURATION)

# A restrained original four-chord bed. No samples or borrowed melodies.
CHORDS = [
    (146.83, 220.00, 261.63, 329.63),  # Dm add9
    (116.54, 174.61, 220.00, 293.66),  # Bbmaj7
    (130.81, 174.61, 220.00, 392.00),  # Fmaj9 colors
    (130.81, 196.00, 261.63, 293.66),  # Csus2
]
BASS = (73.42, 58.27, 43.65, 65.41)
PLUCK = (587.33, 440.00, 523.25, 392.00, 659.25, 493.88)
CUES = (0.00, 3.50, 7.50, 13.50, 19.50, 24.50, 27.40)


def write_stereo(path: Path, samples_left, samples_right):
    interleaved = array("h")
    for left, right in zip(samples_left, samples_right):
        interleaved.append(max(-32767, min(32767, int(left * 32767))))
        interleaved.append(max(-32767, min(32767, int(right * 32767))))
    with wave.open(str(path), "wb") as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(SAMPLE_RATE)
        output.writeframes(interleaved.tobytes())


def make_music():
    left = array("f", [0.0]) * TOTAL
    right = array("f", [0.0]) * TOTAL
    chord_seconds = 7.5
    beat_seconds = 0.5

    for index in range(TOTAL):
        t = index / SAMPLE_RATE
        chord_index = min(3, int(t / chord_seconds))
        envelope = min(1.0, t / 1.5, max(0.0, (DURATION - t) / 2.1))
        pulse = 0.88 + 0.12 * sin(2 * pi * 0.16 * t)
        chord = CHORDS[chord_index]
        pad_l = 0.0
        pad_r = 0.0
        for voice, frequency in enumerate(chord):
            amp = (0.018 if voice < 2 else 0.013) / (1 + voice * 0.13)
            pad_l += amp * sin(2 * pi * frequency * t)
            pad_r += amp * sin(2 * pi * (frequency * 1.0014) * t + 0.06 * voice)
        pad_l *= envelope * pulse
        pad_r *= envelope * pulse

        beat_position = t % beat_seconds
        beat_envelope = exp(-beat_position * 7.0)
        bass_frequency = BASS[chord_index]
        bass_l = 0.032 * beat_envelope * sin(2 * pi * bass_frequency * beat_position)
        bass_r = 0.030 * beat_envelope * sin(2 * pi * bass_frequency * 1.003 * beat_position)

        pluck_index = int(t / 1.0)
        pluck_age = t - pluck_index
        note = PLUCK[pluck_index % len(PLUCK)]
        pluck_env = exp(-pluck_age * 8.5) if pluck_age < 0.48 else 0.0
        pluck_l = 0.018 * pluck_env * sin(2 * pi * note * pluck_age)
        pluck_r = 0.016 * pluck_env * sin(2 * pi * note * 1.004 * pluck_age + 0.1)

        left[index] = pad_l + bass_l + pluck_l
        right[index] = pad_r + bass_r + pluck_r

    write_stereo(ROOT / "music" / "quiet-lift.wav", left, right)


def make_sfx():
    left = array("f", [0.0]) * TOTAL
    right = array("f", [0.0]) * TOTAL

    for event_index, start in enumerate(CUES):
        start_frame = int(start * SAMPLE_RATE)
        length = int(0.34 * SAMPLE_RATE)
        for offset in range(length):
            frame = start_frame + offset
            if frame >= TOTAL:
                break
            age = offset / SAMPLE_RATE
            low = 0.075 * exp(-age * 28.0) * sin(2 * pi * (114 - 35 * age) * age)
            click = 0.055 * exp(-age * 58.0) * sin(2 * pi * (980 - 420 * age) * age)
            air = 0.017 * exp(-age * 15.0) * (
                sin(2 * pi * 2210 * age) + 0.45 * sin(2 * pi * 3170 * age)
            )
            accent = (low + click + air) * (1.0 if event_index in (0, 6) else 0.74)
            left[frame] += accent
            right[frame] += accent * 0.86
            if event_index == 5 and 0.07 < age < 0.24:
                tap_age = age - 0.07
                tap = 0.032 * exp(-tap_age * 50) * sin(2 * pi * 1270 * tap_age)
                left[frame] += tap
                right[frame] -= tap * 0.7

    write_stereo(ROOT / "sfx" / "ui-cues.wav", left, right)


if __name__ == "__main__":
    make_music()
    make_sfx()
    print("Generated 30-second original stereo bed and UI cues at 48 kHz.")
