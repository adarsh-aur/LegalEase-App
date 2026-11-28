import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';

export interface RecorderHook {
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
  isRecording: boolean;
}

let activeRecorder: any = null;
let recordingStartTime = 0;

export async function requestMicPermissions(): Promise<boolean> {
  try {
    const { granted } = await AudioModule.requestRecordingPermissionsAsync();
    return granted;
  } catch {
    return false;
  }
}

export async function startAudioRecording(): Promise<any> {
  const granted = await requestMicPermissions();
  if (!granted) {
    throw new Error('MIC_DENIED');
  }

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
  recordingStartTime = Date.now();
  return recorder;
}

export async function stopAudioRecording(): Promise<string | null> {
  if (!activeRecorder) return null;

  try {
    await activeRecorder.stop();
    await setAudioModeAsync({ allowsRecording: false });

    const elapsedMs = Date.now() - recordingStartTime;
    if (elapsedMs < 1000) {
      throw new Error('TOO_SHORT');
    }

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
  if (!fileUri) return;
  try {
    const info = await FileSystem.getInfoAsync(fileUri);
    if (info.exists) {
      await FileSystem.deleteAsync(fileUri, { idempotent: true });
    }
  } catch {
    // Ignore cleanup errors
  }
}
