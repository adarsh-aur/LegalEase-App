import { createAudioPlayer } from 'expo-audio';
import { fixHost } from '../api/client';

export class LegalAudioPlayer {
  private player: any = null;
  private onStatusChange?: (isPlaying: boolean) => void;

  constructor(onStatusChange?: (isPlaying: boolean) => void) {
    this.onStatusChange = onStatusChange;
  }

  async loadAndPlay(audioUrl: string): Promise<void> {
    await this.stop();
    const resolvedUrl = fixHost(audioUrl);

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
      console.warn('Audio playback error:', err);
    }
  }

  pause(): void {
    if (this.player) {
      this.player.pause();
      if (this.onStatusChange) this.onStatusChange(false);
    }
  }

  play(): void {
    if (this.player) {
      this.player.play();
      if (this.onStatusChange) this.onStatusChange(true);
    }
  }

  async replay(): Promise<void> {
    if (this.player) {
      await this.player.seekTo(0);
      this.player.play();
      if (this.onStatusChange) this.onStatusChange(true);
    }
  }

  async stop(): Promise<void> {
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
