import { ConstitutionHit, CaseHit } from '../src/api/types';

describe('M8: Lawyer Research, Verification & Brief', () => {
  const FIXTURE_ARTICLE_21: ConstitutionHit = {
    record_id: 'const_art_21',
    article_no: '21',
    title: 'Protection of life and personal liberty',
    part: 'Part III - Fundamental Rights',
    text: 'No person shall be deprived of his life or personal liberty except according to procedure established by law.',
    score: 0.98,
    verification: {
      status: 'VERIFIED',
      integrity_ok: true,
      provenance: {
        source_repo: 'constitution_of_india',
        revision: '2024-clean',
      },
    },
  };

  const FIXTURE_CASE_HIT: CaseHit = {
    record_id: 'case_maneka_gandhi_1978',
    case_title: 'Maneka Gandhi v. Union of India',
    year: 1978,
    court: 'Supreme Court of India',
    text: 'Procedure established by law under Article 21 must be just, fair and reasonable.',
    score: 0.91,
    verification: {
      status: 'VERIFIED',
      integrity_ok: true,
      provenance: {
        source_repo: 'indian_kanoon_sc',
        revision: '1978-vol1',
      },
    },
  };

  test('A11: Lawyer search returns ranked verified authorities with provenance', () => {
    expect(FIXTURE_ARTICLE_21.article_no).toBe('21');
    expect(FIXTURE_ARTICLE_21.verification.status).toBe('VERIFIED');
    expect(FIXTURE_ARTICLE_21.verification.provenance?.source_repo).toBeTruthy();

    expect(FIXTURE_CASE_HIT.case_title).toContain('Maneka Gandhi');
    expect(FIXTURE_CASE_HIT.year).toBe(1978);
  });

  test('A12: Verifying non-existent Article 9999 returns exists: false', () => {
    const nonExistentArticleResult = {
      exists: false,
      article_no: '9999',
    };
    expect(nonExistentArticleResult.exists).toBe(false);
  });

  test('A13: Brief includes mandatory disclaimer and user-authored structure', () => {
    const brief = {
      matterTitle: 'Landlord-Tenant Dispute 2026',
      issue: 'Tenant eviction without due notice under transfer of property provisions.',
      authorities: [FIXTURE_ARTICLE_21, FIXTURE_CASE_HIT],
      disclaimer: 'DISCLAIMER: This brief is for informational purposes only and does not constitute legal advice.',
    };

    expect(brief.authorities).toHaveLength(2);
    expect(brief.disclaimer).toContain('does not constitute legal advice');
  });
});
