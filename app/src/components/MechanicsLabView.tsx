import { Image } from 'expo-image';
import { ArrowRight, Flame, Lock, Play, RotateCcw, Sparkles, Unlock } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GakumasSkillCardArt, RarityBadge } from './GakumasBadges';
import { ChipRail, FilterChip } from './SegmentedControl';
import { useApp } from '../context/AppContext';
import { EFFECT_ICONS, pickLangText, PLAN_LOGOS, RES_ICONS, resolvePackImage } from '../data/assets';
import { BASE_SKILL_CARDS } from '../data/catalog';
import { SCENARIOS } from '../data/curated';
import { COST_RANGES_BY_RANK } from '../lib/calculators';
import { SkillCard } from '../types/gakumas';
import { NavigationActions } from '../types/navigation';

type TopicKey = 'logic' | 'sense' | 'anomaly' | 'systems' | 'modes';

export function MechanicsLabView({ nav }: { nav: NavigationActions }) {
  const { settings, theme } = useApp();
  const [topic, setTopic] = useState<TopicKey>('logic');

  // --- 1. LOGIC SANDBOX STATE (Good Impression 10 -> 9 -> 8 + Motivation/Shield Combo) ---
  const [logicTurn, setLogicTurn] = useState(1);
  const [impStacks, setImpStacks] = useState(10);
  const [motStacks, setMotStacks] = useState(4);
  const [shieldVal, setShieldVal] = useState(10);
  const [logicScore, setLogicScore] = useState(0);
  const [logicLog, setLogicLog] = useState<string[]>([
    'Start: 10 Good Impression · 4 Motivation · 10 Shield',
  ]);

  const stepLogicTurn = () => {
    const tick = impStacks;
    const nextImp = Math.max(0, impStacks - 1);
    const nextTurn = logicTurn + 1;
    setLogicScore((s) => s + tick);
    setImpStacks(nextImp);
    setLogicTurn(nextTurn);
    setLogicLog((prev) =>
      [`Turn ${logicTurn} End: Good Impression dealt +${tick} Param (stacks ${impStacks} → ${nextImp})`, ...prev].slice(0, 4),
    );
  };

  const addMotivationShield = () => {
    const nextMot = motStacks + 4;
    const shieldGain = 6 + nextMot;
    setMotStacks(nextMot);
    setShieldVal((sh) => sh + shieldGain);
    setLogicLog((prev) =>
      [`Mental Card: Motivation +4 (${nextMot}), Shield +${shieldGain} (base 6 + ${nextMot} Motivation!)`, ...prev].slice(0, 4),
    );
  };

  const fireLogicFinisher = () => {
    const impBurst = Math.round(impStacks * 2.5);
    const shieldBurst = Math.round(shieldVal * 1.4);
    const total = impBurst + shieldBurst;
    setLogicScore((s) => s + total);
    setLogicLog((prev) =>
      [`Combo Finisher! +${impBurst} (Impression) + ${shieldBurst} (Shield) = +${total} Param!`, ...prev].slice(0, 4),
    );
  };

  const resetLogic = () => {
    setLogicTurn(1);
    setImpStacks(10);
    setMotStacks(4);
    setShieldVal(10);
    setLogicScore(0);
    setLogicLog(['Start: 10 Good Impression · 4 Motivation · 10 Shield']);
  };

  // --- 2. SENSE SANDBOX STATE (Good Condition + Concentration + Excellent Shape) ---
  const [goodCond, setGoodCond] = useState(true);
  const [gcTurns, setGcTurns] = useState(8);
  const [conc, setConc] = useState(6);
  const [excShape, setExcShape] = useState(false);

  const senseCalc = useMemo(() => {
    const baseHit = 10;
    const hits = 2;
    const perHitRaw = baseHit + conc;
    const mult = (goodCond ? 1.5 : 1.0) + (goodCond && excShape ? gcTurns * 0.1 : 0);
    const total = Math.round(perHitRaw * hits * mult);
    return { baseHit, hits, perHitRaw, mult, total };
  }, [goodCond, gcTurns, conc, excShape]);

  // --- 3. ANOMALY SANDBOX STATE (Preservation <-> Strength -> Full Power) ---
  const [stance, setStance] = useState<'preservation' | 'strength' | 'fullPower'>('preservation');
  const [fpPts, setFpPts] = useState(4);
  const [heldCards, setHeldCards] = useState(1);

  const chooseStance = (next: 'preservation' | 'strength') => {
    const gain = next === 'preservation' ? 3 : 2;
    const nextPts = fpPts + gain;
    if (nextPts >= 10) {
      setFpPts(10);
      setStance('fullPower');
      setHeldCards(0);
    } else {
      setFpPts(nextPts);
      setStance(next);
      if (next === 'preservation') setHeldCards((h) => Math.min(2, h + 1));
    }
  };

  const resetAnomaly = () => {
    setStance('preservation');
    setFpPts(4);
    setHeldCards(1);
  };

  // --- 4. REST META & MEMORY COST STATE ---
  const [staminaPct, setStaminaPct] = useState<100 | 92>(92);
  const [memRank, setMemRank] = useState('S+');

  // --- REAL EXAMPLE CARDS FROM CATALOG ---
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
      sense: pick('Sense', ['Good Condition', 'Concentration', 'Good Condition']),
      anomaly: pick('Anomaly', ['Preservation', 'Strength', 'Full Power']),
    };
  }, []);

  const renderExampleCards = (cards: SkillCard[], title: string) => (
    <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
      <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>{title}</Text>
      {cards.map((c) => {
        const uri = resolvePackImage(
          settings.hdPackBaseUrl,
          c.hdAsset ? `skills/${c.hdAsset}.webp` : undefined,
          c.iconUrl,
        );
        return (
          <Pressable
            key={c.id}
            onPress={() => nav.push({ name: 'skill', id: c.id })}
            style={[styles.cardRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
          >
            <GakumasSkillCardArt skill={c} uri={uri} size={52} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <RarityBadge rarity={c.rarity} />
                <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                  {pickLangText(settings.lang, c.nameEn, c.nameJp)}
                </Text>
              </View>
              <Text style={{ fontSize: 11, color: theme.textSecondary, lineHeight: 15 }} numberOfLines={2}>
                {pickLangText(settings.lang, c.descriptionEn, c.descriptionJp)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{ gap: 11 }}>
      {/* Clean Single-Topic Selector (Uncluttered — 1 Visual Lesson at a Time!) */}
      <ChipRail>
        <FilterChip
          label="Logic"
          active={topic === 'logic'}
          onPress={() => setTopic('logic')}
          left={<Image source={PLAN_LOGOS.Logic} style={styles.chipIcon} contentFit="contain" />}
        />
        <FilterChip
          label="Sense"
          active={topic === 'sense'}
          onPress={() => setTopic('sense')}
          left={<Image source={PLAN_LOGOS.Sense} style={styles.chipIcon} contentFit="contain" />}
        />
        <FilterChip
          label="Anomaly"
          active={topic === 'anomaly'}
          onPress={() => setTopic('anomaly')}
          left={<Image source={PLAN_LOGOS.Anomaly} style={styles.chipIcon} contentFit="contain" />}
        />
        <FilterChip
          label="Rest & Memory"
          active={topic === 'systems'}
          onPress={() => setTopic('systems')}
        />
        <FilterChip
          label="Modes"
          active={topic === 'modes'}
          onPress={() => setTopic('modes')}
        />
      </ChipRail>

      {/* ==================== 1. LOGIC INTERACTIVE PLAYGROUND ==================== */}
      {topic === 'logic' ? (
        <>
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={styles.lessonHead}>
              <Image source={PLAN_LOGOS.Logic} style={{ width: 24, height: 24 }} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>
                  Logic: Good Impression & Motivation
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                  Tap below to watch stacks tick down every turn and combo with Shield
                </Text>
              </View>
              <Pressable onPress={resetLogic} style={[styles.iconPill, { backgroundColor: theme.surfaceElevated }]}>
                <RotateCcw size={13} color={theme.textSecondary} />
              </Pressable>
            </View>

            {/* Visual Live Gauges */}
            <View style={styles.statGrid}>
              <View style={[styles.gaugeBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
                <View style={styles.gaugeTop}>
                  <Image source={EFFECT_ICONS['Good Impression']} style={styles.buffIcon} contentFit="contain" />
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textMuted }}>Impression</Text>
                </View>
                <Text style={{ fontSize: 20, fontWeight: '900', color: '#E8537E' }}>{impStacks}</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>+{impStacks} end of turn</Text>
              </View>

              <View style={[styles.gaugeBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
                <View style={styles.gaugeTop}>
                  <Image source={EFFECT_ICONS['Motivation']} style={styles.buffIcon} contentFit="contain" />
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textMuted }}>Motivation</Text>
                </View>
                <Text style={{ fontSize: 20, fontWeight: '900', color: '#2E9E72' }}>{motStacks}</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>+{motStacks} Shield/card</Text>
              </View>

              <View style={[styles.gaugeBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
                <View style={styles.gaugeTop}>
                  <Image source={EFFECT_ICONS['Shield']} style={styles.buffIcon} contentFit="contain" />
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textMuted }}>Shield</Text>
                </View>
                <Text style={{ fontSize: 20, fontWeight: '900', color: '#2F82DE' }}>{shieldVal}</Text>
                <Text style={{ fontSize: 10, color: theme.textMuted }}>Turn {logicTurn}</Text>
              </View>
            </View>

            {/* Total Param Banner */}
            <View style={[styles.scoreBanner, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.brandInk }}>CUMULATIVE PARAM</Text>
              <Text style={{ fontSize: 20, fontWeight: '900', color: theme.brandInk }}>+{logicScore}</Text>
            </View>

            {/* Interactive Controls */}
            <View style={{ flexDirection: 'row', gap: 7 }}>
              <Pressable onPress={stepLogicTurn} style={[styles.simBtn, { flex: 1, backgroundColor: theme.brand }]}>
                <Play size={12} color="#FFF" fill="#FFF" />
                <Text style={styles.simBtnWhite}>End Turn ({impStacks}→{Math.max(0, impStacks - 1)})</Text>
              </Pressable>
              <Pressable
                onPress={addMotivationShield}
                style={[styles.simBtn, { flex: 1, backgroundColor: theme.surfaceElevated, borderWidth: 1, borderColor: theme.borderControl }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.textPrimary }}>+Motivation & Shield</Text>
              </Pressable>
            </View>
            <Pressable
              onPress={fireLogicFinisher}
              style={[styles.simBtn, { backgroundColor: '#E8537E' }]}
            >
              <Sparkles size={13} color="#FFF" />
              <Text style={styles.simBtnWhite}>Fire Combo Finisher (Scales off Impression + Shield)</Text>
            </Pressable>

            {/* Step-by-Step Visual Log */}
            <View style={[styles.logBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
              {logicLog.map((line, i) => (
                <Text
                  key={i}
                  style={{
                    fontSize: 11.5,
                    fontWeight: i === 0 ? '700' : '500',
                    color: i === 0 ? theme.textPrimary : theme.textMuted,
                    lineHeight: 16,
                  }}
                >
                  {i === 0 ? '▸ ' : '• '}
                  {line}
                </Text>
              ))}
            </View>

            {/* Simple 3-Step Visual Flow */}
            <View style={styles.flowRow}>
              <View style={[styles.flowNode, { backgroundColor: theme.surfaceElevated }]}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#E8537E' }}>1. STACK EARLY</Text>
                <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>
                  Each turn ticks +N Param, then drops by 1 (10 → 9 → 8)
                </Text>
              </View>
              <ArrowRight size={14} color={theme.textMuted} />
              <View style={[styles.flowNode, { backgroundColor: theme.surfaceElevated }]}>
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#2E9E72' }}>2. COMBO SHIELD</Text>
                <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>
                  Motivation amplifies every Shield card for late-turn nukes
                </Text>
              </View>
            </View>
          </View>

          {renderExampleCards(exampleCards.logic, 'Key Logic Combo Cards')}
        </>
      ) : null}

      {/* ==================== 2. SENSE MULTIPLIER SANDBOX ==================== */}
      {topic === 'sense' ? (
        <>
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={styles.lessonHead}>
              <Image source={PLAN_LOGOS.Sense} style={{ width: 24, height: 24 }} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>
                  Sense: Condition × Concentration
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                  Toggle buffs on a sample 2-hit Active card (Base 10 × 2)
                </Text>
              </View>
            </View>

            {/* Live Visual Formula Result */}
            <View style={[styles.scoreBanner, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
              <View>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.brandInk }}>
                  ({senseCalc.baseHit} + {conc} Conc) × {senseCalc.hits} hits × {senseCalc.mult.toFixed(1)}x
                </Text>
                <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>
                  Concentration adds flat damage BEFORE multipliers!
                </Text>
              </View>
              <Text style={{ fontSize: 22, fontWeight: '900', color: theme.brandInk }}>+{senseCalc.total}</Text>
            </View>

            {/* Interactive Buff Switches */}
            <View style={{ gap: 8 }}>
              <Pressable
                onPress={() => setGoodCond((v) => !v)}
                style={[
                  styles.toggleRow,
                  {
                    backgroundColor: goodCond ? theme.brandTint : theme.surfaceElevated,
                    borderColor: goodCond ? theme.brand : theme.borderHairline,
                  },
                ]}
              >
                <Image source={EFFECT_ICONS['Good Condition']} style={styles.buffIcon} contentFit="contain" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }}>
                    Good Condition (+50% Multiplier)
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>Required to activate Excellent Shape</Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: '800', color: goodCond ? theme.brandInk : theme.textMuted }}>
                  {goodCond ? 'ON' : 'OFF'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setExcShape((v) => !v)}
                style={[
                  styles.toggleRow,
                  {
                    backgroundColor: goodCond && excShape ? theme.brandTint : theme.surfaceElevated,
                    borderColor: goodCond && excShape ? theme.brand : theme.borderHairline,
                    opacity: goodCond ? 1 : 0.5,
                  },
                ]}
              >
                <Image source={EFFECT_ICONS['Good Condition']} style={styles.buffIcon} contentFit="contain" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }}>
                    Excellent Shape (+10% × {gcTurns} GC turns = +{gcTurns * 10}%)
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>
                    Tap turns below to see why stacking GC turns explodes score
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: '800', color: goodCond && excShape ? theme.brandInk : theme.textMuted }}>
                  {goodCond && excShape ? 'ON' : 'OFF'}
                </Text>
              </Pressable>

              {excShape && goodCond ? (
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {[4, 8, 12, 16].map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setGcTurns(t)}
                      style={[
                        styles.stepChip,
                        {
                          backgroundColor: gcTurns === t ? theme.brand : theme.surfaceElevated,
                          borderColor: gcTurns === t ? theme.brand : theme.borderHairline,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: gcTurns === t ? '#FFF' : theme.textPrimary }}>
                        {t}T GC
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <View style={{ gap: 5 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Image source={EFFECT_ICONS['Concentration']} style={styles.buffIcon} contentFit="contain" />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>
                    Concentration Stacks (+{conc} flat per hit)
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {[0, 6, 12, 20].map((v) => (
                    <Pressable
                      key={v}
                      onPress={() => setConc(v)}
                      style={[
                        styles.stepChip,
                        {
                          backgroundColor: conc === v ? theme.brand : theme.surfaceElevated,
                          borderColor: conc === v ? theme.brand : theme.borderHairline,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: conc === v ? '#FFF' : theme.textPrimary }}>
                        +{v}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          </View>

          {renderExampleCards(exampleCards.sense, 'Key Sense Combo Cards')}
        </>
      ) : null}

      {/* ==================== 3. ANOMALY STANCE FLOW ==================== */}
      {topic === 'anomaly' ? (
        <>
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={styles.lessonHead}>
              <Image source={PLAN_LOGOS.Anomaly} style={{ width: 24, height: 24 }} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>
                  Anomaly: Stance Dance & Full Power
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                  Switch stances to fill the 10-point Full Power gauge
                </Text>
              </View>
              <Pressable onPress={resetAnomaly} style={[styles.iconPill, { backgroundColor: theme.surfaceElevated }]}>
                <RotateCcw size={13} color={theme.textSecondary} />
              </Pressable>
            </View>

            {/* 10-Pip Full Power Gauge */}
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Image source={EFFECT_ICONS['Full Power']} style={styles.buffIcon} contentFit="contain" />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>
                    Full Power Gauge
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '900',
                    color: stance === 'fullPower' ? theme.lr : theme.brandInk,
                  }}
                >
                  {fpPts} / 10 {stance === 'fullPower' ? '★ ACTIVE!' : ''}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {Array.from({ length: 10 }, (_, idx) => (
                  <View
                    key={idx}
                    style={{
                      flex: 1,
                      height: 10,
                      borderRadius: 4,
                      backgroundColor:
                        idx < fpPts
                          ? stance === 'fullPower'
                            ? '#C026D3'
                            : theme.brand
                          : theme.surfaceElevated,
                    }}
                  />
                ))}
              </View>
            </View>

            {/* Active Stance Visual Card */}
            <View
              style={[
                styles.stanceCard,
                {
                  backgroundColor: stance === 'fullPower' ? theme.lrTint : theme.surfaceElevated,
                  borderColor: stance === 'fullPower' ? theme.lr : theme.borderHairline,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <Image
                  source={
                    stance === 'preservation'
                      ? EFFECT_ICONS['Preservation']
                      : stance === 'strength'
                      ? EFFECT_ICONS['Strength']
                      : EFFECT_ICONS['Full Power']
                  }
                  style={{ width: 22, height: 22 }}
                  contentFit="contain"
                />
                <Text style={{ fontSize: 14, fontWeight: '900', color: theme.textPrimary }}>
                  Current Stance:{' '}
                  {stance === 'preservation' ? 'Preservation' : stance === 'strength' ? 'Strength' : 'FULL POWER ★'}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>
                {stance === 'preservation'
                  ? `Stamina cost −50% · Param ×0.5 · Holds ${heldCards} card(s) safely for your burst turn.`
                  : stance === 'strength'
                  ? `Stamina cost ×2 · Param ×2.0 · Triggers Enthusiasm & card Growth when switching from Preservation.`
                  : 'Param ×3.0 · +1 Extra Card Play · All held cards return to hand for zero cost! Tap Reset to replay.'}
              </Text>
            </View>

            {/* Interactive Stance Buttons */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => chooseStance('preservation')}
                style={[styles.simBtn, { flex: 1, backgroundColor: '#2F82DE' }]}
              >
                <Text style={styles.simBtnWhite}>Preservation (+3 FP)</Text>
              </Pressable>
              <Pressable
                onPress={() => chooseStance('strength')}
                style={[styles.simBtn, { flex: 1, backgroundColor: '#E84D4D' }]}
              >
                <Flame size={12} color="#FFF" />
                <Text style={styles.simBtnWhite}>Strength (+2 FP)</Text>
              </Pressable>
            </View>
          </View>

          {renderExampleCards(exampleCards.anomaly, 'Key Anomaly Stance Cards')}
        </>
      ) : null}

      {/* ==================== 4. REST META & MEMORY WINDOW ==================== */}
      {topic === 'systems' ? (
        <>
          {/* Rest Meta Interactive Rule */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={styles.lessonHead}>
              <Image source={RES_ICONS.stamina} style={{ width: 22, height: 22 }} contentFit="contain" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }}>
                  Rest Meta — The "-1 Stamina" Rule
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                  Tap below to see why full Stamina blocks Rest Supports
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => setStaminaPct(100)}
                style={[
                  styles.stepChip,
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
                  styles.stepChip,
                  {
                    backgroundColor: staminaPct === 92 ? theme.posTint : theme.surfaceElevated,
                    borderColor: staminaPct === 92 ? theme.pos : theme.borderHairline,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: staminaPct === 92 ? theme.pos : theme.textPrimary }}>
                  92% Stamina (-1+ used)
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
                  ? 'You cannot press Rest at full Stamina. Always spend at least 1 Stamina in a lesson or event before a planned Rest turn!'
                  : 'Pressing Rest restores +50% Stamina AND triggers every Rest Support Card passive (huge free Vo/Da/Vi stats without risking lesson RNG).'}
              </Text>
            </View>
          </View>

          {/* Memory Inheritance & Cost Window */}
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
              Your final Produce Rank sets the total Skill Cost budget rolled into your saved Memory (Pre-Midterm & Post-Midterm slots):
            </Text>
            <ChipRail>
              {['A', 'A+', 'S', 'S+', 'SS', 'SS+', 'SSS'].map((rk) => (
                <FilterChip key={rk} label={rk} active={memRank === rk} onPress={() => setMemRank(rk)} />
              ))}
            </ChipRail>
            <View style={[styles.scoreBanner, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>Rank {memRank} Memory Budget</Text>
              <Text style={{ fontSize: 18, fontWeight: '900', color: theme.brandInk }}>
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
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 11 },
  chipIcon: { width: 15, height: 15 },
  lessonHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconPill: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  statGrid: { flexDirection: 'row', gap: 8 },
  gaugeBox: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 9, alignItems: 'center', gap: 2 },
  gaugeTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  buffIcon: { width: 16, height: 16 },
  scoreBanner: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  simBtn: {
    height: 36,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
  },
  simBtnWhite: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  logBox: { borderRadius: 11, borderWidth: 1, padding: 10, gap: 4 },
  flowRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flowNode: { flex: 1, borderRadius: 11, padding: 9 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  stepChip: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
