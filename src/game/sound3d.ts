class Sound3D {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensure(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delay = 0,
  ) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  public jump() {
    this.tone(240, 560, 0.14, 'sine', 0.11);
  }

  public grab() {
    this.tone(360, 720, 0.1, 'triangle', 0.14);
    this.tone(540, 880, 0.12, 'sine', 0.09, 0.05);
  }

  public place() {
    this.tone(420, 640, 0.09, 'triangle', 0.13);
    this.tone(640, 960, 0.16, 'triangle', 0.11, 0.06);
  }

  public coin(combo = 0) {
    const base = Math.min(1200, 680 + combo * 45);
    this.tone(base, base * 1.35, 0.1, 'sine', 0.12);
    this.tone(base * 1.5, base * 1.85, 0.15, 'triangle', 0.08, 0.055);
  }

  public slap(hit: boolean) {
    if (hit) {
      this.tone(220, 70, 0.12, 'sawtooth', 0.18);
      this.tone(520, 140, 0.09, 'square', 0.11);
    } else {
      this.tone(300, 140, 0.08, 'triangle', 0.07);
    }
  }

  public stealAlarm() {
    this.tone(720, 980, 0.14, 'sawtooth', 0.11);
    this.tone(980, 720, 0.14, 'sawtooth', 0.11, 0.14);
  }

  public shieldLock() {
    this.tone(240, 580, 0.22, 'sine', 0.14);
    this.tone(360, 820, 0.26, 'triangle', 0.09, 0.06);
  }

  public upgrade() {
    [440, 554, 659, 880].forEach((f, i) => {
      this.tone(f, f * 1.03, 0.12, 'triangle', 0.11, i * 0.055);
    });
  }

  public hatch() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      this.tone(f, f * 1.02, 0.18, 'triangle', 0.12, i * 0.065);
    });
  }

  public rebirth() {
    [262, 330, 392, 523, 659, 784, 1046].forEach((f, i) => {
      this.tone(f, f * 1.05, 0.25, 'sine', 0.13, i * 0.07);
    });
  }

  public error() {
    this.tone(180, 120, 0.12, 'square', 0.08);
  }
}

export const sound3d = new Sound3D();
