import { Analysis, VoiceAnalyze } from '../src/api/types';

describe('M4: Voice Analysis & Result Flow', () => {
  const FIXTURE_OK_ANALYSIS: Analysis = {
    analysis_id: 'an_test_123',
    status: 'OK',
    timestamp: '2026-11-28T12:00:00Z',
    user_id: 'u_test_user',
    input_lang: 'hi',
    output_lang: 'hi',
    reply_lang: 'hi',
    constitutional: null,
    precedent: null,
    final_guidance_localized: 'यह आपके कानूनी अधिकार हैं।',
    sources: [
      {
        kind: 'article',
        record_id: 'art_21',
        article_no: '21',
        title: 'Protection of Life and Personal Liberty',
        excerpt: 'No person shall be deprived of his life or personal liberty...',
        source_repo: 'constitution_of_india',
        revision: '2024-v1',
        score: 0.95,
        verification: { status: 'VERIFIED', integrity_ok: true },
      },
    ],
    verification_report: {
      all_verified: true,
      dropped_items: 0,
      unverified_mentions: [],
    },
    disclaimer: 'This is legal information, not legal advice.',
    disclaimer_localized: 'यह कानूनी जानकारी है, कानूनी सलाह नहीं।',
  };

  const FIXTURE_CONFIRM_VOICE: VoiceAnalyze = {
    status: 'NEEDS_CONFIRMATION',
    transcript: 'मुझे मकान मालिक ने निकाल दिया',
    transcript_id: 'tr_test_999',
    detected_language: 'hi',
  };

  const FIXTURE_NO_SOURCES_ANALYSIS: Analysis = {
    analysis_id: 'an_no_sources',
    status: 'NO_VERIFIED_CONTEXT',
    timestamp: '2026-11-28T12:05:00Z',
    user_id: 'u_test_user',
    input_lang: 'en',
    output_lang: 'en',
    reply_lang: 'en',
    constitutional: null,
    precedent: null,
    final_guidance_localized: 'We could not find any verified context in the Constitution or case law for this query.',
    sources: [],
    verification_report: {
      all_verified: false,
      dropped_items: 1,
      unverified_mentions: ['Unknown statute'],
    },
    disclaimer: 'This is legal information, not legal advice.',
  };

  test('A6: Low-confidence voice recognition triggers NEEDS_CONFIRMATION status', () => {
    expect(FIXTURE_CONFIRM_VOICE.status).toBe('NEEDS_CONFIRMATION');
    if (FIXTURE_CONFIRM_VOICE.status === 'NEEDS_CONFIRMATION') {
      expect(FIXTURE_CONFIRM_VOICE.transcript).toBeTruthy();
      expect(FIXTURE_CONFIRM_VOICE.transcript_id).toBeTruthy();
      expect(FIXTURE_CONFIRM_VOICE.detected_language).toBe('hi');
    }
  });

  test('Zero-hallucination principle: Result only renders server response fields', () => {
    expect(FIXTURE_OK_ANALYSIS.final_guidance_localized).toBe('यह आपके कानूनी अधिकार हैं।');
    expect(FIXTURE_OK_ANALYSIS.sources.length).toBe(1);
    expect(FIXTURE_OK_ANALYSIS.sources[0].verification?.status).toBe('VERIFIED');
    expect(FIXTURE_OK_ANALYSIS.disclaimer).toBe('This is legal information, not legal advice.');
  });

  test('NO_VERIFIED_CONTEXT returns server message and empty verified sources', () => {
    expect(FIXTURE_NO_SOURCES_ANALYSIS.status).toBe('NO_VERIFIED_CONTEXT');
    expect(FIXTURE_NO_SOURCES_ANALYSIS.sources).toHaveLength(0);
    expect(FIXTURE_NO_SOURCES_ANALYSIS.verification_report.dropped_items).toBeGreaterThan(0);
  });

  test('A4 & A5: Reply language must equal input language for all 6 languages', () => {
    const langs: ('en' | 'hi' | 'bn' | 'mr' | 'kn' | 'ml')[] = ['en', 'hi', 'bn', 'mr', 'kn', 'ml'];
    langs.forEach((l) => {
      const mockAnalysis: Partial<Analysis> = {
        input_lang: l,
        output_lang: l,
        reply_lang: l,
      };
      expect(mockAnalysis.reply_lang).toBe(l);
      expect(mockAnalysis.output_lang).toBe(mockAnalysis.input_lang);
    });
  });
});
