// The night itself: the ring, its eight hollows, the drifting lights, and the slow dimming
// that follows each settled mote. One session is one ring of eight lights; when the last
// one settles, the puzzle is done and the breathing cue begins.
//
// A mote drifts in along its lane. When it reaches the ring, its home hollow must be turned
// to meet it; if it is, the mote sinks in and the room darkens a little. If it is not, the
// mote slips back out and drifts in again from a slightly different lane. Nothing is ever
// lost, nothing fails, nothing hurries.

import { BREATH, FIELD, MOTE, RING, SLOTS } from './config.js';
import { createRandom } from './random.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_DONE = 'done';

export const EVENT_SETTLED = 1;

/** The angle of a slot on the ring right now: its home angle plus the ring's turn. */
export function slotAngle(state, index) {
  return state.slots[index].home + state.angle;
}

/** The shortest signed distance between two angles, in (-PI, PI]. */
export function wrapAngle(angle) {
  let wrapped = angle % (Math.PI * 2);
  if (wrapped > Math.PI) wrapped -= Math.PI * 2;
  if (wrapped <= -Math.PI) wrapped += Math.PI * 2;
  return wrapped;
}

function makeMote(index, random) {
  const home = (index / SLOTS.length) * Math.PI * 2;
  return {
    home: index,
    hue: SLOTS[index].hue,
    lane: home + SLOTS[index].laneOffset,
    radius: MOTE.startRadius - index * MOTE.startStagger,
    state: 'drifting',
    settleTime: 0,
    misses: 0,
    jitter: random(),
  };
}

function makeSlots() {
  return SLOTS.map((slot, index) => ({
    home: (index / SLOTS.length) * Math.PI * 2,
    hue: slot.hue,
    settled: false,
  }));
}

export function createWorld(seed) {
  const random = createRandom(seed);
  // Ninety stars, fixed by the seed, that fade in as the room darkens.
  const stars = [];
  for (let index = 0; index < 90; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.66,
      size: 0.6 + random() * 1.2,
      phase: random() * Math.PI * 2,
    });
  }
  return {
    state: freshState(random, stars),
    random,
    stars,
    reset() {
      this.state = freshState(this.random, this.stars);
    },
  };
}

function freshState(random, stars) {
  return {
    angle: 0,
    turnVelocity: 0,
    slots: makeSlots(),
    motes: SLOTS.map((_, index) => makeMote(index, random)),
    settledCount: 0,
    /** 0 at dusk, 1 when the last light is settled: the room's dimming. */
    dim: 0,
    phase: PHASE_TITLE,
    time: 0,
    breathTime: 0,
    breathIndex: 0,
    stars,
  };
}

/**
 * Advance the world one fixed step. `turn` is the ring's turning speed in radians a
 * second from the player (keys, or the screenshot autopilot); a drag sets the angle
 * directly instead. Returns EVENT_SETTLED when a mote sank into its hollow this step.
 */
export function stepWorld(world, dt, turn) {
  const state = world.state;
  let event = 0;
  state.time += dt;

  // The ring turns where the player turns it, and eases to stillness when let go.
  state.turnVelocity += (turn - state.turnVelocity) * Math.min(1, dt * 8);
  state.angle += state.turnVelocity * dt;
  if (state.phase === PHASE_TITLE) state.angle += RING.idleDrift * dt;

  // A light still sinking into its hollow keeps sinking, whatever the phase: the
  // last light's settling is not frozen by the breathing cue beginning.
  for (const mote of state.motes) {
    if (mote.state === 'settling') {
      mote.settleTime += dt;
      if (mote.settleTime >= MOTE.settleSeconds) mote.state = 'settled';
    }
  }

  if (state.phase === PHASE_PLAY) {
    for (const mote of state.motes) {
      if (mote.state === 'settling') continue;
      if (mote.state !== 'drifting') continue;
      mote.radius -= MOTE.driftSpeed * dt;
      if (mote.radius > RING.radius + 12) continue;
      // The mote has reached the ring: is its hollow turned to meet it?
      const error = Math.abs(wrapAngle(mote.lane - slotAngle(state, mote.home)));
      if (error <= RING.settleTolerance) {
        mote.state = 'settling';
        mote.settleTime = 0;
        state.slots[mote.home].settled = true;
        state.settledCount += 1;
        state.dim = state.settledCount / SLOTS.length;
        event |= EVENT_SETTLED;
      } else {
        // A missed meeting: the mote slips back out and comes in again, a little changed.
        mote.misses += 1;
        mote.radius = MOTE.deflectRadius + mote.jitter * MOTE.deflectJitter;
        mote.lane += MOTE.laneShift * (mote.misses % 2 === 0 ? 1 : -1);
      }
    }
    if (state.settledCount === SLOTS.length) {
      state.phase = PHASE_BREATH;
      state.breathTime = -BREATH.pauseBefore;
      state.breathIndex = 0;
    }
  } else if (state.phase === PHASE_BREATH) {
    state.breathTime += dt;
    const cycle = BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds;
    state.breathIndex = Math.floor(Math.max(0, state.breathTime) / cycle);
    if (state.breathIndex >= BREATH.count) state.phase = PHASE_DONE;
  }
  return event;
}

/** Where a mote is drawn: its lane, its radius, easing into its hollow while settling. */
export function motePosition(state, mote) {
  const angle = mote.state === 'settling' || mote.state === 'settled'
    ? slotAngle(state, mote.home)
    : mote.lane;
  let radius = mote.radius;
  if (mote.state === 'settling') {
    const progress = Math.min(1, mote.settleTime / MOTE.settleSeconds);
    radius = mote.radius + (RING.radius - mote.radius) * progress;
  } else if (mote.state === 'settled') {
    radius = RING.radius;
  }
  return {
    x: FIELD.centreX + Math.cos(angle) * radius,
    y: FIELD.centreY + Math.sin(angle) * radius,
    angle,
  };
}

/** 0..1 through the current breath: 0 at its start, 1 at its end. */
export function breathProgress(state) {
  const cycle = BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds;
  const into = Math.max(0, state.breathTime) % cycle;
  return { into, cycle, word: breathWord(into) };
}

function breathWord(into) {
  if (into < BREATH.inSeconds) return 'breathe in';
  if (into < BREATH.inSeconds + BREATH.holdSeconds) return 'hold';
  return 'breathe out';
}

/** The breathing circle's radius right now: it grows as you breathe in, rests, then falls. */
export function breathRadius(state) {
  const { into } = breathProgress(state);
  const span = BREATH.circleMax - BREATH.circleMin;
  if (into < BREATH.inSeconds) {
    const p = into / BREATH.inSeconds;
    return BREATH.circleMin + span * smooth(p);
  }
  if (into < BREATH.inSeconds + BREATH.holdSeconds) return BREATH.circleMax;
  const p = (into - BREATH.inSeconds - BREATH.holdSeconds) / BREATH.outSeconds;
  return BREATH.circleMax - span * smooth(p);
}

function smooth(p) {
  return p * p * (3 - 2 * p);
}
