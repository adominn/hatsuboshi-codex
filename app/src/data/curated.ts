import { ChallengeItem, EventChoiceEntry, SavedMemory } from '../types/gakumas';

export const SPECIAL_TRAINING_STEPS = [
  { lv: 0, label: 'Base', summary: 'Initial stats & unawakened illustration' },
  { lv: 1, label: 'Stam +2', summary: 'Improves total starting Stamina (+2)' },
  { lv: 2, label: 'SP Rate', summary: 'Unlocks "Increased SP Lesson Rate" passive (+6%)' },
  { lv: 3, label: 'Awaken', summary: 'Upgrades Signature Card to (+) & unlocks Awakened Art' },
  { lv: 4, label: 'Stats +', summary: 'Improves initial Vo/Da/Vi statline (+15/+12/+8)' },
  { lv: 5, label: 'Stam +3', summary: 'Further improves total starting Stamina (+3)' },
  { lv: 6, label: 'SP Rate+', summary: 'Upgrades "Increased SP Lesson Rate" passive (+12%)' },
] as const;

export const TALENT_BLOOM_STEPS = [
  { lb: 0, multAdd: 0, summary: 'Base stat multipliers & LB0 Signature P-Item' },
  { lb: 1, multAdd: 1.5, summary: 'Stat Lesson Bonus +1.5% across specialties' },
  { lb: 2, multAdd: 3.0, summary: 'Upgrades Signature P-Item to LB2+ & unlocks exam bonus' },
  { lb: 3, multAdd: 4.5, summary: 'Stat Lesson Bonus +4.5% & initial P-Points +30' },
  { lb: 4, multAdd: 6.5, summary: 'Max stat multiplier (+6.5%) & Alt Costume Recolor unlocked' },
] as const;

export const CHALLENGE_ITEMS: ChallengeItem[] = [
  {
    id: 'ch-gripper',
    slot: 1,
    nameEn: 'Reinforced Gripper',
    ruby: [['強化', 'きょうか'], ['グリッパー', null]],
    pItemIconId: 1,
    variants: {
      original: { reward: 'Initial P-Points +50 · Stat Cap Bonus', handicap: 'Lesson stamina cost +20% · Rival score +5%' },
      red: { reward: 'On Gift: Next lesson Motivation +2 & Impression +2', handicap: 'Rival score +5% · Additional stamina consumed +1 (2x)' },
      purple: { reward: 'After Date: Next lesson Good Cond. +2t & Conc. +2', handicap: 'Rival score +5% · Additional stamina consumed +1 (2x)' },
    },
  },
  {
    id: 'ch-heels',
    slot: 2,
    nameEn: 'Reinforced Heels',
    ruby: [['強化', 'きょうか'], ['ヒール', null]],
    pItemIconId: 2,
    variants: {
      original: { reward: 'Initial Stats +35 · Higher SP Lesson Bonus', handicap: 'Lesson clear target +10% · Exam rival score +8%' },
      red: { reward: 'Lesson Bonus +10% · Shield +3 on active turn', handicap: 'Stamina cost +1 per Active card · Rival score +8%' },
      purple: { reward: 'End of Date: Good Condition +3 turns & Draw +1', handicap: 'Consultation prices +25% · Rival score +8%' },
    },
  },
  {
    id: 'ch-ball',
    slot: 3,
    nameEn: 'Strengthening Ball',
    ruby: [['強化', 'きょうか'], ['ボール', null]],
    pItemIconId: 3,
    variants: {
      original: { reward: 'Max Stat Cap Push · High Rank Multiplier', handicap: 'Exam Stamina drain +2 · Rival score +10%' },
      red: { reward: 'Lesson Bonus +10% · Shield +2 & Impression +2', handicap: 'Reduced Good Condition turns · Rival score +10%' },
      purple: { reward: 'Anomaly Switch Enthusiasm +3 · Full Power +2', handicap: 'Stamina heal -20% · Rival score +10%' },
    },
  },
];

