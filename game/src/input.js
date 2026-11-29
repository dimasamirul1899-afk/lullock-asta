// Hands on the ring: drag it around its centre, or turn it with the arrow keys.
// Space (or a click) begins, and begins again. M mutes the hum. Nothing here is quick:
// a drag turns the ring exactly as far as the hand moves, and keys turn it slowly.

import { FIELD, RING } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_MUTE = 2;

export function createInput(canvas) {
  let actions = 0;
  let left = false;
  let right = false;
  let dragging = false;
  let lastAngle = 0;
  let dragDelta = 0;

  function angleOf(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * FIELD.width - FIELD.centreX;
    const y = ((event.clientY - rect.top) / rect.height) * FIELD.height - FIELD.centreY;
    return Math.atan2(y, x);
  }

  canvas.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastAngle = angleOf(event);
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = angleOf(event);
    let delta = angle - lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    dragDelta += delta;
    lastAngle = angle;
  });
  function endDrag() {
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === 'ArrowLeft') left = true;
    else if (event.key === 'ArrowRight') right = true;
    else if (event.key === ' ' || event.key === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.key === 'm' || event.key === 'M') actions |= ACTION_MUTE;
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft') left = false;
    else if (event.key === 'ArrowRight') right = false;
  });

  return {
    /** The ring's turning speed from the keys right now, in radians a second. */
    keyTurn() {
      return (right ? RING.keyTurn : 0) - (left ? RING.keyTurn : 0);
    },
    /** The ring's turn from the hand since the last frame, in radians. */
    takeDrag() {
      const delta = dragDelta;
      dragDelta = 0;
      return delta;
    },
    dragging() {
      return dragging;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
