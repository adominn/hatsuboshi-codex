// Hatsuboshi Codex — UI/UX v2 Complete Gakumas Mechanics Catalog
// Includes: Idols, P-Idols (Special Training Lv0-6, Talent Bloom LB0-4, True End),
// Supports (Rest Meta & LB0-4), Skills (Active/Mental, PLv, Customizations, Legend LR),
// P-Items, P-Drinks, Challenge Items (Orig/Red/Purple), Contest Seasons, Idol Road,
// Events, Banners, Event Choices, Memories, and PlayRun Guide Glossary.

window.GAKUMAS_DB = (() => {
  const oshiThemes = [
    { id: 'hatsuboshi', name: 'Hatsuboshi', color: '#FF6B1A' },
    { id: 'saki', name: 'Saki', color: '#E84D4D' },
    { id: 'temari', name: 'Temari', color: '#3F7CE6' },
    { id: 'kotone', name: 'Kotone', color: '#D99B08' },
    { id: 'hiro', name: 'Hiro', color: '#1F9D9D' },
    { id: 'tsubame', name: 'Tsubame', color: '#7D66CC' },
    { id: 'sena', name: 'Sena', color: '#C98916' },
    { id: 'ume', name: 'Ume', color: '#E65C3E' },
  ];

  const idols = [
    {
      id: 'saki', numId: 1, en: 'Saki Hanami', ruby: [['花海', 'はなみ'], [' ', null], ['咲季', 'さき']], ch: '咲', color: '#E84D4D', unit: 'Re;IRIS',
      trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Clear 15 SP Lessons with Saki' },
      niaOrder: [3, 2, 1], niaBalance: 'flat',
    },
    {
      id: 'temari', numId: 2, en: 'Temari Tsukimura', ruby: [['月村', 'つきむら'], [' ', null], ['手毬', 'てまり']], ch: '毬', color: '#3F7CE6', unit: 'Re;IRIS',
      trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Use 250 Skill Cards total with Temari' },
      niaOrder: [1, 2, 3], niaBalance: 'skew',
    },
    {
      id: 'kotone', numId: 3, en: 'Kotone Fujita', ruby: [['藤田', 'ふじた'], [' ', null], ['ことね', null]], ch: 'こ', color: '#E5A817', unit: 'Re;IRIS',
      trueEnd: { stat: 'Dance >= 1,000', affection: 'Affection Lv.9', mission: 'Buy 15 items at Asari Consultation' },
      niaOrder: [3, 1, 2], niaBalance: 'skew',
    },
    {
      id: 'mao', numId: 4, en: 'Mao Arimura', ruby: [['有村', 'ありむら'], [' ', null], ['麻央', 'まお']], ch: '麻', color: '#9C54CC', unit: 'Class 3-1',
      trueEnd: { stat: 'Dance >= 1,000', affection: 'Affection Lv.9', mission: 'Produce & win 5 times with Mao' },
      niaOrder: [1, 3, 2], niaBalance: 'skew',
    },
    {
      id: 'lilja', numId: 5, en: 'Lilja Katsuragi', ruby: [['葛城', 'かつらぎ'], [' ', null], ['リーリヤ', null]], ch: 'リ', color: '#58A8B8', unit: 'Class 1-1',
      trueEnd: { stat: 'Visual >= 1,000', affection: 'Affection Lv.9', mission: 'Earn 50,000 total Produce Points' },
      niaOrder: [3, 2, 1], niaBalance: 'flat',
    },
    {
      id: 'china', numId: 6, en: 'China Kuramoto', ruby: [['倉本', 'くらもと'], [' ', null], ['千奈', 'ちな']], ch: '千', color: '#EE7B33', unit: 'Class 1-1',
      trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Use 250 Skill Cards total with China' },
      niaOrder: [3, 1, 2], niaBalance: 'skew',
    },
    {
      id: 'hiro', numId: 7, en: 'Hiro Shinosawa', ruby: [['篠澤', 'しのさわ'], [' ', null], ['広', 'ひろ']], ch: '広', color: '#2CA8A8', unit: 'Class 1-1',
      trueEnd: { stat: 'Visual >= 1,000', affection: 'Affection Lv.9', mission: 'Clear 15 SP Lessons with Hiro' },
      niaOrder: [3, 1, 2], niaBalance: 'skew',
    },
    {
      id: 'ume', numId: 11, en: 'Ume Hanami', ruby: [['花海', 'はなみ'], [' ', null], ['佑芽', 'うめ']], ch: '佑', color: '#E65C3E', unit: 'Begrazia',
      trueEnd: { stat: 'Dance >= 1,000', affection: 'Affection Lv.9', mission: 'Produce & win 5 times with Ume' },
      niaOrder: [2, 3, 1], niaBalance: 'flat',
    },
    {
      id: 'sena', numId: 12, en: 'Sena Juo', ruby: [['十王', 'じゅうおう'], [' ', null], ['星南', 'せな']], ch: '星', color: '#D49824', unit: 'Begrazia',
      trueEnd: { stat: 'Vocal >= 1,000', affection: 'Affection Lv.9', mission: 'Earn 50,000 total Produce Points' },
      niaOrder: [1, 3, 2], niaBalance: 'skew',
    },
    {
      id: 'tsubame', numId: 13, en: 'Tsubame Amaya', ruby: [['雨夜', 'あまや'], [' ', null], ['燕', 'つばめ']], ch: '燕', color: '#7D66CC', unit: 'Student Council',
      trueEnd: { stat: 'Visual >= 1,000', affection: 'Affection Lv.9', mission: 'Clear 15 SP Lessons with Tsubame' },
      niaOrder: [2, 1, 3], niaBalance: 'skew',
    },
  ];

  const idolById = Object.fromEntries(idols.map((x) => [x.id, x]));

  const SPECIAL_TRAINING_STEPS = [
    { lv: 0, label: 'Base', summary: 'Initial stats & unawakened illustration' },
    { lv: 1, label: 'Stam +2', summary: 'Improves total starting Stamina (+2)' },
    { lv: 2, label: 'SP Rate', summary: 'Unlocks "Increased SP Lesson Rate" passive (+6%)' },
    { lv: 3, label: 'Awaken', summary: 'Upgrades Signature Card to (+) & unlocks Awakened Art' },
    { lv: 4, label: 'Stats +', summary: 'Improves initial Vo/Da/Vi statline (+15/+12/+8)' },
    { lv: 5, label: 'Stam +3', summary: 'Further improves total starting Stamina (+3)' },
    { lv: 6, label: 'SP Rate+', summary: 'Upgrades "Increased SP Lesson Rate" passive (+12%)' },
  ];

  const TALENT_BLOOM_STEPS = [
    { lb: 0, multAdd: 0, summary: 'Base stat multipliers & LB0 Signature P-Item' },
    { lb: 1, multAdd: 1.5, summary: 'Stat Lesson Bonus +1.5% across specialties' },
    { lb: 2, multAdd: 3.0, summary: 'Upgrades Signature P-Item to LB2+ & unlocks exam bonus' },
    { lb: 3, multAdd: 4.5, summary: 'Stat Lesson Bonus +4.5% & initial P-Points +30' },
    { lb: 4, multAdd: 6.5, summary: 'Max stat multiplier (+6.5%) & Alt Costume Recolor unlocked' },
  ];

  const pIdols = [
    {
      id: 'p-saki-cm', idolId: 'saki', titleEn: 'Campus Mode!!', titleRuby: [['Campus mode!!', null]],
      rarity: 'SSR', plan: 'Sense', archetype: 'Good Condition / Conc.', specialty: 'Vocal', availability: 'Fes', releaseDate: '2026-11-16', isNew: true,
      stats: { vo: 108, da: 102, vi: 64, stam: 34 },
      bonuses: { vo: 18.5, da: 14.0, vi: 6.0 },
      uniqueSkillId: 'sk-saki-cm', uniqueItemId: 'it-saki-cm', bannerIds: ['bn-cm-fes'],
    },
    {
      id: 'p-temari-winter', idolId: 'temari', titleEn: 'Winter Illumination', titleRuby: [['冬', 'ふゆ'], ['の', null], ['イルミネーション', null]],
      rarity: 'SSR', plan: 'Sense', archetype: 'Concentration', specialty: 'Vocal', availability: 'Limited', releaseDate: '2026-12-10', isNew: true,
      stats: { vo: 114, da: 78, vi: 74, stam: 33 },
      bonuses: { vo: 21.5, da: 9.0, vi: 8.0 },
      uniqueSkillId: 'sk-temari-luna', uniqueItemId: 'it-temari-scarf', bannerIds: ['bn-winter-platina'],
    },
    {
      id: 'p-kotone-world', idolId: 'kotone', titleEn: 'World Number One Cute', titleRuby: [['世界一', 'せかいいち'], ['可愛', 'かわい'], ['い', null], ['私', 'わたし']],
      rarity: 'SSR', plan: 'Logic', archetype: 'Good Impression', specialty: 'Dance', availability: 'Permanent', releaseDate: '2024-05-16', isNew: false,
      stats: { vo: 68, da: 106, vi: 98, stam: 35 },
      bonuses: { vo: 6.0, da: 17.5, vi: 15.0 },
      uniqueSkillId: 'sk-kotone-world', uniqueItemId: 'it-kotone-clip', bannerIds: ['bn-kotone-bd', 'bn-launch'],
    },
    {
      id: 'p-ume-spirit', idolId: 'ume', titleEn: 'Rolling!! Fighting Spirit', titleRuby: [['滾', 'たぎ'], ['れ', null], ['闘志', 'とうし']],
      rarity: 'SSR', plan: 'Anomaly', archetype: 'Full Power', specialty: 'Dance', availability: 'Limited', releaseDate: '2026-10-22', isNew: false,
      stats: { vo: 84, da: 114, vi: 76, stam: 36 },
      bonuses: { vo: 10.0, da: 20.5, vi: 8.0 },
      uniqueSkillId: 'sk-ume-full', uniqueItemId: 'it-ume-band', bannerIds: ['bn-autumn-lim'],
    },
    {
      id: 'p-tsubame-pride', idolId: 'tsubame', titleEn: 'Campus Mode!! Tsubame', titleRuby: [['Campus mode!!', null], [' ', null], ['燕', 'つばめ']],
      rarity: 'SSR', plan: 'Anomaly', archetype: 'Stance Switch', specialty: 'Visual', availability: 'Fes', releaseDate: '2025-12-26', isNew: true,
      stats: { vo: 96, da: 74, vi: 116, stam: 34 },
      bonuses: { vo: 13.0, da: 8.0, vi: 21.0 },
      uniqueSkillId: 'sk-tsubame-agg', uniqueItemId: 'it-tsubame-crest', bannerIds: ['bn-tsubame-debut'],
    },
    {
      id: 'p-sena-star', idolId: 'sena', titleEn: 'First Star Sovereign', titleRuby: [['一番星', 'いちばんぼし'], ['の', null], ['冠', 'かんむり']],
      rarity: 'SSR', plan: 'Anomaly', archetype: 'Full Power / Relax', specialty: 'Vocal', availability: 'Fes', releaseDate: '2026-08-15', isNew: false,
      stats: { vo: 115, da: 92, vi: 88, stam: 34 },
      bonuses: { vo: 19.5, da: 11.0, vi: 11.0 },
      uniqueSkillId: 'sk-sena-star', uniqueItemId: 'it-sena-crown', bannerIds: ['bn-summer-fes'],
    },
    {
      id: 'p-hiro-koushin', idolId: 'hiro', titleEn: 'Koushin (Bright Glow)', titleRuby: [['光景', 'こうけい']],
      rarity: 'SSR', plan: 'Logic', archetype: 'Motivation / Shield', specialty: 'Visual', availability: 'Permanent', releaseDate: '2024-05-16', isNew: false,
      stats: { vo: 70, da: 68, vi: 116, stam: 28 },
      bonuses: { vo: 8.5, da: 6.0, vi: 24.0 },
      uniqueSkillId: 'sk-hiro-motiv', uniqueItemId: 'it-hiro-book', bannerIds: ['bn-hiro-bd', 'bn-launch'],
    },
    {
      id: 'p-mao-fluorite', idolId: 'mao', titleEn: 'Fluorite Prince', titleRuby: [['Fluorite', null]],
      rarity: 'SSR', plan: 'Sense', archetype: 'Good Condition', specialty: 'Dance', availability: 'Permanent', releaseDate: '2024-05-16', isNew: false,
      stats: { vo: 80, da: 108, vi: 82, stam: 34 },
      bonuses: { vo: 10.0, da: 19.0, vi: 9.5 },
      uniqueSkillId: 'sk-saki-cm', uniqueItemId: 'it-saki-cm', bannerIds: ['bn-launch'],
    },
  ];

  const supportCards = [
    {
      id: 'sup-asari-tea', nameEn: 'After-School Tea Break', ruby: [['放課後', 'ほうかご'], ['ティータイム', null]],
      type: 'Vocal', attrCode: 'Vo', rarity: 'SSR', plan: 'Sense', availability: 'Limited', isNew: true,
      metaTags: ['SP Rate', 'Stat Gain'],
      grantedSkillId: 'sk-sup-encore', bannerIds: ['bn-cm-fes'], lbLevels: [40, 45, 50, 55, 60],
      scaling: { initialStat: [24, 30, 36, 44, 52], spLessonRate: [14, 17, 21, 25, 30], lessonBonus: [6.5, 8.0, 9.5, 11.5, 13.5], eventHeal: [4, 4, 5, 6, 7] },
      passives: [
        { reqLb: 0, label: 'Initial Vocal up', vals: ['+24', '+30', '+36', '+44', '+52'] },
        { reqLb: 0, label: 'Vocal SP Lesson rate', vals: ['+14%', '+17%', '+21%', '+25%', '+30%'] },
        { reqLb: 1, label: 'Vocal Lesson Bonus', vals: ['Locked', '+8.0%', '+9.5%', '+11.5%', '+13.5%'] },
        { reqLb: 2, label: 'Vocal +12 on Good Condition card', vals: ['Locked', 'Locked', '+12', '+15', '+18'] },
        { reqLb: 4, label: 'Final Exam Vocal bonus', vals: ['Locked', 'Locked', 'Locked', 'Locked', '+5.5%'] },
      ],
      eventChoiceIds: ['ch-tea-break'],
    },
    {
      id: 'sup-rooftop-dance', nameEn: 'Sunset Rooftop Rehearsal', ruby: [['夕暮', 'ゆうぐ'], ['れ', null], ['屋上', 'おくじょう'], ['リハ', null]],
      type: 'Dance', attrCode: 'Da', rarity: 'SSR', plan: 'Anomaly', availability: 'Permanent', isNew: true,
      metaTags: ['SP Rate', 'Stamina Heal'],
      grantedSkillId: 'sk-sup-rhythm', bannerIds: ['bn-winter-platina', 'bn-autumn-lim'], lbLevels: [40, 45, 50, 55, 60],
      scaling: { initialStat: [22, 27, 33, 40, 48], spLessonRate: [16, 20, 24, 28, 34], lessonBonus: [6.0, 7.5, 9.0, 10.5, 12.5], eventHeal: [3, 4, 4, 5, 6] },
      passives: [
        { reqLb: 0, label: 'Initial Dance up', vals: ['+22', '+27', '+33', '+40', '+48'] },
        { reqLb: 0, label: 'Dance SP Lesson rate', vals: ['+16%', '+20%', '+24%', '+28%', '+34%'] },
        { reqLb: 1, label: 'Dance Lesson Bonus', vals: ['Locked', '+7.5%', '+9.0%', '+10.5%', '+12.5%'] },
        { reqLb: 2, label: 'Stamina +3 on Full Power entry', vals: ['Locked', 'Locked', '+3', '+4', '+5'] },
        { reqLb: 4, label: 'Class Change Dance +15', vals: ['Locked', 'Locked', 'Locked', 'Locked', '+15'] },
      ],
      eventChoiceIds: ['ch-rooftop'],
    },
    {
      id: 'sup-rest-naps', nameEn: 'Afternoon Dormitory Nap', ruby: [['昼下', 'ひるさ'], ['がりの', null], ['寮', 'りょう'], ['うたた寝', 'ね']],
      type: 'Visual', attrCode: 'Vi', rarity: 'SSR', plan: 'Free', availability: 'Permanent', isNew: true,
      metaTags: ['Rest Meta', 'Stamina Heal'],
      grantedSkillId: 'sk-sup-sparkle', bannerIds: ['bn-tsubame-debut'], lbLevels: [40, 45, 50, 55, 60],
      scaling: { initialStat: [20, 25, 31, 38, 46], spLessonRate: [11, 14, 17, 21, 26], lessonBonus: [6.0, 7.5, 9.0, 11.0, 13.0], eventHeal: [6, 7, 8, 9, 11] },
      passives: [
        { reqLb: 0, label: 'Visual +18 when clicking Rest', vals: ['+18', '+22', '+26', '+32', '+38'] },
        { reqLb: 0, label: 'Rest Stamina recovery up', vals: ['+4', '+5', '+6', '+7', '+8'] },
        { reqLb: 1, label: 'Visual Lesson Bonus', vals: ['Locked', '+7.5%', '+9.0%', '+11.0%', '+13.0%'] },
        { reqLb: 2, label: 'Remove 1 Skill Card on Rest (1x)', vals: ['Locked', 'Locked', 'Active', 'Active', 'Active'] },
        { reqLb: 4, label: 'Bonus Visual +12 after Rest', vals: ['Locked', 'Locked', 'Locked', 'Locked', '+12'] },
      ],
      eventChoiceIds: ['ch-library'],
    },
    {
      id: 'sup-assist-director', nameEn: 'Asari Coaching Plan', ruby: [['あさり', null], ['先生', 'せんせい'], ['の', null], ['指導', 'しどう']],
      type: 'Assist', attrCode: 'As', rarity: 'SSR', plan: 'Free', availability: 'Event', isNew: false,
      metaTags: ['Rest Meta', 'P-Point / Shop'],
      grantedSkillId: 'sk-sup-encore', bannerIds: [], lbLevels: [40, 45, 50, 55, 60],
      scaling: { initialStat: [18, 22, 26, 32, 38], spLessonRate: [10, 12, 15, 18, 22], lessonBonus: [5.5, 6.5, 8.0, 9.5, 11.0], eventHeal: [6, 7, 8, 9, 11] },
      passives: [
        { reqLb: 0, label: 'All Stats +9 when clicking Rest', vals: ['+9', '+11', '+13', '+16', '+19'] },
        { reqLb: 0, label: 'Rest Stamina recovery up', vals: ['+6', '+7', '+8', '+9', '+11'] },
        { reqLb: 2, label: 'Initial P-Points up', vals: ['Locked', 'Locked', '+60', '+75', '+90'] },
        { reqLb: 4, label: 'All-type Lesson Bonus', vals: ['Locked', 'Locked', 'Locked', 'Locked', '+11.0%'] },
      ],
      eventChoiceIds: ['ch-coaching'],
    },
    {
      id: 'sup-library-vi', nameEn: 'Quiet Library Notes', ruby: [['静', 'しず'], ['かな', null], ['図書室', 'としょしつ'], ['ノート', null]],
      type: 'Visual', attrCode: 'Vi', rarity: 'SSR', plan: 'Logic', availability: 'Permanent', isNew: false,
      metaTags: ['P-Point / Shop', 'Card Deletion'],
      grantedSkillId: 'sk-sup-sparkle', bannerIds: ['bn-tsubame-debut'], lbLevels: [40, 45, 50, 55, 60],
      scaling: { initialStat: [26, 32, 38, 45, 54], spLessonRate: [12, 15, 19, 23, 28], lessonBonus: [7.0, 8.5, 10.0, 12.0, 14.0], eventHeal: [5, 5, 6, 7, 8] },
      passives: [
        { reqLb: 0, label: 'Initial Visual up', vals: ['+26', '+32', '+38', '+45', '+54'] },
        { reqLb: 0, label: 'Visual SP Lesson rate', vals: ['+12%', '+15%', '+19%', '+23%', '+28%'] },
        { reqLb: 1, label: 'Visual Lesson Bonus', vals: ['Locked', '+8.5%', '+10.0%', '+12.0%', '+14.0%'] },
        { reqLb: 2, label: 'P-Points +45 on Card Delete', vals: ['Locked', 'Locked', '+45', '+55', '+70'] },
        { reqLb: 4, label: 'Consultation upgrade discount', vals: ['Locked', 'Locked', 'Locked', 'Locked', '-15%'] },
      ],
      eventChoiceIds: ['ch-library'],
    },
    {
      id: 'sup-summer-stage', nameEn: 'Midsummer Live Encore', ruby: [['真夏', 'まなつ'], ['の', null], ['ライブアンコール', null]],
      type: 'Visual', attrCode: 'Vi', rarity: 'SSR', plan: 'Sense', availability: 'Fes', isNew: false,
      metaTags: ['SP Rate', 'Stat Gain'],
      grantedSkillId: 'sk-sup-encore', bannerIds: ['bn-summer-fes'], lbLevels: [40, 45, 50, 55, 60],
      scaling: { initialStat: [28, 34, 40, 47, 56], spLessonRate: [15, 18, 22, 26, 32], lessonBonus: [7.0, 8.5, 10.5, 12.5, 14.5], eventHeal: [4, 5, 5, 6, 7] },
      passives: [
        { reqLb: 0, label: 'Initial Visual up', vals: ['+28', '+34', '+40', '+47', '+56'] },
        { reqLb: 0, label: 'Visual SP Lesson rate', vals: ['+15%', '+18%', '+22%', '+26%', '+32%'] },
        { reqLb: 1, label: 'Visual Lesson Bonus', vals: ['Locked', '+8.5%', '+10.5%', '+12.5%', '+14.5%'] },
        { reqLb: 4, label: 'Exam Turn 1 Good Condition +2', vals: ['Locked', 'Locked', 'Locked', 'Locked', '+2 turns'] },
      ],
      eventChoiceIds: ['ch-library'],
    },
  ];

  const skillCards = [
    // Legend Mode Exclusive Cards (LR) — PlayRun Guide §12.3
    {
      id: 'sk-lr-kingly', nameEn: 'Kingly Presence', ruby: [['王者', 'おうじゃ'], ['の', null], ['風格', 'ふうかく']],
      plan: 'Sense', rarity: 'LR', category: 'Mental', sourceType: 'produce', plv: 1, legendOnly: true, cost: 4, contestPower: 210,
      tags: ['Once/Lesson', 'Legend LR'],
      keywords: ['kouchou', 'shuchu', 'zekkouchou'], keywordNames: ['Good Condition', 'Concentration', 'Great Condition'],
      base: 'Gain Concentration +3, Good Condition +3 turns, +1 Card Play. Under Great Condition, skipping turn grants +1 Play, Draw 2, and Parameter +110% next turn.',
      plus: 'Gain Concentration +4, Good Condition +4 turns, +1 Card Play. Enhanced Great Condition skip grants Parameter +135% next turn.',
      customizations: [
        { id: 'c1', label: 'Stamina Cost -2', effect: 'Reduces card stamina cost by 2.' },
        { id: 'c2', label: 'Concentration +2', effect: 'Adds +2 Concentration on play.' },
        { id: 'c3', label: '1st Turn Guaranteed', effect: 'Always drawn in Opening Hand (開始時手札).' },
      ],
      grantedBy: [{ type: 'scenario', id: 'hajime-legend', label: 'Hajime Legend Exclusive Drop' }],
    },
    {
      id: 'sk-lr-masterpiece', nameEn: 'Masterpiece', ruby: [['マスターピース', null]],
      plan: 'Sense', rarity: 'LR', category: 'Active', sourceType: 'produce', plv: 1, legendOnly: true, cost: 5, contestPower: 210,
      tags: ['Once/Lesson', 'Legend LR'],
      keywords: ['shuchu', 'kouchou'], keywordNames: ['Concentration', 'Good Condition'],
      base: 'Consumes 4 Concentration to deal massive Parameter scaling (x2.4) and +1 Card Play. Repeat trigger if Great Condition is active.',
      plus: 'Consumes 3 Concentration for x2.8 Parameter scaling, +1 Card Play, and Draw 1 card.',
      customizations: [
        { id: 'c1', label: 'Parameter +12', effect: 'Increases base parameter damage by +12.' },
        { id: 'c2', label: 'Cost -1', effect: 'Reduces Stamina cost by 1.' },
      ],
      grantedBy: [{ type: 'scenario', id: 'hajime-legend', label: 'Hajime Legend Exclusive Drop' }],
    },
    {
      id: 'sk-lr-topquality', nameEn: 'Top Quality', ruby: [['トップクオリティ', null]],
      plan: 'Anomaly', rarity: 'LR', category: 'Mental', sourceType: 'produce', plv: 1, legendOnly: true, cost: 3, contestPower: 210,
      tags: ['Once/Lesson', 'Non-duplicable', 'Legend LR'],
      keywords: ['onzon', 'tsuyoki', 'netsui'], keywordNames: ['Preservation', 'Strength', 'Enthusiasm'],
      base: 'Usable in Preservation. +1 Card Play. Switching to Strength grants +3 Enthusiasm; switching to Preservation grants +50% Enthusiasm multiplier.',
      plus: 'Usable in Preservation. +1 Card Play, Stamina +3. Strength switch grants +5 Enthusiasm; Preservation switch grants +70% multiplier.',
      customizations: [
        { id: 'c1', label: '1st Turn Guaranteed', effect: 'Guaranteed in Turn 1 opening hand.' },
        { id: 'c2', label: 'Enthusiasm +3', effect: 'Immediate +3 Enthusiasm on play.' },
      ],
      grantedBy: [{ type: 'scenario', id: 'hajime-legend', label: 'Hajime Legend Exclusive Drop' }],
    },
    {
      id: 'sk-lr-supernova', nameEn: 'Supernova', ruby: [['スーパーノヴァ', null]],
      plan: 'Anomaly', rarity: 'LR', category: 'Active', sourceType: 'produce', plv: 1, legendOnly: true, cost: 6, contestPower: 210,
      tags: ['Once/Lesson', 'Legend LR'],
      keywords: ['zenryoku', 'tsuyoki'], keywordNames: ['Full Power', 'Strength'],
      base: 'High-impact Anomaly nuke scaling on Stance Switch count and Enthusiasm stacks. Triggers Growth immediately.',
      plus: 'Amplifies Switch scaling +30%, adds +1 Card Play when triggered in Full Power.',
      customizations: [
        { id: 'c1', label: 'Full Power +2', effect: 'Adds +2 Full Power Points.' },
        { id: 'c2', label: 'Parameter +15', effect: 'Boosts base score by +15.' },
      ],
      grantedBy: [{ type: 'scenario', id: 'hajime-legend', label: 'Hajime Legend Exclusive Drop' }],
    },
    // Produce Pool & Signature Cards
    {
      id: 'sk-saki-cm', nameEn: 'First Star Encore', ruby: [['初星', 'はつぼし'], ['アンコール', null]],
      plan: 'Sense', rarity: 'SSR', category: 'Active', sourceType: 'pIdol', plv: 1, cost: 5, contestPower: 0,
      tags: ['Once/Lesson', 'Unique'],
      keywords: ['kouchou', 'shuchu'], keywordNames: ['Good Condition', 'Concentration'],
      base: 'Deal 16 Parameter. Gain Good Condition +3 turns and Concentration +2. Once per lesson.',
      plus: 'Deal 22 Parameter. Gain Good Condition +4 turns, Concentration +3, and +1 Card Play.',
      customizations: [
        { id: 'c1', label: 'Parameter +8', effect: 'Adds +8 base Parameter.' },
        { id: 'c2', label: 'Good Cond. +1t', effect: 'Extends Good Condition by +1 turn.' },
      ],
      grantedBy: [{ type: 'pIdol', id: 'p-saki-cm', label: 'Saki · Campus Mode!!' }, { type: 'pIdol', id: 'p-mao-fluorite', label: 'Mao · Fluorite Prince' }],
    },
    {
      id: 'sk-temari-luna', nameEn: 'Lunar Soliloquy', ruby: [['月下', 'げっか'], ['の', null], ['独白', 'どくはく']],
      plan: 'Sense', rarity: 'SSR', category: 'Active', sourceType: 'pIdol', plv: 1, cost: 4, contestPower: 0,
      tags: ['Unique'],
      keywords: ['shuchu'], keywordNames: ['Concentration'],
      base: 'Deal 18 Parameter (Concentration x1.5). Reduce Stamina cost by 1 if Concentration >= 5.',
      plus: 'Deal 25 Parameter (Concentration x2.0). Gain Concentration +2 before scoring.',
      customizations: [{ id: 'c1', label: 'Conc. +2', effect: 'Gain +2 Concentration before hit.' }],
      grantedBy: [{ type: 'pIdol', id: 'p-temari-winter', label: 'Temari · Winter Illumination' }],
    },
    {
      id: 'sk-kotone-world', nameEn: 'Golden Spotlight', ruby: [['黄金', 'おうごん'], ['スポットライト', null]],
      plan: 'Logic', rarity: 'SSR', category: 'Mental', sourceType: 'pIdol', plv: 1, cost: 3, contestPower: 0,
      tags: ['Once/Lesson', 'Unique'],
      keywords: ['kouinshou', 'yaruki'], keywordNames: ['Good Impression', 'Motivation'],
      base: 'Gain Good Impression +5 and Motivation +3. Recover 2 Stamina.',
      plus: 'Gain Good Impression +7, Motivation +4, and +1 Card Play. Recover 3 Stamina.',
      customizations: [{ id: 'c1', label: 'Impression +2', effect: 'Adds +2 Good Impression.' }],
      grantedBy: [{ type: 'pIdol', id: 'p-kotone-world', label: 'Kotone · World #1 Cute' }],
    },
    {
      id: 'sk-ume-full', nameEn: 'Full Throttle Sprint', ruby: [['全力', 'ぜんりょく'], ['スプリント', null]],
      plan: 'Anomaly', rarity: 'SSR', category: 'Active', sourceType: 'pIdol', plv: 1, cost: 6, contestPower: 0,
      tags: ['Unique'],
      keywords: ['zenryoku', 'tsuyoki'], keywordNames: ['Full Power', 'Strength'],
      base: 'Switch to Strength stance. Gain Full Power Points +5 and deal 20 Parameter.',
      plus: 'Switch to Strength stance. Gain Full Power Points +7, deal 28 Parameter, and Hold 1 card.',
      customizations: [{ id: 'c1', label: 'Stamina Cost -2', effect: 'Cuts Strength stamina drain.' }],
      grantedBy: [{ type: 'pIdol', id: 'p-ume-spirit', label: 'Ume · Fighting Spirit' }],
    },
    {
      id: 'sk-tsubame-agg', nameEn: 'Calculated Poise', ruby: [['冷静', 'れいせい'], ['な', null], ['布石', 'ふせき']],
      plan: 'Anomaly', rarity: 'SSR', category: 'Mental', sourceType: 'pIdol', plv: 1, cost: 2, contestPower: 0,
      tags: ['1st Turn', 'Unique'],
      keywords: ['onzon', 'zenryoku'], keywordNames: ['Preservation', 'Full Power'],
      base: 'Switch to Preservation stance. Gain Full Power Points +4 and Recover 4 Stamina.',
      plus: 'Switch to Preservation stance. Gain Full Power Points +6, Recover 5 Stamina, +1 Card Play.',
      customizations: [{ id: 'c1', label: 'Full Power +2', effect: 'Extra +2 Full Power charge.' }],
      grantedBy: [{ type: 'pIdol', id: 'p-tsubame-pride', label: 'Tsubame · Campus Mode!!' }],
    },
    {
      id: 'sk-sena-star', nameEn: 'Sovereign Finale', ruby: [['一番星', 'いちばんぼし'], ['フィナーレ', null]],
      plan: 'Anomaly', rarity: 'SSR', category: 'Active', sourceType: 'pIdol', plv: 1, cost: 5, contestPower: 0,
      tags: ['Once/Lesson', 'Unique'],
      keywords: ['zenryoku', 'tsuyoki'], keywordNames: ['Full Power', 'Strength'],
      base: 'Deal 24 Parameter. If in Full Power stance, score x1.6 and draw 1 card.',
      plus: 'Deal 32 Parameter. If in Full Power stance, score x1.8, +1 Card Play, and draw 1 card.',
      customizations: [{ id: 'c1', label: 'Score x0.2+', effect: 'Boosts Full Power multiplier.' }],
      grantedBy: [{ type: 'pIdol', id: 'p-sena-star', label: 'Sena · First Star Sovereign' }],
    },
    {
      id: 'sk-hiro-motiv', nameEn: 'Quiet Momentum', ruby: [['静寂', 'せいじゃく'], ['の', null], ['推進力', 'すいしんりょく']],
      plan: 'Logic', rarity: 'SSR', category: 'Mental', sourceType: 'pIdol', plv: 1, cost: 2, contestPower: 0,
      tags: ['Once/Lesson', 'Unique'],
      keywords: ['yaruki'], keywordNames: ['Motivation'],
      base: 'Gain Motivation +6 and Shield (Genki) +8. Once per exam.',
      plus: 'Gain Motivation +9, Shield +12, and +1 Card Play.',
      customizations: [{ id: 'c1', label: 'Shield +4', effect: 'Extra +4 Shield (Genki).' }],
      grantedBy: [{ type: 'pIdol', id: 'p-hiro-koushin', label: 'Hiro · Koushin' }],
    },
    // General Produce Pool Cards (with PLv Unlock & Exact ContestPower Costs for Memory Odds Calc!)
    {
      id: 'sk-national-idol', nameEn: 'National Idol', ruby: [['国民的', 'こくみんてき'], ['アイドル', null]],
      plan: 'Free', rarity: 'SSR', category: 'Mental', sourceType: 'produce', plv: 42, cost: 2, contestPower: 180,
      tags: ['Once/Lesson', 'Non-duplicable'],
      keywords: ['reactivate'], keywordNames: ['Reactivate Next Card'],
      base: 'Reactivate the effect of the next Skill Card used (+1 duplicate cast). +1 Card Play.',
      plus: 'Reactivate the next Skill Card used, +1 Card Play, and Reduce Stamina Cost by 1 turn.',
      customizations: [
        { id: 'c1', label: 'Stamina Cost -2', effect: 'Reduces play stamina cost to 0.' },
        { id: 'c2', label: 'Draw +1 Card', effect: 'Draws 1 additional card on cast.' },
      ],
      grantedBy: [{ type: 'plv', id: '42', label: 'Unlocked at Producer Level 42' }],
    },
    {
      id: 'sk-charming-eye', nameEn: 'Enchanting Gaze', ruby: [['魅惑', 'みわく'], ['の', null], ['視線', 'しせん']],
      plan: 'Sense', rarity: 'SSR', category: 'Mental', sourceType: 'produce', plv: 36, cost: 3, contestPower: 171,
      tags: ['Once/Lesson', 'Non-duplicable'],
      keywords: ['zekkouchou', 'kouchou'], keywordNames: ['Great Condition', 'Good Condition'],
      base: 'Gain Great Condition +2 turns and Good Condition +3 turns. +1 Card Play.',
      plus: 'Gain Great Condition +3 turns, Good Condition +4 turns, +1 Card Play.',
      customizations: [
        { id: 'c1', label: '1st Turn Guaranteed', effect: 'Always starts in Opening Hand.' },
        { id: 'c2', label: 'Good Cond. +2t', effect: 'Extends Good Condition duration.' },
      ],
      grantedBy: [{ type: 'plv', id: '36', label: 'Unlocked at Producer Level 36' }],
    },
    {
      id: 'sk-presence', nameEn: 'Existence Proof', ruby: [['存在感', 'そんざいかん']],
      plan: 'Sense', rarity: 'SR', category: 'Mental', sourceType: 'produce', plv: 18, cost: 2, contestPower: 120,
      tags: ['Once/Lesson'],
      keywords: ['shuchu', 'kouchou'], keywordNames: ['Concentration', 'Good Condition'],
      base: 'Gain Concentration +4 and +1 Card Play.',
      plus: 'Gain Concentration +6, Good Condition +2 turns, and +1 Card Play.',
      customizations: [{ id: 'c1', label: 'Conc. +2', effect: 'Adds +2 Concentration.' }],
      grantedBy: [{ type: 'plv', id: '18', label: 'Unlocked at Producer Level 18' }],
    },
    {
      id: 'sk-rainbow-dream', nameEn: 'Rainbow Dreamer', ruby: [['虹色', 'にじいろ'], ['ドリーマー', null]],
      plan: 'Logic', rarity: 'SSR', category: 'Active', sourceType: 'produce', plv: 48, cost: 4, contestPower: 180,
      tags: ['Once/Lesson'],
      keywords: ['kouinshou', 'yaruki'], keywordNames: ['Good Impression', 'Motivation'],
      base: 'Deal Parameter equal to 150% of Good Impression stacks. Gain Shield +6.',
      plus: 'Deal Parameter equal to 190% of Good Impression stacks. Gain Shield +9 and +1 Card Play.',
      customizations: [{ id: 'c1', label: 'Scaling +30%', effect: 'Raises stack scaling by +30%.' }],
      grantedBy: [{ type: 'plv', id: '48', label: 'Unlocked at Producer Level 48' }],
    },
    {
      id: 'sk-sup-encore', nameEn: 'Warmup Harmony', ruby: [['発声', 'はっせい'], ['ハーモニー', null]],
      plan: 'Sense', rarity: 'SR', category: 'Mental', sourceType: 'support', plv: 1, cost: 2, contestPower: 135,
      tags: ['1st Turn', 'Support Card'],
      keywords: ['kouchou'], keywordNames: ['Good Condition'],
      base: 'Gain Good Condition +3 turns and +1 Card Play.',
      plus: 'Gain Good Condition +4 turns, Concentration +2, and +1 Card Play.',
      customizations: [],
      grantedBy: [{ type: 'support', id: 'sup-asari-tea', label: 'After-School Tea Break' }, { type: 'support', id: 'sup-assist-director', label: 'Asari Coaching Plan' }],
    },
    {
      id: 'sk-sup-rhythm', nameEn: 'Syncopated Step', ruby: [['裏拍', 'うらはく'], ['ステップ', null]],
      plan: 'Anomaly', rarity: 'SR', category: 'Active', sourceType: 'support', plv: 1, cost: 3, contestPower: 135,
      tags: ['Support Card'],
      keywords: ['zenryoku', 'onzon'], keywordNames: ['Full Power', 'Preservation'],
      base: 'Deal 12 Parameter. Gain Full Power Points +3.',
      plus: 'Deal 16 Parameter. Gain Full Power Points +4 and +1 Card Play.',
      customizations: [],
      grantedBy: [{ type: 'support', id: 'sup-rooftop-dance', label: 'Sunset Rooftop Rehearsal' }],
    },
    {
      id: 'sk-sup-sparkle', nameEn: 'Composed Smile', ruby: [['涼', 'すず'], ['しげな', null], ['微笑', 'ほほえ'], ['み', null]],
      plan: 'Logic', rarity: 'SR', category: 'Mental', sourceType: 'support', plv: 1, cost: 2, contestPower: 135,
      tags: ['Support Card'],
      keywords: ['kouinshou'], keywordNames: ['Good Impression'],
      base: 'Gain Good Impression +4 and Shield +5.',
      plus: 'Gain Good Impression +6, Shield +7, and +1 Card Play.',
      customizations: [],
      grantedBy: [{ type: 'support', id: 'sup-library-vi', label: 'Quiet Library Notes' }, { type: 'support', id: 'sup-rest-naps', label: 'Afternoon Dormitory Nap' }],
    },
  ];

  const pItems = [
    { id: 'it-saki-cm', nameEn: 'Hatsuboshi Ribbon Badge', ruby: [['初星', 'はつぼし'], ['リボンバッジ', null]], plan: 'Sense', rarity: 'SSR', contestPower: 150, base: 'When Good Condition >= 4t, Score +35% and draw 1 Skill Card (1x).', plus: 'When Good Condition >= 3t, Score +55%, Conc. +3, draw 1 Skill Card (2x).', grantedBy: [{ type: 'pIdol', id: 'p-saki-cm', label: 'Saki · Campus Mode!!' }] },
    { id: 'it-temari-scarf', nameEn: 'Blue Winter Scarf', ruby: [['青', 'あお'], ['い', null], ['マフラー', null]], plan: 'Sense', rarity: 'SSR', contestPower: 150, base: 'At turn start with Conc. >= 5, gain Vocal +4% score bonus.', plus: 'At turn start with Conc. >= 4, gain Good Cond. +2t & Vocal +6%.', grantedBy: [{ type: 'pIdol', id: 'p-temari-winter', label: 'Temari · Winter Illumination' }] },
    { id: 'it-kotone-clip', nameEn: 'Gold Star Hairclip', ruby: [['ゴールドスタークリップ', null]], plan: 'Logic', rarity: 'SSR', contestPower: 150, base: 'When Good Impression >= 8, gain Motivation +3 & Stamina +3.', plus: 'When Good Impression >= 6, Impression +4, Motivation +4, Stamina +4.', grantedBy: [{ type: 'pIdol', id: 'p-kotone-world', label: 'Kotone · World #1 Cute' }] },
    { id: 'it-ume-band', nameEn: 'Red Track Wristband', ruby: [['赤', 'あか'], ['い', null], ['リストバンド', null]], plan: 'Anomaly', rarity: 'SSR', contestPower: 150, base: 'On entering Full Power, gain Full Power +4 & +1 Card Play.', plus: 'On entering Full Power, gain Full Power +6, Score +30%, +1 Play.', grantedBy: [{ type: 'pIdol', id: 'p-ume-spirit', label: 'Ume · Fighting Spirit' }] },
    { id: 'it-tsubame-crest', nameEn: 'Council Crest Brooch', ruby: [['生徒会', 'せいとかい'], ['ブローチ', null]], plan: 'Anomaly', rarity: 'SSR', contestPower: 150, base: 'Switching Preservation -> Strength grants Visual +20% Score.', plus: 'Switching Preservation -> Strength grants Full Power +5 & Visual +32%.', grantedBy: [{ type: 'pIdol', id: 'p-tsubame-pride', label: 'Tsubame · Campus Mode!!' }] },
    { id: 'it-sena-crown', nameEn: 'Hatsuboshi Crown Pin', ruby: [['初星', 'はつぼし'], ['クラウンピン', null]], plan: 'Anomaly', rarity: 'SSR', contestPower: 150, base: 'Start exam with Full Power +3 & Vocal +15%.', plus: 'Start exam with Full Power +5, Vocal +25%, Hold +1 card.', grantedBy: [{ type: 'pIdol', id: 'p-sena-star', label: 'Sena · First Star Sovereign' }] },
    { id: 'it-hiro-book', nameEn: 'Silver Pocket Notebook', ruby: [['銀', 'ぎん'], ['の', null], ['手帳', 'てちょう']], plan: 'Logic', rarity: 'SSR', contestPower: 150, base: 'When Motivation >= 10, recover 3 Stamina & add 60% Motivation as Score.', plus: 'When Motivation >= 8, recover 4 Stamina & add 95% Motivation as Score.', grantedBy: [{ type: 'pIdol', id: 'p-hiro-koushin', label: 'Hiro · Koushin' }] },
  ];

  // P-Drinks Catalog (PlayRun Guide §7.4 + gakumas-data p_drinks.csv)
  const pDrinks = [
    { id: 'dr-pro-sense', nameEn: 'Pro Sense Supplement', ruby: [['プロセンス', null], ['サプリ', null]], rarity: 'SSR', plan: 'Sense', timing: 'Midterm / Final Burst', effect: 'Gain Great Condition +2 turns, Concentration +4, and +1 Card Play.' },
    { id: 'dr-oolong', nameEn: 'Hatsuboshi Oolong Tea', ruby: [['初星', 'はつぼし'], ['烏龍茶', 'うーろんちゃ']], rarity: 'SSR', plan: 'Free', timing: 'Turn 1 / High-Score Turn', effect: 'Parameter +100% for 1 turn (score multiplier x2.0 on trend turn). Stamina -2.' },
    { id: 'dr-matcha', nameEn: 'Rich Matcha Latte', ruby: [['濃厚', 'のうこう'], ['抹茶', 'まっちゃ'], ['ラテ', null]], rarity: 'SSR', plan: 'Logic', timing: 'Mid-Exam Scaling', effect: 'Gain Good Impression +6 and Motivation +5. +1 Card Play.' },
    { id: 'dr-fullpower', nameEn: 'Full Power Energy', ruby: [['全力', 'ぜんりょく'], ['エナジー', null]], rarity: 'SSR', plan: 'Anomaly', timing: 'Pre-Full Power Setup', effect: 'Gain Full Power Points +6, Enthusiasm +4, and Draw 1 card.' },
    { id: 'dr-coffee', nameEn: 'Bitter Iced Coffee', ruby: [['ビター', null], ['アイスコーヒー', null]], rarity: 'SR', plan: 'Free', timing: 'Final Exam Clutch', effect: 'Draw 2 Skill Cards and gain +1 Card Play immediately.' },
    { id: 'dr-stamina', nameEn: 'Refreshing Stamina Soda', ruby: [['さわやか', null], ['体力', 'たいりょく'], ['ソーダ', null]], rarity: 'R', plan: 'Free', timing: 'SP Lesson Survival', effect: 'Recover 40% of Max Stamina and gain Shield (Genki) +5.' },
  ];

  // Master & Legend Challenge P-Items (PlayRun Guide §11.3 & §12.4)
  const challengeItems = [
    {
      id: 'ch-gripper', slot: 1, nameEn: 'Reinforced Gripper', ruby: [['強化', 'きょうか'], ['グリッパー', null]],
      variants: {
        original: { reward: 'Initial P-Points +50 · Stat Cap Bonus', handicap: 'Lesson stamina cost +20% · Rival score +5%' },
        red: { reward: 'On Gift: Next lesson Motivation +2 & Impression +2', handicap: 'Rival score +5% · Additional stamina consumed +1 (2x)' },
        purple: { reward: 'After Date: Next lesson Good Cond. +2t & Conc. +2', handicap: 'Rival score +5% · Additional stamina consumed +1 (2x)' },
      },
    },
    {
      id: 'ch-heels', slot: 2, nameEn: 'Reinforced Heels', ruby: [['強化', 'きょうか'], ['ヒール', null]],
      variants: {
        original: { reward: 'Initial Stats +35 · Higher SP Lesson Bonus', handicap: 'Lesson clear target +10% · Exam rival score +8%' },
        red: { reward: 'Lesson Bonus +10% · Shield +3 on active turn', handicap: 'Stamina cost +1 per Active card · Rival score +8%' },
        purple: { reward: 'End of Date: Good Condition +3 turns & Draw +1', handicap: 'Consultation prices +25% · Rival score +8%' },
      },
    },
    {
      id: 'ch-ball', slot: 3, nameEn: 'Strengthening Ball', ruby: [['強化', 'きょうか'], ['ボール', null]],
      variants: {
        original: { reward: 'Max Stat Cap Push · High Rank Multiplier', handicap: 'Exam Stamina drain +2 · Rival score +10%' },
        red: { reward: 'Lesson Bonus +10% · Shield +2 & Impression +2', handicap: 'Reduced Good Condition turns · Rival score +10%' },
        purple: { reward: 'Anomaly Switch Enthusiasm +3 · Full Power +2', handicap: 'Stamina heal -20% · Rival score +10%' },
      },
    },
  ];

  const events = [
    { id: 'ev-contest-42', status: 'current', type: 'Contest', urgent: true, accent: '#FF6B1A', nameEn: 'Contest Season 42', ruby: [['コンテスト', null], ['第', 'だい'], ['42', null], ['期', 'き']], startDate: '2026-12-03', endDate: '2026-12-17', badge: '18h left', summary: 'Sense Vocal, Logic Visual, and Anomaly Dance stages.', rewards: 'Up to 1,200 Jewels · Contest Medals · Grade Promotion', stages: ['Slot 1: Sense Vocal (12 Turns)', 'Slot 2: Logic Visual (12 Turns)', 'Slot 3: Free / Anomaly Dance (10 Turns)'], welfareSupportId: null, relatedBannerId: 'bn-winter-platina' },
    { id: 'ev-winter-recital', status: 'current', type: 'Story Event', urgent: false, accent: '#3F7CE6', nameEn: 'Hatsuboshi Winter Recital', ruby: [['初星', 'はつぼし'], ['冬', 'ふゆ'], ['の', null], ['発表会', 'はっぴょうかい']], startDate: '2026-12-10', endDate: '2026-12-25', badge: '8d left', summary: 'Collect event points from Produce runs to unlock the winter story & welfare SSR Support.', rewards: '1,600 Jewels · Welfare SSR Assist Support (Full 4LB)', stages: ['Read 8 Story Commus (+400 Jewels)', 'Clear Event Missions (+1,200 Jewels)', 'Exchange 5 copies of Asari Coaching Plan'], welfareSupportId: 'sup-assist-director', relatedBannerId: 'bn-winter-platina' },
    { id: 'ev-hiro-bday', status: 'upcoming', type: 'Birthday', urgent: false, accent: '#2CA8A8', nameEn: 'Hiro Shinosawa Birthday', ruby: [['篠澤', 'しのさわ'], ['広', 'ひろ'], ['誕生日', 'たんじょうび']], startDate: '2026-12-21', endDate: '2026-12-27', badge: 'In 4d', summary: 'Birthday login bonus, commemorative mini-live, and Hiro pickup banner.', rewards: '500 Birthday Jewels · Birthday Title · Mini Live', stages: ['Log in Dec 21 JST for 500 Jewels', 'Watch Hiro Birthday Mini Live'], welfareSupportId: null, relatedBannerId: 'bn-hiro-bd' },
    { id: 'ev-ny-fes', status: 'upcoming', type: 'Campaign', urgent: false, accent: '#E84D4D', nameEn: 'New Year Hatsuboshi Fes', ruby: [['新春', 'しんしゅん'], ['初星', 'はつぼし'], ['フェス', null]], startDate: '2027-01-01', endDate: '2027-01-17', badge: 'In 15d', summary: 'New Year login campaign, free daily 10-pulls, and boosted 7.5% SSR Hatsuboshi Fes.', rewards: 'Up to 3,200 Jewels · Free Daily Pulls · 1.5x SSR Rate', stages: ['14-Day New Year Login Bonus', 'Special New Year Missions', 'Hatsuboshi Fes 7.5% SSR Banner'], welfareSupportId: null, relatedBannerId: 'bn-cm-fes' },
    { id: 'ev-nov-nia', status: 'ended', type: 'Strengthening', urgent: false, accent: '#9C54CC', nameEn: 'November N.I.A Strengthening', ruby: [['11月', 'じゅういちがつ'], ['強化', 'きょうか'], ['月間', 'げっかん']], startDate: '2026-11-16', endDate: '2026-11-30', badge: 'Ended 17d ago', summary: 'Bonus drop rates for Memories and Master Notes across N.I.A Produce runs.', rewards: '1,500 Jewels · Master Notes · Idol Pieces', stages: ['Clear 10 N.I.A Produce runs', 'Achieve SS+ Rank mission'], welfareSupportId: null, relatedBannerId: 'bn-cm-fes' },
  ];

  const banners = [
    { id: 'bn-winter-platina', nameEn: 'Winter Illumination Platina', ruby: [['冬', 'ふゆ'], ['イルミ', null], ['プラチナ', null]], type: 'Limited', rate: '5.0% SSR', spark: 200, status: 'current', accent: '#3F7CE6', startDate: '2026-12-10', endDate: '2026-12-21', badge: 'Active · 4d left', notes: 'Limited Winter Temari P-Idol + Rooftop Dance Support rate-up.', featured: [{ type: 'pIdol', id: 'p-temari-winter' }, { type: 'support', id: 'sup-rooftop-dance' }] },
    { id: 'bn-hiro-bd', nameEn: 'Hiro Shinosawa Birthday Pickup', ruby: [['篠澤', 'しのさわ'], ['広', 'ひろ'], ['誕生日', 'たんじょうび']], type: 'Birthday', rate: '5.0% SSR', spark: 200, status: 'upcoming', accent: '#2CA8A8', startDate: '2026-12-21', endDate: '2026-12-27', badge: 'Starts in 4d', notes: 'Featured pool dedicated to Hiro Shinosawa P-Idols.', featured: [{ type: 'pIdol', id: 'p-hiro-koushin' }] },
    { id: 'bn-cm-fes', nameEn: 'Campus Mode Hatsuboshi Fes', ruby: [['キャンパスモード', null], ['初星', 'はつぼし'], ['フェス', null]], type: 'Fes', rate: '7.5% SSR (1.5x)', spark: 200, status: 'ended', accent: '#FF6B1A', startDate: '2026-11-16', endDate: '2026-11-30', badge: 'Last ran 17d ago', notes: 'Boosted 1.5x SSR Fes rates (3% P-Idol / 4.5% Support).', featured: [{ type: 'pIdol', id: 'p-saki-cm' }, { type: 'support', id: 'sup-asari-tea' }] },
    { id: 'bn-tsubame-debut', nameEn: 'Tsubame Campus Mode Fes', ruby: [['雨夜', 'あまや'], ['燕', 'つばめ'], ['フェス', null]], type: 'Fes', rate: '7.5% SSR (1.5x)', spark: 200, status: 'ended', accent: '#7D66CC', startDate: '2025-12-26', endDate: '2026-01-08', badge: 'Legend Launch', notes: 'Launched alongside Hajime Legend Mode & Legend LR skill cards.', featured: [{ type: 'pIdol', id: 'p-tsubame-pride' }, { type: 'support', id: 'sup-rest-naps' }] },
    { id: 'bn-autumn-lim', nameEn: 'Autumn Festival Limited', ruby: [['秋', 'あき'], ['祭', 'まつ'], ['り', null], ['限定', 'げんてい']], type: 'Limited', rate: '5.0% SSR', spark: 200, status: 'ended', accent: '#E65C3E', startDate: '2026-10-22', endDate: '2026-11-02', badge: 'Last ran 45d ago', notes: 'Seasonal limited Ume Hanami Anomaly P-Idol.', featured: [{ type: 'pIdol', id: 'p-ume-spirit' }, { type: 'support', id: 'sup-rooftop-dance' }] },
    { id: 'bn-summer-fes', nameEn: 'Midsummer Hatsuboshi Fes', ruby: [['真夏', 'まなつ'], ['の', null], ['初星', 'はつぼし'], ['フェス', null]], type: 'Fes', rate: '7.5% SSR (1.5x)', spark: 200, status: 'ended', accent: '#D49824', startDate: '2026-08-15', endDate: '2026-08-29', badge: 'Last ran 110d ago', notes: 'Summer Fes featuring Sena Juo Anomaly P-Idol.', featured: [{ type: 'pIdol', id: 'p-sena-star' }, { type: 'support', id: 'sup-summer-stage' }] },
  ];

  // Contest Seasons (PlayRun Guide §9 + gakumas-data stages.csv)
  const contestSeasons = [
    {
      id: 'cs-42', season: 42, status: 'Active · 18h left', dates: '2026-12-03 – 2026-12-17',
      gradeNote: 'Grade 1: 1 unit/slot · Grade 3+: 2 units · Grade 6+: 3 units (Main + Sub Memory each)',
      slots: [
        { idx: 1, plan: 'Sense', turns: 12, trend: [60, 25, 15], trendLabel: 'Vo 60% / Da 25% / Vi 15%', contestItem: 'Season 42 Sense Emblem: On Good Condition >= 4t, Score +45% (2x)', recIdols: ['p-saki-cm', 'p-temari-winter'] },
        { idx: 2, plan: 'Logic', turns: 12, trend: [15, 25, 60], trendLabel: 'Vo 15% / Da 25% / Vi 60%', contestItem: 'Season 42 Logic Emblem: Turn 8+ Good Impression +6 & Shield +8', recIdols: ['p-hiro-koushin', 'p-kotone-world'] },
        { idx: 3, plan: 'Free', turns: 10, trend: [20, 55, 25], trendLabel: 'Vo 20% / Da 55% / Vi 25%', contestItem: 'Season 42 Free Emblem: Stance Switch grants Enthusiasm +4 & +1 Play', recIdols: ['p-ume-spirit', 'p-tsubame-pride'] },
      ],
      shopPriority: ['Monthly SSR Support Tickets', 'Idol Shards (for LB2 P-Item)', 'Master Notes & Special Training Books'],
    },
    {
      id: 'cs-41', season: 41, status: 'Ended', dates: '2026-11-18 – 2026-12-02',
      gradeNote: 'Vocal-dominant N.I.A Master season',
      slots: [
        { idx: 1, plan: 'Anomaly', turns: 10, trend: [55, 20, 25], trendLabel: 'Vo 55% / Da 20% / Vi 25%', contestItem: 'Season 41 Anomaly Pin: Full Power entry grants +20% Score', recIdols: ['p-sena-star'] },
        { idx: 2, plan: 'Sense', turns: 12, trend: [25, 55, 20], trendLabel: 'Vo 25% / Da 55% / Vi 20%', contestItem: 'Season 41 Sense Pin: Concentration +3 on Turn 1', recIdols: ['p-mao-fluorite'] },
        { idx: 3, plan: 'Logic', turns: 12, trend: [20, 25, 55], trendLabel: 'Vo 20% / Da 25% / Vi 55%', contestItem: 'Season 41 Logic Pin: Motivation +4 on Mental card', recIdols: ['p-hiro-koushin'] },
      ],
      shopPriority: ['Monthly SSR Support Tickets', 'Idol Shards'],
    },
  ];

  // Idol Road Stages (gakumas-data idol_road_*.csv)
  const idolRoad = [
    { idolId: 'saki', stages: [
      { stage: 'Stage 10', plan: 'Sense', turns: 10, trend: 'Vocal', target: '22,000', gimmick: 'Bonus +30% when Good Condition is active', reward: '200 Jewels + Saki Piece x10' },
      { stage: 'Stage 15', plan: 'Sense', turns: 12, trend: 'Vocal / Dance', target: '48,000', gimmick: 'Turn 1–3 Stamina Cost +1; Turn 9+ Score x1.4', reward: '300 Jewels + Special Title' },
      { stage: 'Stage 20', plan: 'Any', turns: 12, trend: 'Vocal', target: '92,000', gimmick: 'Great Condition required for final turn 1.6x boost', reward: '500 Jewels + Idol Road Frame' },
    ]},
    { idolId: 'kotone', stages: [
      { stage: 'Stage 10', plan: 'Logic', turns: 10, trend: 'Dance', target: '24,000', gimmick: 'Good Impression ticks deal +25% extra', reward: '200 Jewels + Kotone Piece x10' },
      { stage: 'Stage 15', plan: 'Logic', turns: 12, trend: 'Dance / Visual', target: '52,000', gimmick: 'Mental cards grant +2 Shield each turn', reward: '300 Jewels + Special Title' },
    ]},
    { idolId: 'tsubame', stages: [
      { stage: 'Stage 10', plan: 'Anomaly', turns: 10, trend: 'Visual', target: '28,000', gimmick: 'Stance switch adds +3 Enthusiasm automatically', reward: '200 Jewels + Tsubame Piece x10' },
      { stage: 'Stage 15', plan: 'Anomaly', turns: 12, trend: 'Visual / Vocal', target: '65,000', gimmick: 'Full Power entry grants +1 Card Play', reward: '300 Jewels + Council Crest Title' },
    ]},
  ];

  const eventChoices = [
    { id: 'ch-saki-run', sourceType: 'pIdol', sourceId: 'p-saki-cm', sourceName: 'Saki · Campus Mode!!', titleEn: 'Morning Run with Ume', ruby: [['佑芽', 'うめ'], ['との', null], ['朝練', 'あされん']], choices: [{ en: 'Sprint the final hill', ruby: [['最後', 'さいご'], ['の', null], ['坂', 'さか'], ['を', null], ['全力', 'ぜんりょく']], out: 'Vocal +22 · Dance +22 · Stamina -6' }, { en: 'Keep a steady pace', ruby: [['一定', 'いってい'], ['ペースを', null], ['維持', 'いじ']], out: 'Vocal +14 · Stamina +8 · Remove 1 Trouble' }] },
    { id: 'ch-tea-break', sourceType: 'support', sourceId: 'sup-asari-tea', sourceName: 'After-School Tea Break', titleEn: 'Choosing the Next Practice Track', ruby: [['次', 'つぎ'], ['の', null], ['練習曲', 'れんしゅうきょく']], choices: [{ en: 'Push high-register vocals', ruby: [['高音', 'こうおん'], ['パートを', null], ['攻', 'せ'], ['める', null]], out: 'Vocal +32 · Stamina -5' }, { en: 'Focus on breath stability', ruby: [['呼吸', 'こきゅう'], ['の', null], ['安定', 'あんてい']], out: 'Vocal +18 · Stamina +6 · Grant Warmup Harmony' }] },
    { id: 'ch-rooftop', sourceType: 'support', sourceId: 'sup-rooftop-dance', sourceName: 'Sunset Rooftop Rehearsal', titleEn: 'Extra Lap Before Curfew', ruby: [['門限前', 'もんげんまえ'], ['の', null], ['もう', null], ['一周', 'いっしゅう']], choices: [{ en: 'Run full choreography once more', ruby: [['通', 'とお'], ['し', null], ['リハを', null], ['続行', 'ぞっこう']], out: 'Dance +35 · Stamina -6' }, { en: 'Cool down & review footwork', ruby: [['クールダウン', null], ['と', null], ['確認', 'かくにん']], out: 'Dance +15 · P-Points +45 · Stamina +5' }] },
    { id: 'ch-library', sourceType: 'support', sourceId: 'sup-library-vi', sourceName: 'Quiet Library Notes', titleEn: 'Stage Expression Study', ruby: [['ステージ', null], ['表情', 'ひょうじょう'], ['研究', 'けんきゅう']], choices: [{ en: 'Annotate camera angles', ruby: [['カメラ', null], ['目線', 'めせん'], ['整理', 'せいり']], out: 'Visual +28 · Upgrade 1 random Skill Card' }, { en: 'Take a short break in the lounge', ruby: [['ラウンジで', null], ['休憩', 'きゅうけい']], out: 'Visual +12 · Stamina +10' }] },
    { id: 'ch-coaching', sourceType: 'support', sourceId: 'sup-assist-director', sourceName: 'Asari Coaching Plan', titleEn: 'Midterm Consultation', ruby: [['中間', 'ちゅうかん'], ['面談', 'めんだん']], choices: [{ en: 'Target SP Lessons aggressively', ruby: [['SPレッスン', null], ['重視', 'じゅうし']], out: 'All Stats +14 · Stamina -4' }, { en: 'Prioritize stamina recovery', ruby: [['体力', 'たいりょく'], ['回復', 'かいふく'], ['優先', 'ゆうせん']], out: 'Stamina +14 · P-Points +35' }] },
  ];

  // Saved Memories (PlayRun Guide §5 & §6.2)
  const savedMemories = [
    { id: 'mem-1', label: 'Saki S+ Contest Main', rank: 'S+', pIdolId: 'p-saki-cm', inheritance: 'Pre-Midterm', cost: 690, params: [1620, 1410, 890, 42], passives: ['Initial Vocal +45', 'Vocal Lesson Bonus +4.5%', 'SP Lesson Rate +6%'], cardIds: ['sk-national-idol', 'sk-charming-eye', 'sk-presence', 'sk-sup-encore'], customCount: 2 },
    { id: 'mem-2', label: 'Tsubame SS+ Legend Carry', rank: 'SS+', pIdolId: 'p-tsubame-pride', inheritance: 'Post-Midterm', cost: 795, params: [1850, 1280, 2410, 44], passives: ['Initial Visual +52', 'Visual Lesson Bonus +5.0%'], cardIds: ['sk-lr-topquality', 'sk-lr-supernova', 'sk-national-idol', 'sk-sup-rhythm'], customCount: 3 },
  ];

  // PlayRun Guide Scenarios & Mechanics Glossary (Distilled from 115-page PDF §1-§12)
  const scenarios = [
    { id: 'hajime-reg', name: 'Hajime — Regular / Pro', cap: '1,000 / 1,500', weeks: '12 / 16 Weeks', highlights: 'Core produce loop: Lessons, Study, Consultation, Midterm Exam, Final Exam. Pro preferred once unlocked for higher rank multipliers.' },
    { id: 'hajime-master', name: 'Hajime — Master Mode', cap: '1,800 / stat', weeks: '18 Weeks', highlights: 'Randomized non-Lesson rooms (Gift/Date/Consultation), early SSR Gifts, and up to 3 Challenge P-Item slots for huge stat multipliers.' },
    { id: 'hajime-legend', name: 'Hajime — Legend Mode', cap: '3,000 / stat', weeks: '18 Weeks', highlights: 'Added Dec 2025. All Lessons act as Catch-up (all-stat gain), Card Customizations return (2x per visit), Midterm score feeds Rank Rating, and exclusive Legend (LR) Skill Cards drop.' },
    { id: 'nia', name: 'N.I.A (Pro / Master)', cap: '2,000 / 2,600', weeks: 'Audition Tree', highlights: 'Fan Vote ranking + Audition stages (Melobang / Galaxy / Quartet / Finale). Card Customizations & Special Instruction Memories.' },
    { id: 'hif', name: 'H.I.F (Hatsuboshi Idol Festival)', cap: '3,200 / stat', weeks: '2-Round Final', highlights: 'Endgame challenge: Round 1 + Round 2 scoring combined with Pre-Round 2 Star quality (x1.5 boost on Round 2 Star Gain).' },
  ];

  const glossary = [
    { id: 'g-sense', cat: 'Plan', title: 'Sense (Good Condition / Concentration / Great Condition)', ruby: [['好調', 'こうちょう'], ['・', null], ['集中', 'しゅうちゅう'], ['・', null], ['絶好調', 'ぜっこうちょう']], body: 'Consistent high firepower start-to-finish. Good Condition gives +50% Parameter; Concentration adds flat damage per stack; Great Condition adds +10% Parameter per turn of Good Condition remaining.' },
    { id: 'g-logic', cat: 'Plan', title: 'Logic (Good Impression / Motivation / Shield)', ruby: [['好印象', 'こういんしょう'], ['・', null], ['やる気', 'やるき'], ['・', null], ['元気', 'げんき']], body: 'Two archetypes: Impression deals end-of-turn damage over time & scales Impression nukes; Motivation boosts Shield (Genki) gain for huge late-turn Shield-scaling bursts.' },
    { id: 'g-anomaly', cat: 'Plan', title: 'Anomaly (Preservation / Strength / Full Power / Relax)', ruby: [['温存', 'おんぞん'], ['・', null], ['強気', 'つよき'], ['・', null], ['全力', 'ぜんりょく'], ['・', null], ['のんびり', null]], body: 'Stance-dancing plan. Preservation cuts stamina & score; Strength boosts score & stamina cost; switching triggers Growth & Enthusiasm stacks. Entering Full Power from Preservation gives extra draw & Enthusiasm.' },
    { id: 'g-rest', cat: 'Strategy', title: 'Rest Meta Build (PlayRun §10)', ruby: [['休む', 'やすむ'], ['編成', 'へんせい']], body: 'Stack Supports that grant stats/heal on clicking Rest. Click Rest on every non-Lesson/non-Study turn! Crucial rule: Rest is disabled at 100% Stamina, so always stay at least -1 Stamina below max before a Rest turn.' },
    { id: 'g-memory', cat: 'Memories', title: 'Memory Inheritance & Cost Window (PlayRun §5)', ruby: [['メモリー', null], ['継承', 'けいしょう']], body: 'Memories carry 1–5 Skill Cards + stat passives into future runs (Pre-Midterm vs Post-Midterm triggers). Final rank determines the Memory Cost window (e.g., S+ = 546–741, SS+ = 651–858) used by the Skill Card Lottery.' },
    { id: 'g-trueend', cat: 'Progression', title: 'True End Conditions (PlayRun §8)', ruby: [['親愛度', 'しんあいど'], [' True End', null]], body: 'Every idol requires 3 conditions: (1) Affection Lv.9, (2) 1,000+ in their signature stat, and (3) their unique Lv.6+ milestone (e.g., 15 SP Lessons, 15 Consultations, 250 Skill Cards, 5 Wins, or 50,000 Produce Points).' },
  ];

  return {
    oshiThemes, idols, idolById, SPECIAL_TRAINING_STEPS, TALENT_BLOOM_STEPS,
    pIdols, supportCards, skillCards, pItems, pDrinks, challengeItems,
    events, banners, contestSeasons, idolRoad, eventChoices, savedMemories,
    scenarios, glossary,
  };
})();