export const EVENT_CHOICES: EventChoiceEntry[] = [
  {
    id: 'ch-saki-run',
    sourceType: 'pIdol',
    sourceId: 'pidol:66',
    sourceName: 'Saki · Campus mode!!',
    titleEn: 'Morning Run with Ume',
    ruby: [['佑芽', 'うめ'], ['との', null], ['朝練', 'あされん']],
    choices: [
      { en: 'Sprint the final hill', ruby: [['最後', 'さいご'], ['の', null], ['坂', 'さか'], ['を', null], ['全力', 'ぜんりょく']], out: 'Vocal +22 · Dance +22 · Stamina -6' },
      { en: 'Keep a steady pace', ruby: [['一定', 'いってい'], ['ペースを', null], ['維持', 'いじ']], out: 'Vocal +14 · Stamina +8 · Remove 1 Trouble' },
    ],
  },
  {
    id: 'ch-tea-break',
    sourceType: 'support',
    sourceId: 's_card-3-0000',
    sourceName: "I'll Make Some for You Too!",
    titleEn: 'Lunchbox Sharing',
    ruby: [['お弁当', 'おべんとう'], ['シェア', null]],
    choices: [
      { en: 'Taste-test the spicy dish', ruby: [['辛口', 'からくち'], ['おかずを', null], ['味見', 'あじみ']], out: 'Visual +32 · Stamina -5' },
      { en: 'Eat slowly & recover energy', ruby: [['ゆっくり', null], ['休憩', 'きゅうけい']], out: 'Visual +18 · Stamina +8 · Upgrade Skill Card' },
    ],
  },
  {
    id: 'ch-rooftop',
    sourceType: 'support',
    sourceId: 's_card-3-0001',
    sourceName: 'Cute? Cute!!',
    titleEn: 'Extra Practice Session',
    ruby: [['追加', 'ついか'], ['レッスン', null]],
    choices: [
      { en: 'Push full stage routine', ruby: [['通', 'とお'], ['し', null], ['リハを', null], ['続行', 'ぞっこう']], out: 'Dance +35 · Stamina -6' },
      { en: 'Cool down & review poses', ruby: [['クールダウン', null], ['と', null], ['確認', 'かくにん']], out: 'Dance +15 · P-Points +45 · Stamina +5' },
    ],
  },
  {
    id: 'ch-coaching',
    sourceType: 'support',
    sourceId: 's_card-3-0002',
    sourceName: 'Teacher Asari Consultation',
    titleEn: 'Midterm Consultation',
    ruby: [['中間', 'ちゅうかん'], ['面談', 'めんだん']],
    choices: [
      { en: 'Target SP Lessons aggressively', ruby: [['SPレッスン', null], ['重視', 'じゅうし']], out: 'All Stats +14 · Stamina -4' },
      { en: 'Prioritize stamina recovery', ruby: [['体力', 'たいりょく'], ['回復', 'かいふく'], ['優先', 'ゆうせん']], out: 'Stamina +14 · P-Points +35' },
    ],
  },
];

export const DEFAULT_MEMORIES: SavedMemory[] = [
  {
    id: 'mem-1',
    label: 'Saki S+ Contest Main',
    rank: 'S+',
    pIdolId: 66,
    inheritance: 'Pre-Midterm',
    cost: 690,
    params: [1620, 1410, 890, 42],
    passives: ['Initial Vocal +45', 'Vocal Lesson Bonus +4.5%', 'SP Lesson Rate +6%'],
    skillCardIds: [162, 164, 116, 723],
    customCount: 2,
  },
  {
    id: 'mem-2',
    label: 'Tsubame SS+ Legend Carry',
    rank: 'SS+',
    pIdolId: 121,
    inheritance: 'Post-Midterm',
    cost: 795,
    params: [1850, 1280, 2410, 44],
    passives: ['Initial Visual +52', 'Visual Lesson Bonus +5.0%'],
    skillCardIds: [788, 721, 162],
    customCount: 3,
  },
];

