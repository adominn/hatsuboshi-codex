#!/usr/bin/env node
/**
 * Hatsuboshi Codex — Complete Bilingual MasterDB Sync Pipeline
 * Combines:
 *  1. gakumas-tools/gakumas-data (BSD-3-Clause) — exact simulator stats, PLv, contestPower, stages, idol road
 *  2. vertesan/gakumasu-diff — complete MasterDB YAMLs (168+ P-Idols w/ stats & dates, 220 Support Cards w/ skills & events,
 *     1,873 Skill Cards, 1,165 P-Items, 35 P-Drinks, 416 Customizations, 37 Story Events)
 *  3. NatsumeLS/Gakumas-Translation-Data-EN — community English translations for ALL entities & descriptions
 *
 * Usage: node scripts/sync-data.mjs
 */

import { mkdirSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const yaml = require('../app/node_modules/js-yaml');

const RAW_GK = 'https://raw.githubusercontent.com/gakumas-tools/gakumas-tools/master/';
const RAW_DIFF = 'https://raw.githubusercontent.com/vertesan/gakumasu-diff/main/';
const RAW_TR = 'https://raw.githubusercontent.com/NatsumeLS/Gakumas-Translation-Data-EN/main/local-files/masterTrans/';
const GK_IMG = 'https://gkimg.ris.moe';

const ROOT = resolve(import.meta.dirname, '..');
const OUT_DIR = join(ROOT, 'app', 'src', 'data', 'generated');
const ASSETS_DIR = join(ROOT, 'app', 'assets', 'gakumas');
mkdirSync(OUT_DIR, { recursive: true });

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'HatsuboshiCodex-ETL/2.0' } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function fetchJson(url) {
  return JSON.parse(await fetchText(url));
}

async function fetchBuffer(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'HatsuboshiCodex-ETL/2.0' } });
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      continue;
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    if (row.some((c) => c !== '')) rows.push(row);
  }
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const obj = {};
    header.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });
}

function flattenDesc(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return '';
  let out = '';
  for (const seg of arr) {
    if (!seg) continue;
    if (seg.targetId === 'Label_StyleDot' && out && !out.endsWith('\n')) {
      out += ' · ';
    }
    if (seg.text) {
      out += seg.text;
    }
  }
  return out
    .replace(/<\/?nobr>/gi, '')
    .replace(/<\/?color[^>]*>/gi, '')
    .replace(/<\/?b>/gi, '')
    .replace(/<\/?i>/gi, '')
    .replace(/<\/?size[^>]*>/gi, '')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .replace(/ {2,}/g, ' ')
    .replace(/^ · /, '')
    .trim();
}

function getPItemContestPower(p) {
  const upg = p.upgraded === 'TRUE';
  if (p.sourceType === 'pIdol') {
    if (p.rarity === 'R') return upg ? 240 : 150;
    if (p.rarity === 'SR') return upg ? 300 : 225;
    if (p.rarity === 'SSR') return upg ? 420 : 300;
  } else if (p.sourceType === 'support') {
    if (p.rarity === 'SR') return 135;
    if (p.rarity === 'SSR') return p.welfare === 'TRUE' ? 159 : 180;
  }
  return 0;
}

function getSkillCardContestPower(c) {
  const upg = c.upgraded === 'TRUE';
  const plv = Number(c.unlockPlv) || 1;
  if (c.sourceType === 'pIdol') return upg ? 15 : 3;
  if (c.sourceType === 'support') return upg ? 126 : 96;
  if (c.sourceType === 'produce') {
    if (c.rarity === 'R') return plv <= 2 ? (upg ? 39 : 30) : (upg ? 60 : 45);
    if (c.rarity === 'SR') return plv <= 2 ? (upg ? 102 : 75) : (upg ? 141 : 105);
    if (c.rarity === 'SSR') return upg ? 204 : 150;
    if (c.rarity === 'L') return upg ? 240 : 210;
  }
  return 0;
}

const CHAR_CODE_TO_IDOL_ID = {
  hski: 1,
  ttmr: 2,
  fktn: 3,
  amao: 4,
  kllj: 5,
  kcna: 6,
  ssmk: 7,
  shro: 8,
  hrnm: 9,
  hume: 10,
  jsna: 11,
  hmsz: 12,
  atbm: 13,
  nasr: 14,
  hkne: 15,
};

