import { Image } from 'expo-image';
import { ChevronLeft, ChevronRight, Lock, Unlock } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GakumasDiamondIcon, GakumasSkillCardArt, RarityBadge } from './GakumasBadges';
import { GakumasRichText } from './GakumasRichText';
import { ChipRail, FilterChip } from './SegmentedControl';
import { useApp } from '../context/AppContext';
import { EFFECT_ICONS, pickLangText, PLAN_LOGOS, RES_ICONS } from '../data/assets';
import { BASE_SKILL_CARDS } from '../data/catalog';
import { SCENARIOS } from '../data/curated';
import { COST_RANGES_BY_RANK } from '../lib/calculators';
import { SkillCard } from '../types/gakumas';
import { NavigationActions } from '../types/navigation';

type TopicKey = 'logic' | 'sense' | 'anomaly' | 'systems' | 'modes';

interface StoryStep {
  turnLabel: string;
  title: string;
  explain: string;
  visualMetrics: Array<{ label: string; value: string; sub?: string; accent: string; icon?: number; diamondBg?: string }>;
  formulaNote: string;
}

const LOGIC_STEPS: StoryStep[] = [
  {
    turnLabel: 'Step 1 · Turn 1',
    title: 'Build Good Impression Early',
    explain:
      'Play Good Impression cards in the early turns to stack it up (for example, to 10). Nothing bursts yet — you are setting up automatic score for every remaining turn.',
    visualMetrics: [
      { label: 'Impression', value: '10', sub: 'Stacks built', accent: '#19A8F6', icon: EFFECT_ICONS['Good Impression'], diamondBg: '#19A8F6' },
      { label: 'Turn 1 End', value: '+10', sub: 'Free auto-score', accent: '#34D399' },
      { label: 'Next Turn', value: '10 → 9', sub: 'Drops by 1', accent: '#F59E0B' },
    ],
    formulaNote: 'Rule: At the end of EVERY turn, Good Impression gives +N score, then drops by 1.',
  },
  {
    turnLabel: 'Step 2 · Turn 2',
    title: 'Watch It Auto-Score (10 → 9 → 8)',
    explain:
      'Without even playing an attack card, your 10 stacks gave +10 score and became 9. At the end of Turn 2 it adds +9 (total +19) and drops to 8 — steady score every single turn!',
    visualMetrics: [
      { label: 'Turn 1 Tick', value: '+10', sub: '10 → 9', accent: '#60A5FA', icon: EFFECT_ICONS['Good Impression'], diamondBg: '#19A8F6' },
      { label: 'Turn 2 Tick', value: '+9', sub: '9 → 8', accent: '#38BDF8', icon: EFFECT_ICONS['Good Impression'], diamondBg: '#19A8F6' },
      { label: 'Total So Far', value: '+19', sub: 'Auto score', accent: '#34D399' },
    ],
    formulaNote: 'Tip: Higher Good Impression early = way more total ticks over a 10–12 turn exam!',
  },
  {
    turnLabel: 'Step 3 · Mid-Exam',
    title: 'Combo With Motivation + Shield',
    explain:
      'Logic also shines with Motivation + Shield (Genki). Motivation adds directly to EVERY Shield card you play — e.g. with 6 Motivation, a +8 Shield card actually gives +14 Shield!',
    visualMetrics: [
      { label: 'Motivation', value: '+6', sub: 'Boosts Shield', accent: '#19A8F6', icon: EFFECT_ICONS['Motivation'], diamondBg: '#19A8F6' },
      { label: 'Shield Card', value: '8 + 6', sub: '= +14 Shield!', accent: '#38BDF8', icon: EFFECT_ICONS['Shield'], diamondBg: '#19A8F6' },
      { label: 'Defense', value: 'Safe', sub: 'Protects HP', accent: '#34D399' },
    ],
    formulaNote: 'Combo: Shield absorbs Stamina costs first AND powers up Shield-scaling burst cards.',
  },
  {
    turnLabel: 'Step 4 · Final Turns',
    title: 'Detonate With a Logic Finisher',
    explain:
      'On the last 2–3 turns, fire finisher cards that scale off your Good Impression (like 200% Smile: 170% of Impression as score) or your giant Shield stack for a huge exam finish!',
    visualMetrics: [
      { label: 'Impression', value: '×170%', sub: 'Burst nuke', accent: '#E8537E', icon: EFFECT_ICONS['Good Impression'], diamondBg: '#19A8F6' },
      { label: 'Shield Nuke', value: '×140%', sub: 'Late burst', accent: '#19A8F6', icon: EFFECT_ICONS['Shield'], diamondBg: '#19A8F6' },
      { label: 'Result', value: 'Huge!', sub: 'Ticks + Burst', accent: '#F59E0B' },
    ],
    formulaNote: 'Gameplan: Stack Impression & Motivation early → build Shield → unleash Finishers late.',
  },
];