export const SCENARIOS = [
  { id: 'hajime-reg', name: 'Hajime — Regular / Pro', cap: '1,000 / 1,500', highlights: 'Core Produce loop: Lessons, Study, Consultation, Midterm & Final Exam. Pro preferred once unlocked.' },
  { id: 'hajime-master', name: 'Hajime — Master Mode', cap: '1,800 / stat', highlights: 'Randomized Gift/Date/Consultation rooms, early SSR Gifts, and up to 3 Challenge P-Item slots.' },
  { id: 'hajime-legend', name: 'Hajime — Legend Mode', cap: '3,000 / stat', highlights: 'All Lessons act as Catch-up (all-stat gain), 2x Card Customizations, Midterm Rating, and Legend (LR) exclusive drops.' },
  { id: 'nia', name: 'N.I.A (Pro / Master)', cap: '2,000 / 2,600', highlights: 'Fan Vote ranking + Audition stages (Melobang / Galaxy / Quartet / Finale) & Card Customizations.' },
  { id: 'hif', name: 'H.I.F (Hatsuboshi Idol Festival)', cap: '3,200 / stat', highlights: 'Endgame 2-Round Final combining Round 1 + Round 2 score with Pre-Round 2 Star quality (x1.5 boost).' },
];

export const GLOSSARY = [
  { id: 'g-sense', cat: 'Plan', title: 'Sense (Good Condition / Concentration / Great Condition)', ruby: [['好調', 'こうちょう'], ['・', null], ['集中', 'しゅうちゅう'], ['・', null], ['絶好調', 'ぜっこうちょう']] as [string, string | null][], body: 'Consistent firepower start-to-finish. Good Condition gives +50% Parameter; Concentration adds flat damage per stack; Great Condition adds +10% Parameter per turn of Good Condition remaining.' },
  { id: 'g-logic', cat: 'Plan', title: 'Logic (Good Impression / Motivation / Shield)', ruby: [['好印象', 'こういんしょう'], ['・', null], ['やる気', 'やるき'], ['・', null], ['元気', 'げんき']] as [string, string | null][], body: 'Impression deals end-of-turn damage over time & scales Impression nukes; Motivation boosts Shield (Genki) gain for huge late-turn bursts.' },
  { id: 'g-anomaly', cat: 'Plan', title: 'Anomaly (Preservation / Strength / Full Power / Relax)', ruby: [['温存', 'おんぞん'], ['・', null], ['強気', 'つよき'], ['・', null], ['全力', 'ぜんりょく'], ['・', null], ['のんびり', null]] as [string, string | null][], body: 'Stance-dancing plan. Preservation cuts stamina & cost; Strength amplifies damage & stamina cost; switching triggers Growth & Enthusiasm. Entering Full Power from Preservation gives extra card draw & Enthusiasm.' },
  { id: 'g-rest', cat: 'Strategy', title: 'Rest Meta Build (PlayRun §10)', ruby: [['休む', 'やすむ'], ['編成', 'へんせい']] as [string, string | null][], body: 'Stack Supports that trigger stats/heal on Rest. Click Rest on every non-Lesson/non-Study turn! Rest is disabled at 100% Stamina, so always keep at least -1 Stamina below max before a Rest turn.' },
  { id: 'g-memory', cat: 'Memories', title: 'Memory Inheritance & Cost Window (PlayRun §5)', ruby: [['メモリー', null], ['継承', 'けいしょう']] as [string, string | null][], body: 'Memories pass 1–5 Skill Cards + stat passives to future runs (Pre-Midterm vs Post-Midterm). Final Produce Rank sets the Cost Window (e.g., S+ = 546–741, SS+ = 651–858) for Skill Card Lottery rolls.' },
  { id: 'g-trueend', cat: 'Progression', title: 'True End Conditions (PlayRun §8)', ruby: [['親愛度', 'しんあいど'], [' True End', null]] as [string, string | null][], body: 'Every idol requires: (1) Affection Lv.9, (2) 1,000+ signature stat, and (3) their unique Lv.6+ unlock mission (15 SP Lessons, 15 Consultations, 250 Skill Cards, 5 Wins, or 50,000 Produce Points).' },
];
