import {
  normalizeSetupStatus,
  normalizeHealth,
  normalizeIngestStatus,
  normalizeMetadataList,
  normalizeDelete,
  normalizeSearch,
  normalizeVerifyArticle,
  normalizeVerifyCase,
  normalizeVerifyCitations,
} from '../src/api/normalize';

describe('Response Normalizers (§4 M3–M8)', () => {
  test('normalizeSetupStatus maps FastAPI keys and kb fields correctly', () => {
    const rawFastApi = {
      keys: { GROQ_API_KEY: 'set', HF_TOKEN: 'not_set', KAGGLE: 'set' },
      kb: { ready: true, constitution_records: 395, case_records: 120 },
      features: { voice_input_server: { available: true } },
    };
    const norm = normalizeSetupStatus(rawFastApi);
    expect(norm.keys.GROQ_API_KEY).toBe('set');
    expect(norm.keys.HF_TOKEN).toBe('not_set');
    expect(norm.keys.KAGGLE_KEY).toBe('set');
    expect(norm.kb.ready).toBe(true);
    expect(norm.kb.constitution_rows).toBe(395);
    expect(norm.kb.case_chunks).toBe(120);
  });

  test('normalizeHealth handles FastAPI shape with record_store and keys_configured', () => {
    const rawFastApi = {
      status: 'ok',
      version: '1.4.0',
      record_store: { constitution_records: 395 },
      groq_key_present: true,
      tts_ready: { hi: true, en: true },
    };
    const norm = normalizeHealth(rawFastApi);
    expect(norm.status).toBe('ok');
    expect(norm.datasets_ready).toBe(true);
    expect(norm.keys_configured?.groq).toBe(true);
    expect(norm.models_selected).toBe(true);
  });

  test('normalizeIngestStatus converts nested db records to flat shape', () => {
    const rawFastApi = {
      constitution_db: { count: 395, records: 395 },
      cases_db: { count: 150, records: 150 },
    };
    const norm = normalizeIngestStatus(rawFastApi);
    expect(norm.constitution_rows).toBe(395);
    expect(norm.case_chunks).toBe(150);
    expect(norm.vector_count).toBe(545);
  });

  test('normalizeMetadataList unwraps records array into items with expected keys', () => {
    const rawFastApi = {
      count: 1,
      records: [
        {
          id: 'meta_123',
          english_summary: 'Landlord deposit dispute',
          topic_category: 'housing',
          detected_language_name_en: 'Hindi',
          created_at: '2026-11-29T10:00:00Z',
        },
      ],
    };
    const norm = normalizeMetadataList(rawFastApi);
    expect(norm.items.length).toBe(1);
    expect(norm.items[0].metadata_id).toBe('meta_123');
    expect(norm.items[0].english_summary).toBe('Landlord deposit dispute');
    expect(norm.items[0].topic_category).toBe('housing');
    expect(norm.items[0].detected_language_name_en).toBe('Hindi');
    expect(norm.items[0].timestamp).toBe('2026-11-29T10:00:00Z');
  });

  test('normalizeDelete handles nested deleted object from FastAPI', () => {
    const rawFastApi = {
      deleted: {
        metadata: 3,
        analyses: 2,
        receipts: 1,
        audio: 0,
      },
    };
    const norm = normalizeDelete(rawFastApi);
    expect(norm.deleted).toBe(true);
    expect(norm.metadata_records_deleted).toBe(3);
    expect(norm.analyses_deleted).toBe(2);
    expect(norm.audio_files_deleted).toBe(0);
  });

  test('normalizeSearch attaches total count when missing', () => {
    const raw = {
      results: [{ record_id: '1' }, { record_id: '2' }],
      dataset_as_of: '2026-11-27',
    };
    const norm = normalizeSearch(raw);
    expect(norm.total).toBe(2);
    expect(norm.results.length).toBe(2);
  });

  test('normalizeVerifyArticle extracts quote_match verbatim and similarity', () => {
    const raw = {
      exists: true,
      article_no: '21',
      title: 'Protection of life and personal liberty',
      quote_match: {
        checked: true,
        verbatim: true,
        similarity: 1.0,
        closest_text: 'Exact quote',
      },
    };
    const norm = normalizeVerifyArticle(raw);
    expect(norm.exists).toBe(true);
    expect(norm.is_verbatim).toBe(true);
    expect(norm.similarity).toBe(1.0);
    expect(norm.closest_text).toBe('Exact quote');
  });

  test('normalizeVerifyCase extracts matches with verbatim and closest_text', () => {
    const raw = {
      exists: true,
      matches: [
        {
          record_id: 'case_1',
          case_title: 'Maneka Gandhi',
          year: 1978,
          similarity: 0.95,
          record: { text: 'Some long judgment text...' },
        },
      ],
      quote_match: { checked: true, verbatim: true },
    };
    const norm = normalizeVerifyCase(raw);
    expect(norm.exists).toBe(true);
    expect(norm.matches[0].verbatim).toBe(true);
    expect(norm.matches[0].closest_text).toBe('Some long judgment text...');
  });

  test('normalizeVerifyCitations computes checked_count and formats verified articles', () => {
    const raw = {
      all_verified: false,
      articles: [
        { article_no: '21', status: 'VERIFIED', title: 'Life and Liberty' },
        { article_no: '9999', status: 'UNVERIFIED' },
      ],
      unverified_mentions: ['Article 9999'],
    };
    const norm = normalizeVerifyCitations(raw);
    expect(norm.all_verified).toBe(false);
    expect(norm.checked_count).toBe(2);
    expect(norm.articles[0].verified).toBe(true);
    expect(norm.articles[1].verified).toBe(false);
    expect(norm.unverified_mentions).toContain('Article 9999');
  });
});
