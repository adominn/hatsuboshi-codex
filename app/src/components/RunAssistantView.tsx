import { Image } from 'expo-image';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { GakumasRichText } from './GakumasRichText';
import { ChipRail, FilterChip, SegmentedControl } from './SegmentedControl';
import { useApp } from '../context/AppContext';
import { IDOL_ICONS, pickLangText, PLAN_LOGOS, resolvePackImage } from '../data/assets';
import { getPIdolTier, getSupportTier, idolById, P_IDOLS, pIdolById, SUPPORT_CARDS, supportById, TIERS } from '../data/catalog';
import { EVENT_CHOICES } from '../data/curated';
import { buildRecommendationForPIdol } from '../data/guideData';
import { matchesSearch } from '../lib/search';
import { AttrType, PlanType, SavedRunSetup, SupportCard } from '../types/gakumas';
import { NavigationActions } from '../types/navigation';

const MEMORY_TRAITS = [
  { id: 'sp', label: 'Main Stat SP %' },
  { id: 'heal', label: 'SP Stamina Heal' },
  { id: 'core', label: 'Upgraded Core Card (+)' },
  { id: 'rental', label: 'Daily Rental' },
];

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
  const { settings, theme, trueEndChecks, toggleTrueEnd, savedRunSetups, saveRunSetup, deleteRunSetup, collection } = useApp();
  const ownedSupportCount = Object.keys(collection.supports).length;
  const insets = useSafeAreaInsets();

  const [phase, setPhase] = useState<'setup' | 'live'>('setup');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [savedModalOpen, setSavedModalOpen] = useState(false);
  const [savedQuery, setSavedQuery] = useState('');
  const [savedPlan, setSavedPlan] = useState<'All' | PlanType>('All');
  const [presetName, setPresetName] = useState('');
  const [lbEditSlot, setLbEditSlot] = useState<number | null>(null);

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

  /** Builds 5 Own Supports from My Collection (factoring in your real LB0–4!) + 1 best LB4 Friend Rental */
  const autoFillFromCollection = (targetId = pIdolId) => {
    const targetP = pIdolById.get(targetId);
    if (!targetP) return;
    if (Object.keys(collection.supports).length === 0) {
      nav.switchTab('dex', 'box');
      return;
    }
    const rec = buildRecommendationForPIdol(targetP);
    const tierWeight: Record<string, number> = { SS: 420, S: 300, A: 190, B: 90, C: 30 };
    const ownedPool = SUPPORT_CARDS.filter(
      (s) => Boolean(collection.supports[s.id]) && (s.plan === 'Free' || s.plan === targetP.plan),
    ).map((s) => {
      const entry = collection.supports[s.id]!;
      const tr = getSupportTier(s.id);
      const score =
        (tr ? tierWeight[tr] || 0 : 0) +
        entry.lb * 55 +
        (s.plan === targetP.plan ? 180 : 0) +
        (s.metaTags.includes('SP Rate') ? 120 : 0) +
        (s.rarity === 'SSR' ? 140 : s.rarity === 'SR' ? 45 : 0);
      return { card: s, lb: entry.lb, score };
    });

    const used = new Set<string>();
    const pickOwned = (stat: AttrType | 'Any', count: number) => {
      const matches = ownedPool
        .filter((x) => !used.has(x.card.id) && (stat === 'Any' || x.card.type === stat))
        .sort((a, b) => b.score - a.score)
        .slice(0, count);
      matches.forEach((m) => used.add(m.card.id));
      return matches;
    };

    // 5 Own slots: Main Stat -> Secondary Stat -> Assist -> Remaining highest-scoring owned
    const ownFive = [
      ...pickOwned(rec.mainStat, 3),
      ...pickOwned(rec.secondStat, 1),
      ...pickOwned('Assist', 1),
    ];
    if (ownFive.length < 5) {
      ownFive.push(...pickOwned('Any', 5 - ownFive.length));
    }
    const trimmedOwn = ownFive.slice(0, 5);

    // 6th slot = Friend Rental (LB4): pick top recommended meta Main-Stat / core SSR not already in the 5 own slots
    const rentalCard =
      rec.recommendedSupports.map((r) => r.card).find((c) => !used.has(c.id)) ||
      SUPPORT_CARDS.find((c) => !used.has(c.id) && c.type === rec.mainStat && (c.plan === targetP.plan || c.plan === 'Free')) ||
      null;

    const nextSlots: Array<string | null> = [
      trimmedOwn[0]?.card.id ?? null,
      trimmedOwn[1]?.card.id ?? null,
      trimmedOwn[2]?.card.id ?? null,
      trimmedOwn[3]?.card.id ?? null,
      trimmedOwn[4]?.card.id ?? null,
      rentalCard?.id ?? null,
    ];
    const nextLbs: Array<number | null> = [
      trimmedOwn[0]?.lb ?? null,
      trimmedOwn[1]?.lb ?? null,
      trimmedOwn[2]?.lb ?? null,
      trimmedOwn[3]?.lb ?? null,
      trimmedOwn[4]?.lb ?? null,
      rentalCard ? 4 : null,
    ];
    setSupportSlots(nextSlots);
    setSupportLbs(nextLbs);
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
          sourceEn: s.nameEn,
          sourceJp: s.nameJp,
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
      sourceEn: ev.sourceName,
      sourceJp: '',
      attr: null as AttrType | null,
      title: ev.titleEn,
      lockedByLb: false,
      choices: ev.choices.map((c, i) => ({ label: `Choice ${i + 1}: ${c.en}`, out: c.out })),
    }));
    const combined = eventScope === 'produce' ? produceEvents : [...scEvents, ...produceEvents];
    const q = eventQuery.trim();
    if (!q) return combined;
    return combined.filter((ev) =>
      matchesSearch(q, [ev.title, ev.sourceName, ev.sourceEn, ev.sourceJp, ...ev.choices.flatMap((c) => [c.label, c.out])]),
    );
  }, [equippedPairs, eventScope, eventQuery, settings.lang]);

  const activePreset = useMemo(
    () => (activePresetId ? savedRunSetups.find((x) => x.id === activePresetId) ?? null : null),
    [activePresetId, savedRunSetups],
  );

  const filteredSavedSetups = useMemo(() => {
    const q = savedQuery.trim();
    return savedRunSetups.filter((st) => {
      const sp = pIdolById.get(st.pIdolId);
      if (savedPlan !== 'All' && sp && sp.plan !== savedPlan) return false;
      if (!q) return true;
      const idl = sp ? idolById.get(sp.idolId) : undefined;
      return matchesSearch(q, [st.name, sp?.titleEn, sp?.titleJp, idl?.en, idl?.nameJp, sp?.plan]);
    });
  }, [savedRunSetups, savedQuery, savedPlan]);

  const lbEditCard = lbEditSlot !== null && supportSlots[lbEditSlot] ? supportById.get(supportSlots[lbEditSlot]!) : null;
  const lbEditVal = lbEditSlot !== null ? supportLbs[lbEditSlot] : null;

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
          {/* Scalable Saved Run Setups Bar (handles 50+ setups via searchable modal!) */}
          <View style={[styles.presetBar, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Bookmark size={14} color={theme.brand} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                    {activePreset ? activePreset.name : `Saved Setups (${savedRunSetups.length})`}
                  </Text>
                  <Text style={{ fontSize: 10.5, color: theme.textMuted }} numberOfLines={1}>
                    {activePreset
                      ? 'Active preset loaded · tap Browse to switch'
                      : savedRunSetups.length > 0
                      ? 'Tap Browse to search & load saved decks'
                      : 'Save your deck to reload and tweak quickly'}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                {savedRunSetups.length > 0 ? (
                  <Pressable
                    onPress={() => setSavedModalOpen(true)}
                    style={[styles.smallAction, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: theme.textPrimary }}>
                      Browse ({savedRunSetups.length})
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={openSaveDialog}
                  style={[styles.smallAction, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>
                    {activePresetId ? 'Save' : 'Save Setup'}
                  </Text>
                </Pressable>
              </View>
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
            ) : null}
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                <Pressable
                  onPress={() => autoFillFromCollection()}
                  style={[
                    styles.smallAction,
                    {
                      backgroundColor: ownedSupportCount > 0 ? theme.brand : theme.surfaceElevated,
                      borderColor: ownedSupportCount > 0 ? theme.brand : theme.borderControl,
                    },
                  ]}
                >
                  <BookmarkCheck size={11} color={ownedSupportCount > 0 ? '#FFFFFF' : theme.brandInk} />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: ownedSupportCount > 0 ? '#FFFFFF' : theme.textPrimary }}>
                    My Box{ownedSupportCount > 0 ? '' : ' +'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => autoFillBestDeck()}
                  style={[styles.smallAction, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
                >
                  <Sparkles size={11} color={theme.brandInk} />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>Meta</Text>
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
                          {/* Optional 1-tap 4-Petal LB Diamonds + Cap Level -> opens dedicated LB & Passive Picker */}
                          <Pressable
                            onPress={() => setLbEditSlot(idx)}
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

      {/* Top-Aligned Support Card Picker with Direct Optional LB / Level Selector */}
      <SupportPickerModal
        visible={supportPickerSlot !== null}
        title={supportPickerSlot === 5 ? 'Pick Rental Support' : `Pick Support Slot ${(supportPickerSlot ?? 0) + 1}`}
        selectedIds={supportSlots.filter((x): x is string => Boolean(x))}
        recommendedPlan={pIdol.plan}
        showLbSelector
        initialLb={supportPickerSlot !== null ? supportLbs[supportPickerSlot] : null}
        onSelect={(sc) => {
          if (supportPickerSlot === null) return;
          setSupportSlots((prev) => prev.map((v, i) => (i === supportPickerSlot ? sc.id : v)));
        }}
        onSelectWithLb={(sc, chosenLb) => {
          if (supportPickerSlot === null) return;
          setSupportSlots((prev) => prev.map((v, i) => (i === supportPickerSlot ? sc.id : v)));
          setSupportLbs((prev) => prev.map((v, i) => (i === supportPickerSlot ? chosenLb : v)));
        }}
        onClose={() => setSupportPickerSlot(null)}
      />

      {/* Top-Aligned Searchable Saved Setups Modal (scales cleanly to 50+ setups!) */}
      <Modal visible={savedModalOpen} transparent animationType="fade" onRequestClose={() => setSavedModalOpen(false)}>
        <Pressable
          style={[styles.topBackdrop, { paddingTop: Math.max(16, insets.top + 8) }]}
          onPress={() => setSavedModalOpen(false)}
        >
          <Pressable
            style={[styles.topSheet, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
            onPress={() => {}}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
                Saved Run Setups ({filteredSavedSetups.length})
              </Text>
              <Pressable onPress={() => setSavedModalOpen(false)} style={{ padding: 4 }}>
                <X size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              value={savedQuery}
              onChangeText={setSavedQuery}
              placeholder="Search preset, idol, or plan..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
              ]}
            />
            <ChipRail>
              <FilterChip label="All" active={savedPlan === 'All'} onPress={() => setSavedPlan('All')} />
              {(['Sense', 'Logic', 'Anomaly'] as PlanType[]).map((pl) => (
                <FilterChip
                  key={pl}
                  label={pl}
                  active={savedPlan === pl}
                  onPress={() => setSavedPlan(savedPlan === pl ? 'All' : pl)}
                  left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
                />
              ))}
            </ChipRail>
            <FlatList
              key="saved-run-setups-list"
              data={filteredSavedSetups}
              keyExtractor={(st) => st.id}
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0, maxHeight: 420 }}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
              renderItem={({ item: st }) => {
                const sp = pIdolById.get(st.pIdolId);
                const sIdol = sp ? idolById.get(sp.idolId) : undefined;
                const spUri = sp ? resolvePackImage(settings.hdPackBaseUrl, sp.hdBasePath, sp.portraitUrl) : '';
                const active = st.id === activePresetId;
                return (
                  <Pressable
                    onPress={() => {
                      loadPreset(st);
                      setSavedModalOpen(false);
                    }}
                    style={[
                      styles.savedCard,
                      {
                        backgroundColor: active ? theme.brandTint : theme.surfaceElevated,
                        borderColor: active ? theme.brand : theme.borderHairline,
                      },
                    ]}
                  >
                    {sp ? (
                      <Image
                        source={{ uri: spUri }}
                        placeholder={IDOL_ICONS[sp.idolId]}
                        style={[styles.savedPortrait, { borderColor: sIdol?.color || theme.borderHairline }]}
                        contentFit="cover"
                        contentPosition="top"
                        cachePolicy="memory-disk"
                      />
                    ) : null}
                    <View style={{ flex: 1, gap: 4 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                          {st.name}
                        </Text>
                        {sp ? <PlanBadge plan={sp.plan} iconOnly /> : null}
                      </View>
                      <View style={{ flexDirection: 'row', gap: 4 }}>
                        {st.supportSlots.slice(0, 6).map((sid, sIdx) => {
                          const sc = sid ? supportById.get(sid) : undefined;
                          if (!sc) {
                            return (
                              <View
                                key={sIdx}
                                style={[styles.miniSupThumb, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
                              />
                            );
                          }
                          return (
                            <Image
                              key={sIdx}
                              source={{ uri: resolvePackImage(settings.hdPackBaseUrl, sc.hdPath, sc.artworkUrl) }}
                              style={[styles.miniSupThumb, { borderColor: theme.borderHairline }]}
                              contentFit="cover"
                              cachePolicy="memory-disk"
                            />
                          );
                        })}
                      </View>
                    </View>
                    <Pressable
                      onPress={() => {
                        if (activePresetId === st.id) setActivePresetId(null);
                        deleteRunSetup(st.id);
                      }}
                      style={{ padding: 6 }}
                    >
                      <Trash2 size={15} color={theme.textMuted} />
                    </Pressable>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text style={{ padding: 20, textAlign: 'center', color: theme.textMuted, fontSize: 12.5 }}>
                  No matching saved setups.
                </Text>
              }
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Dedicated Support Card Limit Break & Passive Preview Modal */}
      <Modal visible={lbEditSlot !== null && Boolean(lbEditCard)} transparent animationType="fade" onRequestClose={() => setLbEditSlot(null)}>
        <Pressable
          style={[styles.topBackdrop, { paddingTop: Math.max(24, insets.top + 16) }]}
          onPress={() => setLbEditSlot(null)}
        >
          {lbEditCard && lbEditSlot !== null ? (
            <Pressable
              style={[styles.topSheet, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              onPress={() => {}}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                    {pickLangText(settings.lang, lbEditCard.nameEn, lbEditCard.nameJp)}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                    Choose your current Uncap (LB) & Level Cap
                  </Text>
                </View>
                <Pressable onPress={() => setLbEditSlot(null)} style={{ padding: 4 }}>
                  <X size={18} color={theme.textSecondary} />
                </Pressable>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <SupportLbDiamonds
                  lb={lbEditVal === null ? 4 : lbEditVal}
                  maxLevel={lbEditCard.lbLevels?.[lbEditVal === null ? 4 : lbEditVal] ?? 60}
                />
                <Pressable
                  onPress={() => {
                    setSupportLbs((prev) => prev.map((v, i) => (i === lbEditSlot ? null : v)));
                    setLbEditSlot(null);
                  }}
                  style={[styles.smallAction, { backgroundColor: lbEditVal === null ? theme.brandTint : theme.surfaceElevated, borderColor: lbEditVal === null ? theme.brand : theme.borderControl }]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: lbEditVal === null ? theme.brandInk : theme.textSecondary }}>
                    Use Max (Default)
                  </Text>
                </Pressable>
              </View>

              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[0, 1, 2, 3, 4].map((x) => {
                  const active = (lbEditVal ?? 4) === x;
                  const lv = lbEditCard.lbLevels?.[x] ?? 40 + x * 5;
                  return (
                    <Pressable
                      key={x}
                      onPress={() => setSupportLbs((prev) => prev.map((v, i) => (i === lbEditSlot ? x : v)))}
                      style={[
                        styles.lbModalBtn,
                        {
                          backgroundColor: active ? theme.brand : theme.surfaceElevated,
                          borderColor: active ? theme.brand : theme.borderControl,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFF' : theme.textPrimary }}>LB{x}</Text>
                      <Text style={{ fontSize: 9.5, color: active ? 'rgba(255,255,255,0.88)' : theme.textMuted }}>Lv.{lv}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Live Passive Unlocks Preview */}
              <ScrollView style={{ maxHeight: 240 }} contentContainerStyle={{ gap: 6 }}>
                {(lbEditCard.passives || []).map((ps, pIdx) => {
                  const effLb = lbEditVal === null ? 4 : lbEditVal;
                  const val = ps.vals?.[effLb];
                  const unlocked = Boolean(val && val !== 'Locked');
                  return (
                    <View
                      key={pIdx}
                      style={[
                        styles.passivePreviewRow,
                        {
                          backgroundColor: unlocked ? theme.surfaceElevated : 'transparent',
                          borderColor: theme.borderHairline,
                          opacity: unlocked ? 1 : 0.6,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: unlocked ? theme.pos : theme.textMuted }}>
                        {unlocked ? '✓' : `LB${ps.reqLb}`}
                      </Text>
                      <View style={{ flex: 1 }}>
                        {unlocked ? (
                          <GakumasRichText text={val!} fontSize={12} lineHeight={16} showLineIcons={false} />
                        ) : (
                          <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                            {ps.label} (Unlocks at LB{ps.reqLb})
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </ScrollView>

              <Pressable onPress={() => setLbEditSlot(null)} style={[styles.startRunBtn, { backgroundColor: theme.brand, marginTop: 0 }]}>
                <Text style={{ color: '#FFF', fontSize: 13, fontWeight: '800' }}>Done</Text>
              </Pressable>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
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
  topBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12,10,10,0.58)',
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
  },
  topSheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 10,
    maxHeight: '86%',
  },
  savedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 13,
    borderWidth: 1,
  },
  savedPortrait: {
    width: 38,
    height: 50,
    borderRadius: 8,
    borderWidth: 1.5,
    backgroundColor: '#EAE6DF',
  },
  miniSupThumb: {
    flex: 1,
    height: 24,
    borderRadius: 5,
    borderWidth: 1,
  },
  lbModalBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passivePreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
});
