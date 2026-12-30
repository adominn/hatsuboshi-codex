import readingsRaw from '../data/generated/readings.json';

let KANJI_READINGS: Record<string, string> = { ...(readingsRaw as Record<string, string>) };

/** Hot-reloads updated Kanji-to-Kana readings from an OTA data update and clears cached fields. */
export function applyReadingsOverride(nextReadings: Record<string, string>) {
  if (!nextReadings || typeof nextReadings !== 'object') return;
  KANJI_READINGS = { ...(readingsRaw as Record<string, string>), ...nextReadings };
  FIELD_CACHE.clear();
}

export function resetReadingsToBundled() {
  KANJI_READINGS = { ...(readingsRaw as Record<string, string>) };
  FIELD_CACHE.clear();
}

/**
 * Core Gakumas gameplay Kanji terms so searching Japanese skill/item/drink descriptions
 * in Romaji (e.g. "kouinshou", "yaruki", "zekkouchou", "shuuchuu", "zenryoku", "genki")
 * matches inline Kanji descriptions instantaneously without inflating readings.json!
 */
const INLINE_KANJI_TERMS: Array<[string, string]> = [
  ['初星学園', 'はつぼしがくえん'],
  ['好印象', 'こういんしょう'],
  ['絶好調', 'ぜっこうちょう'],
  ['好調', 'こうちょう'],
  ['不調', 'ふちょう'],
  ['集中', 'しゅうちゅう'],
  ['やる気', 'やるき'],
  ['温存', 'おんぞん'],
  ['強気', 'つよき'],
  ['全力', 'ぜんりょく'],
  ['熱意', 'ねつい'],
  ['元気', 'げんき'],
  ['体力', 'たいりょく'],
  ['指針', 'ししん'],
  ['パラメータ', 'ぱらめーた'],
  ['レッスン', 'れっすん'],
  ['ターン', 'たーん'],
  ['スキルカード', 'すきるかーど'],
  ['手札', 'てふだ'],
  ['山札', 'やまふだ'],
  ['捨札', 'すてふだ'],
  ['除外', 'じょがい'],
  ['使用数', 'しようすう'],
  ['消費', 'しょうひ'],
  ['回復', 'かいふく'],
  ['増加', 'ぞうか'],
  ['上昇', 'じょうしょう'],
  ['減少', 'げんしょう'],
  ['低下', 'ていか'],
];

const DIGRAPH_KANA_TO_ROMAJI: Record<string, string> = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo',
  しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho',
  にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo',
  みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo',
  ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo',
  ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo',
  ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo',
  てぃ: 'ti', でぃ: 'di', とぅ: 'tu', どぅ: 'du',
  うぃ: 'wi', うぇ: 'we', うぉ: 'wo',
  ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo',
  しぇ: 'she', ちぇ: 'che', じぇ: 'je',
};

const MONO_KANA_TO_ROMAJI: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o',
  か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no',
  は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo',
  や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro',
  わ: 'wa', ゐ: 'wi', ゑ: 'we', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go',
  ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do',
  ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po',
  ゔ: 'vu',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o',
  ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ゎ: 'wa',
};

/** Converts Katakana characters in a string to Hiragana (preserving all other characters). */
export function kataToHira(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= 0x30a1 && code <= 0x30f6) {
      out += String.fromCharCode(code - 0x60);
    } else {
      out += input[i];
    }
  }
  return out;
}

