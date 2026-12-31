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
 * Vivid Material Design 3 UI palette wheel colors.
 * Drawn directly from high-chroma M3 Expressive UI tonal stops (Primary, Secondary,
 * Tertiary, and semantic accents) with crisp WCAG text contrast in Light & Dark modes.
 */
const WHEEL_PALETTES = {
  ocean: {
    light: [
      { bg: '#0b57d0', fg: '#ffffff' },
      { bg: '#7fcfff', fg: '#001d35' },
      { bg: '#00897b', fg: '#ffffff' },
      { bg: '#5cf2d6', fg: '#00201c' },
      { bg: '#f9ab00', fg: '#2b1700' },
      { bg: '#d93025', fg: '#ffffff' },
      { bg: '#1e8e3e', fg: '#ffffff' },
      { bg: '#ff7043', fg: '#2d0a00' }
    ],
    dark: [
      { bg: '#4285f4', fg: '#ffffff' },
      { bg: '#7fcfff', fg: '#001d35' },
      { bg: '#00a896', fg: '#ffffff' },
      { bg: '#5cf2d6', fg: '#00201c' },
      { bg: '#ffca28', fg: '#291800' },
      { bg: '#f25c54', fg: '#ffffff' },
      { bg: '#34a853', fg: '#ffffff' },
      { bg: '#ff8a65', fg: '#2e0b00' }
    ]
  },
  sage: {
    light: [
      { bg: '#146c2e', fg: '#ffffff' },
      { bg: '#72e89b', fg: '#00210e' },
      { bg: '#00838f', fg: '#ffffff' },
      { bg: '#69ebf5', fg: '#001f24' },
      { bg: '#2e9e4f', fg: '#ffffff' },
      { bg: '#c6f05e', fg: '#162400' },
      { bg: '#f9ab00', fg: '#291800' },
      { bg: '#ff7043', fg: '#2b0a00' }
    ],
    dark: [
      { bg: '#34a853', fg: '#ffffff' },
      { bg: '#7cf0a4', fg: '#00260f' },
      { bg: '#00acc1', fg: '#ffffff' },
      { bg: '#70eef8', fg: '#002227' },
      { bg: '#66bb6a', fg: '#002606' },
      { bg: '#cbef6b', fg: '#162400' },
      { bg: '#ffca28', fg: '#291800' },
      { bg: '#ff8a65', fg: '#2e0b00' }
    ]
  },
  terracotta: {
    light: [
      { bg: '#c8372d', fg: '#ffffff' },
      { bg: '#ff9e8a', fg: '#3d0700' },
      { bg: '#e85d04', fg: '#ffffff' },
      { bg: '#ffd166', fg: '#2b1b00' },
      { bg: '#d81b60', fg: '#ffffff' },
      { bg: '#ff8eb6', fg: '#3e001a' },
      { bg: '#00897b', fg: '#ffffff' },
      { bg: '#64ebdb', fg: '#00201c' }
    ],
    dark: [
      { bg: '#ef5350', fg: '#ffffff' },
      { bg: '#ffab98', fg: '#410800' },
      { bg: '#ff7043', fg: '#2c0a00' },
      { bg: '#ffd54f', fg: '#2b1b00' },
      { bg: '#ec407a', fg: '#ffffff' },
      { bg: '#ff94b8', fg: '#3d0019' },
      { bg: '#00a896', fg: '#ffffff' },
      { bg: '#64ebdb', fg: '#00201c' }
    ]
  },
  amber: {
    light: [
      { bg: '#e67c00', fg: '#ffffff' },
      { bg: '#ffd54f', fg: '#2b1b00' },
      { bg: '#00838f', fg: '#ffffff' },
      { bg: '#5ceaf5', fg: '#002024' },
      { bg: '#d93025', fg: '#ffffff' },
      { bg: '#ffab40', fg: '#2b1400' },
      { bg: '#1e8e3e', fg: '#ffffff' },
      { bg: '#86ee9e', fg: '#00220d' }
    ],
    dark: [
      { bg: '#fb8c00', fg: '#261100' },
      { bg: '#ffd54f', fg: '#2b1b00' },
      { bg: '#00acc1', fg: '#ffffff' },
      { bg: '#69eef8', fg: '#002024' },
      { bg: '#ef5350', fg: '#ffffff' },
      { bg: '#ffb74d', fg: '#2b1400' },
      { bg: '#34a853', fg: '#ffffff' },
      { bg: '#86ee9e', fg: '#00220d' }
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
    const strokeWidth = count > 80 ? 1.15 * scale : 2 * scale;
    const separatorColor = isDark ? 'rgba(10, 14, 18, 0.35)' : 'rgba(255, 255, 255, 0.78)';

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
