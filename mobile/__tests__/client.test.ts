import { fixHost, defaultBaseUrl } from '../src/api/client';
import { ApiError } from '../src/api/errors';

describe('API Client & Host Resolution (§7.1, §7.2, §7.4 & §12.1)', () => {
  test('fixHost replaces 127.0.0.1 or localhost with BASE host when BASE is remote', () => {
    const remoteBase = 'http://192.168.1.100:8000';
    const loopbackAudioUrl = 'http://127.0.0.1:8000/audio/aud_123.wav';
    const localhostReceiptUrl = 'http://localhost:8000/receipt/rec_456/download';

    expect(fixHost(loopbackAudioUrl, remoteBase)).toBe('http://192.168.1.100:8000/audio/aud_123.wav');
    expect(fixHost(localhostReceiptUrl, remoteBase)).toBe(
      'http://192.168.1.100:8000/receipt/rec_456/download'
    );
  });

  test('fixHost leaves URLs unchanged when BASE itself is loopback', () => {
    const loopbackBase = 'http://127.0.0.1:8000';
    const audioUrl = 'http://127.0.0.1:8000/audio/aud_123.wav';

    expect(fixHost(audioUrl, loopbackBase)).toBe(audioUrl);
  });

  test('defaultBaseUrl returns fallback localhost or env URL', () => {
    const url = defaultBaseUrl();
    expect(url).toBeDefined();
    expect(typeof url).toBe('string');
    expect(url.startsWith('http')).toBe(true);
  });

  test('ApiError correctly normalizes error fields', () => {
    const err = new ApiError({
      status: 503,
      code: 'KEY_NOT_SET',
      message: 'Feature off because key is not set',
      needs: 'GROQ_API_KEY',
      requestId: 'req_xyz789',
    });

    expect(err.status).toBe(503);
    expect(err.code).toBe('KEY_NOT_SET');
    expect(err.needs).toBe('GROQ_API_KEY');
    expect(err.requestId).toBe('req_xyz789');
    expect(err.message).toBe('Feature off because key is not set');
  });
});
