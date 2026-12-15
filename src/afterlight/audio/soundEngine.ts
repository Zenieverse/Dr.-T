class AfterlightSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private ambientRunning = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute) {
      this.stopAmbient();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientRunning) return;
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, ctx.currentTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(260, ctx.currentTime);
      gain.gain.setValueAtTime(0.015, ctx.currentTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      this.ambientOsc = osc;
      this.ambientGain = gain;
      this.ambientRunning = true;
    } catch {
      // Ignore audio errors when restricted
    }
  }

  public stopAmbient(): void {
    try {
      if (this.ambientOsc) {
        this.ambientOsc.stop();
        this.ambientOsc.disconnect();
      }
      if (this.ambientGain) {
        this.ambientGain.disconnect();
      }
    } catch {
      // Ignore cleanup errors
    } finally {
      this.ambientOsc = null;
      this.ambientGain = null;
      this.ambientRunning = false;
    }
  }

  private playTone(
    freq: number,
    duration = 0.14,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    slideToFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore playback errors
    }
  }

  public playGather(resource: string): void {
    if (resource === 'water') {
      this.playTone(520, 0.12, 'sine', 0.07, 680);
    } else if (resource === 'metal' || resource === 'stone') {
      this.playTone(340, 0.11, 'triangle', 0.08, 220);
    } else {
      this.playTone(420, 0.12, 'sine', 0.07, 510);
    }
  }

  public playCraft(): void {
    this.playTone(392, 0.1, 'triangle', 0.07);
    setTimeout(() => this.playTone(523.25, 0.14, 'triangle', 0.07), 70);
  }

  public playBuild(): void {
    this.playTone(220, 0.11, 'square', 0.04, 180);
    setTimeout(() => this.playTone(330, 0.14, 'triangle', 0.07), 80);
    setTimeout(() => this.playTone(440, 0.2, 'sine', 0.08), 160);
  }

  public playTech(): void {
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 0.22, 'sine', 0.07), idx * 75);
    });
  }

  public playDawn(): void {
    this.playTone(293.66, 0.25, 'sine', 0.06, 440);
  }

  public playCrisis(): void {
    this.playTone(185, 0.24, 'sawtooth', 0.045, 130);
    setTimeout(() => this.playTone(155, 0.28, 'sawtooth', 0.04, 110), 180);
  }

  public playVictory(): void {
    [392, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 0.34, 'triangle', 0.08), idx * 105);
    });
  }

  public playGameOver(): void {
    [261.63, 220, 174.61].forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 0.3, 'sine', 0.06), idx * 150);
    });
  }
}

export const afterlightAudio = new AfterlightSoundEngine();
