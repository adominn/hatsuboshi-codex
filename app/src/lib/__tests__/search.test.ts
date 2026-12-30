import { describe, expect, it } from 'vitest';
import { matchesSearch } from '../search';

describe('Universal English + Japanese + Romaji Search Engine', () => {
  it('matches Katakana titles via Romaji with or without long vowels', () => {
    expect(matchesSearch('garakuta', ['Garakuta Road', 'ガラクタロード'])).toBe(true);
    expect(matchesSearch('garakutaroodo', ['ガラクタロード'])).toBe(true);
    expect(matchesSearch('garakutarodo', ['ガラクタロード'])).toBe(true);
    expect(matchesSearch('raburii uinku', ['ラブリーウインク'])).toBe(true);
    expect(matchesSearch('raburiuinku', ['ラブリーウインク'])).toBe(true);
  });

  it('matches Kanji card, event, and idol names via Romaji (Hepburn & Kunrei)', () => {
    expect(matchesSearch('tsugi no sakura', ['次の桜の季節には。'])).toBe(true);
    expect(matchesSearch('tugi no sakura', ['次の桜の季節には。'])).toBe(true);
    expect(matchesSearch('kisetsu ni wa', ['次の桜の季節には。'])).toBe(true);
    expect(matchesSearch('tebyoushi', ['手拍子'])).toBe(true);
    expect(matchesSearch('tebyosi', ['手拍子'])).toBe(true);
    expect(matchesSearch('hagemashi', ['励まし'])).toBe(true);
    expect(matchesSearch('wareware fukanou', ['我々に不可能はないッ！'])).toBe(true);
    expect(matchesSearch('hatsuboshi jikenbo', ['年末の初星学園事件簿'])).toBe(true);
    expect(matchesSearch('sekaiichi kawaii', ['世界一可愛い私'])).toBe(true);
  });

  it('matches idol names across all romanization variants and cross-field tokens', () => {
    expect(matchesSearch('kotone garakuta', ['ガラクタロード', '藤田 ことね'])).toBe(true);
    expect(matchesSearch('huzita', ['藤田 ことね'])).toBe(true);
    expect(matchesSearch('siun sumika', ['紫雲 清夏'])).toBe(true);
    expect(matchesSearch('ririya', ['葛城 リーリヤ'])).toBe(true);
    expect(matchesSearch('tukimura temari', ['月村 手毬'])).toBe(true);
  });

  it('matches Japanese gameplay mechanics inside descriptions via Romaji & cross-script Kana', () => {
    expect(matchesSearch('kouinshou', ['好印象+4、好印象の60%分パラメータ上昇'])).toBe(true);
    expect(matchesSearch('kouinsho', ['好印象+4'])).toBe(true);
    expect(matchesSearch('yaruki', ['やる気+3'])).toBe(true);
    expect(matchesSearch('zekkouchou', ['絶好調2ターン'])).toBe(true);
    expect(matchesSearch('がらくた', ['ガラクタロード'])).toBe(true);
    expect(matchesSearch('ガラクタ', ['がらくたろーど'])).toBe(true);
  });

  it('rejects non-matching tokens cleanly', () => {
    expect(matchesSearch('supernova', ['次の桜の季節には。'])).toBe(false);
    expect(matchesSearch('kotone supernova', ['ガラクタロード', '藤田 ことね'])).toBe(false);
  });
});
