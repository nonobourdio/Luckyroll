/**
 * Sleek Web Audio API sound design for LuckyRoll.
 * - Precision watch-detent / haptic mechanical ticks (filtered micro-impulse + muted tactile body)
 * - Subtle mechanical spin release
 * - Restrained modern Material / glass Dmaj9 confirmation chime with warm room tail
 * Zero external audio assets; unlocks automatically on first user gesture.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbInput = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.lastTickTime = 0;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.buildGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Builds reusable master compressor, uncorrelated noise buffer, and a
   * subtle warm room-tail bus for the completion chime.
   */
  buildGraph(ctx) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, ctx.currentTime);
    compressor.knee.setValueAtTime(18, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.attack.setValueAtTime(0.002, ctx.currentTime);
    compressor.release.setValueAtTime(0.12, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.9, ctx.currentTime);
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);
    this.masterGain = masterGain;

    // Reusable 150ms white-noise buffer so rapid ticks can sample fresh offsets
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.15));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;

    // Subtle damped dual-tap room tail for the confirmation chime
    const reverbInput = ctx.createGain();
    const reverbWet = ctx.createGain();
    reverbWet.gain.setValueAtTime(0.24, ctx.currentTime);

    const makeTap = (delaySec, feedbackAmt, cutoffHz) => {
      const delay = ctx.createDelay(0.25);
      delay.delayTime.setValueAtTime(delaySec, ctx.currentTime);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoffHz, ctx.currentTime);

      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(feedbackAmt, ctx.currentTime);

      reverbInput.connect(delay);
      delay.connect(filter);
      filter.connect(reverbWet);
      filter.connect(feedback);
      feedback.connect(delay);
    };

    makeTap(0.047, 0.24, 1850);
    makeTap(0.079, 0.2, 1450);

    reverbWet.connect(masterGain);
    this.reverbInput = reverbInput;
  }

  /**
   * Understated tactile release pulse when initiating a spin.
   */
  playSpinStart() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;

    // Soft muted mechanical body release
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(145, t);
    bodyOsc.frequency.exponentialRampToValueAtTime(92, t + 0.038);

    bodyGain.gain.setValueAtTime(0.0001, t);
    bodyGain.gain.linearRampToValueAtTime(0.075, t + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(this.masterGain);
    bodyOsc.start(t);
    bodyOsc.stop(t + 0.05);

    // Subtle velvet air whisper
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1500, t);
      filter.Q.setValueAtTime(1.4, t);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, t);
      nGain.gain.linearRampToValueAtTime(0.028, t + 0.008);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);

      noise.start(t, Math.random() * 0.08, 0.055);
    }
  }

  /**
   * Plays a crisp, matte haptic watch-detent click (no cartoon pitch sweep).
   * Tighter & lighter at peak speed; slightly deeper & more tactile as it settles.
   * @param {number} speedRatio 0..1 normalized angular velocity
   */
  playTick(speedRatio = 0.5) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    // Smooth density cap so 100 rapid slices form a silky precision freewheel
    if (nowMs - this.lastTickTime < 26) return;
    this.lastTickTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const t = ctx.currentTime;
    const speed = Math.min(1, Math.max(0, speedRatio));
    const jitter = 0.96 + Math.random() * 0.08;

    // Layer 1: Precision matte-ceramic transient click (bandpass micro-impulse)
    if (this.noiseBuffer) {
      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime((2450 + speed * 850) * jitter, t);
      bp.Q.setValueAtTime(3.2, t);

      const clickGain = ctx.createGain();
      const clickPeak = (0.145 - speed * 0.05) * (0.94 + Math.random() * 0.12);
      clickGain.gain.setValueAtTime(0.0001, t);
      clickGain.gain.linearRampToValueAtTime(clickPeak, t + 0.0008);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.0075);

      clickSrc.connect(bp);
      bp.connect(clickGain);
      clickGain.connect(this.masterGain);

      clickSrc.start(t, Math.random() * 0.1, 0.014);
    }

    // Layer 2: Damped low-mid tactile detent weight (minimal pitch movement)
    const thumpOsc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    const bodyFreq = (195 + speed * 45) * jitter;
    thumpOsc.type = 'sine';
    thumpOsc.frequency.setValueAtTime(bodyFreq, t);
    thumpOsc.frequency.exponentialRampToValueAtTime(bodyFreq * 0.82, t + 0.009);

    const thumpPeak = 0.035 + (1 - speed) * 0.048;
    thumpGain.gain.setValueAtTime(0.0001, t);
    thumpGain.gain.linearRampToValueAtTime(thumpPeak, t + 0.001);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);

    thumpOsc.connect(thumpGain);
    thumpGain.connect(this.masterGain);
    thumpOsc.start(t);
    thumpOsc.stop(t + 0.015);
  }

  /**
   * Plays a sleek, restrained modern glass-harmonic Dmaj9 confirmation chime
   * with a warm low-pass envelope and subtle room tail.
   */
  playWin() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const baseTime = ctx.currentTime + 0.025;

    // Two sleek stacked modern harmonic strikes (not a toy arpeggio)
    const voices = [
      // Warm velvet foundation (Strike 1)
      { freq: 293.66, delay: 0.0, gain: 0.055, decay: 0.82, overtone: 0.12 }, // D4
      { freq: 440.0, delay: 0.008, gain: 0.05, decay: 0.78, overtone: 0.1 }, // A4
      { freq: 739.99, delay: 0.016, gain: 0.032, decay: 0.72, overtone: 0.08 }, // F#5
      // Luminous glassy bloom (Strike 2 — 72ms later)
      { freq: 587.33, delay: 0.072, gain: 0.06, decay: 0.92, overtone: 0.12 }, // D5
      { freq: 880.0, delay: 0.08, gain: 0.046, decay: 0.88, overtone: 0.08 }, // A5
      { freq: 1318.51, delay: 0.088, gain: 0.022, decay: 0.85, overtone: 0.0 } // E6 (add9 sheen)
    ];

    const chimeFilter = ctx.createBiquadFilter();
    chimeFilter.type = 'lowpass';
    chimeFilter.frequency.setValueAtTime(3200, baseTime);
    chimeFilter.frequency.exponentialRampToValueAtTime(1150, baseTime + 0.75);
    chimeFilter.Q.setValueAtTime(0.7, baseTime);

    chimeFilter.connect(this.masterGain);
    if (this.reverbInput) {
      chimeFilter.connect(this.reverbInput);
    }

    voices.forEach(({ freq, delay, gain: peak, decay, overtone }) => {
      const start = baseTime + delay;

      // Fundamental warm sine
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak, start + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, start + decay);

      osc.connect(env);
      env.connect(chimeFilter);
      osc.start(start);
      osc.stop(start + decay + 0.04);

      // Faint glassy 2nd harmonic decaying faster for acoustic shimmer
      if (overtone > 0) {
        const harm = ctx.createOscillator();
        const hEnv = ctx.createGain();
        harm.type = 'sine';
        harm.frequency.setValueAtTime(freq * 2, start);

        hEnv.gain.setValueAtTime(0.0001, start);
        hEnv.gain.linearRampToValueAtTime(peak * overtone, start + 0.008);
        hEnv.gain.exponentialRampToValueAtTime(0.0001, start + decay * 0.42);

        harm.connect(hEnv);
        hEnv.connect(chimeFilter);
        harm.start(start);
        harm.stop(start + decay * 0.45 + 0.03);
      }
    });
  }
}

export const soundEngine = new SoundEngine();
