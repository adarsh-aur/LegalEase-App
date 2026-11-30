import { fixHost, defaultBaseUrl, resolveUrl, request } from '../src/api/client';
import { ApiError } from '../src/api/errors';
import { useSettingsStore } from '../src/state/settings';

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

  test('resolveUrl resolves relative paths with active base URL', () => {
    useSettingsStore.setState({ serverUrlOverride: 'http://h:8000' });
    expect(resolveUrl('/audio/a1')).toBe('http://h:8000/audio/a1');
    useSettingsStore.setState({ serverUrlOverride: null });
  });

  test('unwraps FastAPI error envelope with code and needs', async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
      headers: { get: () => 'application/json' },
      json: async () => ({
        detail: { code: 'KEY_NOT_SET', message: 'Key not set', needs: 'GROQ_API_KEY' },
      }),
    } as any);

    try {
      await expect(request('/test-error')).rejects.toMatchObject({
        status: 503,
        code: 'KEY_NOT_SET',
        needs: 'GROQ_API_KEY',
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  test('unwraps FastAPI 422 validation error array into VALIDATION_ERROR', async () => {
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 422,
      headers: { get: () => 'application/json' },
      json: async () => ({
        detail: [{ msg: 'bad field value' }],
      }),
    } as any);

    try {
      await expect(request('/test-val')).rejects.toMatchObject({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'bad field value',
      });
    } finally {
      global.fetch = originalFetch;
    }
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
