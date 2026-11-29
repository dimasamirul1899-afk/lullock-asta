// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh night for a fixed number of steps, steered by a simple autopilot
// (turn the ring toward the nearest drifting light's hollow, gently), so the frame is
// what a short session really looks like and the same seed always gives the same frame.

import { STEP } from './config.js';
import { PHASE_BREATH, PHASE_PLAY, slotAngle, stepWorld, wrapAngle } from './ring.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 12;
const END_LIMIT_SECONDS = 600;
/** How fast the autopilot turns the ring, in radians a second: unhurried, like a player. */
const PILOT_TURN = 0.5;

/** The turn that brings the nearest drifting light's hollow onto its lane. */
function autopilot(state) {
  let nearest = null;
  for (const mote of state.motes) {
    if (mote.state !== 'drifting') continue;
    if (nearest === null || mote.radius < nearest.radius) nearest = mote;
  }
  if (nearest === null) return 0;
  const error = wrapAngle(nearest.lane - slotAngle(state, nearest.home));
  if (error > 0.06) return PILOT_TURN;
  if (error < -0.06) return -PILOT_TURN;
  return 0;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) stepWorld(world, STEP, 0);
    return { screen: SCREEN_TITLE };
  }
  state.phase = PHASE_PLAY;
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    stepWorld(world, STEP, autopilot(state));
    if (name === 'end' && state.phase === PHASE_BREATH) break;
  }
  if (name === 'end') {
    // Drift into the second breath, so the frame shows the cue mid-breath, not its edge.
    const cycle = 4 + 1.2 + 5;
    const target = cycle + 2;
    for (let index = 0; index < target / STEP; index += 1) {
      stepWorld(world, STEP, 0);
      if (state.phase !== PHASE_BREATH) break;
    }
    return { screen: SCREEN_BREATH };
  }
  return { screen: SCREEN_PLAY };
}
