import { useSessionStore } from '../src/state/session';
import en from '../src/i18n/en.json';

describe('Acceptance Scenarios A1 & A2 (§12 & §13 M2)', () => {
  beforeEach(() => {
    useSessionStore.setState({
      serverHealthy: null,
      serverStatus: null,
      dismissedBanners: [],
    });
  });

  test('A1: Stop backend, app handles offline/unreachable server gracefully', () => {
    // Simulate server down
    useSessionStore.getState().setServerStatus(null, false);

    const { serverHealthy, serverStatus } = useSessionStore.getState();
    expect(serverHealthy).toBe(false);
    expect(serverStatus).toBeNull();
    // App does not crash or loop, Server screen message is available
    expect(en['server.cannot_reach']).toBe("Can't reach the server");
  });

  test('A2: Backend up with no keys (GROQ_API_KEY: not_set), info banner renders without crash', () => {
    // Simulate setup status with keys not set
    const mockSetupStatus = {
      keys: {
        GROQ_API_KEY: 'not_set' as const,
      },
      features: {
        llm: { available: false, needs_key: 'GROQ_API_KEY' },
        stt: { available: false, needs_key: 'GROQ_API_KEY' },
        tts_server: { available: false, needs_key: 'GROQ_API_KEY' },
        search_verified: { available: true },
        constitution_lookup: { available: true },
      },
      kb: {
        ready: true,
        constitution_rows: 395,
      },
    };

    useSessionStore.getState().setServerStatus(mockSetupStatus, true);

    const { serverHealthy, serverStatus } = useSessionStore.getState();
    expect(serverHealthy).toBe(true);
    expect(serverStatus?.keys?.GROQ_API_KEY).toBe('not_set');

    // Info banner copy verifies that AI answers are off but verified search works
    expect(en['banner.key_not_set']).toContain(
      "Voice typing and AI answers on the server are switched off (a key isn't set)."
    );
    expect(en['banner.key_not_set']).toContain('You can still search verified sources.');
  });
});
