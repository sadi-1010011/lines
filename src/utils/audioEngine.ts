import type { AudioCustomization, AudioMood, QuoteCard } from '../types';

interface ChordProgression {
  chords: number[][];
  stepSeconds: number;
  wave: OscillatorType;
  filterHz: number;
  detuneCents: number;
  rainLevel: number;
  subOctave: boolean;
}

export interface AudioPlayOptions {
  customUrl?: string;
  customization?: AudioCustomization;
}

const MOOD_PROFILES: Record<AudioMood, ChordProgression> = {
  'rain-rhodes': {
    // Dm9 -> Bbmaj7 -> Gm9 -> A7sus4
    chords: [
      [146.83, 220.0, 261.63, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [196.0, 233.08, 293.66, 349.23],
      [110.0, 164.81, 220.0, 293.66],
    ],
    stepSeconds: 3.6,
    wave: 'triangle',
    filterHz: 780,
    detuneCents: 6,
    rainLevel: 0.032,
    subOctave: false,
  },
  'midnight-piano': {
    // Am9 -> Fmaj7 -> Cmaj7 -> Em7
    chords: [
      [220.0, 261.63, 329.63, 493.88],
      [174.61, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 329.63],
      [164.81, 196.0, 246.94, 293.66],
    ],
    stepSeconds: 4.0,
    wave: 'sine',
    filterHz: 1100,
    detuneCents: 3,
    rainLevel: 0.015,
    subOctave: false,
  },
  'cinematic-swell': {
    // Dmaj7 -> Bm7 -> Gmaj7 -> Asus4
    chords: [
      [146.83, 220.0, 277.18, 369.99],
      [123.47, 185.0, 220.0, 293.66],
      [196.0, 246.94, 293.66, 369.99],
      [110.0, 164.81, 220.0, 293.66],
    ],
    stepSeconds: 3.8,
    wave: 'triangle',
    filterHz: 960,
    detuneCents: 9,
    rainLevel: 0.012,
    subOctave: true,
  },
  'villain-pulse': {
    // C#m -> A -> F#m -> G#sus4 (dark, poised, low harmonic center)
    chords: [
      [138.59, 164.81, 207.65, 277.18],
      [110.0, 164.81, 207.65, 246.94],
      [92.5, 138.59, 185.0, 220.0],
      [103.83, 155.56, 207.65, 246.94],
    ],
    stepSeconds: 3.5,
    wave: 'sawtooth',
    filterHz: 420,
    detuneCents: 11,
    rainLevel: 0.018,
    subOctave: true,
  },
  'cozy-lofi': {
    // Ebmaj7 -> Cm9 -> Fm9 -> Bb13
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [130.81, 155.56, 196.0, 293.66],
      [174.61, 207.65, 261.63, 349.23],
      [116.54, 174.61, 207.65, 293.66],
    ],
    stepSeconds: 3.4,
    wave: 'triangle',
    filterHz: 720,
    detuneCents: 7,
    rainLevel: 0.026,
    subOctave: false,
  },
};

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private stepTimer: number | null = null;
  private currentMood: AudioMood = 'rain-rhodes';
  private currentCustomUrl: string | undefined = undefined;
  private currentCustomization: AudioCustomization | undefined = undefined;
  private chordIndex = 0;
  private isPlaying = false;
  private customAudioEl: HTMLAudioElement | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private stopCustomAudioElement(): void {
    if (this.customAudioEl) {
      try {
        this.customAudioEl.pause();
        this.customAudioEl.src = '';
      } catch {
        // Ignore cleanup errors
      }
      this.customAudioEl = null;
    }
  }

  private stopSynthLayers(): void {
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
    this.stopRainTexture();
  }

  private startRainTexture(level: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    this.stopRainTexture();
    if (level <= 0.001) return;

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    nGain.gain.linearRampToValueAtTime(level, ctx.currentTime + 1.0);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(master);
    noise.start();

    this.noiseNode = noise;
    this.noiseGain = nGain;
  }

  private stopRainTexture(): void {
    if (this.noiseNode) {
      try {
        this.noiseNode.stop();
        this.noiseNode.disconnect();
      } catch {
        // Ignore already stopped source
      }
      this.noiseNode = null;
    }
    if (this.noiseGain) {
      try {
        this.noiseGain.disconnect();
      } catch {
        // Ignore
      }
      this.noiseGain = null;
    }
  }

  private scheduleChord(): void {
    if (!this.isPlaying || this.currentCustomUrl || !this.ctx || !this.masterGain) return;

    const profile = MOOD_PROFILES[this.currentMood];
    const custom = this.currentCustomization;
    const duration = custom?.stepSeconds ?? profile.stepSeconds;
    const filterHz = custom?.filterHz ?? profile.filterHz;

    const chord = profile.chords[this.chordIndex % profile.chords.length];
    this.chordIndex = (this.chordIndex + 1) % profile.chords.length;

    const now = this.ctx.currentTime;

    const chordFilter = this.ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.setValueAtTime(filterHz, now);
    chordFilter.Q.setValueAtTime(0.6, now);

    const chordGain = this.ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(0.095, now + 0.85);
    chordGain.gain.setValueAtTime(0.082, now + Math.max(0.95, duration - 0.9));
    chordGain.gain.linearRampToValueAtTime(0.0001, now + duration + 0.45);

    chordFilter.connect(chordGain);
    chordGain.connect(this.masterGain);

    chord.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = profile.wave;
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(
        (idx % 2 === 0 ? 1 : -1) * profile.detuneCents,
        now
      );

      const voiceGain = this.ctx.createGain();
      voiceGain.gain.setValueAtTime(0.22 / chord.length, now);

      osc.connect(voiceGain);
      voiceGain.connect(chordFilter);

      osc.start(now + idx * 0.045);
      osc.stop(now + duration + 0.55);
    });

    if (profile.subOctave && chord[0]) {
      const subOsc = this.ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(chord[0] * 0.5, now);
      const subGain = this.ctx.createGain();
      subGain.gain.setValueAtTime(0.09, now);
      subOsc.connect(subGain);
      subGain.connect(chordFilter);
      subOsc.start(now);
      subOsc.stop(now + duration + 0.55);
    }

    this.stepTimer = window.setTimeout(() => {
      this.scheduleChord();
    }, duration * 1000);
  }

  public async play(mood: AudioMood, options?: AudioPlayOptions): Promise<boolean> {
    const customUrl = options?.customUrl?.trim() || undefined;
    const customization = options?.customization;
    const targetVolume = Math.min(1, Math.max(0.05, customization?.volume ?? 0.85));

    const sameConfig =
      this.isPlaying &&
      this.currentMood === mood &&
      this.currentCustomUrl === customUrl &&
      JSON.stringify(this.currentCustomization || {}) ===
        JSON.stringify(customization || {});

    if (sameConfig) {
      return true;
    }

    this.currentMood = mood;
    this.currentCustomUrl = customUrl;
    this.currentCustomization = customization;
    this.isPlaying = true;

    if (customUrl && typeof Audio !== 'undefined') {
      this.stopSynthLayers();
      this.stopCustomAudioElement();

      try {
        const audio = new Audio(customUrl);
        audio.loop = true;
        audio.crossOrigin = 'anonymous';
        audio.volume = targetVolume;
        this.customAudioEl = audio;
        await audio.play();
        return true;
      } catch {
        // Fallback smoothly to procedural synth mood if custom track fails
        this.stopCustomAudioElement();
        this.currentCustomUrl = undefined;
      }
    } else {
      this.stopCustomAudioElement();
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      this.isPlaying = false;
      return false;
    }

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }

    this.chordIndex = 0;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(0.0001, this.masterGain.gain.value),
      now
    );
    this.masterGain.gain.linearRampToValueAtTime(targetVolume, now + 0.75);

    const rainLevel = customization?.rainLevel ?? MOOD_PROFILES[mood].rainLevel;
    this.startRainTexture(rainLevel);
    this.scheduleChord();
    return true;
  }

  public setMood(mood: AudioMood, options?: AudioPlayOptions): void {
    this.currentMood = mood;
    this.currentCustomUrl = options?.customUrl?.trim() || undefined;
    this.currentCustomization = options?.customization;
    if (this.isPlaying) {
      void this.play(mood, options);
    }
  }

  public setQuoteAudio(
    quote: Pick<QuoteCard, 'audioMood' | 'customAudioUrl' | 'audioCustomization'>,
    manualMood?: AudioMood | null
  ): void {
    const mood = manualMood || quote.audioMood;
    const options: AudioPlayOptions | undefined = manualMood
      ? undefined
      : {
          customUrl: quote.customAudioUrl,
          customization: quote.audioCustomization,
        };
    if (this.isPlaying) {
      void this.play(mood, options);
    } else {
      this.currentMood = mood;
      this.currentCustomUrl = options?.customUrl;
      this.currentCustomization = options?.customization;
    }
  }

  public stop(): void {
    this.isPlaying = false;
    this.stopCustomAudioElement();

    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(0.0001, this.masterGain.gain.value),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    }

    window.setTimeout(() => {
      if (!this.isPlaying) {
        this.stopRainTexture();
      }
    }, 500);
  }
}

export const ambientAudio = new AmbientAudioEngine();
