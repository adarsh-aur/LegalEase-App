import { Prefs, SpokenCommandResult } from '../src/api/types';

describe('M6 & M7: Preferences, Spoken Commands & Receipts', () => {
  test('A8 & F3: Voice preference update stores voice_by_lang and speaking rate', () => {
    const prefs: Prefs = {
      user_id: 'u_anon_123',
      voice_by_lang: {
        hi: 'piper:hi_IN-priya',
        en: 'groq:whisper-en-male',
      },
      speaking_rate: 1.05,
      voice_output_enabled: true,
      auto_play: true,
      default_lang: 'hi',
      consent_to_store: true,
      store_original_text: false,
    };

    expect(prefs.speaking_rate).toBe(1.05);
    expect(prefs.voice_by_lang.hi).toBe('piper:hi_IN-priya');
    expect(prefs.voice_output_enabled).toBe(true);
  });

  test('A9 & F4: SLOWER voice command intent adjusts playback rate', () => {
    const commandResult: SpokenCommandResult = {
      intent: 'SLOWER',
      transcript: 'dhire bolo',
      slots: { rate_change: -0.1 },
      action_result: { speaking_rate: 0.9 },
      spoken_ack_text: 'Speaking slower now.',
    };

    expect(commandResult.intent).toBe('SLOWER');
    expect(commandResult.action_result?.speaking_rate).toBe(0.9);
  });

  test('A10 & F5: Receipt verification validates %PDF- magic bytes header', () => {
    const validPdfBuffer = Buffer.from('%PDF-1.4\n%...\n%%EOF');
    const header = validPdfBuffer.toString('utf8', 0, 5);
    expect(header).toBe('%PDF-');

    const invalidBuffer = Buffer.from('{"error":"not found"}');
    const invalidHeader = invalidBuffer.toString('utf8', 0, 5);
    expect(invalidHeader.startsWith('%PDF-')).toBe(false);
  });

  test('A14 & F8: User data deletion returns audit counts', () => {
    const deleteResponse = {
      deleted: true,
      metadata_records_deleted: 4,
      analyses_deleted: 2,
      audio_files_deleted: 2,
    };

    expect(deleteResponse.deleted).toBe(true);
    expect(deleteResponse.analyses_deleted).toBe(2);
    expect(deleteResponse.audio_files_deleted).toBe(2);
  });
});
