import { Platform } from 'react-native';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';

let activeRecorder: any = null;
let recordingStartTime = 0;
let webSpeechRecognition: any = null;
let webMediaRecorder: any = null;
let webAudioChunks: Blob[] = [];

export interface LiveSpeechListener {
  (transcript: string, isFinal: boolean): void;
}

export async function requestMicPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        // Close test tracks immediately
        stream.getTracks().forEach((track) => track.stop());
        return true;
      }
      return true;
    } catch {
      return false;
    }
  }

  try {
    const { granted } = await AudioModule.requestRecordingPermissionsAsync();
    return granted;
  } catch {
    return false;
  }
}

/**
 * Starts audio recording.
 * Supports an optional onLiveTranscript callback for real-time speech-to-text.
 */
export async function startAudioRecording(
  langCode: string = 'en-IN',
  onLiveTranscript?: LiveSpeechListener
): Promise<any> {
  const granted = await requestMicPermissions();
  if (!granted) {
    throw new Error('MIC_DENIED');
  }

  recordingStartTime = Date.now();

  // Web implementation
  if (Platform.OS === 'web') {
    // 1. Try Web Speech API for real-time transcription
    const SpeechRecognition =
      (typeof window !== 'undefined' &&
        ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) ||
      null;

    if (SpeechRecognition && onLiveTranscript) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = getWebSpeechLang(langCode);

        recognition.onresult = (event: any) => {
          let interim = '';
          let final = '';
          for (let i = 0; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              final += event.results[i][0].transcript;
            } else {
              interim += event.results[i][0].transcript;
            }
          }
          const text = (final || interim).trim();
          if (text) {
            onLiveTranscript(text, Boolean(final));
          }
        };

        recognition.onerror = () => {
          // Keep recording even if speech recognition has error
        };

        recognition.start();
        webSpeechRecognition = recognition;
      } catch (err) {
        console.warn('Web Speech Recognition init error:', err);
      }
    }

    // 2. Also start MediaRecorder to capture audio blob
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        webAudioChunks = [];
        const mediaRecorder = new (window as any).MediaRecorder(stream);
        mediaRecorder.ondataavailable = (e: any) => {
          if (e.data.size > 0) webAudioChunks.push(e.data);
        };
        mediaRecorder.start();
        webMediaRecorder = mediaRecorder;
      }
    } catch (e) {
      console.warn('Web MediaRecorder error:', e);
    }

    return true;
  }

  // Native iOS / Android implementation
  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
  });

  const OPTS = {
    ...RecordingPresets.HIGH_QUALITY,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 64000,
  };

  const recorder = new (AudioModule as any).AudioRecorder(OPTS);
  await recorder.prepareToRecordAsync();
  recorder.record();
  activeRecorder = recorder;
  return recorder;
}

/**
 * Stops audio recording and returns the audio URI or blob URL.
 */
export async function stopAudioRecording(): Promise<string | null> {
  const elapsedMs = Date.now() - recordingStartTime;
  if (elapsedMs < 600) {
    throw new Error('TOO_SHORT');
  }

  // Stop web speech recognition if running
  if (webSpeechRecognition) {
    try {
      webSpeechRecognition.stop();
    } catch {}
    webSpeechRecognition = null;
  }

  // Web MediaRecorder stop
  if (Platform.OS === 'web') {
    if (webMediaRecorder && webMediaRecorder.state !== 'inactive') {
      try {
        webMediaRecorder.stop();
        webMediaRecorder.stream.getTracks().forEach((track: any) => track.stop());
      } catch {}
      webMediaRecorder = null;
    }
    return 'web_audio_recording';
  }

  // Native stop
  if (!activeRecorder) return null;

  try {
    await activeRecorder.stop();
    await setAudioModeAsync({ allowsRecording: false });

    const uri = activeRecorder.uri;
    activeRecorder = null;
    return uri;
  } catch (err: any) {
    activeRecorder = null;
    await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    throw err;
  }
}

export async function cleanupAudioFile(fileUri: string | null): Promise<void> {
  if (!fileUri || fileUri === 'web_audio_recording') return;
  try {
    const info = await FileSystem.getInfoAsync(fileUri);
    if (info.exists) {
      await FileSystem.deleteAsync(fileUri, { idempotent: true });
    }
  } catch {}
}

function getWebSpeechLang(code: string): string {
  const map: Record<string, string> = {
    en: 'en-IN',
    hi: 'hi-IN',
    bn: 'bn-IN',
    mr: 'mr-IN',
    kn: 'kn-IN',
    ml: 'ml-IN',
  };
  return map[code] || 'en-IN';
}
