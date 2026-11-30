/**
 * Phonetic transliterator for Indic scripts to Latin/Roman phonemes.
 * Used as a fallback for browser SpeechSynthesis engines that lack native
 * Indic language voice packs, preventing the engine from dropping non-Latin text.
 */

const DEVANAGARI_MAP: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'अं': 'am', 'अः': 'ah',
  'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ं': 'n', 'ँ': 'n', 'ः': 'h',
  'क': 'ka', 'ख': 'kha', 'ग': 'ga', 'घ': 'gha', 'ङ': 'nga',
  'च': 'cha', 'छ': 'chha', 'ज': 'ja', 'झ': 'jha', 'ञ': 'nya',
  'ट': 'ta', 'ठ': 'tha', 'ड': 'da', 'ढ': 'dha', 'ण': 'na',
  'त': 'ta', 'थ': 'tha', 'द': 'da', 'ध': 'dha', 'न': 'na',
  'प': 'pa', 'फ': 'pha', 'ब': 'ba', 'भ': 'bha', 'म': 'ma',
  'य': 'ya', 'र': 'ra', 'ल': 'la', 'व': 'va', 'श': 'sha', 'ष': 'sha', 'स': 'sa', 'ह': 'ha',
  'ड़': 'da', 'ढ़': 'dha', 'ज़': 'za', 'फ़': 'fa', 'क़': 'qa', 'ख़': 'kha', 'ग़': 'gha',
  'क्ष': 'ksha', 'त्र': 'tra', 'ज्ञ': 'gya', 'श्र': 'shra',
  '।': '.', '॥': '.',
};

const BENGALI_MAP: Record<string, string> = {
  'অ': 'o', 'আ': 'aa', 'ই': 'i', 'ঈ': 'ee', 'উ': 'u', 'ঊ': 'oo', 'ঋ': 'ri',
  'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou', 'ং': 'ng', 'ঃ': 'h',
  'া': 'aa', 'ি': 'i', 'ী': 'ee', 'ু': 'u', 'ূ': 'oo', 'ৃ': 'ri',
  'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou', '্': '',
  'ক': 'ko', 'খ': 'kho', 'গ': 'go', 'ঘ': 'gho', 'ঙ': 'ngo',
  'চ': 'cho', 'ছ': 'chho', 'জ': 'jo', 'ঝ': 'jho', 'ঞ': 'nyo',
  'ট': 'to', 'ঠ': 'tho', 'ড': 'do', 'ঢ': 'dho', 'ণ': 'no',
  'ত': 'to', 'থ': 'tho', 'দ': 'do', 'ধ': 'dho', 'ন': 'no',
  'প': 'po', 'ফ': 'pho', 'ব': 'bo', 'ভ': 'bho', 'ম': 'mo',
  'য': 'jo', 'র': 'ro', 'ল': 'lo', 'শ': 'sho', 'ষ': 'sho', 'স': 'so', 'হ': 'ho',
  'ড়': 'ro', 'ঢ়': 'rho', 'য়': 'yo', 'ৎ': 't',
  '।': '.', '॥': '.',
};

const VIRAMA_DEVA = '्';

export function transliterateIndicToRoman(text: string, lang?: string): string {
  if (!text) return '';
  let result = '';
  const len = text.length;

  for (let i = 0; i < len; i++) {
    const ch = text[i];
    const nextCh = i + 1 < len ? text[i + 1] : '';

    // Check Devanagari
    if (DEVANAGARI_MAP[ch] !== undefined) {
      let rom = DEVANAGARI_MAP[ch];
      // If consonant ending in 'a', check if followed by virama or matra
      if (rom.endsWith('a') && rom.length >= 2) {
        if (nextCh === VIRAMA_DEVA) {
          rom = rom.slice(0, -1);
          i++; // skip virama
        } else if (DEVANAGARI_MAP[nextCh] && (
          nextCh === 'ा' || nextCh === 'ि' || nextCh === 'ी' || nextCh === 'ु' ||
          nextCh === 'ू' || nextCh === 'ृ' || nextCh === 'े' || nextCh === 'ै' ||
          nextCh === 'ो' || nextCh === 'ौ'
        )) {
          rom = rom.slice(0, -1) + DEVANAGARI_MAP[nextCh];
          i++; // skip matra
        }
      }
      result += rom;
      continue;
    }

    // Check Bengali
    if (BENGALI_MAP[ch] !== undefined) {
      let rom = BENGALI_MAP[ch];
      if (rom.endsWith('o') && rom.length >= 2) {
        if (nextCh === '্') {
          rom = rom.slice(0, -1);
          i++;
        } else if (BENGALI_MAP[nextCh] && (
          nextCh === 'া' || nextCh === 'ি' || nextCh === 'ী' || nextCh === 'ু' ||
          nextCh === 'ূ' || nextCh === 'ৃ' || nextCh === 'ে' || nextCh === 'ৈ' ||
          nextCh === 'ো' || nextCh === 'ৌ'
        )) {
          rom = rom.slice(0, -1) + BENGALI_MAP[nextCh];
          i++;
        }
      }
      result += rom;
      continue;
    }

    result += ch;
  }

  return result.replace(/\s+/g, ' ').trim();
}

export function containsIndicScript(text: string): boolean {
  return /[\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/.test(text);
}