const SENSE_STEPS: StoryStep[] = [
  {
    turnLabel: 'Step 1 · Turn 1–2',
    title: 'Turn On Good Condition (+50% Score)',
    explain:
      'Good Condition multiplies ALL Active card scores by 1.5× for as many turns as you have stacked. Always keep at least 1 turn of Good Condition active before attacking!',
    visualMetrics: [
      { label: 'Base Card', value: '10', sub: 'Without buff', accent: '#94A3B8' },
      { label: 'Good Cond.', value: '×1.5', sub: '+50% Score', accent: '#19A8F6', icon: EFFECT_ICONS['Good Condition'], diamondBg: '#19A8F6' },
      { label: 'New Score', value: '15', sub: 'Instant boost', accent: '#34D399' },
    ],
    formulaNote: 'Rule: Good Condition ticks down by 1 each turn — stack extra turns to fuel Step 3!',
  },
  {
    turnLabel: 'Step 2 · Early–Mid',
    title: 'Stack Concentration (+Flat Per Hit)',
    explain:
      'Concentration adds flat bonus score to EVERY hit of an Active card BEFORE multipliers! On a 2-hit card (Base 10 × 2), +10 Concentration makes EACH hit 20 (total 40 before ×1.5)!',
    visualMetrics: [
      { label: 'Concentration', value: '+10', sub: 'Per hit!', accent: '#19A8F6', icon: EFFECT_ICONS['Concentration'], diamondBg: '#19A8F6' },
      { label: '2-Hit Card', value: '(10+10)×2', sub: '= 40 base', accent: '#F59E0B' },
      { label: 'With ×1.5', value: '+60', sub: 'Up from 20!', accent: '#34D399' },
    ],
    formulaNote: 'Why Sense loves multi-hit cards: Concentration applies separately to every single hit.',
  },
  {
    turnLabel: 'Step 3 · Mid–Late',
    title: 'Activate Excellent Shape',
    explain:
      'Excellent Shape adds an extra +10% multiplier for EVERY turn of Good Condition you currently hold! With 8 turns of Good Condition, your multiplier jumps from 1.5× all the way to 2.3×!',
    visualMetrics: [
      { label: 'GC Turns', value: '8T', sub: 'Turns saved', accent: '#19A8F6', icon: EFFECT_ICONS['Good Condition'], diamondBg: '#19A8F6' },
      { label: 'Bonus Mult', value: '+80%', sub: '10% × 8T', accent: '#F59E0B' },
      { label: 'Total Mult', value: '×2.3', sub: '1.5 + 0.8', accent: '#E8537E' },
    ],
    formulaNote: 'Formula: Excellent Shape only works while Good Condition is active — never let GC hit 0!',
  },
  {
    turnLabel: 'Step 4 · Burst Turn',
    title: 'Fire Multi-Hit Active Cards',
    explain:
      'Now play your upgraded multi-hit Active cards & Finishers! Combining high Concentration + stacked Good Condition + Excellent Shape turns simple attacks into massive exam scores.',
    visualMetrics: [
      { label: 'Per Hit', value: '20 × 2', sub: 'Base + Conc', accent: '#19A8F6', icon: EFFECT_ICONS['Concentration'], diamondBg: '#19A8F6' },
      { label: 'Multiplier', value: '×2.3', sub: 'GC + Exc.', accent: '#F59E0B', icon: EFFECT_ICONS['Good Condition'], diamondBg: '#19A8F6' },
      { label: 'Total Score', value: '+92', sub: '4.6× base!', accent: '#34D399' },
    ],
    formulaNote: 'Gameplan: Keep Good Condition stacked → build Concentration → pop Excellent Shape → burst!',
  },
];