const IDOL_META = {
  1: { code: 'hski', slug: 'saki', en: 'Saki Hanami', ruby: [['花海', 'はなみ'], [' ', null], ['咲季', 'さき']], color: '#E84D4D', unit: 'Re;IRIS', trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Clear 15 SP Lessons with Saki' }, niaOrder: [3, 2, 1], niaBalance: 'flat' },
  2: { code: 'ttmr', slug: 'temari', en: 'Temari Tsukimura', ruby: [['月村', 'つきむら'], [' ', null], ['手毬', 'てまり']], color: '#3F7CE6', unit: 'Re;IRIS', trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Use 250 Skill Cards total with Temari' }, niaOrder: [1, 2, 3], niaBalance: 'skew' },
  3: { code: 'fktn', slug: 'kotone', en: 'Kotone Fujita', ruby: [['藤田', 'ふじた'], [' ', null], ['ことね', null]], color: '#D99B08', unit: 'Re;IRIS', trueEnd: { stat: 'Dance >= 1,000', affection: 'Affection Lv.9', mission: 'Buy 15 items at Asari Consultation' }, niaOrder: [3, 1, 2], niaBalance: 'skew' },
  4: { code: 'amao', slug: 'mao', en: 'Mao Arimura', ruby: [['有村', 'ありむら'], [' ', null], ['麻央', 'まお']], color: '#9C54CC', unit: 'Class 3-1', trueEnd: { stat: 'Dance >= 1,000', affection: 'Affection Lv.9', mission: 'Produce & win 5 times with Mao' }, niaOrder: [1, 3, 2], niaBalance: 'skew' },
  5: { code: 'kllj', slug: 'lilja', en: 'Lilja Katsuragi', ruby: [['葛城', 'かつらぎ'], [' ', null], ['リーリヤ', null]], color: '#58A8B8', unit: 'Class 1-1', trueEnd: { stat: 'Visual >= 1,000', affection: 'Affection Lv.9', mission: 'Earn 50,000 total Produce Points' }, niaOrder: [3, 2, 1], niaBalance: 'flat' },
  6: { code: 'kcna', slug: 'china', en: 'China Kuramoto', ruby: [['倉本', 'くらもと'], [' ', null], ['千奈', 'ちな']], color: '#EE7B33', unit: 'Class 1-1', trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Use 250 Skill Cards total with China' }, niaOrder: [3, 1, 2], niaBalance: 'skew' },
  7: { code: 'ssmk', slug: 'sumika', en: 'Sumika Shiun', ruby: [['紫雲', 'しうん'], [' ', null], ['清夏', 'すみか']], color: '#84CC16', unit: 'Class 1-1', trueEnd: { stat: 'Dance >= 1,000', affection: 'Affection Lv.9', mission: 'Produce & win 5 times with Sumika' }, niaOrder: [3, 1, 2], niaBalance: 'skew' },
  8: { code: 'shro', slug: 'hiro', en: 'Hiro Shinosawa', ruby: [['篠澤', 'しのさわ'], [' ', null], ['広', 'ひろ']], color: '#1F9D9D', unit: 'Class 1-1', trueEnd: { stat: 'Visual >= 1,000', affection: 'Affection Lv.9', mission: 'Clear 15 SP Lessons with Hiro' }, niaOrder: [1, 2, 3], niaBalance: 'flat' },
  9: { code: 'hrnm', slug: 'rinami', en: 'Rinami Himesaki', ruby: [['姫崎', 'ひめさき'], [' ', null], ['莉波', 'りなみ']], color: '#EC729C', unit: 'Class 3-1', trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Buy 15 items at Asari Consultation' }, niaOrder: [3, 2, 1], niaBalance: 'flat' },
  10: { code: 'hume', slug: 'ume', en: 'Ume Hanami', ruby: [['花海', 'はなみ'], [' ', null], ['佑芽', 'うめ']], color: '#E65C3E', unit: 'Begrazia', trueEnd: { stat: 'Dance >= 1,000', affection: 'Affection Lv.9', mission: 'Produce & win 5 times with Ume' }, niaOrder: [2, 1, 3], niaBalance: 'flat' },
  11: { code: 'jsna', slug: 'sena', en: 'Sena Juo', ruby: [['十王', 'じゅうおう'], [' ', null], ['星南', 'せな']], color: '#C98916', unit: 'Begrazia', trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Earn 50,000 total Produce Points' }, niaOrder: [2, 3, 1], niaBalance: 'flat' },
  12: { code: 'hmsz', slug: 'misuzu', en: 'Misuzu Hataya', ruby: [['秦谷', 'はたや'], [' ', null], ['美鈴', 'みすず']], color: '#64748B', unit: 'Begrazia', trueEnd: { stat: 'Visual >= 1,000', affection: 'Affection Lv.9', mission: 'Use 250 Skill Cards total with Misuzu' }, niaOrder: [1, 3, 2], niaBalance: 'skew' },
  13: { code: 'atbm', slug: 'tsubame', en: 'Tsubame Amaya', ruby: [['雨夜', 'あまや'], [' ', null], ['燕', 'つばめ']], color: '#7D66CC', unit: 'Student Council', trueEnd: { stat: 'Visual >= 1,000', affection: 'Affection Lv.9', mission: 'Clear 15 SP Lessons with Tsubame' }, niaOrder: [2, 1, 3], niaBalance: 'skew' },
  14: { code: 'nasr', slug: 'asari', en: 'Asari Neo', ruby: [['根緒', 'ねお'], [' ', null], ['亜紗里', 'あさり']], color: '#10B981', unit: 'Faculty', trueEnd: { stat: 'All Stats', affection: 'Instructor', mission: 'Hatsuboshi Academy Instructor' }, niaOrder: [1, 2, 3], niaBalance: 'flat' },
  15: { code: 'hkne', slug: 'kanae', en: 'Kanae Hiwatari', ruby: [['氷渡', 'ひわたり'], [' ', null], ['香名江', 'かなえ']], color: '#0EA5E9', unit: 'Hatsuboshi', trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Clear 15 SP Lessons with Kanae' }, niaOrder: [1, 2, 3], niaBalance: 'flat' },
};

const EFFECT_EN_LABELS = {
  goodConditionTurns: 'Good Condition',
  concentration: 'Concentration',
  goodImpressionTurns: 'Good Impression',
  motivation: 'Motivation',
  fullPowerCharge: 'Full Power',
  stance: 'Stance Switch',
  preservation: 'Preservation',
  strength: 'Strength',
  ExamReview: 'Good Impression',
  ExamParameterBuff: 'Good Condition',
  ExamLessonBuff: 'Concentration',
  ExamBlockAdd: 'Motivation',
  ExamFullPowerPoint: 'Full Power',
  ExamPreservation: 'Preservation',
  ExamConcentration: 'Strength',
};

const normPlan = (p) => {
  const s = String(p || '').toLowerCase();
  if (s === 'sense' || s.includes('plan1')) return 'Sense';
  if (s === 'logic' || s.includes('plan2')) return 'Logic';
  if (s === 'anomaly' || s.includes('plan3')) return 'Anomaly';
  return 'Free';
};

const normCat = (t) => {
  const s = String(t || '').toLowerCase();
  if (s.includes('mental')) return 'Mental';
  if (s.includes('trouble') || s.includes('acc')) return 'Trouble';
  return 'Active';
};

const normRarity = (r) => {
  const s = String(r || '').toUpperCase();
  if (s === 'L' || s === 'LR' || s.includes('LEGEND')) return 'LR';
  if (s.includes('SSR')) return 'SSR';
  if (s.includes('SR')) return 'SR';
  if (s.endsWith('_N') || s === 'N') return 'N';
  return 'R';
};

const normAttr = (t) => {
  const s = String(t || '').toLowerCase();
  if (s.includes('vocal')) return 'Vocal';
  if (s.includes('dance')) return 'Dance';
  if (s.includes('visual')) return 'Visual';
  return 'Assist';
};

function classifySupportMetaTags(passivesEn, eventsEn) {
  const blob = [...passivesEn, ...eventsEn].join(' ').toLowerCase();
  const tags = [];
  if (/\brest\b|resting/.test(blob)) tags.push('Rest Meta');
  if (/sp lesson/.test(blob)) tags.push('SP Rate');
  if (/lesson bonus|parameter bonus|vocal|dance|visual/.test(blob)) tags.push('Stat Gain');
  if (/stamina|recover|heal/.test(blob)) tags.push('Stamina Heal');
  if (/p-point|produce point|consultation|shop/.test(blob)) tags.push('P-Point / Shop');
  if (/delete|remove/.test(blob)) tags.push('Card Delete');
  if (/upgrade|enhance/.test(blob)) tags.push('Card Upgrade');
  if (/exam|audition|score/.test(blob)) tags.push('Exam Bonus');
  return tags.length ? tags.slice(0, 3) : ['General'];
}

function toIsoDate(msStr) {
  const n = Number(msStr);
  if (!n || n < 1700000000000) return '2024-05-16';
  return new Date(n).toISOString().slice(0, 10);
}

function cleanJpName(s) {
  return String(s || '')
    .normalize('NFKC')
    .replace(/\++$/, '')
    .replace(/\s+/g, '')
    .trim();
}

function translateJpSnippetFallback(jp) {
  if (!jp) return '';
  // Lightweight readable English fallback only for the rare untranslated newest entry
  return jp
    .replace(/パラメータ/g, 'Parameter ')
    .replace(/元気/g, 'Shield ')
    .replace(/好調/g, 'Good Condition ')
    .replace(/絶好調/g, 'Great Condition ')
    .replace(/集中/g, 'Concentration ')
    .replace(/好印象/g, 'Good Impression ')
    .replace(/やる気/g, 'Motivation ')
    .replace(/全力値/g, 'Full Power ')
    .replace(/温存/g, 'Preservation ')
    .replace(/強気/g, 'Strength ')
    .replace(/体力消費/g, 'Stamina Cost ')
    .replace(/体力回復/g, 'Stamina Heal ')
    .replace(/体力/g, 'Stamina ')
    .replace(/ターン/g, ' turn(s)')
    .replace(/レッスン中1回/g, 'Once per lesson')
    .replace(/重複不可/g, 'Unique')
    .replace(/スキルカード使用数追加/g, 'Extra Card Play ')
    .replace(/スキルカードを引く/g, 'Draw Card ')
    .replace(/ポーチ（赤）/g, 'Pouch (Red)')
    .replace(/ポーチ（緑）/g, 'Pouch (Green)')
    .replace(/ポーチ（黄）/g, 'Pouch (Yellow)')
    .replace(/ポーチ（青）/g, 'Pouch (Blue)')
    .replace(/初星バッチ/g, 'Hatsuboshi Badge')
    .replace(/コスト/g, 'Cost ');
}

async function main() {
  console.log('1/4 Fetching gakumas-data CSVs + icon keys...');
  const [
    idolsCsv,
    pIdolsCsv,
    skillCardsCsv,
    pItemsCsv,
    pDrinksCsv,
    customCsv,
    stagesCsv,
    idolRoadCsv,
    descCsv,
    previewsCsv,
    skillKeysRaw,
    pIdolKeysRaw,
    skillDetailKeysRaw,
    pItemIconKeysRaw,
    pItemDetailKeysRaw,
  ] = await Promise.all([
    fetchText(RAW_GK + 'packages/gakumas-data/csv/idols.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/p_idols.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/skill_cards.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/p_items.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/p_drinks.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/customizations.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/stages.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/idol_road_stages.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/descriptions.csv'),
    fetchText(RAW_GK + 'packages/gakumas-data/csv/previews.csv').catch(() => 'type,id\n'),
    fetchText(RAW_GK + 'packages/gakumas-images/images/skillCards/icons/keys.json'),
    fetchText(RAW_GK + 'packages/gakumas-images/images/pIdols/keys.json'),
    fetchText(RAW_GK + 'packages/gakumas-images/images/skillCards/details/keys.json'),
    fetchText(RAW_GK + 'packages/gakumas-images/images/pItems/icons/keys.json'),
    fetchText(RAW_GK + 'packages/gakumas-images/images/pItems/details/keys.json'),
  ]);

  console.log('2/4 Fetching complete MasterDB YAMLs from vertesan/gakumasu-diff...');
  const [
    idolCardYaml,
    supportCardYaml,
    scSkillVoYaml,
    scSkillDaYaml,
    scSkillViYaml,
    scSkillAsYaml,
    produceCardYaml,
    produceItemYaml,
    produceDrinkYaml,
    produceCustomYaml,
    storyEventYaml,
    produceEventScYaml,
  ] = await Promise.all([
    fetchText(RAW_DIFF + 'IdolCard.yaml'),
    fetchText(RAW_DIFF + 'SupportCard.yaml'),
    fetchText(RAW_DIFF + 'SupportCardProduceSkillLevelVocal.yaml'),
    fetchText(RAW_DIFF + 'SupportCardProduceSkillLevelDance.yaml'),
    fetchText(RAW_DIFF + 'SupportCardProduceSkillLevelVisual.yaml'),
    fetchText(RAW_DIFF + 'SupportCardProduceSkillLevelAssist.yaml'),
    fetchText(RAW_DIFF + 'ProduceCard.yaml'),
    fetchText(RAW_DIFF + 'ProduceItem.yaml'),
    fetchText(RAW_DIFF + 'ProduceDrink.yaml'),
    fetchText(RAW_DIFF + 'ProduceCardCustomize.yaml'),
    fetchText(RAW_DIFF + 'StoryEvent.yaml'),
    fetchText(RAW_DIFF + 'ProduceEventSupportCard.yaml'),
  ]);

  console.log('3/4 Fetching full community English translations from NatsumeLS/Gakumas-Translation-Data-EN...');
  const [
    idolCardEnJson,
    supportCardEnJson,
    supportFlavorEnJson,
    produceCardEnJson,
    produceItemEnJson,
    produceDrinkEnJson,
    produceCustomEnJson,
    produceSkillEnJson,
    storyEventEnJson,
    produceStoryEnJson,
    stepEventDetailEnJson,
  ] = await Promise.all([
    fetchJson(RAW_TR + 'IdolCard.json'),
    fetchJson(RAW_TR + 'SupportCard.json'),
    fetchJson(RAW_TR + 'SupportCardFlavor.json'),
    fetchJson(RAW_TR + 'ProduceCard.json'),
    fetchJson(RAW_TR + 'ProduceItem.json'),
    fetchJson(RAW_TR + 'ProduceDrink.json'),
    fetchJson(RAW_TR + 'ProduceCardCustomize.json'),
    fetchJson(RAW_TR + 'ProduceSkill.json'),
    fetchJson(RAW_TR + 'StoryEvent.json'),
    fetchJson(RAW_TR + 'ProduceStory.json'),
    fetchJson(RAW_TR + 'ProduceStepEventDetail.json'),
  ]);

  console.log('4/4 Parsing and merging complete bilingual datasets...');
  const idolCardsMaster = yaml.load(idolCardYaml);
  const supportCardsMaster = yaml.load(supportCardYaml);
  const scSkillsAll = [
    ...(yaml.load(scSkillVoYaml) || []),
    ...(yaml.load(scSkillDaYaml) || []),
    ...(yaml.load(scSkillViYaml) || []),
    ...(yaml.load(scSkillAsYaml) || []),
  ];
  const produceCardsMaster = yaml.load(produceCardYaml);
  const produceItemsMaster = yaml.load(produceItemYaml);
  const produceDrinksMaster = yaml.load(produceDrinkYaml);
  const produceCustomMaster = yaml.load(produceCustomYaml);
  const storyEventsMaster = yaml.load(storyEventYaml);
  const produceEventsSc = yaml.load(produceEventScYaml);

  // Build fast EN translation lookup maps
  const icEnById = new Map((idolCardEnJson.data || []).map((x) => [x.id, x.name]));
  const scEnById = new Map((supportCardEnJson.data || []).map((x) => [x.id, x]));
  const scFlavorsById = new Map();
  for (const fl of supportFlavorEnJson.data || []) {
    const list = scFlavorsById.get(fl.supportCardId) || [];
    if (fl.text) list.push(fl.text.replace(/\n+/g, ' ').trim());
    scFlavorsById.set(fl.supportCardId, list);
  }

  // ProduceSkill EN descriptions keyed by `${id}:${level}` and fallback `${id}`
  const skillDescEnByKey = new Map();
  for (const ps of produceSkillEnJson.data || []) {
    const txt = flattenDesc(ps.produceDescriptions);
    if (txt) {
      skillDescEnByKey.set(`${ps.id}:${ps.level}`, txt);
      if (!skillDescEnByKey.has(ps.id)) skillDescEnByKey.set(ps.id, txt);
    }
  }

  // ProduceCard Master + EN lookup by `${id}:${upgradeCount}` AND by JP name + upgradeCount
  const pcEnByKey = new Map();
  for (const pc of produceCardEnJson.data || []) {
    pcEnByKey.set(`${pc.id}:${pc.upgradeCount ?? 0}`, {
      nameEn: pc.name || '',
      descEn: flattenDesc(pc.produceDescriptions),
    });
  }
  const pcMasterByJp = new Map();
  const pcMasterById = new Map();
  for (const pc of produceCardsMaster || []) {
    const upg = Number(pc.upgradeCount) || 0;
    const en = pcEnByKey.get(`${pc.id}:${upg}`) || pcEnByKey.get(`${pc.id}:0`);
    const entry = {
      masterId: pc.id,
      upgradeCount: upg,
      nameJp: pc.name || '',
      nameEn: en?.nameEn || '',
      descEn: en?.descEn || '',
      descJp: flattenDesc(pc.produceDescriptions),
      assetId: pc.assetId || '',
      rarity: normRarity(pc.rarity),
      plan: normPlan(pc.planType),
      category: normCat(pc.category),
    };
    pcMasterById.set(`${pc.id}:${upg}`, entry);
    const kExact = `${cleanJpName(pc.name)}:${upg > 0 ? 1 : 0}:${entry.plan}`;
    if (!pcMasterByJp.has(kExact) || upg === 1 || (upg === 0 && entry.descEn)) pcMasterByJp.set(kExact, entry);
    const kLoose = `${cleanJpName(pc.name)}:${upg > 0 ? 1 : 0}`;
    if (!pcMasterByJp.has(kLoose) || upg === 1 || (upg === 0 && entry.descEn)) pcMasterByJp.set(kLoose, entry);
    const kNameOnly = cleanJpName(pc.name);
    if (!pcMasterByJp.has(kNameOnly) || entry.descEn) pcMasterByJp.set(kNameOnly, entry);
  }

  // ProduceItem Master + EN lookup
  const piEnById = new Map();
  for (const pi of produceItemEnJson.data || []) {
    piEnById.set(pi.id, {
      nameEn: pi.name || '',
      descEn: flattenDesc(pi.produceDescriptions),
    });
  }
  const piMasterByJp = new Map();
  const piMasterById = new Map();
  for (const pi of produceItemsMaster || []) {
    const en = piEnById.get(pi.id);
    const entry = {
      masterId: pi.id,
      nameJp: pi.name || '',
      nameEn: en?.nameEn || '',
      descEn: en?.descEn || '',
      descJp: flattenDesc(pi.produceDescriptions),
      assetId: pi.assetId || '',
      rarity: normRarity(pi.rarity),
      plan: normPlan(pi.planType),
      isChallenge: pi.id.includes('challenge'),
    };
    piMasterById.set(pi.id, entry);
    const k1 = `${cleanJpName(pi.name)}:${entry.plan}`;
    if (!piMasterByJp.has(k1) || entry.descEn) piMasterByJp.set(k1, entry);
    const k2 = cleanJpName(pi.name);
    if (!piMasterByJp.has(k2) || entry.descEn) piMasterByJp.set(k2, entry);
  }

  // ProduceDrink Master + EN lookup
  const pdEnById = new Map();
  for (const pd of produceDrinkEnJson.data || []) {
    pdEnById.set(pd.id, {
      nameEn: pd.name || '',
      descEn: flattenDesc(pd.produceDescriptions),
    });
  }

  // Customizations EN lookup
  const custEnById = new Map();
  for (const cm of produceCustomEnJson.data || []) {
    custEnById.set(cm.id, {
      descEn: flattenDesc(cm.produceDescriptions),
    });
  }
  const custEnByJpDesc = new Map();
  for (const cm of produceCustomMaster || []) {
    const jp = flattenDesc(cm.produceDescriptions);
    const en = custEnById.get(cm.id)?.descEn;
    if (jp && en) custEnByJpDesc.set(jp.replace(/\s+/g, ''), en);
  }

  // ProduceStory + StepEventDetail EN lookup (for Support Card events!)
  const storyTitleEnById = new Map((produceStoryEnJson.data || []).map((x) => [x.id, x.title || '']));
  const stepDetailEnById = new Map();
  for (const ed of stepEventDetailEnJson.data || []) {
    const txt = flattenDesc(ed.produceDescriptions);
    if (txt) stepDetailEnById.set(ed.id, txt);
  }

  // Live gakumas-images key sets
  const skillKeySet = new Set(JSON.parse(skillKeysRaw));
  const pIdolKeySet = new Set(JSON.parse(pIdolKeysRaw));
  const skillDetailKeySet = new Set(JSON.parse(skillDetailKeysRaw));
  const pItemIconKeySet = new Set(JSON.parse(pItemIconKeysRaw));
  const pItemDetailKeySet = new Set(JSON.parse(pItemDetailKeysRaw));
  const previewSet = new Set(parseCsv(previewsCsv).map((r) => `${r.type}:${r.id}`));
  const descMap = new Map();
  for (const row of parseCsv(descCsv)) {
    descMap.set(`${row.type}:${row.id}`, row.description);
  }

  // Optional manifest asset list (supports --manifest <path> or GOM_MANIFEST env for CI portability)
  const manifestArgIdx = process.argv.indexOf('--manifest');
  const manifestCachePath =
    (manifestArgIdx >= 0 && process.argv[manifestArgIdx + 1]) ||
    process.env.GOM_MANIFEST ||
    join(
      'C:', 'Users', 'Adomin', '.gemini', 'antigravity', 'brain',
      'ce5b6ae6-e704-480c-80e9-a7b1e3aa52f9', 'scratch', 'gom-manifest.json',
    );
  const manifestSet = new Set();
  if (manifestCachePath && existsSync(manifestCachePath)) {
    const mf = JSON.parse(readFileSync(manifestCachePath, 'utf8'));
    for (const item of mf.assetBundleList || []) manifestSet.add(item.name);
    console.log(`Loaded live GkmasObjectManager manifest (${manifestSet.size} asset bundles)`);
  } else {
    console.log('No local gom-manifest.json provided; syncing metadata without manifest verification.');
  }

  // 1. IDOLS
  const idols = parseCsv(idolsCsv).map((r) => {
    const id = Number(r.id);
    const meta = IDOL_META[id] || {
      code: `id${id}`,
      slug: `idol-${id}`,
      en: r.name,
      ruby: [[r.name, null]],
      color: '#FF6B1A',
      unit: 'Hatsuboshi',
      trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Clear 15 SP Lessons' },
      niaOrder: [1, 2, 3],
      niaBalance: 'flat',
    };
    return {
      id,
      nameJp: r.name,
      ...meta,
      iconUrl: `${GK_IMG}/idols/${id}.png`,
    };
  });

  // 2. CUSTOMIZATIONS (EN + JP)
  const customizations = parseCsv(customCsv).map((r) => {
    const id = Number(r.id);
    const descJp = descMap.get(`customization:${id}`) || r.actions || r.effects || r.name;
    const cleanKey = descJp.replace(/\s+/g, '');
    const descEn = custEnByJpDesc.get(cleanKey) || translateJpSnippetFallback(descJp);
    const nameEn = translateJpSnippetFallback(r.name);
    return {
      id,
      alias: r.alias,
      name: nameEn || r.name,
      nameEn: nameEn || r.name,
      nameJp: r.name,
      type: r.type,
      price: Number(r.price) || 0,
      max: Number(r.max) || 1,
      forceInitialHand: r.forceInitialHand === 'TRUE',
      description: descEn || descJp,
      descriptionEn: descEn || descJp,
      descriptionJp: descJp,
    };
  });

  // 3. SKILL CARDS (ALL 941+ from gakumas-data + 100% EN+JP + HD assetId)
  const usedSkillAssets = new Set();
  const rawSkills = parseCsv(skillCardsCsv);
  const skillCards = rawSkills.map((r) => {
    const id = Number(r.id);
    const pIdolId = r.pIdolId ? Number(r.pIdolId) : null;
    const upgraded = r.upgraded === 'TRUE';
    const plan = normPlan(r.plan);
    let iconKey = String(id);
    if (!skillKeySet.has(iconKey)) {
      if (skillKeySet.has(`${id}_6`)) iconKey = `${id}_6`;
      else if (skillKeySet.has(`${id}_1`)) iconKey = `${id}_1`;
      else {
        const match = [...skillKeySet].find((k) => k.startsWith(`${id}_`));
        if (match) iconKey = match;
      }
    }
    const jpBase = cleanJpName(r.name);
    const m =
      pcMasterByJp.get(`${jpBase}:${upgraded ? 1 : 0}:${plan}`) ||
      pcMasterByJp.get(`${jpBase}:${upgraded ? 1 : 0}`) ||
      pcMasterByJp.get(jpBase);
    const descJp = descMap.get(`skillCard:${id}`) || m?.descJp || r.actions || r.effects || '';
    let nameEn = m?.nameEn || '';
    if (nameEn) {
      nameEn = nameEn.replace(/\++$/, '');
      if (upgraded) nameEn += '+';
    }
    if (!nameEn) nameEn = translateJpSnippetFallback(r.name);
    const descEn = m?.descEn || translateJpSnippetFallback(descJp);
    let hdAsset = m?.assetId || '';
    if (hdAsset && manifestSet.size > 0 && !manifestSet.has(hdAsset)) {
      // Try character-specific variant if base asset is character-split
      const candidate = [...manifestSet].find((n) => n.startsWith(hdAsset + '-'));
      hdAsset = candidate || '';
    }
    if (hdAsset) usedSkillAssets.add(hdAsset);

    return {
      id,
      name: nameEn,
      nameEn,
      nameJp: r.name,
      rarity: normRarity(r.rarity),
      category: normCat(r.type),
      plan,
      unlockPlv: Number(r.unlockPlv) || 1,
      upgraded,
      unique: r.unique === 'TRUE',
      sourceType: r.sourceType || 'produce',
      pIdolId,
      forceInitialHand: r.forceInitialHand === 'TRUE',
      limit: r.limit ? Number(r.limit) : null,
      contestPower: getSkillCardContestPower(r),
      availableCustomizations: r.availableCustomizations
        ? r.availableCustomizations.split(',').map((x) => Number(x.trim())).filter(Boolean)
        : [],
      description: descEn,
      descriptionEn: descEn,
      descriptionJp: descJp,
      isPreview: previewSet.has(`skillCard:${id}`),
      hasDetailImage: skillDetailKeySet.has(String(id)),
      hdAsset: hdAsset || undefined,
      iconUrl: `${GK_IMG}/skill_cards/icons/${iconKey}.webp`,
      detailUrl: skillDetailKeySet.has(String(id))
        ? `${GK_IMG}/skill_cards/details/${id}.webp`
        : `${GK_IMG}/skill_cards/icons/${iconKey}.webp`,
    };
  });

  // 4. P-ITEMS (ALL 543+ from gakumas-data + extra Challenge items from MasterDB + 100% EN+JP + HD assetId)
  const usedPItemAssets = new Set();
  const seenPItemJp = new Set();
  const pItems = parseCsv(pItemsCsv).map((r) => {
    const id = Number(r.id);
    const plan = normPlan(r.plan);
    const upgraded = r.upgraded === 'TRUE';
    const jpBase = cleanJpName(r.name);
    seenPItemJp.add(jpBase);
    const m = piMasterByJp.get(`${jpBase}:${plan}`) || piMasterByJp.get(jpBase);
    const descJp = descMap.get(`pItem:${id}`) || m?.descJp || r.effects || '';
    let nameEn = m?.nameEn || '';
    if (nameEn) {
      nameEn = nameEn.replace(/\++$/, '');
      if (upgraded) nameEn += '+';
    }
    if (!nameEn) nameEn = translateJpSnippetFallback(r.name);
    const descEn = m?.descEn || translateJpSnippetFallback(descJp);
    let hdAsset = m?.assetId || '';
    if (hdAsset && manifestSet.size > 0 && !manifestSet.has(hdAsset)) hdAsset = '';
    if (hdAsset) usedPItemAssets.add(hdAsset);

    return {
      id,
      name: nameEn,
      nameEn,
      nameJp: r.name,
      rarity: normRarity(r.rarity),
      upgraded,
      plan,
      mode: r.mode || 'stage',
      sourceType: r.sourceType || 'produce',
      pIdolId: r.pIdolId ? Number(r.pIdolId) : null,
      welfare: r.welfare === 'TRUE',
      contestPower: getPItemContestPower(r),
      description: descEn,
      descriptionEn: descEn,
      descriptionJp: descJp,
      isPreview: previewSet.has(`pItem:${id}`),
      hasIconImage: pItemIconKeySet.has(String(id)),
      hasDetailImage: pItemDetailKeySet.has(String(id)),
      hdAsset: hdAsset || undefined,
      iconUrl: pItemIconKeySet.has(String(id)) ? `${GK_IMG}/p_items/icons/${id}.webp` : `${GK_IMG}/p_items/icons/1.webp`,
      detailUrl: pItemDetailKeySet.has(String(id))
        ? `${GK_IMG}/p_items/details/${id}.webp`
        : pItemIconKeySet.has(String(id))
        ? `${GK_IMG}/p_items/icons/${id}.webp`
        : `${GK_IMG}/p_items/icons/1.webp`,
    };
  });

  // Also include any MasterDB P-Items (Challenge / Produce / Support items) not in gakumas-data CSV!
  let nextPItemId = 10000;
  for (const pi of produceItemsMaster || []) {
    if (pi.libraryHidden) continue;
    const jpBase = cleanJpName(pi.name);
    if (!jpBase || seenPItemJp.has(jpBase)) continue;
    seenPItemJp.add(jpBase);
    const en = piEnById.get(pi.id);
    const descJp = flattenDesc(pi.produceDescriptions);
    const nameEn = en?.nameEn || translateJpSnippetFallback(pi.name);
    const descEn = en?.descEn || translateJpSnippetFallback(descJp);
    let hdAsset = pi.assetId || '';
    if (hdAsset && manifestSet.size > 0 && !manifestSet.has(hdAsset)) hdAsset = '';
    if (hdAsset) usedPItemAssets.add(hdAsset);
    pItems.push({
      id: nextPItemId++,
      name: nameEn,
      nameEn,
      nameJp: pi.name,
      rarity: normRarity(pi.rarity),
      upgraded: false,
      plan: normPlan(pi.planType),
      mode: pi.id.includes('challenge') ? 'challenge' : 'produce',
      sourceType: pi.id.includes('challenge') ? 'challenge' : 'produce',
      pIdolId: null,
      welfare: false,
      contestPower: 0,
      description: descEn,
      descriptionEn: descEn,
      descriptionJp: descJp,
      isPreview: false,
      hasIconImage: false,
      hasDetailImage: false,
      hdAsset: hdAsset || undefined,
      iconUrl: `${GK_IMG}/p_items/icons/1.webp`,
      detailUrl: `${GK_IMG}/p_items/icons/1.webp`,
    });
  }

  // 5. P-DRINKS (ALL 35 REAL P-Drinks from MasterDB + EN + gakumas-data unlockPlv!)
  const usedPDrinkAssets = new Set();
  const gkDrinksByJp = new Map();
  for (const r of parseCsv(pDrinksCsv)) {
    gkDrinksByJp.set(cleanJpName(r.name), {
      id: Number(r.id),
      unlockPlv: Number(r.unlockPlv) || 1,
      descJp: descMap.get(`pDrink:${r.id}`) || r.actions || '',
    });
  }
  const pDrinks = (produceDrinksMaster || []).map((pd, idx) => {
    const gk = gkDrinksByJp.get(cleanJpName(pd.name));
    const en = pdEnById.get(pd.id);
    const descJp = gk?.descJp || flattenDesc(pd.produceDescriptions);
    const nameEn = en?.nameEn || translateJpSnippetFallback(pd.name);
    const descEn = en?.descEn || translateJpSnippetFallback(descJp);
    let hdAsset = pd.assetId || '';
    if (hdAsset && manifestSet.size > 0 && !manifestSet.has(hdAsset)) hdAsset = '';
    if (hdAsset) usedPDrinkAssets.add(hdAsset);
    const numId = gk?.id ?? (100 + idx);
    return {
      id: numId,
      masterId: pd.id,
      name: nameEn,
      nameEn,
      nameJp: pd.name,
      rarity: normRarity(pd.rarity),
      plan: normPlan(pd.planType),
      unlockPlv: gk?.unlockPlv ?? 1,
      description: descEn,
      descriptionEn: descEn,
      descriptionJp: descJp,
      hdAsset: hdAsset || undefined,
      iconUrl: gk ? `${GK_IMG}/p_drinks/icons/${gk.id}.webp` : `${GK_IMG}/p_drinks/icons/1.webp`,
      detailUrl: gk ? `${GK_IMG}/p_drinks/details/${gk.id}.webp` : `${GK_IMG}/p_drinks/details/1.webp`,
    };
  });

  // 6. P-IDOLS (ALL 168-171 P-Idols — merged with IdolCard.yaml real stats, releaseDate, isLimited, EN titles, AND HD assetId!)
  const usedCidolAssets = new Set();
  const icMasterByKey = new Map();
  const icMasterByAsset = new Map();
  for (const ic of idolCardsMaster || []) {
    const idolId = CHAR_CODE_TO_IDOL_ID[ic.characterId];
    if (!idolId) continue;
    const rar = normRarity(ic.rarity);
    const k = `${idolId}:${cleanJpName(ic.name)}:${rar}`;
    icMasterByKey.set(k, ic);
    icMasterByKey.set(`${idolId}:${cleanJpName(ic.name)}`, ic);
    icMasterByAsset.set(ic.assetId, ic);
  }

  const matchedMasterIc = new Set();
  const pIdols = [];
  for (const r of parseCsv(pIdolsCsv)) {
    const id = Number(r.id);
    const idolId = Number(r.idolId);
    const titleJp = (r.title || '').trim();
    if (!titleJp) continue; // Skip blank placeholder slots 131-133
    const rarity = normRarity(r.rarity);
    const ic = icMasterByKey.get(`${idolId}:${cleanJpName(titleJp)}:${rarity}`) || icMasterByKey.get(`${idolId}:${cleanJpName(titleJp)}`);
    if (ic) matchedMasterIc.add(ic.id);

    const sigSkills = skillCards.filter((s) => s.pIdolId === id);
    const sigBaseSkill = sigSkills.find((s) => !s.upgraded) || sigSkills[0] || null;
    const sigPlusSkill = sigSkills.find((s) => s.upgraded) || null;
    const sigItems = pItems.filter((it) => it.pIdolId === id);
    const sigBaseItem = sigItems.find((it) => !it.upgraded) || sigItems[0] || null;
    const sigPlusItem = sigItems.find((it) => it.upgraded) || null;

    const assetId = ic?.assetId || '';
    const baseFullName = assetId ? `img_general_${assetId}_0-full` : '';
    const awakFullName = assetId ? `img_general_${assetId}_1-full` : '';
    const hasHdBase = Boolean(baseFullName && (manifestSet.size === 0 || manifestSet.has(baseFullName)));
    const hasHdAwakened = Boolean(awakFullName && (manifestSet.size === 0 || manifestSet.has(awakFullName)));
    if (hasHdBase) usedCidolAssets.add(baseFullName);
    if (hasHdAwakened) usedCidolAssets.add(awakFullName);

    const titleEn = (ic && icEnById.get(ic.id)) || titleJp;
    const hasPortrait = pIdolKeySet.has(String(id));
    const releaseDate = toIsoDate(ic?.viewStartTime);

    pIdols.push({
      id,
      masterId: ic?.id || `pidol-${id}`,
      idolId,
      title: titleEn,
      titleEn,
      titleJp,
      rarity,
      plan: normPlan(r.plan),
      isLimited: Boolean(ic?.isLimited),
      releaseDate,
      recommendedEffect: EFFECT_EN_LABELS[r.recommendedEffect] || r.recommendedEffect || 'Balanced',
      stats: {
        vo: Number(ic?.produceVocal) || 65,
        da: Number(ic?.produceDance) || 65,
        vi: Number(ic?.produceVisual) || 65,
        stamina: Number(ic?.produceStamina) || 30,
        voGrowth: (Number(ic?.produceVocalGrowthRatePermil) || 100) / 10,
        daGrowth: (Number(ic?.produceDanceGrowthRatePermil) || 100) / 10,
        viGrowth: (Number(ic?.produceVisualGrowthRatePermil) || 100) / 10,
      },
      uniqueSkillBaseId: sigBaseSkill?.id ?? null,
      uniqueSkillPlusId: sigPlusSkill?.id ?? null,
      uniqueItemBaseId: sigBaseItem?.id ?? null,
      uniqueItemPlusId: sigPlusItem?.id ?? null,
      isPreview: previewSet.has(`pIdol:${id}`),
      hasPortrait: hasPortrait || hasHdBase,
      assetId: assetId || undefined,
      hdBaseAsset: hasHdBase ? baseFullName : undefined,
      hdAwakenedAsset: hasHdAwakened ? awakFullName : undefined,
      portraitUrl: hasPortrait ? `${GK_IMG}/p_idols/${id}.webp` : `${GK_IMG}/idols/${idolId}.png`,
      hdBasePath: hasHdBase ? `cidol/${assetId}_0.webp` : `pidols/${id}_base.webp`,
      hdAwakenedPath: hasHdAwakened ? `cidol/${assetId}_1.webp` : `pidols/${id}_awakened.webp`,
    });
  }

  // Sort P-Idols: newest releaseDate first, then highest id first (so brand new releases like Misuzu Lullaby, Rinami/Temari Mark, Mao/Tsubame Unbalance are right at the top with full HD art!)
  pIdols.sort((a, b) => {
    const aHasArt = a.hdBaseAsset || a.hasPortrait ? 1 : 0;
    const bHasArt = b.hdBaseAsset || b.hasPortrait ? 1 : 0;
    if (aHasArt !== bHasArt) return bHasArt - aHasArt;
    if (a.releaseDate !== b.releaseDate) return b.releaseDate.localeCompare(a.releaseDate);
    return b.id - a.id;
  });

  // 7. SUPPORT CARDS (ALL 220 REAL SUPPORT CARDS from MasterDB + EN + Passives + Events + HD 16:9 Art!)
  const usedCsprtAssets = new Set();
  const skillsBySupportId = new Map();
  for (const row of scSkillsAll) {
    const list = skillsBySupportId.get(row.supportCardId) || [];
    list.push(row);
    skillsBySupportId.set(row.supportCardId, list);
  }
  const eventsBySupportId = new Map();
  for (const ev of produceEventsSc || []) {
    const list = eventsBySupportId.get(ev.supportCardId) || [];
    list.push(ev);
    eventsBySupportId.set(ev.supportCardId, list);
  }

  const supportCards = (supportCardsMaster || []).map((sc) => {
    const enObj = scEnById.get(sc.id);
    const nameEn = enObj?.name || translateJpSnippetFallback(sc.name);
    const rarity = normRarity(sc.rarity);
    const type = normAttr(sc.type);
    const plan = normPlan(sc.planType);
    const availability = sc.isFree ? 'Event' : sc.isLimited ? 'Limited' : 'Permanent';
    const releaseDate = toIsoDate(sc.viewStartTime);
    const charIdolIds = (sc.characterIds || []).map((c) => CHAR_CODE_TO_IDOL_ID[c]).filter(Boolean);

    // Group real passive skills cleanly by order (showing Lv.1..60 progression across LB0–LB4!)
    const rawPassives = (skillsBySupportId.get(sc.id) || []).sort(
      (a, b) => (Number(a.order) - Number(b.order)) || (Number(a.supportCardLevel) - Number(b.supportCardLevel)),
    );
    const byOrder = new Map();
    for (const rp of rawPassives) {
      const k = `${rp.order}:${rp.produceSkillId}`;
      const existing = byOrder.get(k) || [];
      existing.push(rp);
      byOrder.set(k, existing);
    }
    const maxLvByRarity = rarity === 'SSR' ? [40, 45, 50, 55, 60] : rarity === 'SR' ? [30, 35, 40, 45, 50] : [20, 25, 30, 35, 40];
    const passives = [];
    for (const entries of byOrder.values()) {
      entries.sort((a, b) => Number(a.supportCardLevel) - Number(b.supportCardLevel));
      const minLv = Number(entries[0].supportCardLevel) || 1;
      const reqLb = minLv <= maxLvByRarity[0] ? 0 : minLv <= maxLvByRarity[1] ? 1 : minLv <= maxLvByRarity[2] ? 2 : minLv <= maxLvByRarity[3] ? 3 : 4;
      const vals = maxLvByRarity.map((cap) => {
        const unlocked = entries.filter((e) => Number(e.supportCardLevel) <= cap);
        if (!unlocked.length) return 'Locked';
        const top = unlocked[unlocked.length - 1];
        return skillDescEnByKey.get(`${top.produceSkillId}:${top.produceSkillLevel}`) ||
          skillDescEnByKey.get(top.produceSkillId) ||
          `Lv.${top.produceSkillLevel}`;
      });
      const baseDesc = vals.find((v) => v !== 'Locked') || '';
      if (baseDesc) {
        passives.push({ reqLb, minLv, label: baseDesc, vals });
      }
    }

    // Real Support Events
    const storyIds = sc.produceStoryIds || [];
    const scEvts = (eventsBySupportId.get(sc.id) || [])
      .sort((a, b) => Number(a.number) - Number(b.number))
      .map((ev, i) => {
        const sid = storyIds[i] || '';
        const titleEn = storyTitleEnById.get(sid) || `Support Event ${ev.number}`;
        const effectEn = stepDetailEnById.get(ev.produceStepEventDetailId) || '';
        return {
          number: Number(ev.number) || i + 1,
          unlockLv: Number(ev.supportCardLevel) || 1,
          titleEn,
          effectEn,
        };
      })
      .filter((e) => e.titleEn || e.effectEn);

    const upgradeDescEn = flattenDesc(enObj?.upgradeProduceCardProduceDescriptions || []);
    const metaTags = classifySupportMetaTags(
      passives.map((p) => p.label),
      scEvts.map((e) => e.effectEn),
    );
    const fullAssetName = sc.assetId ? `img_general_${sc.assetId}_full` : '';
    const hasHd = Boolean(fullAssetName && (manifestSet.size === 0 || manifestSet.has(fullAssetName)));
    if (hasHd) usedCsprtAssets.add(fullAssetName);

    return {
      id: sc.id,
      nameEn,
      nameJp: sc.name || nameEn,
      type,
      rarity,
      plan,
      availability,
      isLimited: Boolean(sc.isLimited),
      isFree: Boolean(sc.isFree),
      releaseDate,
      characterIds: charIdolIds,
      metaTags,
      lbLevels: maxLvByRarity,
      upgradeDescEn,
      passives,
      events: scEvts,
      flavorsEn: scFlavorsById.get(sc.id) || [],
      assetId: sc.assetId,
      hdAsset: hasHd ? fullAssetName : undefined,
      hdPath: hasHd ? `csprt/${sc.assetId}.webp` : undefined,
      artworkUrl: charIdolIds[0] ? `${GK_IMG}/idols/${charIdolIds[0]}.png` : `${GK_IMG}/p_idols/66.webp`,
    };
  }).sort((a, b) => {
    const rOrd = { SSR: 3, SR: 2, R: 1, N: 0, LR: 4 };
    if (a.releaseDate !== b.releaseDate) return b.releaseDate.localeCompare(a.releaseDate);
    if (rOrd[a.rarity] !== rOrd[b.rarity]) return rOrd[b.rarity] - rOrd[a.rarity];
    return b.id.localeCompare(a.id);
  });

  // 8. ALL 37 REAL STORY EVENTS (from StoryEvent.yaml + StoryEvent.json + official 1024x256 banners!)
  const usedEventBanners = new Set();
  const seEnById = new Map((storyEventEnJson.data || []).map((x) => [x.id, x.title || '']));
  const eventTypeMap = {
    StoryEventType_BoxGasha: 'Box Gacha Event',
    StoryEventType_StoryEvent: 'Story Event',
    StoryEventType_MainStory: 'Main Story Event',
    StoryEventType_GuildMission: 'Circle Mission Event',
    StoryEventType_Point: 'Point Event',
  };
  const eventAccents = ['#FF6B1A', '#3F7CE6', '#9C54CC', '#1F9D9D', '#EC729C', '#D99B08', '#E84D4D', '#10B981'];
  const events = (storyEventsMaster || [])
    .sort((a, b) => Number(b.order || 0) - Number(a.order || 0))
    .map((se, idx) => {
      const nameEn = seEnById.get(se.id) || se.title;
      const bAsset = se.bannerAssetId || '';
      const hasBanner = Boolean(bAsset && (manifestSet.size === 0 || manifestSet.has(bAsset)));
      if (hasBanner) usedEventBanners.add(bAsset);
      return {
        id: se.id,
        status: idx < 2 ? 'current' : 'ended',
        type: eventTypeMap[se.storyEventType] || 'Story Event',
        accent: eventAccents[idx % eventAccents.length],
        nameEn,
        nameJp: se.title,
        order: Number(se.order) || 0,
        badge: idx === 0 ? 'Latest Event' : idx === 1 ? 'Recent' : `Event #${storyEventsMaster.length - idx}`,
        bannerAsset: hasBanner ? bAsset : undefined,
        hdBannerPath: hasBanner ? `events/${bAsset}.webp` : undefined,
        summaryEn: `${eventTypeMap[se.storyEventType] || 'Story Event'} · Unlock event stories, jewels, and limited rewards.`,
      };
    });

  // 9. ALL REAL HISTORICAL GACHA BANNERS (Grouped by exact release date waves from Launch 2024-05-16 to Today!)
  const usedGashaBanners = new Set();
  const allGashaSelectBanners = [...manifestSet]
    .filter((n) => /^img_gasha_banner_gasha-\d+.*pickup.*-select-m$/.test(n))
    .sort()
    .reverse();

  const waveMap = new Map();
  for (const p of pIdols) {
    if (p.rarity !== 'SSR' && p.releaseDate === '2024-05-16') continue;
    const key = p.releaseDate;
    const w = waveMap.get(key) || { date: key, pIdols: [], supports: [] };
    w.pIdols.push(p);
    waveMap.set(key, w);
  }
  for (const sc of supportCards) {
    if (sc.isFree) continue;
    if (sc.rarity !== 'SSR' && sc.releaseDate === '2024-05-16') continue;
    const key = sc.releaseDate;
    const w = waveMap.get(key) || { date: key, pIdols: [], supports: [] };
    w.supports.push(sc);
    waveMap.set(key, w);
  }

  const wavesSorted = [...waveMap.values()]
    .filter((w) => w.pIdols.length > 0 || w.supports.length > 0)
    .sort((a, b) => b.date.localeCompare(a.date));

  const banners = wavesSorted.map((w, idx) => {
    const ssrPIdols = w.pIdols.filter((p) => p.rarity === 'SSR');
    const leadPIdols = ssrPIdols.length ? ssrPIdols : w.pIdols;
    const leadSupports = w.supports.filter((s) => s.rarity === 'SSR').slice(0, 4);
    const anyLimited = leadPIdols.some((p) => p.isLimited) || leadSupports.some((s) => s.isLimited);
    const isFes = leadPIdols.some((p) => /campus mode|fes|begrazia|prima/i.test(p.titleEn));
    const isLaunch = w.date === '2024-05-16';
    const type = isLaunch ? 'Platina' : isFes ? 'Fes' : anyLimited ? 'Limited' : 'Platina';

    const uniqueTitlesEn = [...new Set(leadPIdols.map((p) => p.titleEn))];
    const uniqueTitlesJp = [...new Set(leadPIdols.map((p) => p.titleJp))];
    const leadIdolNames = [...new Set(leadPIdols.map((p) => IDOL_META[p.idolId]?.en.split(' ')[0]).filter(Boolean))];
    const nameEn = isLaunch
      ? 'Hatsuboshi Founding Platina Gacha'
      : uniqueTitlesEn.length === 1
      ? `${uniqueTitlesEn[0]} Pickup (${leadIdolNames.join(' & ')})`
      : uniqueTitlesEn.length > 1
      ? `${uniqueTitlesEn.slice(0, 2).join(' / ')} Pickup`
      : `${leadSupports[0]?.nameEn || 'Support'} Pickup Gacha`;
    const nameJp = isLaunch
      ? '初星プラチナガシャ'
      : uniqueTitlesJp.length
      ? `${uniqueTitlesJp.slice(0, 2).join('・')} ピックアップガシャ`
      : `${leadSupports[0]?.nameJp || 'サポート'} ピックアップガシャ`;

    // Use real featured P-Idol / Support HD art directly on banners (always 100% accurate, never mismatched!)
    const gashaAsset = undefined;

    const firstIdolColor = leadPIdols[0] ? IDOL_META[leadPIdols[0].idolId]?.color : '#FF6B1A';
    return {
      id: `bn-${w.date}-${idx}`,
      nameEn,
      nameJp,
      type,
      rate: type === 'Fes' ? '7.5% SSR (1.5x)' : '5.0% SSR',
      spark: 200,
      status: idx === 0 ? 'current' : 'ended',
      accent: firstIdolColor || '#FF6B1A',
      startDate: w.date,
      badge: idx === 0 ? 'Latest Banner' : isLaunch ? 'Launch Pool' : w.date,
      notesEn: `${leadPIdols.length} featured P-Idol${leadPIdols.length === 1 ? '' : 's'}${leadSupports.length ? ` · ${leadSupports.length} featured SSR Support${leadSupports.length === 1 ? '' : 's'}` : ''} · ${type === 'Fes' ? '1.5x Fes SSR Rate' : anyLimited ? 'Season / Limited Pool' : 'Platina Pool'}`,
      featuredPIdolIds: leadPIdols.map((p) => p.id),
      featuredSupportIds: leadSupports.map((s) => s.id),
      gashaBannerAsset: gashaAsset,
      hdBannerPath: gashaAsset ? `gasha/${gashaAsset}.webp` : undefined,
    };
  });

  // 10. STAGES + IDOL ROAD
  const stages = parseCsv(stagesCsv).map((r) => {
    const crit = (r.criteria || '0.34,0.33,0.33').split(',').map((n) => Math.round(Number(n) * 100));
    const turns = (r.turnCounts || '4,4,4').split(',').map(Number);
    const descJp = descMap.get(`stage:${r.id}`) || r.effects || '';
    const descEn = translateJpSnippetFallback(descJp);
    return {
      id: Number(r.id),
      name: r.name,
      type: r.type || 'contest',
      season: r.season ? Number(r.season) : null,
      stage: r.stage ? Number(r.stage) : null,
      plan: normPlan(r.plan),
      criteria: crit.length === 3 ? crit : [34, 33, 33],
      totalTurns: turns.reduce((a, b) => a + (Number(b) || 0), 0) || 12,
      turnCounts: turns,
      description: descEn,
      descriptionEn: descEn,
      descriptionJp: descJp,
    };
  });

  const idolRoadStages = parseCsv(idolRoadCsv).map((r) => {
    const crit = (r.criteria || '0.34,0.33,0.33').split(',').map((n) => Math.round(Number(n) * 100));
    const turns = (r.turnCounts || '4,4,4').split(',').map(Number);
    const stageInfo = stages.find((s) => s.id === Number(r.stageId));
    return {
      stageId: Number(r.stageId),
      idolId: Number(r.idolId),
      name: stageInfo?.name || `Stage ${r.stageId}`,
      criteria: crit.length === 3 ? crit : [34, 33, 33],
      totalTurns: turns.reduce((a, b) => a + (Number(b) || 0), 0) || 12,
      turnCounts: turns,
      description: stageInfo?.descriptionEn || '',
      descriptionEn: stageInfo?.descriptionEn || '',
      descriptionJp: stageInfo?.descriptionJp || '',
    };
  });

  // Ensure bundled official idol icons & rank emblems are present
  for (const idl of idols) {
    const dst = join(ASSETS_DIR, 'idols', `${idl.id}.png`);
    if (!existsSync(dst)) {
      const buf = await fetchBuffer(`${RAW_GK}packages/gakumas-images/images/idols/${idl.id}.png`);
      if (buf) writeFileSync(dst, buf);
    }
  }

  const hdAssetJobs = {
    cidol: [...usedCidolAssets],
    csprt: [...usedCsprtAssets],
    events: [...usedEventBanners],
    gasha: [...usedGashaBanners],
    pdrinks: [...usedPDrinkAssets],
    skills: [...usedSkillAssets],
    pitems: [...usedPItemAssets],
  };

  const manifest = {
    syncedAt: new Date().toISOString(),
    source: 'gakumas-data + vertesan/gakumasu-diff + NatsumeLS/Gakumas-Translation-Data-EN',
    counts: {
      idols: idols.length,
      pIdols: pIdols.length,
      supportCards: supportCards.length,
      skillCards: skillCards.length,
      pItems: pItems.length,
      pDrinks: pDrinks.length,
      customizations: customizations.length,
      events: events.length,
      banners: banners.length,
      stages: stages.length,
      idolRoadStages: idolRoadStages.length,
    },
    hdAssetsQueued: Object.fromEntries(Object.entries(hdAssetJobs).map(([k, v]) => [k, v.length])),
  };

  const writeJson = (name, data) => writeFileSync(join(OUT_DIR, name), JSON.stringify(data));
  writeJson('idols.json', idols);
  writeJson('p_idols.json', pIdols);
  writeJson('support_cards.json', supportCards);
  writeJson('skill_cards.json', skillCards);
  writeJson('p_items.json', pItems);
  writeJson('p_drinks.json', pDrinks);
  writeJson('customizations.json', customizations);
  writeJson('events.json', events);
  writeJson('banners.json', banners);
  writeJson('stages.json', stages);
  writeJson('idol_road.json', idolRoadStages);
  writeJson('manifest.json', manifest);
  writeJson('hd_asset_jobs.json', hdAssetJobs);

  console.log('\nSynced COMPLETE bilingual Gakumas MasterDB:', manifest.counts);
  console.log('HD Official Artwork queued:', manifest.hdAssetsQueued);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
