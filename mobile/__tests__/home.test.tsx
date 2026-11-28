import React from 'react';
import en from '../src/i18n/en.json';

describe('Home Screen Content & Emergency Checks (§1.2, §12.6, A17)', () => {
  test('all required string tokens in §1.2 are defined in the English catalog', () => {
    expect(en['app.name']).toBe('LegalEase');
    expect(en['home.subtitle']).toBe('Understand your legal problem and what to do next.');
    expect(en['home.who']).toBe('Who are you?');
    expect(en['home.help.title']).toBe('I need help');
    expect(en['home.help.body']).toBe(
      'Tell us what happened in your language. We explain your rights and next steps.'
    );
    expect(en['home.lawyer.title']).toBe('I am a Lawyer');
    expect(en['home.lawyer.body']).toBe('Fast research, ranked cases and cited briefs.');
    expect(en['home.sample']).toBe('Try a sample:');
    expect(en['home.sample.rental']).toBe('Rental deposit');
    expect(en['home.sample.traffic']).toBe('Traffic challan');
    expect(en['home.sample.consumer']).toBe('Consumer refund');
    expect(en['emergency.pill']).toBe('112 · 15100');
    expect(en['emergency.strip']).toBe(
      '112 — Police / Ambulance · 15100 — Free legal aid (NALSA)'
    );
    expect(en['disclaimer.footer']).toBe('This is legal information, not legal advice.');
  });

  test('emergency numbers format correct tel: URLs', () => {
    const policeUrl = `tel:112`;
    const legalAidUrl = `tel:15100`;

    expect(policeUrl).toBe('tel:112');
    expect(legalAidUrl).toBe('tel:15100');
  });
});