/** Converts Hiragana/Katakana text into canonical Hepburn Romaji (handling sokuon っ & long vowel ー). */
export function kanaToRomaji(input: string): string {
  const hira = kataToHira(input);
  let out = '';
  let lastVowel = '';
  let sokuon = false;

  for (let i = 0; i < hira.length; i++) {
    const ch = hira[i];
    if (ch === 'っ') {
      sokuon = true;
      continue;
    }
    if (ch === 'ー') {
      if (lastVowel) out += lastVowel;
      continue;
    }
    const pair = i + 1 < hira.length ? hira.slice(i, i + 2) : '';
    const di = pair ? DIGRAPH_KANA_TO_ROMAJI[pair] : undefined;
    if (di) {
      if (sokuon) {
        out += di[0];
        sokuon = false;
      }
      out += di;
      lastVowel = di[di.length - 1];
      i += 1;
      continue;
    }
    const mono = MONO_KANA_TO_ROMAJI[ch];
    if (mono) {
      if (sokuon) {
        out += mono[0];
        sokuon = false;
      }
      out += mono;
      const vMatch = /[aeiou]$/.exec(mono);
      lastVowel = vMatch ? vMatch[0] : '';
      continue;
    }
    sokuon = false;
    if (/[a-z0-9]/.test(ch)) {
      out += ch;
      const vMatch = /[aeiou]$/.exec(ch);
      lastVowel = vMatch ? vMatch[0] : '';
    }
  }
  return out;
}

/**
 * Normalizes any Romaji spelling variant (Kunrei-shiki, Nihon-shiki, Wapuro IME, Hepburn, macrons)
 * into a single canonical Romaji representation so "tugi"/"tsugi", "siun"/"shiun", "huzita"/"fujita",
 * "tebyosi"/"tebyoushi", and "riiriya"/"ririya" all compare identically!
 */
export function canonicalizeRomaji(raw: string): string {
  let s = raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // strip macrons (ō -> o, ū -> u)
    .replace(/[^a-z0-9]/g, '');

  if (!s) return '';

  // Normalize common Kunrei / Wapuro / IME spelling variants -> Hepburn
  s = s
    .replace(/ltu|xtu|ltsu|xtsu/g, '')
    .replace(/sya/g, 'sha')
    .replace(/syu/g, 'shu')
    .replace(/syo/g, 'sho')
    .replace(/tya|cya/g, 'cha')
    .replace(/tyu|cyu/g, 'chu')
    .replace(/tyo|cyo/g, 'cho')
    .replace(/zya|jya|dya/g, 'ja')
    .replace(/zyu|jyu|dyu/g, 'ju')
    .replace(/zyo|jyo|dyo/g, 'jo')
    .replace(/si/g, 'shi')
    .replace(/ssi/g, 'sshi')
    .replace(/ti/g, 'chi')
    .replace(/tti/g, 'cchi')
    .replace(/tch/g, 'cch')
    .replace(/(^|[^s])tu/g, '$1tsu')
    .replace(/ttu/g, 'ttsu')
    .replace(/hu/g, 'fu')
    .replace(/hfu/g, 'ffu')
    .replace(/zi|di/g, 'ji')
    .replace(/du|dzu/g, 'zu')
    .replace(/wo/g, 'o')
    .replace(/nn/g, 'n')
    .replace(/mb/g, 'nb')
    .replace(/mp/g, 'np')
    .replace(/mm/g, 'nm')
    .replace(/l/g, 'r');

  return s;
}

/**
 * Collapses Japanese long-vowel & double-consonant variations so "garakutarodo",
 * "garakutaroodo", and "garakutaroudo" all match "ガラクタロード", and "kouinsho" matches "こういんしょう".
 */
function collapseLongVowels(romaji: string): string {
  return romaji
    .replace(/ou|oo|oh/g, 'o')
    .replace(/uu|uh/g, 'u')
    .replace(/aa|ah/g, 'a')
    .replace(/ii/g, 'i')
    .replace(/ee|ei/g, 'e');
}

interface PreparedField {
  lower: string;
  hira: string;
  romaji: string;
  romajiCollapsed: string;
  romajiWa: string;
}

const FIELD_CACHE = new Map<string, PreparedField>();
const MAX_CACHE_SIZE = 6000;
const HAS_JP_RE = /[\u3040-\u30ff\u4e00-\u9fff\u3400-\u4dbf]/;
const HAS_ASCII_LETTER_RE = /[a-z]/;

