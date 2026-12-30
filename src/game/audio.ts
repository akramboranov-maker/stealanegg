import { GameSettings, RadioStation, WeatherType } from './types';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenPhase = 0;

  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  private radioTimer = 0;
  private radioStep = 0;
  private unlocked = false;

  public unlock() {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Engine continuous oscillator
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 240;
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.sfxGain);
      this.engineOsc.start();

      // Police siren oscillator
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenGain = this.ctx.createGain();
      this.sirenOsc.type = 'triangle';
      this.sirenOsc.frequency.value = 600;
      this.sirenGain.gain.value = 0;
      this.sirenOsc.connect(this.sirenGain);
      this.sirenGain.connect(this.sfxGain);
      this.sirenOsc.start();

      // Rain white noise buffer
      const bufSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.rainNode = this.ctx.createBufferSource();
      this.rainNode.buffer = noiseBuf;
      this.rainNode.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1100;
      rainFilter.Q.value = 0.6;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;
      this.rainNode.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.sfxGain);
      this.rainNode.start();

      this.unlocked = true;
    } catch {
      // Audio unavailable
    }
  }

  public updateContinuous(
    dt: number,
    settings: GameSettings,
    inVehicle: boolean,
    speedRatio: number,
    isWanted: boolean,
    weather: WeatherType,
    radio: RadioStation,
    isPlaying: boolean
  ) {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.muted ? 0 : 1, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume * 0.4, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume * 0.5, now, 0.05);

    // Engine hum
    if (this.engineOsc && this.engineGain) {
      if (isPlaying && inVehicle) {
        const freq = 52 + Math.abs(speedRatio) * 140;
        this.engineOsc.frequency.setTargetAtTime(freq, now, 0.08);
        this.engineGain.gain.setTargetAtTime(0.06 + Math.abs(speedRatio) * 0.07, now, 0.08);
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.1);
      }
    }

    // Siren wail
    if (this.sirenOsc && this.sirenGain) {
      if (isPlaying && isWanted) {
        this.sirenPhase += dt * 3.8;
        const wail = 620 + Math.sin(this.sirenPhase) * 240;
        this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.04);
        this.sirenGain.gain.setTargetAtTime(0.028, now, 0.12);
      } else {
        this.sirenGain.gain.setTargetAtTime(0, now, 0.12);
      }
    }

    // Rain ambience
    if (this.rainGain) {
      const targetRain = isPlaying && (weather === 'rainy' || weather === 'thunderstorm') ? (weather === 'thunderstorm' ? 0.08 : 0.045) : 0;
      this.rainGain.gain.setTargetAtTime(targetRain, now, 0.3);
    }

    // Procedural Radio Station Sequencer
    if (radio.bpm > 0 && radio.notes.length > 0) {
      const beatDur = 60 / radio.bpm / 2;
      this.radioTimer += dt;
      if (this.radioTimer >= beatDur) {
        this.radioTimer -= beatDur;
        const note = radio.notes[this.radioStep % radio.notes.length];
        const bassNote = radio.bass[Math.floor(this.radioStep / 2) % radio.bass.length];
        this.playRadioNote(note, beatDur * 0.8, 'triangle', 0.16);
        if (this.radioStep % 2 === 0 && bassNote) {
          this.playRadioNote(bassNote, beatDur * 1.6, 'sawtooth', 0.12);
        }
        this.radioStep++;
      }
    }
  }

  private playRadioNote(freq: number, dur: number, type: OscillatorType, vol: number) {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = type === 'sawtooth' ? 420 : 1200;
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(f);
    f.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playSfx(kind: 'click' | 'footstep' | 'punch' | 'blaster' | 'hit' | 'crash' | 'cash' | 'mission' | 'horn' | 'door' | 'pickup' | 'thunder' | 'splash' | 'levelup') {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;

    const tone = (type: OscillatorType, f1: number, f2: number, dur: number, vol = 0.2) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    };

    switch (kind) {
      case 'click':
        tone('square', 520, 320, 0.06, 0.1);
        break;
      case 'footstep':
        tone('triangle', 120 + Math.random() * 40, 65, 0.05, 0.06);
        break;
      case 'punch':
        tone('sawtooth', 190, 55, 0.11, 0.22);
        break;
      case 'blaster':
        tone('sawtooth', 780, 160, 0.14, 0.2);
        break;
      case 'hit':
        tone('square', 220, 60, 0.09, 0.22);
        break;
      case 'crash':
        tone('sawtooth', 110, 28, 0.28, 0.3);
        break;
      case 'horn':
        tone('square', 340, 330, 0.25, 0.18);
        break;
      case 'door':
        tone('triangle', 260, 420, 0.14, 0.14);
        break;
      case 'splash':
        tone('sine', 260, 120, 0.18, 0.14);
        break;
      case 'pickup':
        tone('sine', 520, 880, 0.16, 0.18);
        break;
      case 'cash':
        tone('triangle', 660, 990, 0.12, 0.2);
        setTimeout(() => this.playChime(1320, 0.16), 80);
        break;
      case 'mission':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          setTimeout(() => this.playChime(freq, 0.24), i * 110);
        });
        break;
      case 'levelup':
        [440, 554.37, 659.25, 880].forEach((freq, i) => {
          setTimeout(() => this.playChime(freq, 0.28), i * 90);
        });
        break;
      case 'thunder':
        tone('sawtooth', 75, 24, 0.75, 0.28);
        break;
    }
  }

  private playChime(freq: number, dur: number) {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
}
