// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The whole game is slow on purpose: nothing here moves fast, flashes, or startles.

export const FIELD = { width: 1280, height: 720, centreX: 640, centreY: 360 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The ring the player turns: its radius, and how fast keys turn it (radians a second). */
export const RING = {
  radius: 190,
  slotRadius: 26,
  keyTurn: 0.5,
  /** A mote settles when its home slot is within this angle of its lane. */
  settleTolerance: 0.38,
  /** The ring's idle drift, so the title screen is alive without input. */
  idleDrift: 0.02,
};

/** Eight hollows on the ring, one per mote. Each hue appears once; the mote of the same
 * hue belongs in that hollow. Lanes are offset from homes by different amounts, so no
 * single turn of the ring lines every mote up at once. */
export const SLOTS = [
  { hue: '#c9b8f0', laneOffset: 0.9 },
  { hue: '#f2c9a0', laneOffset: -1.2 },
  { hue: '#b8e0c8', laneOffset: 0.5 },
  { hue: '#a8c8f0', laneOffset: -0.7 },
  { hue: '#f0b8c8', laneOffset: 1.4 },
  { hue: '#f0dc9f', laneOffset: -0.4 },
  { hue: '#b8d8f0', laneOffset: 1.1 },
  { hue: '#d8c8e8', laneOffset: -1.5 },
];

/** The drifting lights. They approach slowly, and a missed meeting only sends a mote
 * back out to drift again: there is no fail state, only another quiet approach. */
export const MOTE = {
  radius: 14,
  driftSpeed: 20,
  /** Where motes start: staggered, so they arrive one at a time, minutes apart in feel. */
  startRadius: 480,
  startStagger: 40,
  /** How far out a mote returns to after a missed meeting. */
  deflectRadius: 380,
  deflectJitter: 60,
  /** How far its lane shifts after each miss, so it never repeats the same approach. */
  laneShift: 0.6,
  /** Seconds a mote takes to sink into its hollow once it meets it. */
  settleSeconds: 0.8,
};

/** The closing breathing cue: four slow breaths, then the session ends. */
export const BREATH = {
  count: 4,
  inSeconds: 4,
  holdSeconds: 1.2,
  outSeconds: 5,
  /** Seconds of stillness between the last settled mote and the first breath. */
  pauseBefore: 1.2,
  circleMin: 70,
  circleMax: 150,
};

/** The sky at the start of a session (dusk) and at its end (night). Every colour in the
 * scene interpolates between these two as motes settle. */
export const SKY = {
  duskTop: [35, 42, 74],
  duskBottom: [18, 22, 44],
  nightTop: [13, 17, 38],
  nightBottom: [7, 9, 18],
};

/** The soft hum: three low sine tones through a low-pass filter, never loud. */
export const HUM = {
  frequencies: [174.61, 220.0, 261.63],
  gains: [0.05, 0.035, 0.025],
  master: 0.9,
  /** How much quieter the hum gets by the time the room is fully dimmed. */
  dimQuiet: 0.65,
  chimeGain: 0.06,
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the session's settled lights are kept between visits (this browser only). */
export const KEEP_KEY = 'lullock.settled';
