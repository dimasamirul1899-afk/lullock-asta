// The room's sound, made, not played back: three low sine tones humming together under
// a low-pass filter, and one soft chime when a light settles. Everything is generated in
// the browser, so the game ships no audio files and asks the network for nothing. The hum
// starts only after the first touch or keypress, as browsers require, and it quiets as
// the room dims: the last breaths happen in near silence.

import { HUM } from './config.js';

export function createSound() {
  let context = null;
  let master = null;
  let muted = false;
  let dim = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : HUM.master;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 800;
      filter.connect(master);
      master.connect(context.destination);
      HUM.frequencies.forEach((frequency, index) => {
        const tone = context.createOscillator();
        tone.type = 'sine';
        tone.frequency.value = frequency;
        const gain = context.createGain();
        gain.gain.value = HUM.gains[index];
        tone.connect(gain);
        gain.connect(filter);
        tone.start();
      });
      // One slow swell, about fourteen seconds, so the hum breathes with the room.
      const swell = context.createOscillator();
      swell.type = 'sine';
      swell.frequency.value = 0.07;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.15;
      swell.connect(swellGain);
      swellGain.connect(master.gain);
      swell.start();
      return true;
    } catch {
      return false;
    }
  }

  return {
    /** Call on the first gesture: browsers only let sound start after one. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    /** The room's dimming, 0 to 1: the hum follows it down. */
    setDim(value) {
      dim = value;
      if (master && context) {
        master.gain.setTargetAtTime(
          muted ? 0 : HUM.master * (1 - HUM.dimQuiet * dim),
          context.currentTime,
          0.5,
        );
      }
    },
    /** One soft chime, a fifth falling to a fourth, for a light that found its hollow. */
    chime() {
      if (!ensure() || !context) return;
      const now = context.currentTime;
      const tone = context.createOscillator();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(523.25, now);
      tone.frequency.exponentialRampToValueAtTime(392.0, now + 1.1);
      const gain = context.createGain();
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(HUM.chimeGain * (1 - 0.5 * dim), now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
      tone.connect(gain);
      gain.connect(master);
      tone.start(now);
      tone.stop(now + 1.5);
    },
    toggleMute() {
      muted = !muted;
      if (master && context) {
        master.gain.setTargetAtTime(muted ? 0 : HUM.master * (1 - HUM.dimQuiet * dim), context.currentTime, 0.1);
      }
      return muted;
    },
  };
}
