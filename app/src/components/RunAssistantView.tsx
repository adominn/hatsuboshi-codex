import { Image } from 'expo-image';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PIdolPickerModal, SupportPickerModal } from './CardPickerModals';
import {
  AttrBadge,
  EffectBadge,
  GakumasSkillCardArt,
  PlanBadge,
  RarityBadge,
  SupportLbDiamonds,
  TierBadge,
} from './GakumasBadges';
import { SegmentedControl } from './SegmentedControl';
import { useApp } from '../context/AppContext';
import { IDOL_ICONS, pickLangText, resolvePackImage } from '../data/assets';
import { getPIdolTier, getSupportTier, idolById, P_IDOLS, pIdolById, supportById, TIERS } from '../data/catalog';
import { EVENT_CHOICES } from '../data/curated';
import { buildRecommendationForPIdol } from '../data/guideData';
import { AttrType, PlanType, SavedRunSetup, SupportCard } from '../types/gakumas';
import { NavigationActions } from '../types/navigation';

const MEMORY_TRAITS = [
  { id: 'sp', label: 'Main Stat SP %' },
  { id: 'heal', label: 'SP Stamina Heal' },
  { id: 'core', label: 'Upgraded Core Card (+)' },
  { id: 'rental', label: 'Daily Rental' },
];

// Cycle optional LB per slot: null (Max/Auto) -> 4 -> 3 -> 2 -> 1 -> 0 -> null
const LB_CYCLE: Array<number | null> = [null, 4, 3, 2, 1, 0];

export interface ContestPrepTarget {
  plan: PlanType;
  criteria: [number, number, number];
  label: string;
}

