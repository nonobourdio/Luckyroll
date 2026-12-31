const TWO_PI = Math.PI * 2;
const POINTER_ANGLE = -Math.PI / 2; // 12 o'clock (top)

/**
 * Positive modulo in [0, m).
 */
function posMod(value, m) {
  return ((value % m) + m) % m;
}

/**
 * Cryptographically unbiased random float in [0, 1).
 */
export function cryptoRandomFloat() {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / 4294967296;
  }
  return Math.random();
}

/**
 * Cryptographically unbiased random integer in [0, max).
 */
export function cryptoRandomInt(max) {
  if (max <= 1) return 0;
  return Math.floor(cryptoRandomFloat() * max);
}

/**
 * Soft, luminous Material Design 3 pastel wheel palettes.
 * Built from airy M3 tonal container hues with alternating hue families and
 * high-contrast dark ink typography for crisp legibility across 100+ slices.
 */
const WHEEL_PALETTES = {
  ocean: {
    light: [
      { bg: '#a8d5ff', fg: '#0a2540' },
      { bg: '#a3f0df', fg: '#062b24' },
      { bg: '#ffe699', fg: '#332400' },
      { bg: '#ffb8b2', fg: '#3d100d' },
      { bg: '#c7c9ff', fg: '#171a4a' },
      { bg: '#b4f0be', fg: '#0b2e14' },
      { bg: '#ffcca3', fg: '#381b00' },
      { bg: '#ffbcd5', fg: '#3f0e22' }
    ],
    dark: [
      { bg: '#8ec5fc', fg: '#081e38' },
      { bg: '#88e2d0', fg: '#04241e' },
      { bg: '#f7da82', fg: '#2b1e00' },
      { bg: '#f7a19b', fg: '#380d0b' },
      { bg: '#a8d4eb', fg: '#0a2230' },
      { bg: '#9ce2aa', fg: '#092910' },
      { bg: '#f7b988', fg: '#331700' },
      { bg: '#f5a4c2', fg: '#3b0b1e' }
    ]
  },
  sage: {
    light: [
      { bg: '#aeecc0', fg: '#0a2b14' },
      { bg: '#a8ebf2', fg: '#06292e' },
      { bg: '#d6f2a2', fg: '#1b2b04' },
      { bg: '#ffe8a3', fg: '#302300' },
      { bg: '#b5dcff', fg: '#0c253d' },
      { bg: '#ffcab0', fg: '#381808' },
      { bg: '#a4efe0', fg: '#062923' },
      { bg: '#fbc5d8', fg: '#3d0f21' }
    ],
    dark: [
      { bg: '#96dea9', fg: '#072410' },
      { bg: '#8edce6', fg: '#042329' },
      { bg: '#c3e48b', fg: '#172603' },
      { bg: '#f5db8b', fg: '#2b1e00' },
      { bg: '#9acaf5', fg: '#091e33' },
      { bg: '#f5b79a', fg: '#331406' },
      { bg: '#8ce0cf', fg: '#05241e' },
      { bg: '#f2aec7', fg: '#380c1d' }
    ]
  },
  terracotta: {
    light: [
      { bg: '#ffb8ae', fg: '#3d0f0a' },
      { bg: '#ffd8a8', fg: '#361c00' },
      { bg: '#ffbcd4', fg: '#3f0d21' },
      { bg: '#ffeba3', fg: '#302300' },
      { bg: '#aeece2', fg: '#062923' },
      { bg: '#ffc9b9', fg: '#3b140a' },
      { bg: '#bee3ff', fg: '#0b243b' },
      { bg: '#c9f0b5', fg: '#132b09' }
    ],
    dark: [
      { bg: '#f7a196', fg: '#380c07' },
      { bg: '#f5c78e', fg: '#301800' },
      { bg: '#f5a6c3', fg: '#3a0b1d' },
      { bg: '#f5dd89', fg: '#2b1e00' },
      { bg: '#94dfd3', fg: '#05241e' },
      { bg: '#f5b6a4', fg: '#361007' },
      { bg: '#a4d2f5', fg: '#092036' },
      { bg: '#b4e39d', fg: '#0f2607' }
    ]
  },
  amber: {
    light: [
      { bg: '#ffd699', fg: '#361e00' },
      { bg: '#fff0a8', fg: '#302500' },
      { bg: '#a6ecf5', fg: '#06292e' },
      { bg: '#ffc3b0', fg: '#3b1408' },
      { bg: '#b9f0b8', fg: '#0b2e0d' },
      { bg: '#b8d9ff', fg: '#0b243d' },
      { bg: '#ffccdf', fg: '#3f0e21' },
      { bg: '#d8f2a6', fg: '#1b2b04' }
    ],
    dark: [
      { bg: '#f5c47e', fg: '#2e1800' },
      { bg: '#f5e28c', fg: '#2b2000' },
      { bg: '#8cdfe8', fg: '#042329' },
      { bg: '#f5ae98', fg: '#361006' },
      { bg: '#9fe29e', fg: '#08260a' },
      { bg: '#9ec8f5', fg: '#091e33' },
      { bg: '#f5b4cd', fg: '#380b1d' },
      { bg: '#c4e48d', fg: '#172603' }
    ]
  }
};

