import { Platform } from 'react-native';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';

export interface RecordedAudio {
  uri: string;
  blob?: Blob;
  name: string;
  type: string;
  durationMs: number;
}

let activeRecorder: any = null;
let recordingStartTime = 0;
let webSpeechRecognition: any = null;
let webMediaRecorder: any = null;
let webAudioChunks: Blob[] = [];
let webAudioMimeType = 'audio/webm';

export interface LiveSpeechListener {
  (transcript: string, isFinal: boolean): void;
}

export async function requestMicPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
 * Appends a recorded audio object (or native file descriptor) to FormData correctly
 * across Web (as a real Blob with filename) and Native (as a file object).
 */
export function appendAudioToFormData(
  formData: FormData,
  fieldName: string,
  audio: RecordedAudio | null | undefined
): void {
  if (!audio) return;

  if (Platform.OS === 'web') {
    if (audio.blob) {
      formData.append(fieldName, audio.blob, audio.name);
    } else {
      formData.append(fieldName, audio.uri);
    }
  } else {
    formData.append(fieldName, {
      uri: audio.uri,
      name: audio.name,
      type: audio.type,
    } as any);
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
    // 1. Try Web Speech API for optional real-time interim transcription display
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

        let isListening = true;

        recognition.onresult = (event: any) => {
          let interim = '';
          let final = '';
          for (let i = 0; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              final += event.results[i][0].transcript + ' ';
            } else {
              interim += event.results[i][0].transcript;
            }
          }
          const text = (final + interim).trim();
          if (text) {
            onLiveTranscript(text, Boolean(final));
          }
        };

        recognition.onerror = (e: any) => {
          // If no speech or network issue, don't crash
          console.warn('Speech recognition warning:', e?.error);
        };

        recognition.onend = () => {
          // Restart recognition if user is still recording
          if (isListening && webMediaRecorder && webMediaRecorder.state === 'recording') {
            try {
              recognition.start();
            } catch {}
          }
        };

        recognition.start();
        webSpeechRecognition = recognition;
        (recognition as any)._setIsListening = (val: boolean) => {
          isListening = val;
        };
      } catch (err) {
        console.warn('Web Speech Recognition init error:', err);
      }
    }

    // 2. Start MediaRecorder to capture real binary audio Blob for Groq Whisper
    try {
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
          },
        });

        webAudioChunks = [];

        // Determine best supported MIME type
        const preferredTypes = [
          'audio/webm;codecs=opus',
          'audio/webm',
          'audio/ogg;codecs=opus',
          'audio/ogg',
          'audio/mp4',
        ];
        let chosenMime = '';
        if (typeof (window as any).MediaRecorder !== 'undefined') {
          for (const t of preferredTypes) {
            if ((window as any).MediaRecorder.isTypeSupported(t)) {
              chosenMime = t;
              break;
            }
          }
        }
        webAudioMimeType = chosenMime || 'audio/webm';

        const options = chosenMime ? { mimeType: chosenMime } : undefined;
        const mediaRecorder = new (window as any).MediaRecorder(stream, options);

        mediaRecorder.ondataavailable = (e: any) => {
          if (e.data && e.data.size > 0) {
            webAudioChunks.push(e.data);
          }
        };

        mediaRecorder.start(100); // 100ms chunk intervals
        webMediaRecorder = mediaRecorder;
      }
    } catch (e) {
      console.warn('Web MediaRecorder start error:', e);
      throw e;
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
 * Stops audio recording and returns a RecordedAudio object containing
 * the real binary audio Blob (on Web) or URI (on Native).
 */
export async function stopAudioRecording(): Promise<RecordedAudio | null> {
  const elapsedMs = Date.now() - recordingStartTime;
  if (elapsedMs < 500) {
    // If still recording, cancel cleanly
    if (webMediaRecorder) {
      try {
        webMediaRecorder.stop();
        webMediaRecorder.stream?.getTracks?.().forEach((t: any) => t.stop());
      } catch {}
      webMediaRecorder = null;
    }
    if (webSpeechRecognition) {
      try {
        (webSpeechRecognition as any)?._setIsListening?.(false);
        webSpeechRecognition.stop();
      } catch {}
      webSpeechRecognition = null;
    }
    throw new Error('TOO_SHORT');
  }

  // Stop web speech recognition if running
  if (webSpeechRecognition) {
    try {
      (webSpeechRecognition as any)?._setIsListening?.(false);
      webSpeechRecognition.stop();
    } catch {}
    webSpeechRecognition = null;
  }

  // Web MediaRecorder stop
  if (Platform.OS === 'web') {
    if (!webMediaRecorder) return null;

    return new Promise<RecordedAudio | null>((resolve) => {
      const recorder = webMediaRecorder;
      const finish = () => {
        try {
          recorder.stream?.getTracks?.().forEach((track: any) => track.stop());
        } catch {}
        webMediaRecorder = null;

        const mime = recorder.mimeType || webAudioMimeType || 'audio/webm';
        const blob = new Blob(webAudioChunks, { type: mime });
        webAudioChunks = [];

        const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : 'webm';
        const filename = `recording.${ext}`;
        const objectUrl =
          typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(blob) : filename;

        resolve({
          uri: objectUrl,
          blob,
          name: filename,
          type: mime,
          durationMs: elapsedMs,
        });
      };

      if (recorder.state === 'inactive') {
        finish();
      } else {
        recorder.onstop = finish;
        try {
          recorder.stop();
        } catch {
          finish();
        }
      }
    });
  }

  // Native stop
  if (!activeRecorder) return null;

  try {
    await activeRecorder.stop();
    await setAudioModeAsync({ allowsRecording: false });

    const uri = activeRecorder.uri;
    activeRecorder = null;
    return {
      uri,
      name: 'recording.m4a',
      type: 'audio/m4a',
      durationMs: elapsedMs,
    };
  } catch (err: any) {
    activeRecorder = null;
    await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    throw err;
  }
}

export async function cleanupAudioFile(audio: string | RecordedAudio | null | undefined): Promise<void> {
  if (!audio) return;
  const uri = typeof audio === 'string' ? audio : audio.uri;
  if (!uri || uri === 'web_audio_recording') return;

  if (Platform.OS === 'web') {
    if (uri.startsWith('blob:') && typeof URL !== 'undefined' && URL.revokeObjectURL) {
      try {
        URL.revokeObjectURL(uri);
      } catch {}
    }
    return;
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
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
