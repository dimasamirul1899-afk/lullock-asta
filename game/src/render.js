// The night, painted: a dusk sky that deepens as lights settle, stars that fade in with
// the dark, the ring and its hollows, the drifting lights, and the breathing circle that
// closes the session. The palette stays low-contrast and readable all the way down.

import { BREATH, FIELD, FONT, MOTE, RING, SKY } from './config.js';
import { breathProgress, breathRadius, motePosition } from './ring.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

function mix(a, b, t) {
  return a.map((value, index) => Math.round(value + (b[index] - value) * t));
}

function rgb(values, alpha) {
  return `rgba(${values[0]}, ${values[1]}, ${values[2]}, ${alpha})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    scale = Math.min(width / FIELD.width, height / FIELD.height) * ratio;
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function frame() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0a0d1c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  }

  function text(message, x, y, size, alpha, weight = 300) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = `rgba(232, 230, 240, ${alpha})`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(message, x, y);
  }

  function drawSky(state) {
    const top = mix(SKY.duskTop, SKY.nightTop, state.dim);
    const bottom = mix(SKY.duskBottom, SKY.nightBottom, state.dim);
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, rgb(top, 1));
    gradient.addColorStop(1, rgb(bottom, 1));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawStars(state) {
    if (state.dim <= 0.02) return;
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.time * 0.7 + star.phase);
      ctx.fillStyle = `rgba(235, 238, 255, ${state.dim * 0.75 * twinkle})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawMoon() {
    const glow = ctx.createRadialGradient(1060, 120, 8, 1060, 120, 90);
    glow.addColorStop(0, 'rgba(230, 226, 207, 0.28)');
    glow.addColorStop(1, 'rgba(230, 226, 207, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(950, 10, 220, 220);
    ctx.fillStyle = 'rgba(230, 226, 207, 0.85)';
    ctx.beginPath();
    ctx.arc(1060, 120, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 196, 175, 0.5)';
    ctx.beginPath();
    ctx.arc(1050, 112, 6, 0, Math.PI * 2);
    ctx.arc(1072, 130, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRing(state) {
    ctx.strokeStyle = 'rgba(210, 215, 240, 0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(FIELD.centreX, FIELD.centreY, RING.radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let index = 0; index < state.slots.length; index += 1) {
      const slot = state.slots[index];
      const angle = slot.home + state.angle;
      const x = FIELD.centreX + Math.cos(angle) * RING.radius;
      const y = FIELD.centreY + Math.sin(angle) * RING.radius;
      ctx.beginPath();
      ctx.arc(x, y, RING.slotRadius, 0, Math.PI * 2);
      if (slot.settled) {
        ctx.save();
        ctx.shadowColor = slot.hue;
        ctx.shadowBlur = 22;
        ctx.fillStyle = slot.hue + '40';
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = slot.hue;
        ctx.lineWidth = 2.5;
      } else {
        ctx.strokeStyle = slot.hue + '88';
        ctx.lineWidth = 1.5;
      }
      ctx.stroke();
    }
  }

  function drawMotes(state) {
    for (const mote of state.motes) {
      if (mote.state === 'settled') continue;
      const position = motePosition(state, mote);
      const glow = ctx.createRadialGradient(position.x, position.y, 1, position.x, position.y, 42);
      glow.addColorStop(0, mote.hue + 'cc');
      glow.addColorStop(0.35, mote.hue + '55');
      glow.addColorStop(1, mote.hue + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(position.x, position.y, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(position.x, position.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHeart(state) {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 0.6);
    const glow = ctx.createRadialGradient(FIELD.centreX, FIELD.centreY, 4, FIELD.centreX, FIELD.centreY, 70);
    glow.addColorStop(0, `rgba(240, 220, 159, ${0.16 + 0.08 * pulse})`);
    glow.addColorStop(1, 'rgba(240, 220, 159, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(FIELD.centreX, FIELD.centreY, 70, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDots(state) {
    const spacing = 18;
    const startX = FIELD.centreX - ((state.slots.length - 1) * spacing) / 2;
    for (let index = 0; index < state.slots.length; index += 1) {
      const x = startX + index * spacing;
      ctx.beginPath();
      ctx.arc(x, 52, 4, 0, Math.PI * 2);
      if (index < state.settledCount) {
        ctx.fillStyle = 'rgba(232, 230, 240, 0.85)';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(232, 230, 240, 0.3)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function drawBreath(state) {
    const radius = breathRadius(state);
    const { word } = breathProgress(state);
    const glow = ctx.createRadialGradient(FIELD.centreX, FIELD.centreY, 10, FIELD.centreX, FIELD.centreY, radius + 40);
    glow.addColorStop(0, 'rgba(200, 210, 245, 0.10)');
    glow.addColorStop(1, 'rgba(200, 210, 245, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(FIELD.centreX, FIELD.centreY, radius + 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 230, 240, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(FIELD.centreX, FIELD.centreY, radius, 0, Math.PI * 2);
    ctx.stroke();
    text(word, FIELD.centreX, FIELD.centreY + 220, 44, 0.9);
    text(`breath ${Math.min(state.breathIndex + 1, BREATH.count)} of ${BREATH.count}`, FIELD.centreX, FIELD.centreY + 268, 18, 0.55);
  }

  return {
    draw(state, screen) {
      frame();
      drawSky(state);
      drawStars(state);
      drawMoon();
      drawHeart(state);
      drawRing(state);
      drawMotes(state);
      // The room itself darkens over the scene; the words stay readable above it.
      if (state.dim > 0) {
        ctx.fillStyle = `rgba(4, 5, 12, ${state.dim * 0.22})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
      drawDots(state);
      if (screen === SCREEN_TITLE) {
        text('lullock', FIELD.centreX, 150, 66, 0.95, 200);
        text('a slow puzzle for sleep', FIELD.centreX, 205, 22, 0.7);
        text('drag the ring, or use ← → — turn each hollow to meet the light of its colour.', FIELD.centreX, 600, 19, 0.75);
        text('when a light reaches the ring it settles in, and the room grows a little darker.', FIELD.centreX, 628, 19, 0.75);
        text('no score. no timer. no hurry. eight lights, then breathing.', FIELD.centreX, 656, 19, 0.75);
        const blink = 0.55 + 0.35 * Math.sin(state.time * 1.4);
        text('click or press space to begin', FIELD.centreX, 692, 17, blink);
      } else if (screen === SCREEN_PLAY) {
        ctx.textAlign = 'left';
        ctx.font = `300 24px ${FONT}`;
        ctx.fillStyle = 'rgba(232, 230, 240, 0.6)';
        ctx.fillText('lullock', 28, 40);
        ctx.textAlign = 'center';
        text('drag the ring · ← → to turn · m to mute', FIELD.centreX, 692, 16, 0.45);
      } else if (screen === SCREEN_BREATH) {
        drawBreath(state);
      } else if (screen === SCREEN_DONE) {
        text('sleep well.', FIELD.centreX, 330, 56, 0.95, 200);
        text('the night is settled — click to begin again', FIELD.centreX, 392, 20, 0.7);
      }
    },
  };
}