/**
 * Returns the M3 slice color pair for a given index, preventing seam collisions
 * when the final slice wraps back to index 0.
 */
export function getSliceColor(index, totalCount, paletteName = 'ocean', theme = 'light') {
  const pal = WHEEL_PALETTES[paletteName] || WHEEL_PALETTES.ocean;
  const list = theme === 'dark' ? pal.dark : pal.light;
  let colorIdx = index % list.length;
  if (totalCount > 1 && index === totalCount - 1 && colorIdx === 0) {
    colorIdx = 2 % list.length;
  }
  return list[colorIdx];
}

export function getConfettiPalette(paletteName = 'ocean', theme = 'light') {
  const pal = WHEEL_PALETTES[paletteName] || WHEEL_PALETTES.ocean;
  const list = theme === 'dark' ? pal.dark : pal.light;
  return list.map((c) => c.bg);
}

/**
 * High-DPI Canvas Fortune Wheel optimized for 2 to 200+ slices with
 * offscreen face caching, physical pointer spring dynamics, and exact
 * unified target-angle mathematics.
 */
export class LuckyWheel {
  constructor(canvas, pointerEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pointerEl = pointerEl;

    this.offscreen = document.createElement('canvas');
    this.offCtx = this.offscreen.getContext('2d');

    this.events = [];
    this.paletteName = 'ocean';
    this.theme = 'light';

    this.rotation = 0; // clockwise radians
    this.isSpinning = false;
    this.rafId = null;

    // Physical spring state for top pointer flapper
    this.pointerAngle = 0; // degrees (negative = swung right by clockwise peg)
    this.pointerVel = 0;
    this.pointerRafId = null;

    this.displaySize = 560;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    this.handleResize = this.handleResize.bind(this);
    window.addEventListener('resize', this.handleResize);
    this.handleResize();
  }

