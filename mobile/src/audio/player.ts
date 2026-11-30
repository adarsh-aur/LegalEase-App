import { Platform } from 'react-native';
import { createAudioPlayer } from 'expo-audio';
import { resolveUrl } from '../api/client';

export class LegalAudioPlayer {
  private player: any = null;
  private htmlAudio: any = null;
  private onStatusChange?: (isPlaying: boolean) => void;

  constructor(onStatusChange?: (isPlaying: boolean) => void) {
    this.onStatusChange = onStatusChange;
  }

  async loadAndPlay(audioUrl: string): Promise<void> {
    await this.stop();
    const resolvedUrl = resolveUrl(audioUrl);

    // Web Implementation using HTML5 Audio element
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof (window as any).Audio !== 'undefined') {
      try {
        const audio = new (window as any).Audio(resolvedUrl);
        this.htmlAudio = audio;

        audio.onplay = () => {
          if (this.onStatusChange) this.onStatusChange(true);
        };
        audio.onpause = () => {
          if (this.onStatusChange) this.onStatusChange(false);
        };
        audio.onended = () => {
          if (this.onStatusChange) this.onStatusChange(false);
        };
        audio.onerror = (e: any) => {
          console.warn('HTML5 Audio playback error:', e);
          if (this.onStatusChange) this.onStatusChange(false);
        };

        await audio.play();
        if (this.onStatusChange) {
          this.onStatusChange(true);
        }
        return;
      } catch (webErr) {
        console.warn('HTML5 Audio play rejected or failed:', webErr);
        if (this.onStatusChange) this.onStatusChange(false);
        throw webErr;
      }
    }

    // Native iOS / Android Implementation
    try {
      this.player = createAudioPlayer({ uri: resolvedUrl });
      this.player.addListener('playbackStatusUpdate', (status: any) => {
        if (this.onStatusChange) {
          this.onStatusChange(Boolean(status?.isPlaying));
        }
      });
      this.player.play();
      if (this.onStatusChange) {
        this.onStatusChange(true);
      }
    } catch (err) {
      console.warn('Native Audio playback error:', err);
    }
  }

  pause(): void {
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
      } catch {}
      if (this.onStatusChange) this.onStatusChange(false);
      return;
    }
    if (this.player) {
      this.player.pause();
      if (this.onStatusChange) this.onStatusChange(false);
    }
  }

  play(): void {
    if (this.htmlAudio) {
      this.htmlAudio.play().catch(() => {});
      if (this.onStatusChange) this.onStatusChange(true);
      return;
    }
    if (this.player) {
      this.player.play();
      if (this.onStatusChange) this.onStatusChange(true);
    }
  }

  async replay(): Promise<void> {
    if (this.htmlAudio) {
      try {
        this.htmlAudio.currentTime = 0;
        await this.htmlAudio.play();
        if (this.onStatusChange) this.onStatusChange(true);
      } catch {}
      return;
    }
    if (this.player) {
      await this.player.seekTo(0);
      this.player.play();
      if (this.onStatusChange) this.onStatusChange(true);
    }
  }

  async stop(): Promise<void> {
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
        this.htmlAudio.currentTime = 0;
      } catch {}
      this.htmlAudio = null;
      if (this.onStatusChange) this.onStatusChange(false);
      return;
    }
    if (this.player) {
      try {
        this.player.pause();
        this.player.release();
      } catch {}
      this.player = null;
      if (this.onStatusChange) this.onStatusChange(false);
    }
  }
}
