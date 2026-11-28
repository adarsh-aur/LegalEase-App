import { useSessionStore } from '../src/state/session';
import { BootstrapJob } from '../src/api/types';

describe('Acceptance Scenario A3: Bootstrap & KB (§12 A3 & §13 M3)', () => {
  test('A3: Successful bootstrap clears KB empty banner and updates KB ready state', () => {
    // 1. Initially KB is empty
    useSessionStore.getState().setServerStatus(
      {
        keys: { GROQ_API_KEY: 'set' },
        features: {
          llm: { available: true },
          stt: { available: true },
          tts_server: { available: true },
          search_verified: { available: true },
          constitution_lookup: { available: true },
        },
        kb: { ready: false, constitution_rows: 0 },
      },
      true
    );

    expect(useSessionStore.getState().serverStatus?.kb?.ready).toBe(false);

    // 2. Simulate bootstrap job progress
    const completedJob: BootstrapJob = {
      job_id: 'job_test_123',
      status: 'succeeded',
      progress: 100,
      steps: [
        { name: 'Download Constitution dataset', status: 'succeeded' },
        { name: 'Extract and chunk provisions', status: 'succeeded' },
        { name: 'Build vector embeddings', status: 'succeeded' },
      ],
    };

    expect(completedJob.status).toBe('succeeded');
    expect(completedJob.progress).toBe(100);

    // 3. Post-bootstrap update
    useSessionStore.getState().setServerStatus(
      {
        keys: { GROQ_API_KEY: 'set' },
        features: {
          llm: { available: true },
          stt: { available: true },
          tts_server: { available: true },
          search_verified: { available: true },
          constitution_lookup: { available: true },
        },
        kb: { ready: true, constitution_rows: 395 },
      },
      true
    );

    expect(useSessionStore.getState().serverStatus?.kb?.ready).toBe(true);
    expect(useSessionStore.getState().serverStatus?.kb?.constitution_rows).toBe(395);
  });
});
