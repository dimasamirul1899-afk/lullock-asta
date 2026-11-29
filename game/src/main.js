// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The night moves between four screens: title, play, breathing and done.
//
// ?seed=N fixes the night's pattern. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_SETTLED, PHASE_BREATH, PHASE_DONE, PHASE_PLAY, PHASE_TITLE, stepWorld } from './ring.js';
import { ACTION_CONFIRM, ACTION_MUTE, createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './scenes.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function runShot(name) {
  const scene = stageShot(name, world);
  sound.setDim(world.state.dim);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let muted = false;

  function announce(message) {
    status.textContent = message;
  }

  function beginNight() {
    world.reset();
    world.state.phase = PHASE_PLAY;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Lullock. Turn the ring and settle each light into the hollow of its colour.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      sound.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_DONE) beginNight();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      stepWorld(world, STEP, 0);
      return;
    }
    if (screen === SCREEN_PLAY) {
      world.state.angle += input.takeDrag();
      const events = stepWorld(world, STEP, input.keyTurn());
      if (events & EVENT_SETTLED) {
        sound.chime();
        sound.setDim(world.state.dim);
        announce(`${world.state.settledCount} of 8 lights settled.`);
      }
      if (world.state.phase === PHASE_BREATH) {
        screen = SCREEN_BREATH;
        announce('All eight lights are settled. Breathe in, and breathe out.');
      }
      return;
    }
    if (screen === SCREEN_BREATH) {
      stepWorld(world, STEP, 0);
      if (world.state.phase === PHASE_DONE) {
        screen = SCREEN_DONE;
        announce('Sleep well.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen);
  }

  // Leaving the tab quiets the hum rather than letting the night run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sound.setDim(1);
    else sound.setDim(world.state.dim);
  });
  canvas.addEventListener('pointerdown', () => sound.unlock(), { once: true });

  announce('Lullock, a slow puzzle for sleep. Click or press space to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