export function RunAssistantView({
  initialPIdolId,
  contestTarget,
  onDismissContestTarget,
  nav,
}: {
  initialPIdolId?: number;
  contestTarget?: ContestPrepTarget | null;
  onDismissContestTarget?: () => void;
  nav: NavigationActions;
}) {
  const { settings, theme, trueEndChecks, toggleTrueEnd, savedRunSetups, saveRunSetup, deleteRunSetup } = useApp();

  const [phase, setPhase] = useState<'setup' | 'live'>('setup');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [presetName, setPresetName] = useState('');

  const [pIdolId, setPIdolId] = useState<number>(
    () => initialPIdolId ?? TIERS.pIdols.legend.SS?.[0] ?? P_IDOLS[0]?.id ?? 1,
  );
  const [supportSlots, setSupportSlots] = useState<Array<string | null>>(() => {
    const firstP = pIdolById.get(initialPIdolId ?? TIERS.pIdols.legend.SS?.[0] ?? P_IDOLS[0]?.id ?? 1);
    if (!firstP) return [null, null, null, null, null, null];
    const rec = buildRecommendationForPIdol(firstP);
    return Array.from({ length: 6 }, (_, i) => rec.recommendedSupports[i]?.card.id ?? null);
  });
  const [supportLbs, setSupportLbs] = useState<Array<number | null>>([null, null, null, null, null, null]);
  const [memoryTraits, setMemoryTraits] = useState<string[]>(['sp', 'core']);
  const [idolPickerOpen, setIdolPickerOpen] = useState(false);
  const [supportPickerSlot, setSupportPickerSlot] = useState<number | null>(null);

  // Live Run mode state
  const [eventQuery, setEventQuery] = useState('');
  const [eventScope, setEventScope] = useState<'run' | 'produce'>('run');

  useEffect(() => {
    if (initialPIdolId && initialPIdolId !== pIdolId) {
      setPIdolId(initialPIdolId);
      setActivePresetId(null);
      const targetP = pIdolById.get(initialPIdolId);
      if (targetP) {
        const rec = buildRecommendationForPIdol(targetP);
        setSupportSlots(Array.from({ length: 6 }, (_, i) => rec.recommendedSupports[i]?.card.id ?? null));
        setSupportLbs([null, null, null, null, null, null]);
      }
    }
  }, [initialPIdolId]);

  useEffect(() => {
    if (!contestTarget) return;
    // Auto-select top meta P-Idol matching the Contest slot plan if current idol doesn't match
    const cur = pIdolById.get(pIdolId);
    if (!cur || (contestTarget.plan !== 'Free' && cur.plan !== contestTarget.plan)) {
      const match =
        (TIERS.pIdols.legend.SS || [])
          .map((id) => pIdolById.get(id))
          .find((p) => p && p.plan === contestTarget.plan) ||
        P_IDOLS.find((p) => p.plan === contestTarget.plan);
      if (match) {
        setPIdolId(match.id);
        setActivePresetId(null);
        const rec = buildRecommendationForPIdol(match);
        setSupportSlots(Array.from({ length: 6 }, (_, i) => rec.recommendedSupports[i]?.card.id ?? null));
        setSupportLbs([null, null, null, null, null, null]);
      }
    }
  }, [contestTarget]);

  const pIdol = pIdolById.get(pIdolId) || P_IDOLS[0];
  const idol = pIdol ? idolById.get(pIdol.idolId) : undefined;
  const buildRec = useMemo(() => (pIdol ? buildRecommendationForPIdol(pIdol) : null), [pIdol]);
  const equippedPairs = useMemo(
    () =>
      supportSlots
        .map((id, idx) => {
          const card = id ? supportById.get(id) : undefined;
          return card ? { card, lb: supportLbs[idx], slotIdx: idx } : null;
        })
        .filter((x): x is { card: SupportCard; lb: number | null; slotIdx: number } => Boolean(x)),
    [supportSlots, supportLbs],
  );
  const equippedSupports = useMemo(() => equippedPairs.map((x) => x.card), [equippedPairs]);

  const autoFillBestDeck = (targetId = pIdolId) => {
    const targetP = pIdolById.get(targetId);
    if (!targetP) return;
    const rec = buildRecommendationForPIdol(targetP);
    setSupportSlots(Array.from({ length: 6 }, (_, i) => rec.recommendedSupports[i]?.card.id ?? null));
    setSupportLbs([null, null, null, null, null, null]);
  };

  const cycleSlotLb = (slotIdx: number) => {
    setSupportLbs((prev) =>
      prev.map((v, i) => {
        if (i !== slotIdx) return v;
        const pos = LB_CYCLE.indexOf(v);
        return LB_CYCLE[(pos + 1) % LB_CYCLE.length];
      }),
    );
  };

  const openSaveDialog = () => {
    const existing = activePresetId ? savedRunSetups.find((x) => x.id === activePresetId) : undefined;
    const defaultLabel = existing
      ? existing.name
      : `${idol ? idol.en.split(' ')[0] : 'Idol'} · ${pIdol ? pIdol.titleEn.slice(0, 14) : 'Setup'}`;
    setPresetName(defaultLabel);
    setSaveOpen(true);
  };

  const confirmSavePreset = (asNew = false) => {
    if (!pIdol) return;
    const trimmed = presetName.trim() || `${idol ? idol.en.split(' ')[0] : 'Run'} Setup`;
    const id = !asNew && activePresetId ? activePresetId : `run-${Date.now()}`;
    const setup: SavedRunSetup = {
      id,
      name: trimmed,
      pIdolId: pIdol.id,
      supportSlots: [...supportSlots],
      supportLbs: [...supportLbs],
      memoryTraits: [...memoryTraits],
      updatedAt: Date.now(),
    };
    saveRunSetup(setup);
    setActivePresetId(id);
    setSaveOpen(false);
  };

  const loadPreset = (setup: SavedRunSetup) => {
    setPIdolId(setup.pIdolId);
    setSupportSlots(Array.from({ length: 6 }, (_, i) => setup.supportSlots[i] ?? null));
    setSupportLbs(Array.from({ length: 6 }, (_, i) => setup.supportLbs?.[i] ?? null));
    setMemoryTraits(setup.memoryTraits || ['sp', 'core']);
    setActivePresetId(setup.id);
    setSaveOpen(false);
  };

  // Real-time Suitability, Plan, Stat, SP, Rest & Optional LB Passive Analysis
  const analysis = useMemo(() => {
    if (!pIdol || !buildRec) return null;
    const counts: Record<AttrType, number> = { Vocal: 0, Dance: 0, Visual: 0, Assist: 0 };
    const offPlan: SupportCard[] = [];
    const lbWarnings: string[] = [];
    let spCount = 0;
    let healCount = 0;
    let restCount = 0;
    let totalEvents = 0;

    for (const { card: s, lb } of equippedPairs) {
      counts[s.type] = (counts[s.type] || 0) + 1;
      if (s.plan !== 'Free' && s.plan !== pIdol.plan) offPlan.push(s);
      if (s.metaTags.includes('SP Rate')) spCount += 1;
      if (s.metaTags.includes('Stamina Heal') || s.type === 'Assist') healCount += 1;
      if (s.metaTags.includes('Rest Meta')) restCount += 1;
      totalEvents += (s.events || []).filter((e) => e.effectEn).length;

      // Optional LB passive lock check (only when user specified an LB < 4)
      if (lb !== null && lb < 4) {
        const lockedPassives = (s.passives || []).filter((ps) => ps.reqLb > lb);
        if (lockedPassives.length > 0) {
          const nextReq = Math.min(...lockedPassives.map((ps) => ps.reqLb));
          const capLv = s.lbLevels?.[lb] ?? 40 + lb * 5;
          lbWarnings.push(
            `${pickLangText(settings.lang, s.nameEn, s.nameJp)} (LB${lb} · Lv.${capLv}): ${lockedPassives.length} passive(s) locked until LB${nextReq}.`,
          );
        }
      }
    }

    const checks: Array<{ ok: boolean; warn?: boolean; text: string }> = [];

    if (equippedSupports.length < 6) {
      checks.push({
        ok: false,
        warn: true,
        text: `${equippedSupports.length}/6 Support slots filled — tap empty slots or tap Auto-Fill.`,
      });
    }

    if (offPlan.length > 0) {
      checks.push({
        ok: false,
        text: `Off-Plan card(s): ${offPlan.map((c) => pickLangText(settings.lang, c.nameEn, c.nameJp)).join(', ')} (${pIdol.plan} idol cannot use off-plan skills).`,
      });
    } else if (equippedSupports.length > 0) {
      checks.push({ ok: true, text: `All ${equippedSupports.length} Supports match ${pIdol.plan} / Free plan.` });
    }

    const mainCnt = counts[buildRec.mainStat];
    const secCnt = counts[buildRec.secondStat];
    const skipCnt = counts[buildRec.skipStat];
    if (mainCnt >= 2 && skipCnt <= 1) {
      checks.push({
        ok: true,
        text: `Strong stat match for ${buildRec.mainStat} (${mainCnt}) + ${buildRec.secondStat} (${secCnt}).`,
      });
    } else if (equippedSupports.length >= 3) {
      checks.push({
        ok: false,
        warn: true,
        text: `Low ${buildRec.mainStat} focus (${mainCnt}) or extra ${buildRec.skipStat} cards (${skipCnt}). Aim for ${buildRec.deckSlotSplit}.`,
      });
    }

    if (spCount >= 2) {
      checks.push({ ok: true, text: `${spCount} SP Rate supports — strong SP Lesson consistency.` });
    } else if (equippedSupports.length >= 3) {
      checks.push({
        ok: false,
        warn: true,
        text: `Only ${spCount} SP Rate support — bringing 2–3 SP Rate cards boosts final stats.`,
      });
    }

    if (restCount >= 2) {
      checks.push({
        ok: true,
        text: `Rest Meta core (${restCount} Rest cards) — press Rest on non-lesson turns below 100% Stamina.`,
      });
    } else if (healCount >= 1 || memoryTraits.includes('heal')) {
      checks.push({ ok: true, text: 'Stamina recovery covered by Assist/Heal supports or Memories.' });
    } else if (equippedSupports.length >= 3) {
      checks.push({
        ok: false,
        warn: true,
        text: 'No Stamina Heal / Assist support — use Date (highest P-Pt choice) or slot Asari.',
      });
    }

    for (const lw of lbWarnings.slice(0, 3)) {
      checks.push({ ok: false, warn: true, text: lw });
    }

    const okCount = checks.filter((c) => c.ok).length;
    const verdict =
      offPlan.length > 0
        ? 'Plan Mismatch'
        : equippedSupports.length < 6
        ? 'Incomplete'
        : okCount >= 3
        ? 'Ready to Run'
        : 'Can Optimize';

    return {
      counts,
      checks,
      totalEvents,
      verdict,
      isGood: offPlan.length === 0 && okCount >= 3 && equippedSupports.length === 6,
    };
  }, [pIdol, buildRec, equippedPairs, equippedSupports.length, memoryTraits, settings.lang]);

  // Live Run Event & Choice Cheat Sheet — auto-filtered to THIS exact run's 6 Supports + Produce choices!
  const runEvents = useMemo(() => {
    const scEvents = equippedPairs.flatMap(({ card: s, lb }) => {
      const capLv = lb !== null ? s.lbLevels?.[lb] ?? 40 + lb * 5 : 60;
      return (s.events || [])
        .filter((ev) => ev.effectEn)
        .map((ev) => ({
          id: `${s.id}-ev-${ev.number}`,
          kind: 'support' as const,
          sourceName: pickLangText(settings.lang, s.nameEn, s.nameJp),
          attr: s.type,
          title: ev.titleEn,
          lockedByLb: lb !== null && ev.unlockLv > capLv,
          choices: [{ label: `Event ${ev.number} · Lv.${ev.unlockLv}`, out: ev.effectEn }],
        }));
    });
    const produceEvents = EVENT_CHOICES.map((ev) => ({
      id: ev.id,
      kind: 'produce' as const,
      sourceName: ev.sourceName,
      attr: null as AttrType | null,
      title: ev.titleEn,
      lockedByLb: false,
      choices: ev.choices.map((c, i) => ({ label: `Choice ${i + 1}: ${c.en}`, out: c.out })),
    }));
    const combined = eventScope === 'produce' ? produceEvents : [...scEvents, ...produceEvents];
    const q = eventQuery.trim().toLowerCase();
    if (!q) return combined;
    return combined.filter(
      (ev) =>
        ev.title.toLowerCase().includes(q) ||
        ev.sourceName.toLowerCase().includes(q) ||
        ev.choices.some((c) => c.label.toLowerCase().includes(q) || c.out.toLowerCase().includes(q)),
    );
  }, [equippedPairs, eventScope, eventQuery, settings.lang]);

  if (!pIdol || !buildRec) return null;
  const preferredPath = settings.defaultArt === 'awakened' && pIdol.hdAwakenedPath ? pIdol.hdAwakenedPath : pIdol.hdBasePath;
  const portraitUri = resolvePackImage(settings.hdPackBaseUrl, preferredPath, pIdol.portraitUrl);
  const pTier = getPIdolTier(pIdol.id);
  const teItems = idol ? [idol.trueEnd.affection, idol.trueEnd.stat, idol.trueEnd.mission] : [];

  return (
    <View style={{ gap: 11 }}>
      {/* Optional Contest Stage Prep Banner */}
      {contestTarget ? (
        <View style={[styles.contestBanner, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.brandInk }}>
              Farming Memory for {contestTarget.label}
            </Text>
            <Text style={{ fontSize: 11, color: theme.textSecondary }}>
              Target Plan: {contestTarget.plan} · Vo {contestTarget.criteria[0]}% / Da {contestTarget.criteria[1]}% / Vi {contestTarget.criteria[2]}%
            </Text>
          </View>
          {onDismissContestTarget ? (
            <Pressable onPress={onDismissContestTarget} style={{ padding: 4 }}>
              <X size={15} color={theme.brandInk} />
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Clean 2-Phase Switcher (no cryptic counts!) */}
      <SegmentedControl
        value={phase}
        onChange={setPhase}
        options={[
          { value: 'setup', label: 'Setup' },
          { value: 'live', label: 'Live Run' },
        ]}
      />

      {/* ==================== PHASE 1: RUN SETUP & PRESETS ==================== */}
      {phase === 'setup' ? (
        <>
          {/* Saved Run Setups Bar */}
          <View style={[styles.presetBar, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Bookmark size={13} color={theme.brand} />
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>
                  Saved Setups ({savedRunSetups.length})
                </Text>
              </View>
              <Pressable
                onPress={openSaveDialog}
                style={[styles.smallAction, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>
                  {activePresetId ? 'Save / Update' : 'Save Setup'}
                </Text>
              </Pressable>
            </View>

            {saveOpen ? (
              <View style={{ gap: 7, marginTop: 4 }}>
                <TextInput
                  value={presetName}
                  onChangeText={setPresetName}
                  placeholder="Preset name (e.g. Tsubame Legend)..."
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.searchInput,
                    { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
                  ]}
                />
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    onPress={() => confirmSavePreset(false)}
                    style={[styles.saveBtn, { flex: 1, backgroundColor: theme.brand }]}
                  >
                    <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '800' }}>
                      {activePresetId ? 'Update Saved' : 'Save Preset'}
                    </Text>
                  </Pressable>
                  {activePresetId ? (
                    <Pressable
                      onPress={() => confirmSavePreset(true)}
                      style={[styles.saveBtn, { flex: 1, backgroundColor: theme.surfaceElevated, borderWidth: 1, borderColor: theme.borderControl }]}
                    >
                      <Text style={{ color: theme.textPrimary, fontSize: 12, fontWeight: '700' }}>Save as New</Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() => setSaveOpen(false)}
                    style={[styles.saveBtn, { paddingHorizontal: 12, backgroundColor: theme.surfaceElevated }]}
                  >
                    <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: '700' }}>Cancel</Text>
                  </Pressable>
                </View>
              </View>
            ) : savedRunSetups.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingTop: 2 }}>
                {savedRunSetups.map((st) => {
                  const active = st.id === activePresetId;
                  const sp = pIdolById.get(st.pIdolId);
                  return (
                    <View
                      key={st.id}
                      style={[
                        styles.presetChip,
                        {
                          backgroundColor: active ? theme.brandTint : theme.surfaceElevated,
                          borderColor: active ? theme.brand : theme.borderHairline,
                        },
                      ]}
                    >
                      <Pressable
                        onPress={() => loadPreset(st)}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                      >
                        {sp && IDOL_ICONS[sp.idolId] ? (
                          <Image source={IDOL_ICONS[sp.idolId]} style={styles.presetFace} contentFit="cover" />
                        ) : null}
                        <Text
                          style={{ fontSize: 11.5, fontWeight: '700', color: active ? theme.brandInk : theme.textPrimary }}
                          numberOfLines={1}
                        >
                          {st.name}
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          if (activePresetId === st.id) setActivePresetId(null);
                          deleteRunSetup(st.id);
                        }}
                        style={{ paddingLeft: 4 }}
                      >
                        <Trash2 size={12} color={theme.textMuted} />
                      </Pressable>
                    </View>
                  );
                })}
              </ScrollView>
            ) : (
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                Save your deck to reload and tweak quickly on future runs.
              </Text>
            )}
          </View>

          {/* Pick P-Idol Card with REAL Variation Portrait */}
          <Pressable
            onPress={() => setIdolPickerOpen(true)}
            style={[
              styles.card,
              { backgroundColor: theme.surfaceCard, borderColor: theme.brand, flexDirection: 'row', alignItems: 'center', gap: 11 },
            ]}
          >
            <Image
              source={{ uri: portraitUri }}
              placeholder={IDOL_ICONS[pIdol.idolId]}
              style={[styles.heroPortrait, { borderColor: idol?.color || theme.brand }]}
              contentFit="cover"
              contentPosition="top"
              cachePolicy="memory-disk"
            />
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                <RarityBadge rarity={pIdol.rarity} />
                <PlanBadge plan={pIdol.plan} iconOnly />
                <EffectBadge effect={pIdol.recommendedEffect} compact />
                {pTier ? <TierBadge tier={pTier} /> : null}
              </View>
              <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                {pickLangText(settings.lang, pIdol.titleEn, pIdol.titleJp)}
              </Text>
              <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                {idol ? pickLangText(settings.lang, idol.en, idol.nameJp) : ''} · Target {buildRec.mainStat} / {buildRec.secondStat}
              </Text>
            </View>
            <View style={[styles.swapPill, { backgroundColor: theme.brandTint }]}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>Change</Text>
              <ChevronDown size={13} color={theme.brandInk} />
            </View>
          </Pressable>

          {/* 6-Slot Support Card Deck Builder with Optional 4-Petal LB Diamonds */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 14, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                Support Deck ({equippedSupports.length}/6)
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <Pressable
                  onPress={() => autoFillBestDeck()}
                  style={[styles.smallAction, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
                >
                  <Sparkles size={11} color={theme.brandInk} />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>Auto-Fill</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setSupportSlots([null, null, null, null, null, null]);
                    setSupportLbs([null, null, null, null, null, null]);
                  }}
                  style={[styles.smallAction, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>Clear</Text>
                </Pressable>
              </View>
            </View>
            <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: -3 }}>
              Tap the 4-diamond LB pill on any card to adjust your Limit Break & Level cap (defaults to Max).
            </Text>

            <View style={styles.deckGrid}>
              {supportSlots.map((sid, idx) => {
                const sc = sid ? supportById.get(sid) : undefined;
                const lb = supportLbs[idx];
                const offPlan = sc && sc.plan !== 'Free' && sc.plan !== pIdol.plan;
                const sTier = sc ? getSupportTier(sc.id) : null;
                const lbLv = sc && lb !== null ? sc.lbLevels?.[lb] ?? 40 + lb * 5 : null;
                const hasLockedPassives = sc && lb !== null && lb < 4 && (sc.passives || []).some((ps) => ps.reqLb > lb);
                return (
                  <Pressable
                    key={idx}
                    onPress={() => setSupportPickerSlot(idx)}
                    style={[
                      styles.deckSlot,
                      {
                        backgroundColor: theme.surfaceElevated,
                        borderColor: offPlan ? theme.neg : sc ? theme.borderHairline : theme.borderControl,
                      },
                    ]}
                  >
                    {sc ? (
                      <>
                        <View style={styles.slotArtWrap}>
                          <Image
                            source={{ uri: resolvePackImage(settings.hdPackBaseUrl, sc.hdPath, sc.artworkUrl) }}
                            style={StyleSheet.absoluteFill}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                          />
                          <Pressable
                            onPress={() => {
                              setSupportSlots((prev) => prev.map((v, i) => (i === idx ? null : v)));
                              setSupportLbs((prev) => prev.map((v, i) => (i === idx ? null : v)));
                            }}
                            style={styles.slotClearBtn}
                          >
                            <X size={11} color="#FFFFFF" />
                          </Pressable>
                          {idx === 5 ? (
                            <View style={styles.borrowTag}>
                              <Text style={{ fontSize: 8.5, fontWeight: '800', color: '#FFF' }}>RENTAL</Text>
                            </View>
                          ) : null}
                          {/* Optional 1-tap 4-Petal LB Diamonds + Cap Level */}
                          <Pressable
                            onPress={() => cycleSlotLb(idx)}
                            style={[
                              styles.lbPillOverlay,
                              { backgroundColor: hasLockedPassives ? 'rgba(217,119,6,0.92)' : 'rgba(15,14,13,0.78)' },
                            ]}
                          >
                            <SupportLbDiamonds
                              lb={lb === null ? 4 : lb}
                              maxLevel={lb === null ? sc.lbLevels?.[4] ?? 60 : lbLv ?? 60}
                              compact
                            />
                          </Pressable>
                        </View>
                        <View style={{ padding: 6, gap: 2 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
                            <AttrBadge type={sc.type} />
                            {sTier ? <TierBadge tier={sTier} /> : null}
                          </View>
                          <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                            {pickLangText(settings.lang, sc.nameEn, sc.nameJp)}
                          </Text>
                          {offPlan ? (
                            <Text style={{ fontSize: 9.5, fontWeight: '800', color: theme.neg }}>Off-Plan ({sc.plan})</Text>
                          ) : null}
                        </View>
                      </>
                    ) : (
                      <View style={styles.emptySlot}>
                        <Plus size={18} color={theme.textMuted} />
                        <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textMuted }}>
                          {idx === 5 ? 'Borrow / Rental' : `Slot ${idx + 1}`}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Flexible Memory Focus Checkboxes */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>Memory Focus</Text>
              <Pressable onPress={() => nav.switchTab('calc', 'memory')}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>Memory Odds →</Text>
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
              {MEMORY_TRAITS.map((mt) => {
                const on = memoryTraits.includes(mt.id);
                return (
                  <Pressable
                    key={mt.id}
                    onPress={() =>
                      setMemoryTraits((prev) =>
                        prev.includes(mt.id) ? prev.filter((x) => x !== mt.id) : [...prev, mt.id],
                      )
                    }
                    style={[
                      styles.traitPill,
                      {
                        backgroundColor: on ? theme.brandTint : theme.surfaceElevated,
                        borderColor: on ? theme.brand : theme.borderHairline,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: on ? theme.brandInk : theme.textSecondary }}>
                      {on ? '✓ ' : '+ '}
                      {mt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Real-Time Suitability & Synergy Feedback */}
          {analysis ? (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: theme.surfaceCard,
                  borderColor: analysis.isGood ? theme.pos : theme.borderHairline,
                  gap: 8,
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Deck Check</Text>
                <View
                  style={[
                    styles.verdictPill,
                    { backgroundColor: analysis.isGood ? theme.posTint : theme.warnTint },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: analysis.isGood ? theme.pos : theme.warn,
                    }}
                  >
                    {analysis.verdict}
                  </Text>
                </View>
              </View>

              {analysis.checks.map((ck, i) => (
                <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 7 }}>
                  {ck.ok ? (
                    <CheckCircle2 size={15} color={theme.pos} style={{ marginTop: 1 }} />
                  ) : (
                    <AlertTriangle size={15} color={ck.warn ? theme.warn : theme.neg} style={{ marginTop: 1 }} />
                  )}
                  <Text style={{ flex: 1, fontSize: 12, color: theme.textPrimary, lineHeight: 17 }}>{ck.text}</Text>
                </View>
              ))}

              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                Split: Vo {analysis.counts.Vocal} · Da {analysis.counts.Dance} · Vi {analysis.counts.Visual} · Assist {analysis.counts.Assist} · {analysis.totalEvents} Support Events
              </Text>

              <Pressable
                onPress={() => setPhase('live')}
                style={[styles.startRunBtn, { backgroundColor: theme.brand }]}
              >
                <Play size={15} color="#FFFFFF" fill="#FFFFFF" />
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#FFFFFF' }}>
                  Start Live Run Assistant
                </Text>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : (
        /* ==================== PHASE 2: LIVE IN-RUN EVENT CHOICES & TARGETS ==================== */
        <>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surfaceCard, borderColor: theme.brand, flexDirection: 'row', alignItems: 'center', gap: 10 },
            ]}
          >
            <Image
              source={{ uri: portraitUri }}
              placeholder={IDOL_ICONS[pIdol.idolId]}
              style={[styles.liveMiniPortrait, { borderColor: idol?.color || theme.brand }]}
              contentFit="cover"
              contentPosition="top"
              cachePolicy="memory-disk"
            />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                {pickLangText(settings.lang, pIdol.titleEn, pIdol.titleJp)}
              </Text>
              <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                Focus {buildRec.mainStat} → {buildRec.secondStat} · {equippedSupports.length} Supports
              </Text>
            </View>
            <Pressable
              onPress={() => setPhase('setup')}
              style={[styles.smallAction, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>Edit Deck</Text>
            </Pressable>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 9 }]}>
            <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }}>
              Event & Support Choices
            </Text>
            <TextInput
              value={eventQuery}
              onChangeText={setEventQuery}
              placeholder="Search event title, choice, or support card..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
              ]}
            />
            <SegmentedControl
              value={eventScope}
              onChange={setEventScope}
              options={[
                { value: 'run', label: `Deck + Produce (${runEvents.length})` },
                { value: 'produce', label: 'Produce Only' },
              ]}
            />
            {runEvents.slice(0, 30).map((ev) => (
              <View
                key={ev.id}
                style={[
                  styles.eventBox,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: ev.lockedByLb ? theme.warn : theme.borderHairline,
                    opacity: ev.lockedByLb ? 0.72 : 1,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <Text style={{ flex: 1, fontSize: 11, fontWeight: '800', color: theme.brandInk }} numberOfLines={1}>
                    {ev.sourceName}
                  </Text>
                  {ev.lockedByLb ? (
                    <Text style={{ fontSize: 10, fontWeight: '800', color: theme.warn }}>Locked at LB</Text>
                  ) : null}
                  {ev.attr ? <AttrBadge type={ev.attr} /> : null}
                </View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }}>{ev.title}</Text>
                {ev.choices.map((ch, idx) => (
                  <View key={idx} style={{ marginTop: 2 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textSecondary }}>{ch.label}</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.pos }}>{ch.out}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>

          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                Run Targets & True End
              </Text>
              <Pressable onPress={() => nav.switchTab('calc', 'rank')}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>Rank Calc →</Text>
              </Pressable>
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>
              TRAINER MILESTONES: 200–300 (P-Pts) → 450 (Drink) → 900–1000 (Free Upgrade)
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {buildRec.mustPickSkills.slice(0, 4).map((k) => {
                const uri = resolvePackImage(settings.hdPackBaseUrl, k.hdAsset ? `skills/${k.hdAsset}.webp` : undefined, k.iconUrl);
                return (
                  <Pressable
                    key={k.id}
                    onPress={() => nav.push({ name: 'skill', id: k.id })}
                    style={[styles.miniPick, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
                  >
                    <GakumasSkillCardArt skill={k} uri={uri} size={46} />
                    <Text style={{ flex: 1, fontSize: 11, fontWeight: '700', color: theme.textPrimary }} numberOfLines={2}>
                      {pickLangText(settings.lang, k.nameEn, k.nameJp)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted, marginTop: 2 }}>
              SAVE FOR EXAM: {buildRec.recommendedDrinks.slice(0, 3).map((d) => pickLangText(settings.lang, d.nameEn, d.nameJp)).join(' · ')}
            </Text>
            {idol && teItems.length > 0 ? (
              <View style={{ gap: 5, marginTop: 4 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary }}>
                  {idol.en.split(' ')[0]} True End Checklist
                </Text>
                {teItems.map((txt, idx) => {
                  const key = `${idol.id}:${idx}`;
                  const done = Boolean(trueEndChecks[key]);
                  return (
                    <Pressable
                      key={key}
                      onPress={() => toggleTrueEnd(key)}
                      style={[
                        styles.checkRow,
                        {
                          backgroundColor: done ? theme.brandTint : theme.surfaceElevated,
                          borderColor: done ? theme.brand : theme.borderHairline,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: done ? theme.brandInk : theme.textPrimary }}>
                        {done ? '✓ ' : '○ '}
                        {txt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        </>
      )}

      {/* Top-Aligned Real-Portrait P-Idol Picker */}
      <PIdolPickerModal
        visible={idolPickerOpen}
        title="Pick P-Idol"
        selectedId={pIdol.id}
        onSelect={(nextP) => {
          setPIdolId(nextP.id);
          setActivePresetId(null);
          autoFillBestDeck(nextP.id);
        }}
        onClose={() => setIdolPickerOpen(false)}
      />

      {/* Top-Aligned Support Card Picker */}
      <SupportPickerModal
        visible={supportPickerSlot !== null}
        title={supportPickerSlot === 5 ? 'Pick Rental Support' : `Pick Support Slot ${(supportPickerSlot ?? 0) + 1}`}
        selectedIds={supportSlots.filter((x): x is string => Boolean(x))}
        recommendedPlan={pIdol.plan}
        onSelect={(sc) => {
          if (supportPickerSlot === null) return;
          setSupportSlots((prev) => prev.map((v, i) => (i === supportPickerSlot ? sc.id : v)));
        }}
        onClose={() => setSupportPickerSlot(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contestBanner: {
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  presetBar: { borderRadius: 14, borderWidth: 1, padding: 11, gap: 7 },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingLeft: 6,
    paddingRight: 9,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetFace: { width: 18, height: 18, borderRadius: 9 },
  saveBtn: { height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 8 },
  heroPortrait: { width: 56, height: 76, borderRadius: 10, borderWidth: 1.5, backgroundColor: '#EAE6DF' },
  liveMiniPortrait: { width: 42, height: 56, borderRadius: 9, borderWidth: 1.5, backgroundColor: '#EAE6DF' },
  swapPill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999 },
  smallAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  deckGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  deckSlot: { width: '48.4%', borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  slotArtWrap: { width: '100%', height: 66, position: 'relative', backgroundColor: '#222' },
  slotClearBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(15,14,13,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  borrowTag: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: '#E84D4D',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  lbPillOverlay: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  emptySlot: { height: 110, alignItems: 'center', justifyContent: 'center', gap: 4 },
  traitPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  verdictPill: { paddingHorizontal: 9, paddingVertical: 3.5, borderRadius: 999 },
  startRunBtn: {
    marginTop: 4,
    height: 44,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  searchInput: { height: 39, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  eventBox: { borderRadius: 12, borderWidth: 1, padding: 10, gap: 4 },
  miniPick: {
    width: '48.2%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  checkRow: { borderRadius: 10, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8 },
});
