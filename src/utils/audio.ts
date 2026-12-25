/**
 * Warm acoustic-style Web Audio synthesizer inspired by Rajasthani
 * tanpura drones, soft plucked santoor chimes, and delicate brass bells.
 */
class InvitationAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbDelay: DelayNode | null = null;
  private droneTimer: number | null = null;
  private melodyTimer: number | null = null;
  private droneOscs: OscillatorNode[] = [];
  private muted = false;
  private playing = false;
  private step = 0;

  // Warm D-major / Raga Yaman inspired acoustic frequencies (Hz)
  private readonly scale = [
    293.66, // D4 (Sa)
    329.63, // E4 (Re)
    369.99, // F#4 (Ga)
    415.30, // G#4 (Tivra Ma - luminous evening raga)
    440.00, // A4 (Pa)
    493.88, // B4 (Dha)
    554.37, // C#5 (Ni)
    587.33, // D5 (High Sa)
  ];

  private readonly phrase = [0, 2, 4, 2, 5, 4, 6, 7, 4, 2, 3, 2, 1, 0];

  ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.85;
        this.masterGain.connect(this.ctx.destination);

        // Soft warm delay-feedback tail mimicking courtyard acoustics
        this.reverbDelay = this.ctx.createDelay(1.2);
        this.reverbDelay.delayTime.value = 0.34;
        const feedback = this.ctx.createGain();
        feedback.gain.value = 0.32;
        const damp = this.ctx.createBiquadFilter();
        damp.type = "lowpass";
        damp.frequency.value = 1850;
        this.reverbDelay.connect(damp);
        damp.connect(feedback);
        feedback.connect(this.reverbDelay);
        damp.connect(this.masterGain);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(next ? 0 : 0.85, now, 0.08);
    }
  }

  /** Soft plucked santoor/harp tone with harmonic warmth and low-pass rolloff */
  pluck(
    freq: number,
    duration = 2.6,
    volume = 0.06,
    delayOffset = 0,
    sendWet = true
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime + delayOffset;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(freq * 6, 3600), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.4, 380), now + duration * 0.75);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(volume, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.22;

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    if (sendWet && this.reverbDelay) {
      const wet = ctx.createGain();
      wet.gain.value = 0.35;
      env.connect(wet);
      wet.connect(this.reverbDelay);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  /** Warm metallic bell/glass chime for clinks, countdowns, and confirmations */
  chime(freq: number, duration = 1.8, volume = 0.08, delayOffset = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime + delayOffset;

    const partials: Array<[number, number]> = [
      [1, 1],
      [2.01, 0.38],
      [3.04, 0.14],
    ];
    partials.forEach(([ratio, amp]) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * ratio, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume * amp, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration / Math.sqrt(ratio));
      osc.connect(gain);
      gain.connect(this.masterGain!);
      if (this.reverbDelay) {
        const wet = ctx.createGain();
        wet.gain.value = 0.28;
        gain.connect(wet);
        wet.connect(this.reverbDelay);
      }
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  /** Filtered noise burst for wax crack, parchment slide, or firework blooms */
  noise(
    duration: number,
    volume: number,
    filterFreq: number,
    delayOffset = 0,
    q = 1.2
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.value = volume;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start(ctx.currentTime + delayOffset);
  }

  /** Gentle tanpura drone + slow acoustic evening melody */
  startAmbience(): void {
    if (this.playing) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.playing = true;

    // Subtle warm tanpura drone (D2 + A2)
    const droneFreqs = [73.42, 110.0, 146.83];
    this.droneOscs = droneFreqs.map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 1 ? "triangle" : "sine";
      osc.frequency.value = f + (i === 2 ? 0.22 : 0);

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 340;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(i === 0 ? 0.032 : 0.018, ctx.currentTime + 2.4);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain!);
      osc.start();
      return osc;
    });

    // Gentle plucked evening melody
    const playStep = () => {
      if (document.hidden || !this.playing) return;
      const idx = this.phrase[this.step % this.phrase.length];
      const freq = this.scale[idx];
      this.pluck(freq, 3.1, 0.042);
      // Soft sympathetic fifth every 4th beat
      if (this.step % 4 === 0) {
        this.pluck(this.scale[0] * 0.5, 4.2, 0.032, 0.14);
      } else if (this.step % 7 === 3) {
        this.chime(freq * 2, 2.2, 0.022, 0.28);
      }
      this.step++;
    };

    playStep();
    this.melodyTimer = window.setInterval(playStep, 1150);
  }

  playEnvelopeOpen(): void {
    this.ensureContext();
    this.startAmbience();
    // Crisp wax-seal snap & soft paper unfurl
    this.noise(0.14, 0.35, 2200, 0, 2.4);
    this.noise(0.75, 0.14, 900, 0.35, 0.9);
    // Warm ascending santoor flourish
    [293.66, 369.99, 440.0, 554.37, 587.33].forEach((f, i) => {
      this.pluck(f, 2.8, 0.058, i * 0.16);
    });
    this.chime(880, 2.4, 0.036, 0.72);
  }

  playGlassClink(): void {
    this.chime(1760, 1.4, 0.07);
    this.chime(2637, 1.1, 0.04, 0.02);
    this.noise(0.08, 0.1, 3400, 0, 3);
  }

  playTeaPour(): void {
    this.noise(1.15, 0.08, 1250, 0, 1.1);
    this.noise(0.95, 0.05, 2200, 0.18, 1.8);
    this.chime(1980, 0.9, 0.028, 0.55);
  }

  playCountdownTick(): void {
    this.chime(440, 0.8, 0.055);
  }

  playFirework(): void {
    this.noise(1.1, 0.34, 240, 0, 0.7);
    this.noise(0.85, 0.11, 3200, 0.12, 1.4);
  }

  playRsvpOpen(): void {
    this.pluck(440, 2.0, 0.065);
    this.pluck(587.33, 2.4, 0.065, 0.14);
    this.chime(880, 2.0, 0.04, 0.24);
  }

  playTicketReady(): void {
    [293.66, 369.99, 440, 587.33].forEach((f, i) =>
      this.chime(f, 1.8, 0.05, i * 0.09)
    );
  }

  stop(): void {
    this.playing = false;
    if (this.droneTimer) window.clearInterval(this.droneTimer);
    if (this.melodyTimer) window.clearInterval(this.melodyTimer);
    this.droneOscs.forEach((o) => {
      try {
        o.stop();
      } catch {
        // already stopped
      }
    });
    this.droneOscs = [];
  }
}

export const soundEngine = new InvitationAudio();