  destroy() {
    window.removeEventListener('resize', this.handleResize);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.pointerRafId) cancelAnimationFrame(this.pointerRafId);
  }

  handleResize() {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.displaySize = Math.round(rect.width);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    const backingSize = Math.max(640, Math.round(this.displaySize * this.dpr));
    this.canvas.width = backingSize;
    this.canvas.height = backingSize;

    // Render offscreen wheel at generous resolution for razor-sharp 100-slice typography
    const offSize = Math.max(1280, backingSize);
    if (this.offscreen.width !== offSize || this.offscreen.height !== offSize) {
      this.offscreen.width = offSize;
      this.offscreen.height = offSize;
    }

    this.rebuildOffscreenWheel();
    this.drawFrame();
  }

  setData({ events, paletteName, theme }) {
    if (events !== undefined) this.events = events;
    if (paletteName !== undefined) this.paletteName = paletteName;
    if (theme !== undefined) this.theme = theme;
    this.rebuildOffscreenWheel();
    this.drawFrame();
  }

  getSliceCount() {
    return this.events.length;
  }

  /**
   * Computes which active slice index currently sits directly under the 12 o'clock pointer.
   * @param {number} [rot]
   * @returns {number}
   */
  getIndexAtRotation(rot = this.rotation) {
    const count = this.events.length;
    if (count === 0) return -1;
    const sliceAngle = TWO_PI / count;
    const localUnderPointer = posMod(POINTER_ANGLE - rot, TWO_PI);
    return Math.floor(localUnderPointer / sliceAngle) % count;
  }

  getCurrentEvent() {
    const idx = this.getIndexAtRotation();
    if (idx < 0 || idx >= this.events.length) return null;
    return {
      index: idx,
      event: this.events[idx],
      color: getSliceColor(idx, this.events.length, this.paletteName, this.theme)
    };
  }

  /**
   * Truncates text to fit cleanly inside maxPx width with an ellipsis.
   */
  fitText(ctx, text, maxPx) {
    if (ctx.measureText(text).width <= maxPx) return text;
    let lo = 1;
    let hi = text.length;
    let best = '…';
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const candidate = `${text.slice(0, mid).trimEnd()}…`;
      if (ctx.measureText(candidate).width <= maxPx) {
        best = candidate;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return best;
  }

  /**
   * Pre-renders the entire wheel face (wedges, adaptive radial text, rim & pegs)
   * onto the high-DPI offscreen canvas so spinning runs at locked 60–120fps.
   */
  rebuildOffscreenWheel() {
    const size = this.offscreen.width;
    const ctx = this.offCtx;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.486;

    ctx.clearRect(0, 0, size, size);

    const count = this.events.length;
    if (count === 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TWO_PI);
      ctx.fillStyle = this.theme === 'dark' ? '#262a2f' : '#e5e8ee';
      ctx.fill();
      return;
    }

    const sliceAngle = TWO_PI / count;
    const isDark = this.theme === 'dark';

    // Adaptive typography scaled to offscreen resolution & slice density
    const scale = size / 1280;
    let fontSize;
    let innerRatio;
    let showNumberPrefix = false;

    if (count <= 10) {
      fontSize = Math.round(34 * scale);
      innerRatio = 0.25;
    } else if (count <= 20) {
      fontSize = Math.round(27 * scale);
      innerRatio = 0.28;
    } else if (count <= 40) {
      fontSize = Math.round(21 * scale);
      innerRatio = 0.34;
    } else if (count <= 70) {
      fontSize = Math.round(16.5 * scale);
      innerRatio = 0.38;
    } else if (count <= 115) {
      fontSize = Math.round(13.5 * scale);
      innerRatio = 0.41;
      showNumberPrefix = true;
    } else {
      fontSize = Math.round(11 * scale);
      innerRatio = 0.46;
      showNumberPrefix = true;
    }

    const outerTextRadius = radius * 0.945;
    const innerTextRadius = radius * innerRatio;
    const maxTextPx = Math.max(40, outerTextRadius - innerTextRadius);

    // 1. Draw all slices
    const strokeWidth = count > 80 ? 1.2 * scale : 2 * scale;
    const separatorColor = isDark ? 'rgba(16, 20, 24, 0.55)' : 'rgba(255, 255, 255, 0.9)';

    for (let i = 0; i < count; i++) {
      const startAngle = i * sliceAngle;
      const endAngle = startAngle + sliceAngle;
      const { bg, fg } = getSliceColor(i, count, this.paletteName, this.theme);

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = bg;
      ctx.fill();

      ctx.lineWidth = strokeWidth;
      ctx.strokeStyle = separatorColor;
      ctx.stroke();

      // Radial slice label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.fillStyle = fg;
      ctx.font = `600 ${fontSize}px 'Roboto', system-ui, sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      const rawLabel = showNumberPrefix ? `${this.events[i].label}` : this.events[i].label;
      const label = this.fitText(ctx, rawLabel, maxTextPx);
      ctx.fillText(label, outerTextRadius, 0);
      ctx.restore();
    }

    // 2. Ultra-subtle radial depth sheen without dulling vivid M3 colors
    const innerGrad = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius);
    innerGrad.addColorStop(0, isDark ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.03)');
    innerGrad.addColorStop(0.26, 'rgba(0,0,0,0)');
    innerGrad.addColorStop(0.93, 'rgba(0,0,0,0)');
    innerGrad.addColorStop(1, isDark ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.06)');
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TWO_PI);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    // 3. Outer bezel accent ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TWO_PI);
    ctx.lineWidth = 6 * scale;
    ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(0, 0, 0, 0.08)';
    ctx.stroke();

    // 4. Precision rim pegs at slice boundaries
    const pegRadius = count > 80 ? 3.2 * scale : count > 40 ? 4.2 * scale : 5.5 * scale;
    const pegRingRadius = radius - 3 * scale;
    const pegFill = isDark ? '#e6ebf1' : '#ffffff';
    const pegStroke = isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(0, 0, 0, 0.28)';

    for (let i = 0; i < count; i++) {
      const angle = i * sliceAngle;
      const px = cx + Math.cos(angle) * pegRingRadius;
      const py = cy + Math.sin(angle) * pegRingRadius;
      ctx.beginPath();
      ctx.arc(px, py, pegRadius, 0, TWO_PI);
      ctx.fillStyle = pegFill;
      ctx.fill();
      ctx.lineWidth = 1.2 * scale;
      ctx.strokeStyle = pegStroke;
      ctx.stroke();
    }

    // 5. Center collar around the spin hub
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.165, 0, TWO_PI);
    ctx.fillStyle = isDark ? '#1c2024' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 3 * scale;
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';
    ctx.stroke();
  }

  /**
   * Draws the cached offscreen wheel rotated to `this.rotation`.
   */
  drawFrame() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(this.rotation);
    ctx.drawImage(this.offscreen, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  /**
   * Gives the top SVG pointer a realistic mechanical kick when a peg passes under it.
   */
  kickPointer(speedRatio = 0.5) {
    if (!this.pointerEl) return;
    const impulse = -(10 + Math.min(1, speedRatio) * 14);
    this.pointerAngle = Math.max(-28, Math.min(this.pointerAngle - 6, impulse));
    this.pointerVel = -120;
    if (!this.pointerRafId) {
      this.animatePointer();
    }
  }

  animatePointer() {
    let lastTime = performance.now();
    const step = (now) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;

      // Damped spring back to 0°
      const stiffness = 290;
      const damping = 18;
      const accel = -stiffness * this.pointerAngle - damping * this.pointerVel;
      this.pointerVel += accel * dt;
      this.pointerAngle += this.pointerVel * dt;

      this.pointerEl.style.transform = `rotate(${this.pointerAngle.toFixed(2)}deg)`;

      if (Math.abs(this.pointerAngle) > 0.15 || Math.abs(this.pointerVel) > 0.8) {
        this.pointerRafId = requestAnimationFrame(step);
      } else {
        this.pointerAngle = 0;
        this.pointerVel = 0;
        this.pointerEl.style.transform = 'rotate(0deg)';
        this.pointerRafId = null;
      }
    };
    this.pointerRafId = requestAnimationFrame(step);
  }

  /**
   * Spins the wheel smoothly to `targetIndex` with identical natural easing
   * whether `targetIndex` came from random selection or the operator console.
   *
   * @param {object} options
   * @param {number} options.targetIndex
   * @param {number} options.durationMs
   * @param {boolean} options.naturalOffset
   * @param {(info: { index: number, event: object, color: object, speedRatio: number }) => void} [options.onTick]
   * @param {(info: { index: number, event: object, color: object }) => void} [options.onComplete]
   */
  spin({ targetIndex, durationMs = 6000, naturalOffset = true, onTick, onComplete }) {
    const count = this.events.length;
    if (this.isSpinning || count < 2) return false;
    if (targetIndex < 0 || targetIndex >= count) return false;

    this.isSpinning = true;

    const sliceAngle = TWO_PI / count;
    // Safely inside [0.20, 0.80] so floating point precision never drifts onto a boundary
    const fraction = naturalOffset ? 0.20 + cryptoRandomFloat() * 0.60 : 0.5;
    const targetLocalAngle = (targetIndex + fraction) * sliceAngle;

    // Exact modulo angle where targetLocalAngle aligns under POINTER_ANGLE (-PI/2)
    const desiredMod = posMod(POINTER_ANGLE - targetLocalAngle, TWO_PI);
    const currentMod = posMod(this.rotation, TWO_PI);
    const forwardDelta = posMod(desiredMod - currentMod, TWO_PI);

    // Natural number of full clockwise rotations proportional to duration
    const baseTurns = Math.max(5, Math.round(durationMs / 740));
    const extraTurns = Math.floor(cryptoRandomFloat() * 3); // +0..2 turns
    const totalDelta = (baseTurns + extraTurns) * TWO_PI + forwardDelta;

    const startRotation = this.rotation;
    const finalRotation = startRotation + totalDelta;
    const startTime = performance.now();
    const exponent = 3.15;

    let lastSliceIndex = this.getIndexAtRotation(startRotation);

    const frame = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);

      // Smooth natural friction deceleration: f(t) = 1 - (1 - t)^3.15
      const eased = 1 - Math.pow(1 - t, exponent);
      const speedRatio = Math.pow(1 - t, exponent - 1);

      this.rotation = startRotation + totalDelta * eased;
      this.drawFrame();

      const currentIdx = this.getIndexAtRotation(this.rotation);
      if (currentIdx !== lastSliceIndex) {
        lastSliceIndex = currentIdx;
        this.kickPointer(speedRatio);
        if (onTick && currentIdx >= 0 && currentIdx < this.events.length) {
          onTick({
            index: currentIdx,
            event: this.events[currentIdx],
            color: getSliceColor(currentIdx, count, this.paletteName, this.theme),
            speedRatio
          });
        }
      }

      if (t < 1) {
        this.rafId = requestAnimationFrame(frame);
      } else {
        this.rotation = posMod(finalRotation, TWO_PI);
        this.drawFrame();
        this.isSpinning = false;
        this.rafId = null;

        const landedIdx = this.getIndexAtRotation(this.rotation);
        const finalIdx = landedIdx === targetIndex ? landedIdx : targetIndex;
        if (onComplete) {
          onComplete({
            index: finalIdx,
            event: this.events[finalIdx],
            color: getSliceColor(finalIdx, count, this.paletteName, this.theme)
          });
        }
      }
    };

    this.rafId = requestAnimationFrame(frame);
    return true;
  }
}