function prepareField(text: string): PreparedField {
  const cached = FIELD_CACHE.get(text);
  if (cached) return cached;

  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  if (!HAS_JP_RE.test(trimmed)) {
    const entry: PreparedField = {
      lower,
      hira: lower,
      romaji: '',
      romajiCollapsed: '',
      romajiWa: '',
    };
    if (FIELD_CACHE.size < MAX_CACHE_SIZE) FIELD_CACHE.set(text, entry);
    return entry;
  }

  // Use exact precomputed Kanji reading when available; otherwise expand common inline Gakumas Kanji + convert Katakana
  let readingSource = KANJI_READINGS[trimmed];
  if (!readingSource) {
    let expanded = lower;
    for (const [kanji, kana] of INLINE_KANJI_TERMS) {
      if (expanded.includes(kanji)) {
        expanded = expanded.split(kanji).join(kana);
      }
    }
    readingSource = kataToHira(expanded);
  }

  const hira = kataToHira(lower);
  const rawRomaji = kanaToRomaji(readingSource);
  const romaji = canonicalizeRomaji(rawRomaji);
  const romajiCollapsed = collapseLongVowels(romaji);
  // Support particle は typed as "wa" (e.g. "kisetsu ni wa" for 季節には)
  const romajiWa = collapseLongVowels(romaji.replace(/niha/g, 'niwa').replace(/deha/g, 'dewa'));

  const entry: PreparedField = {
    lower,
    hira,
    romaji,
    romajiCollapsed,
    romajiWa,
  };
  if (FIELD_CACHE.size < MAX_CACHE_SIZE) FIELD_CACHE.set(text, entry);
  return entry;
}

function tokenMatchesField(
  tokLower: string,
  tokHira: string,
  tokRomaji: string,
  tokCollapsed: string,
  pf: PreparedField,
): boolean {
  // 1. Direct English / Kanji / Kana substring
  if (pf.lower.includes(tokLower)) return true;

  // 2. Cross-script Kana match (Hiragana <-> Katakana)
  if (pf.hira.includes(tokHira)) return true;

  // 3. Romaji -> Japanese Kana/Kanji match (require >= 2 letters so a single letter doesn't match every Japanese string)
  if (tokRomaji.length >= 2 && pf.romaji) {
    if (pf.romaji.includes(tokRomaji)) return true;
    if (tokCollapsed.length >= 2) {
      if (pf.romajiCollapsed.includes(tokCollapsed)) return true;
      if (pf.romajiWa.includes(tokCollapsed)) return true;
    }
  }

  return false;
}

/**
 * Universal search matcher across Hatsuboshi Codex:
 * - Matches English, Kanji, Hiragana, Katakana, AND Romaji (Hepburn / Kunrei / Wapuro / long-vowel tolerant)
 * - Supports multi-word queries across fields (e.g. "kotone garakuta" or "tsugi no sakura")
 */
export function matchesSearch(
  query: string,
  fields: Array<string | number | null | undefined | false>,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const validFields: PreparedField[] = [];
  for (const f of fields) {
    if (f === null || f === undefined || f === false || f === '') continue;
    validFields.push(prepareField(String(f)));
  }
  if (validFields.length === 0) return false;

  const tokens = q.split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    const tokHira = kataToHira(tok);
    const isAscii = HAS_ASCII_LETTER_RE.test(tok);
    const tokRomaji = isAscii ? canonicalizeRomaji(tok) : '';
    const tokCollapsed = tokRomaji ? collapseLongVowels(tokRomaji) : '';

    let matchedThisToken = false;
    for (const pf of validFields) {
      if (tokenMatchesField(tok, tokHira, tokRomaji, tokCollapsed, pf)) {
        matchedThisToken = true;
        break;
      }
    }
    if (!matchedThisToken) return false;
  }

  return true;
}