const ANOMALY_STEPS: StoryStep[] = [
  {
    turnLabel: 'Step 1 · Setup Stance',
    title: 'Enter Preservation (Save Stamina & Hold)',
    explain:
      'Preservation is your calm setup stance: Stamina costs drop by 50%, you safely "Hold" key finisher cards for later, and you earn Full Power Points toward your 10-point burst gauge.',
    visualMetrics: [
      { label: 'Stamina Cost', value: '−50%', sub: 'Cheap turns', accent: '#34D399', icon: EFFECT_ICONS['Preservation'], diamondBg: '#19A8F6' },
      { label: 'Held Cards', value: '1–2', sub: 'Saved for burst', accent: '#38BDF8' },
      { label: 'Full Power', value: '3 / 10', sub: 'Gauge filling', accent: '#F27D24', icon: EFFECT_ICONS['Full Power'], diamondBg: '#F27D24' },
    ],
    formulaNote: 'Tip: You can only be in ONE stance at a time (Preservation OR Strength OR Full Power).',
  },
  {
    turnLabel: 'Step 2 · Attack Stance',
    title: 'Switch to Strength (×2 Score)',
    explain:
      'Switching into Strength doubles your card score (×2.0) and triggers bonus Growth / Enthusiasm effects — at the cost of double Stamina. Dance between Preservation and Strength to charge faster!',
    visualMetrics: [
      { label: 'Score Mult', value: '×2.0', sub: 'Double power', accent: '#F27D24', icon: EFFECT_ICONS['Strength'], diamondBg: '#F27D24' },
      { label: 'Stamina Cost', value: '×2', sub: 'Watch HP!', accent: '#F87171' },
      { label: 'Full Power', value: '7 / 10', sub: 'Almost full!', accent: '#F27D24', icon: EFFECT_ICONS['Full Power'], diamondBg: '#F27D24' },
    ],
    formulaNote: 'Stance-dancing: Moving from Preservation → Strength also restores Stamina & boosts card growth!',
  },
  {
    turnLabel: 'Step 3 · Charge Gauge',
    title: 'Hit 10 Full Power Points',
    explain:
      'As soon as your Full Power Gauge reaches 10 / 10, your idol automatically enters FULL POWER stance on the very next turn — no extra card needed!',
    visualMetrics: [
      { label: 'Gauge', value: '10 / 10', sub: 'Maxed ★', accent: '#C084FC', icon: EFFECT_ICONS['Full Power'], diamondBg: '#F27D24' },
      { label: 'Next Turn', value: 'AUTO', sub: 'Full Power!', accent: '#F59E0B' },
      { label: 'Held Cards', value: 'Return!', sub: 'Free to hand', accent: '#34D399' },
    ],
    formulaNote: 'Plan ahead: Time your 10th point so Full Power lands on a turn matching your idol\'s main Vo/Da/Vi stat!',
  },
  {
    turnLabel: 'Step 4 · Jackpot Turn',
    title: 'FULL POWER Burst (×3 Score + Extra Play)',
    explain:
      'During Full Power, your score jumps to ×3.0, you get +1 Extra Card Play, AND every card you saved in Preservation returns to your hand so you can play a massive combo in one turn!',
    visualMetrics: [
      { label: 'Score Mult', value: '×3.0', sub: 'Triple burst', accent: '#C084FC', icon: EFFECT_ICONS['Full Power'], diamondBg: '#F27D24' },
      { label: 'Card Plays', value: '+1 Play', sub: 'Play 2+ cards', accent: '#38BDF8', icon: EFFECT_ICONS['Extra Play'], diamondBg: '#E59224' },
      { label: 'Held Cards', value: '0 Cost', sub: 'Combo ready', accent: '#34D399' },
    ],
    formulaNote: 'Gameplan: Hold burst cards in Preservation → dance to 10 Full Power → unleash everything on ×3.0!',
  },
];

