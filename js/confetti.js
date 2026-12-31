/**
 * Lightweight, smooth Canvas confetti burst synchronized with the active Material 3 palette.
 */
export class ConfettiBurst {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.rafId = null;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /**
   * Launches a celebratory burst from the upper-center viewport.
   * @param {string[]} colors
   */
  fire(colors) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.resize();
    const palette = colors && colors.length ? colors : ['#006399', '#006b5e', '#cde5ff', '#ffddb3'];

    const originX = window.innerWidth * 0.5;
    const originY = window.innerHeight * 0.36;
    const count = 90;

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 3.5 + Math.random() * 8.5;
      this.particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.2,
        size: 5 + Math.random() * 6,
        ratio: 0.45 + Math.random() * 0.55,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        color: palette[i % palette.length],
        life: 1,
        decay: 0.008 + Math.random() * 0.009
      });
    }

    if (!this.rafId) {
      this.loop();
    }
  }

  loop() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.19; // gravity
      p.vx *= 0.988; // air drag
      p.rotation += p.vRot;
      p.life -= p.decay;

      if (p.life <= 0 || p.y > window.innerHeight + 30) {
        this.particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, (-p.size * p.ratio) / 2, p.size, p.size * p.ratio);
      ctx.restore();
    }

    if (this.particles.length > 0) {
      this.rafId = requestAnimationFrame(() => this.loop());
    } else {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      this.rafId = null;
    }
  }
}
