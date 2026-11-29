import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export type SoundEffectType =
  | 'click'         // General button/dropdown tap
  | 'micStart'      // Listening initiated (Google Assistant style warm rising tone)
  | 'micEnd'        // Listening complete (pleasant descending chime)
  | 'success'       // Lawyer registered / verification successful
  | 'download';     // Document / receipt saved

class SoundEffectsService {
  private audioCtx: any = null;

  private getAudioContext(): any {
    if (Platform.OS !== 'web') return null;
    if (typeof window === 'undefined') return null;

    try {
      const AudioContextClass =
        (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!this.audioCtx && AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  /**
   * Synthesizes elegant, minimal, non-intrusive sound cues.
   * On native mobile, couples with subtle tactile Haptics for premium feel.
   */
  async play(type: SoundEffectType): Promise<void> {
    // 1. Tactile mobile feedback
    try {
      if (Platform.OS !== 'web') {
        if (type === 'click') {
          Haptics.selectionAsync().catch(() => {});
        } else if (type === 'micStart' || type === 'micEnd') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        } else if (type === 'success' || type === 'download') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
      }
    } catch {}

    // 2. Audio Chimes via WebAudio API (Works on web and mobile WebView / React Native Web)
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      if (type === 'click') {
        // Minimal wooden drop / soft click
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.04);
      } else if (type === 'micStart') {
        // Google Assistant style dual rising warm chime (520Hz -> 660Hz)
        this.playTone(ctx, 523.25, now, 0.08, 0.06);        // C5
        this.playTone(ctx, 659.25, now + 0.07, 0.12, 0.07); // E5
      } else if (type === 'micEnd') {
        // Soft confirmation chime (660Hz -> 440Hz)
        this.playTone(ctx, 659.25, now, 0.07, 0.05);        // E5
        this.playTone(ctx, 440.00, now + 0.06, 0.10, 0.05); // A4
      } else if (type === 'success') {
        // Elegant ascending legal affirmation chime (G4 -> C5 -> E5 -> G5)
        this.playTone(ctx, 392.00, now, 0.08, 0.05);        // G4
        this.playTone(ctx, 523.25, now + 0.07, 0.08, 0.06); // C5
        this.playTone(ctx, 659.25, now + 0.14, 0.08, 0.06); // E5
        this.playTone(ctx, 783.99, now + 0.21, 0.20, 0.07); // G5
      } else if (type === 'download') {
        // Crisp filing receipt slide tone
        this.playTone(ctx, 440.00, now, 0.08, 0.05);
        this.playTone(ctx, 880.00, now + 0.08, 0.15, 0.06);
      }
    } catch {}
  }

  private playTone(ctx: any, freq: number, startTime: number, duration: number, vol: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration);
  }
}

export const soundEffects = new SoundEffectsService();