const PLAN_BASICS: Record<
  'logic' | 'sense' | 'anomaly',
  {
    headline: string;
    oneLiner: string;
    terms: Array<{ name: string; desc: string; icon: number; diamondBg: string }>;
    steps: StoryStep[];
  }
> = {
  logic: {
    headline: 'Logic — Steady Auto-Score & Shield Combos',
    oneLiner: 'Best for beginners! Stack buffs early and let them score automatically every turn.',
    terms: [
      {
        name: 'Good Impression',
        desc: 'Gives free score equal to its stack at the end of EVERY turn, then drops by 1 (10 → 9 → 8).',
        icon: EFFECT_ICONS['Good Impression'],
        diamondBg: '#19A8F6',
      },
      {
        name: 'Motivation',
        desc: 'Adds bonus Shield every time you play a Shield card.',
        icon: EFFECT_ICONS['Motivation'],
        diamondBg: '#19A8F6',
      },
      {
        name: 'Shield (Genki)',
        desc: 'Protects Stamina from card costs AND fuels huge late-turn combo nukes.',
        icon: EFFECT_ICONS['Shield'],
        diamondBg: '#19A8F6',
      },
    ],
    steps: LOGIC_STEPS,
  },
  sense: {
    headline: 'Sense — Direct Multipliers & Big Hits',
    oneLiner: 'Boost every Active attack with ×1.5 multipliers and flat per-hit damage.',
    terms: [
      {
        name: 'Good Condition',
        desc: 'Multiplies all Active card scores by 1.5× (+50%). Drops by 1 turn each turn.',
        icon: EFFECT_ICONS['Good Condition'],
        diamondBg: '#19A8F6',
      },
      {
        name: 'Concentration',
        desc: 'Adds flat +N score to EVERY hit of an Active card (huge on 2-hit & 3-hit cards!).',
        icon: EFFECT_ICONS['Concentration'],
        diamondBg: '#19A8F6',
      },
      {
        name: 'Excellent Shape',
        desc: 'Adds +10% multiplier for EVERY turn of Good Condition remaining (8T = +80%!).',
        icon: EFFECT_ICONS['Good Condition'],
        diamondBg: '#F59E0B',
      },
    ],
    steps: SENSE_STEPS,
  },
  anomaly: {
    headline: 'Anomaly — Stance-Dancing & ×3 Full Power',
    oneLiner: 'Switch between calm Preservation and fierce Strength to trigger an explosive ×3 Full Power turn.',
    terms: [
      {
        name: 'Preservation',
        desc: 'Cuts Stamina cost in half, holds burst cards safely, and builds Full Power Points.',
        icon: EFFECT_ICONS['Preservation'],
        diamondBg: '#19A8F6',
      },
      {
        name: 'Strength',
        desc: 'Doubles card score (×2.0) at double Stamina cost. Great for charging & triggering Growth.',
        icon: EFFECT_ICONS['Strength'],
        diamondBg: '#F27D24',
      },
      {
        name: 'Full Power',
        desc: 'Auto-activates at 10 points: ×3.0 score, +1 Extra Play, and returns all held cards to hand!',
        icon: EFFECT_ICONS['Full Power'],
        diamondBg: '#F27D24',
      },
    ],
    steps: ANOMALY_STEPS,
  },
};

