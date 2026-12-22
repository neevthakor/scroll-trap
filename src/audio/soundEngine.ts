import type { DayBand, SoundCue } from '../game/types';

/**
 * Pure Web Audio API synthesizer. Zero external audio assets.
 * Automatically unlocks on the first user gesture and respects mute state.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private holdOsc: OscillatorNode | null = null;
  private holdGain: GainNode | null = null;
  private lastHeartbeatAt = 0;
  private lastWorkTickAt = 0;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.35, this.ctx.currentTime, 0.02);
    }
    if (muted) {
      this.stopHoldTone();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.35;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore browser autoplay rejection before gesture
      });
    }
  }

  private getReadyContext(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      return null;
    }
    return { ctx: this.ctx, out: this.masterGain };
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    volume = 0.25,
    endFreq?: number,
    delaySec = 0
  ): void {
    const ready = this.getReadyContext();
    if (!ready) return;
    const { ctx, out } = ready;
    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.015, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(out);
    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  }

  playCue(cue: SoundCue): void {
    if (cue.type === 'feed_reveal') {
      // Go completely silent first so the reveal hits hard.
      this.silenceAll();
      return;
    }

    switch (cue.type) {
      case 'click':
        this.playTone(520, 0.055, 'triangle', 0.14, 420);
        break;
      case 'notif_spawn':
        this.playNotification(cue.band);
        break;
      case 'notif_buzz':
        this.playTone(155, 0.09, 'sawtooth', 0.09, 130, 0);
        this.playTone(145, 0.09, 'sawtooth', 0.09, 120, 0.12);
        break;
      case 'notif_dismiss':
        this.playTone(620, 0.07, 'sine', 0.18, 920);
        break;
      case 'feed_enter':
        // Alluring whoosh-pop pulling player into the Feed
        this.playTone(220, 0.16, 'sine', 0.24, 520, 0);
        this.playTone(440, 0.18, 'triangle', 0.16, 660, 0.06);
        break;
      case 'feed_swipe': {
        // Crisp, addictive bubble pop rising slightly with swipe streak
        const semitones = Math.min(10, cue.count % 12);
        const baseFreq = 360 * Math.pow(2, semitones / 18);
        this.playTone(baseFreq, 0.08, 'sine', 0.24, baseFreq * 1.65);
        this.playTone(baseFreq * 1.8, 0.04, 'triangle', 0.08, baseFreq * 2.2, 0.02);
        break;
      }
      case 'task_complete':
        this.playTone(523.25, 0.18, 'triangle', 0.22, undefined, 0);
        this.playTone(659.25, 0.18, 'triangle', 0.22, undefined, 0.09);
        this.playTone(783.99, 0.34, 'triangle', 0.26, undefined, 0.18);
        break;
      case 'ability_two_min':
        this.playTone(440, 0.09, 'triangle', 0.2, 660, 0);
        this.playTone(660, 0.14, 'sine', 0.16, 880, 0.06);
        break;
      case 'ability_focus':
        this.playTone(261.63, 0.45, 'sine', 0.16);
        this.playTone(392.0, 0.45, 'sine', 0.12, undefined, 0.04);
        this.playTone(523.25, 0.55, 'sine', 0.1, undefined, 0.08);
        break;
      case 'ability_break':
        this.playTone(392, 0.28, 'sine', 0.14, 329.63, 0);
        this.playTone(293.66, 0.36, 'sine', 0.14, 261.63, 0.18);
        break;
      case 'ability_phone_away':
        this.playTone(320, 0.1, 'triangle', 0.18, 180, 0);
        this.playTone(587.33, 0.28, 'sine', 0.15, undefined, 0.09);
        break;
      case 'task_switch':
        this.playTone(290, 0.1, 'sine', 0.14, 210);
        break;
      case 'final_decision':
        this.playTone(329.63, 0.28, 'sine', 0.18);
        this.playTone(261.63, 0.42, 'sine', 0.16, undefined, 0.18);
        break;
      case 'day_end':
        if (cue.slept) {
          this.playTone(261.63, 0.5, 'sine', 0.18);
          this.playTone(329.63, 0.55, 'sine', 0.16, undefined, 0.12);
          this.playTone(392.0, 0.7, 'sine', 0.14, undefined, 0.24);
        } else {
          this.playTone(220, 0.4, 'triangle', 0.18, 165);
          this.playTone(165, 0.55, 'sine', 0.16, 110, 0.18);
        }
        break;
    }
  }

  private playNotification(band: DayBand): void {
    if (band === 'morning') {
      this.playTone(660, 0.11, 'sine', 0.14, 720);
    } else if (band === 'afternoon') {
      this.playTone(740, 0.09, 'triangle', 0.16, 880, 0);
      this.playTone(987, 0.12, 'sine', 0.12, undefined, 0.09);
    } else {
      this.playTone(880, 0.08, 'triangle', 0.18, 700, 0);
      this.playTone(987, 0.08, 'triangle', 0.18, 1080, 0.08);
    }
  }

  playWorkPulse(nowMs: number): void {
    if (nowMs - this.lastWorkTickAt < 380) return;
    this.lastWorkTickAt = nowMs;
    this.playTone(280, 0.035, 'sine', 0.045, 320);
  }

  playHeartbeat(nowMs: number, urgency: number): void {
    const interval = Math.max(580, 1050 - urgency * 420);
    if (nowMs - this.lastHeartbeatAt < interval) return;
    this.lastHeartbeatAt = nowMs;
    const vol = 0.09 + urgency * 0.09;
    this.playTone(58, 0.14, 'sine', vol, 40, 0);
    this.playTone(52, 0.12, 'sine', vol * 0.72, 36, 0.19);
  }

  updateHoldTone(active: boolean, progress01: number): void {
    if (!active || this.muted) {
      this.stopHoldTone();
      return;
    }
    const ready = this.getReadyContext();
    if (!ready) return;
    const { ctx, out } = ready;
    if (!this.holdOsc || !this.holdGain) {
      this.holdOsc = ctx.createOscillator();
      this.holdGain = ctx.createGain();
      this.holdOsc.type = 'sine';
      this.holdOsc.frequency.value = 180;
      this.holdGain.gain.value = 0.0001;
      this.holdOsc.connect(this.holdGain);
      this.holdGain.connect(out);
      this.holdOsc.start();
    }
    const freq = 180 + progress01 * 210;
    const vol = 0.05 + progress01 * 0.1;
    this.holdOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.04);
    this.holdGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.04);
  }

  stopHoldTone(): void {
    if (this.holdOsc && this.holdGain && this.ctx) {
      try {
        this.holdGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.02);
        this.holdOsc.stop(this.ctx.currentTime + 0.06);
      } catch {
        // Already stopped
      }
    }
    this.holdOsc = null;
    this.holdGain = null;
  }

  silenceAll(): void {
    this.stopHoldTone();
  }
}

export const soundEngine = new SoundEngine();