export function MechanicsLabView({ nav }: { nav: NavigationActions }) {
  const { settings, theme } = useApp();
  const [topic, setTopic] = useState<TopicKey>('logic');
  const [stepIdx, setStepIdx] = useState(0);

  // Rest Meta & Memory states
  const [staminaPct, setStaminaPct] = useState<100 | 92>(92);
  const [memRank, setMemRank] = useState('S+');

  const switchTopic = (next: TopicKey) => {
    setTopic(next);
    setStepIdx(0);
  };

  // Real Example Cards from catalog (with authentic official in-game card icons + rich descriptions!)
  const exampleCards = useMemo(() => {
    const pick = (plan: string, tags: string[]): SkillCard[] => {
      const out: SkillCard[] = [];
      for (const t of tags) {
        const found = BASE_SKILL_CARDS.find(
          (c) =>
            c.plan === plan &&
            c.rarity === 'SSR' &&
            c.effectTags?.includes(t as any) &&
            !out.some((x) => x.id === c.id),
        );
        if (found) out.push(found);
      }
      if (out.length < 3) {
        for (const c of BASE_SKILL_CARDS) {
          if (c.plan === plan && c.rarity === 'SSR' && !out.some((x) => x.id === c.id)) {
            out.push(c);
            if (out.length >= 3) break;
          }
        }
      }
      return out.slice(0, 3);
    };
    return {
      logic: pick('Logic', ['Good Impression', 'Motivation', 'Shield']),
      sense: pick('Sense', ['Good Condition', 'Concentration', 'Extra Play']),
      anomaly: pick('Anomaly', ['Preservation', 'Strength', 'Full Power']),
    };
  }, []);

  const planGuide = topic === 'logic' || topic === 'sense' || topic === 'anomaly' ? PLAN_BASICS[topic] : null;
  const currentStep = planGuide ? planGuide.steps[stepIdx] || planGuide.steps[0] : null;
  const planLogo = topic === 'logic' ? PLAN_LOGOS.Logic : topic === 'sense' ? PLAN_LOGOS.Sense : PLAN_LOGOS.Anomaly;

  return (
    <View style={{ gap: 11 }}>
      {/* Clean Single-Topic Selector (1 Guided Lesson at a Time — Never Cramped!) */}
      <ChipRail>
        <FilterChip
          label="Logic"
          active={topic === 'logic'}
          onPress={() => switchTopic('logic')}
          left={<Image source={PLAN_LOGOS.Logic} cachePolicy="none" style={styles.chipIcon} contentFit="contain" />}
        />
        <FilterChip
          label="Sense"
          active={topic === 'sense'}
          onPress={() => switchTopic('sense')}
          left={<Image source={PLAN_LOGOS.Sense} cachePolicy="none" style={styles.chipIcon} contentFit="contain" />}
        />
        <FilterChip
          label="Anomaly"
          active={topic === 'anomaly'}
          onPress={() => switchTopic('anomaly')}
          left={<Image source={PLAN_LOGOS.Anomaly} cachePolicy="none" style={styles.chipIcon} contentFit="contain" />}
        />
        <FilterChip label="Rest & Memory" active={topic === 'systems'} onPress={() => switchTopic('systems')} />
        <FilterChip label="Modes" active={topic === 'modes'} onPress={() => switchTopic('modes')} />
      </ChipRail>

      {/* ==================== GUIDED PLAN LESSONS (LOGIC / SENSE / ANOMALY) ==================== */}
      {planGuide && currentStep ? (
        <>
          {/* Part 1: Plain-English "In 10 Seconds" Card */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={styles.lessonHead}>
              <Image source={planLogo} cachePolicy="none" style={{ width: 24, height: 24 }} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>{planGuide.headline}</Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }}>{planGuide.oneLiner}</Text>
              </View>
            </View>

            <View style={{ gap: 8 }}>
              {planGuide.terms.map((tm) => (
                <View
                  key={tm.name}
                  style={[styles.termRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
                >
                  <GakumasDiamondIcon icon={tm.icon} bgColor={tm.diamondBg} size={22} />
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }}>{tm.name}</Text>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary, lineHeight: 16 }}>{tm.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Part 2: Guided 4-Step Visual Storyboard */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.brand }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
                How a Real Exam Plays Out
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>
                {stepIdx + 1} / {planGuide.steps.length}
              </Text>
            </View>

            {/* Step Selector Dots / Tabs */}
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {planGuide.steps.map((st, idx) => {
                const active = idx === stepIdx;
                return (
                  <Pressable
                    key={st.turnLabel}
                    onPress={() => setStepIdx(idx)}
                    style={[
                      styles.stepTab,
                      {
                        backgroundColor: active ? theme.brand : theme.surfaceElevated,
                        borderColor: active ? theme.brand : theme.borderHairline,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: active ? '#FFF' : theme.textSecondary }}>
                      Step {idx + 1}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Active Story Screen */}
            <View style={{ gap: 8 }}>
              <View style={[styles.turnPill, { backgroundColor: theme.brandTint, alignSelf: 'flex-start' }]}>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.brandInk }}>{currentStep.turnLabel}</Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>{currentStep.title}</Text>
              <Text style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 18 }}>{currentStep.explain}</Text>

              {/* Visual Screen Metrics (Before -> After!) */}
              <View style={styles.metricRow}>
                {currentStep.visualMetrics.map((m, idx) => (
                  <View
                    key={idx}
                    style={[styles.metricBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      {m.icon ? <GakumasDiamondIcon icon={m.icon} bgColor={m.diamondBg || '#19A8F6'} size={15} /> : null}
                      <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textMuted }} numberOfLines={1}>
                        {m.label}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 16, fontWeight: '900', color: m.accent }}>{m.value}</Text>
                    {m.sub ? (
                      <Text style={{ fontSize: 10, color: theme.textMuted, textAlign: 'center' }} numberOfLines={1}>
                        {m.sub}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>

              {/* Key Takeaway Strip */}
              <View style={[styles.noteStrip, { backgroundColor: theme.brandTint }]}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk, lineHeight: 16 }}>
                  {currentStep.formulaNote}
                </Text>
              </View>
            </View>

            {/* Prev / Next Stepper */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => setStepIdx((i) => Math.max(0, i - 1))}
                disabled={stepIdx === 0}
                style={[
                  styles.navStepBtn,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.borderHairline,
                    opacity: stepIdx === 0 ? 0.4 : 1,
                  },
                ]}
              >
                <ChevronLeft size={15} color={theme.textPrimary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>Back</Text>
              </Pressable>
              <Pressable
                onPress={() => setStepIdx((i) => (i + 1) % planGuide.steps.length)}
                style={[styles.navStepBtn, { flex: 1.5, backgroundColor: theme.brand, borderColor: theme.brand }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
                  {stepIdx === planGuide.steps.length - 1 ? 'Replay Step 1' : `Next: Step ${stepIdx + 2}`}
                </Text>
                <ChevronRight size={15} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          {/* Part 3: Real In-Game Example Cards (Official Framed Cards + Native Rich Text!) */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
              Real {topic.charAt(0).toUpperCase() + topic.slice(1)} Cards to Look For
            </Text>
            {exampleCards[topic as 'logic' | 'sense' | 'anomaly'].map((c) => (
              <Pressable
                key={c.id}
                onPress={() => nav.push({ name: 'skill', id: c.id })}
                style={[styles.cardRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
              >
                <GakumasSkillCardArt skill={c} size={56} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <RarityBadge rarity={c.rarity} />
                    <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                      {pickLangText(settings.lang, c.nameEn, c.nameJp)}
                    </Text>
                  </View>
                  <GakumasRichText
                    text={pickLangText(settings.lang, c.descriptionEn, c.descriptionJp)}
                    fontSize={11}
                    lineHeight={15}
                    numberOfLines={2}
                  />
                </View>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {/* ==================== 4. REST META & MEMORY COST WINDOW ==================== */}
      {topic === 'systems' ? (
        <>
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={styles.lessonHead}>
              <Image source={RES_ICONS.stamina} cachePolicy="none" style={{ width: 22, height: 22 }} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }}>
                  Rest Meta — The "-1 Stamina" Rule
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                  Tap below to see why 100% Stamina locks the Rest button
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => setStaminaPct(100)}
                style={[
                  styles.stepTab,
                  {
                    backgroundColor: staminaPct === 100 ? theme.negTint : theme.surfaceElevated,
                    borderColor: staminaPct === 100 ? theme.neg : theme.borderHairline,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: staminaPct === 100 ? theme.neg : theme.textPrimary }}>
                  100% Stamina
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setStaminaPct(92)}
                style={[
                  styles.stepTab,
                  {
                    backgroundColor: staminaPct === 92 ? theme.posTint : theme.surfaceElevated,
                    borderColor: staminaPct === 92 ? theme.pos : theme.borderHairline,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: staminaPct === 92 ? theme.pos : theme.textPrimary }}>
                  92% Stamina (−1+ used)
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.stanceCard,
                {
                  backgroundColor: staminaPct === 100 ? theme.negTint : theme.posTint,
                  borderColor: staminaPct === 100 ? theme.neg : theme.pos,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                {staminaPct === 100 ? <Lock size={15} color={theme.neg} /> : <Unlock size={15} color={theme.pos} />}
                <Text style={{ fontSize: 13, fontWeight: '800', color: staminaPct === 100 ? theme.neg : theme.pos }}>
                  {staminaPct === 100 ? 'Rest Button LOCKED' : 'Rest UNLOCKED — All Rest Supports Trigger!'}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: theme.textPrimary, lineHeight: 17 }}>
                {staminaPct === 100
                  ? 'You cannot press Rest at full Stamina. Always spend at least 1 Stamina before a planned Rest turn!'
                  : 'Pressing Rest restores +50% Stamina AND triggers every Rest Support Card passive for huge guaranteed Vo/Da/Vi stats.'}
              </Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }}>
                Memory Cost Window
              </Text>
              <Pressable onPress={() => nav.switchTab('calc', 'memory')}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brandInk }}>Odds Calc →</Text>
              </Pressable>
            </View>
            <Text style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>
              Your final Produce Rank sets the Skill Cost range rolled into your saved Memory (Pre-Midterm & Post-Midterm slots):
            </Text>
            <ChipRail>
              {['A', 'A+', 'S', 'S+', 'SS', 'SS+', 'SSS'].map((rk) => (
                <FilterChip key={rk} label={rk} active={memRank === rk} onPress={() => setMemRank(rk)} />
              ))}
            </ChipRail>
            <View style={[styles.noteStrip, { backgroundColor: theme.brandTint, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>Rank {memRank} Budget</Text>
              <Text style={{ fontSize: 16, fontWeight: '900', color: theme.brandInk }}>
                {COST_RANGES_BY_RANK[memRank]?.min ?? 0} – {COST_RANGES_BY_RANK[memRank]?.max ?? 0} Cost
              </Text>
            </View>
          </View>
        </>
      ) : null}

      {/* ==================== 5. PRODUCE MODES COMPARISON ==================== */}
      {topic === 'modes' ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 0, paddingVertical: 4 }]}>
          {SCENARIOS.map((sc, i) => (
            <View
              key={sc.id}
              style={[{ paddingVertical: 11, gap: 4 }, i > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>{sc.name}</Text>
                <View style={[styles.capPill, { backgroundColor: theme.brandTint }]}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>Cap {sc.cap}</Text>
                </View>
              </View>
              <Text style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>{sc.highlights}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 10 },
  chipIcon: { width: 15, height: 15 },
  lessonHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  termRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  stepTab: {
    flex: 1,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turnPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  metricRow: { flexDirection: 'row', gap: 7 },
  metricBox: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  noteStrip: { borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9 },
  navStepBtn: {
    flex: 1,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  stanceCard: { borderRadius: 12, borderWidth: 1, padding: 11, gap: 5 },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  capPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
});
