import { Image } from 'expo-image';
import { ArrowRight, ChevronDown, LayoutGrid, List, Play, Sparkles } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PIdolPickerModal, SupportPickerModal } from '../components/CardPickerModals';
import { AttrBadge, AttrIcon, EffectBadge, GakumasSkillCardArt, IdolAvatar, PIdolLevelStrip, PlanBadge, RarityBadge, SupportLbDiamonds, TierBadge } from '../components/GakumasBadges';
import { MechanicsLabView } from '../components/MechanicsLabView';
import { MissionsView } from '../components/MissionsView';
import { ContestPrepTarget, RunAssistantView } from '../components/RunAssistantView';
import { ChipRail, FilterChip, SegmentedControl, UnderlineTabs } from '../components/SegmentedControl';
import { useApp } from '../context/AppContext';
import {
  EFFECT_ICONS,
  EFFECT_META,
  IDOL_ICONS,
  normalizeEffectTag,
  pickLangText,
  PLAN_EFFECT_OPTIONS,
  PLAN_LOGOS,
  resolvePackImage,
} from '../data/assets';
import {
  getSupportTier,
  idolById,
  IDOLS,
  P_IDOLS,
  pIdolById,
  SUPPORT_CARDS,
  supportById,
  TIERS,
  TierRank,
} from '../data/catalog';
import { EVENT_CHOICES } from '../data/curated';
import { buildRecommendationForPIdol, WALKTHROUGH_STEPS } from '../data/guideData';
import { matchesSearch } from '../lib/search';
import { AttrType, EffectTag, PlanType, RarityType } from '../types/gakumas';
import { GuideSubTab, NavigationActions, ToolsSubTab } from '../types/navigation';

const PLAYABLE_IDOLS = IDOLS.filter((i) => i.id !== 14);
const TIER_ORDER: TierRank[] = ['SS', 'S', 'A', 'B', 'C', 'D'];
const TIER_META: Record<TierRank, { color: string; desc: string }> = {
  SS: { color: '#D93B72', desc: 'Top priority pulls — best-in-slot scoring & consistency' },
  S: { color: '#F36922', desc: 'Strong meta staples with clear advantages' },
  A: { color: '#2F82DE', desc: 'Solid performers & strong Contest / Sub-Memory picks' },
  B: { color: '#1F9E77', desc: 'Situational & event SSRs / top SRs — shines on matching trends' },
  C: { color: '#8A8178', desc: 'General pool SRs & niche SSRs — playable filler options' },
  D: { color: '#5E6470', desc: 'Starter R & early cards — upgrade when higher tiers drop' },
};

export function GuideScreen({
  subTab,
  onChangeSubTab,
  initialBuildPIdolId,
  initialTipsTab = 'choices',
  initialCompareA,
  contestTarget,
  onDismissContestTarget,
  nav,
}: {
  subTab: GuideSubTab;
  onChangeSubTab: (s: GuideSubTab) => void;
  initialBuildPIdolId?: number;
  initialTipsTab?: ToolsSubTab;
  initialCompareA?: string;
  contestTarget?: ContestPrepTarget | null;
  onDismissContestTarget?: () => void;
  nav: NavigationActions;
}) {
  const { settings, theme, openLightbox, pinnedDeck, togglePinDeck, collection, trueEndChecks } = useApp();
  const ownedPCount = Object.keys(collection.pIdols).length;
  const ownedSCount = Object.keys(collection.supports).length;

  // Walkthrough state
  const [walkPhase, setWalkPhase] = useState<'run' | 'endgame'>('run');

  // Tier List state
  const [tierKind, setTierKind] = useState<'pidols' | 'supports'>('pidols');
  const [tierMode, setTierMode] = useState<'legend' | 'hif'>(
    settings.defaultScenario === 'hif' ? 'hif' : 'legend',
  );
  useEffect(() => {
    setTierMode(settings.defaultScenario === 'hif' ? 'hif' : 'legend');
  }, [settings.defaultScenario]);
  const [tierPlan, setTierPlan] = useState<'All' | PlanType>('All');
  const [tierAttr, setTierAttr] = useState<'All' | AttrType>('All');
  const [tierRarity, setTierRarity] = useState<'All' | RarityType>('All');
  const [tierEffect, setTierEffect] = useState<'All' | EffectTag>('All');
  const [tierIdolId, setTierIdolId] = useState<number | null>(null);
  const [tierMetaTag, setTierMetaTag] = useState<string>('All');
  const [tierOnlyOwned, setTierOnlyOwned] = useState(false);
  const [tierQuery, setTierQuery] = useState('');
  const [supportTierView, setSupportTierView] = useState<'grid' | 'list'>('grid');

  // Best Builds state
  const defaultBuildId = useMemo(() => {
    const firstSs = TIERS.pIdols.legend.SS?.[0];
    return initialBuildPIdolId ?? firstSs ?? P_IDOLS[0]?.id ?? 1;
  }, [initialBuildPIdolId]);
  const [buildPIdolId, setBuildPIdolId] = useState<number>(defaultBuildId);
  const [buildPickerOpen, setBuildPickerOpen] = useState(false);

  useEffect(() => {
    if (initialBuildPIdolId) setBuildPIdolId(initialBuildPIdolId);
  }, [initialBuildPIdolId]);

  // Centralized Tips & Tools state
  const [tipsSub, setTipsSub] = useState<ToolsSubTab>(initialTipsTab);
  useEffect(() => {
    if (initialTipsTab) setTipsSub(initialTipsTab);
  }, [initialTipsTab]);

  const [cmpA, setCmpA] = useState(initialCompareA || SUPPORT_CARDS[0]?.id || '');
  const [cmpB, setCmpB] = useState(SUPPORT_CARDS[1]?.id || SUPPORT_CARDS[0]?.id || '');
  useEffect(() => {
    if (initialCompareA) {
      setCmpA(initialCompareA);
      setTipsSub('compare');
    }
  }, [initialCompareA]);
  const [lbA, setLbA] = useState(4);
  const [lbB, setLbB] = useState(4);
  const [pickSlot, setPickSlot] = useState<'A' | 'B' | null>(null);
  const [choiceQuery, setChoiceQuery] = useState('');
  const [onlyDeck, setOnlyDeck] = useState(false);
  const [choicePlan, setChoicePlan] = useState<'All' | 'Produce' | PlanType>('All');
  const [choiceAttr, setChoiceAttr] = useState<'All' | AttrType>('All');
  const [choiceOnlyOwned, setChoiceOnlyOwned] = useState(false);
  const [trueEndFilter, setTrueEndFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [deckModalOpen, setDeckModalOpen] = useState(false);

  const visibleSteps = useMemo(
    () => WALKTHROUGH_STEPS.filter((s) => s.phase === walkPhase),
    [walkPhase],
  );

  // Tier List sections (100% coverage + Plan, Effect, Character, Stat, Meta, Rarity & Owned filters!)
  const tierGroups = useMemo(() => {
    const q = tierQuery.trim();
    if (tierKind === 'pidols') {
      const src = tierMode === 'legend' ? TIERS.pIdols.legend : TIERS.pIdols.hif;
      return TIER_ORDER.map((tier) => {
        const items = (src[tier] || [])
          .map((id) => pIdolById.get(id))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .filter((p) => !tierOnlyOwned || Boolean(collection.pIdols[String(p.id)]))
          .filter((p) => tierPlan === 'All' || p.plan === tierPlan)
          .filter((p) => tierRarity === 'All' || p.rarity === tierRarity)
          .filter((p) => tierIdolId === null || p.idolId === tierIdolId)
          .filter((p) => tierEffect === 'All' || normalizeEffectTag(p.recommendedEffect) === tierEffect)
          .filter((p) => {
            if (!q) return true;
            const idl = idolById.get(p.idolId);
            return matchesSearch(q, [p.titleEn, p.titleJp, idl?.en, idl?.nameJp, p.recommendedEffect, p.plan]);
          });
        return { tier, pIdols: items, supports: [] as typeof SUPPORT_CARDS };
      }).filter((g) => g.pIdols.length > 0);
    }
    const src = tierMode === 'hif' ? TIERS.supports.hif : TIERS.supports.legend;
    return TIER_ORDER.map((tier) => {
      const items = (src[tier] || [])
        .map((id) => supportById.get(id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s))
        .filter((s) => !tierOnlyOwned || Boolean(collection.supports[s.id]))
        .filter((s) => tierPlan === 'All' || s.plan === tierPlan)
        .filter((s) => tierRarity === 'All' || s.rarity === tierRarity)
        .filter((s) => tierAttr === 'All' || s.type === tierAttr)
        .filter((s) => tierMetaTag === 'All' || s.metaTags.includes(tierMetaTag))
        .filter((s) => {
          if (!q) return true;
          const chars = (s.characterIds || []).flatMap((cid) => {
            const idl = idolById.get(cid);
            return idl ? [idl.en, idl.nameJp] : [];
          });
          return matchesSearch(q, [s.nameEn, s.nameJp, s.type, s.plan, ...s.metaTags, ...chars]);
        });
      return { tier, pIdols: [] as typeof P_IDOLS, supports: items };
    }).filter((g) => g.supports.length > 0);
  }, [
    tierKind,
    tierMode,
    tierPlan,
    tierAttr,
    tierRarity,
    tierEffect,
    tierIdolId,
    tierMetaTag,
    tierOnlyOwned,
    collection.pIdols,
    collection.supports,
    tierQuery,
  ]);

  // Active Build Recommendation
  const selectedPIdol = pIdolById.get(buildPIdolId) || P_IDOLS[0];
  const buildRec = useMemo(
    () => (selectedPIdol ? buildRecommendationForPIdol(selectedPIdol) : null),
    [selectedPIdol],
  );

  // Tips & Tools data
  const cardA = supportById.get(cmpA) || SUPPORT_CARDS[0];
  const cardB = supportById.get(cmpB) || SUPPORT_CARDS[1] || SUPPORT_CARDS[0];

  const allEventEntries = useMemo(() => {
    const scEvents = SUPPORT_CARDS.flatMap((s) =>
      (s.events || [])
        .filter((ev) => ev.effectEn)
        .map((ev) => ({
          id: `${s.id}-ev-${ev.number}`,
          sourceId: s.id,
          isSupport: true,
          plan: s.plan as PlanType | 'Produce',
          attr: s.type as AttrType | null,
          sourceName: pickLangText(settings.lang, s.nameEn, s.nameJp),
          sourceEn: s.nameEn,
          sourceJp: s.nameJp,
          title: ev.titleEn,
          choices: [{ label: `Event ${ev.number} (Lv.${ev.unlockLv})`, out: ev.effectEn }],
        })),
    );
    const curated = EVENT_CHOICES.map((ev) => {
      const sc = supportById.get(ev.sourceId);
      return {
        id: ev.id,
        sourceId: ev.sourceId,
        isSupport: Boolean(sc),
        plan: (sc ? sc.plan : 'Produce') as PlanType | 'Produce',
        attr: sc ? sc.type : null,
        sourceName: ev.sourceName,
        sourceEn: sc ? sc.nameEn : ev.sourceName,
        sourceJp: sc ? sc.nameJp : '',
        title: ev.titleEn,
        choices: ev.choices.map((c, idx) => ({ label: `Choice ${idx + 1}: ${c.en}`, out: c.out })),
      };
    });
    return [...curated, ...scEvents];
  }, [settings.lang]);

  const filteredChoices = useMemo(() => {
    const q = choiceQuery.trim();
    return allEventEntries
      .filter((ev) => {
        if (onlyDeck && !pinnedDeck.includes(ev.sourceId)) return false;
        if (choiceOnlyOwned && (!ev.isSupport || !collection.supports[ev.sourceId])) return false;
        if (choicePlan === 'Produce' && ev.plan !== 'Produce') return false;
        if (choicePlan !== 'All' && choicePlan !== 'Produce' && ev.plan !== choicePlan) return false;
        if (choiceAttr !== 'All' && ev.attr !== choiceAttr) return false;
        if (q && !matchesSearch(q, [ev.title, ev.sourceName, ev.sourceEn, ev.sourceJp, ...ev.choices.flatMap((c) => [c.label, c.out])])) {
          return false;
        }
        return true;
      })
      .slice(0, 60);
  }, [allEventEntries, choiceQuery, onlyDeck, choiceOnlyOwned, choicePlan, choiceAttr, pinnedDeck, collection.supports]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      {/* Clean Sticky Header + Level-2 Underline Tabs (No duplicate gear or stacked pills!) */}
      <View style={[styles.stickyHead, { backgroundColor: theme.bgCanvas }]}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>Guide</Text>
      </View>

      <UnderlineTabs<GuideSubTab>
        scrollable
        value={subTab}
        onChange={onChangeSubTab}
        options={[
          { value: 'run', label: 'Run' },
          { value: 'learn', label: 'Learn' },
          { value: 'missions', label: 'Missions' },
          { value: 'walkthrough', label: 'Walkthrough' },
          { value: 'tiers', label: 'Tiers' },
          { value: 'builds', label: 'Builds' },
          { value: 'tips', label: 'Tools' },
        ]}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
      {/* ==================== 0. CENTRALIZED 1-RUN HELPER ==================== */}
      {subTab === 'run' ? (
        <RunAssistantView
          initialPIdolId={buildPIdolId}
          contestTarget={contestTarget}
          onDismissContestTarget={onDismissContestTarget}
          nav={nav}
        />
      ) : null}

      {/* ==================== 0B. INTERACTIVE VISUAL MECHANICS LAB ==================== */}
      {subTab === 'learn' ? <MechanicsLabView nav={nav} /> : null}

      {/* ==================== 0C. DAILY, WEEKLY & EVENT MISSIONS ==================== */}
      {subTab === 'missions' ? <MissionsView nav={nav} /> : null}

      {/* ==================== 1. VISUAL STEP-BY-STEP WALKTHROUGH ==================== */}
      {subTab === 'walkthrough' ? (
        <>
          <SegmentedControl
            value={walkPhase}
            onChange={setWalkPhase}
            options={[
              { value: 'run', label: 'Full Run (Step 1 → 8)' },
              { value: 'endgame', label: 'True End · Contest · Legend' },
            ]}
          />

          {visibleSteps.map((step) => {
            const shotItems = step.screenshots.map((sh) => ({
              uri: resolvePackImage(settings.hdPackBaseUrl, sh.path, ''),
              label: sh.caption,
              subtitle: step.stepNum,
              aspect: sh.aspect,
            }));

            return (
              <View
                key={step.id}
                style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              >
                {/* Step Title */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={[styles.stepPill, { backgroundColor: theme.brand }]}>
                    <Text style={styles.stepPillText}>{step.stepNum}</Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>
                    {step.title}
                  </Text>
                </View>

                {/* Route / Flow Line */}
                <View style={[styles.flowStrip, { backgroundColor: theme.brandTint }]}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk, lineHeight: 16 }}>
                    {step.flowLine}
                  </Text>
                </View>

                <Text style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 18 }}>
                  {step.summary}
                </Text>

                {/* Real In-Game Screenshots (tap to pinch-zoom!) */}
                {shotItems.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 10, paddingVertical: 2 }}
                  >
                    {shotItems.map((sh, idx) => {
                      const thumbW = sh.aspect === 'portrait' ? 148 : 254;
                      const thumbH = sh.aspect === 'portrait' ? 236 : 168;
                      return (
                        <Pressable
                          key={sh.uri + idx}
                          onPress={() =>
                            openLightbox({
                              title: step.title,
                              initialIndex: idx,
                              images: shotItems.map((x) => ({
                                uri: x.uri,
                                label: x.label,
                                subtitle: x.subtitle,
                              })),
                            })
                          }
                          style={[
                            styles.shotCard,
                            { width: thumbW, backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline },
                          ]}
                        >
                          <Image
                            source={{ uri: sh.uri }}
                            style={{ width: thumbW, height: thumbH }}
                            contentFit="cover"
                            contentPosition="top"
                            cachePolicy="memory-disk"
                          />
                          <View style={styles.shotCaption}>
                            <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={2}>
                              {sh.label}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                ) : null}

                {/* Decision Tree: IF → THEN */}
                <View style={{ gap: 6 }}>
                  {step.decisions.map((d, idx) => (
                    <View
                      key={idx}
                      style={[styles.decisionBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.brandInk }}>
                        IF: {d.ifText}
                      </Text>
                      <Text style={{ fontSize: 12, color: theme.textPrimary, lineHeight: 17, marginTop: 2 }}>
                        → {d.thenText}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Next Step Pointer */}
                <View style={[styles.nextBar, { borderTopColor: theme.borderHairline }]}>
                  <ArrowRight size={13} color={theme.brand} />
                  <Text style={{ flex: 1, fontSize: 11.5, fontWeight: '700', color: theme.textSecondary }}>
                    {step.nextHint}
                  </Text>
                </View>
              </View>
            );
          })}
        </>
      ) : null}

      {/* ==================== 2. LIVE P-IDOL & SUPPORT TIER LISTS ==================== */}
      {subTab === 'tiers' ? (
        <>
          <SegmentedControl
            value={tierKind}
            onChange={(next) => {
              setTierKind(next);
              if (next === 'pidols' && tierPlan === 'Free') setTierPlan('All');
            }}
            options={[
              { value: 'pidols', label: `P-Idols (${Object.keys(TIERS.pIdolTierById).length})` },
              { value: 'supports', label: `Supports (${Object.keys(TIERS.supportTierById).length})` },
            ]}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <SegmentedControl
                value={tierMode}
                onChange={setTierMode}
                options={[
                  { value: 'legend', label: 'Hajime Legend' },
                  { value: 'hif', label: 'H.I.F' },
                ]}
              />
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TextInput
              value={tierQuery}
              onChangeText={setTierQuery}
              placeholder={
                tierKind === 'pidols'
                  ? 'Search ranked P-Idol, character, or effect...'
                  : 'Search ranked Support Card or tag (SP Rate, Rest)...'
              }
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                { flex: 1, backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
              ]}
            />
            {tierKind === 'supports' ? (
              <View
                style={[
                  styles.viewToggle,
                  { backgroundColor: theme.surfaceCard, borderColor: theme.borderControl },
                ]}
              >
                <Pressable
                  accessibilityLabel="Grid view"
                  onPress={() => setSupportTierView('grid')}
                  style={[
                    styles.viewToggleBtn,
                    supportTierView === 'grid' && { backgroundColor: theme.brandTint },
                  ]}
                >
                  <LayoutGrid
                    size={16}
                    color={supportTierView === 'grid' ? theme.brand : theme.textMuted}
                  />
                </Pressable>
                <Pressable
                  accessibilityLabel="List view"
                  onPress={() => setSupportTierView('list')}
                  style={[
                    styles.viewToggleBtn,
                    supportTierView === 'list' && { backgroundColor: theme.brandTint },
                  ]}
                >
                  <List
                    size={16}
                    color={supportTierView === 'list' ? theme.brand : theme.textMuted}
                  />
                </Pressable>
              </View>
            ) : null}
          </View>

          {tierKind === 'pidols' ? (
            <>
              <ChipRail>
                {ownedPCount > 0 ? (
                  <FilterChip
                    label={`Owned (${ownedPCount})`}
                    active={tierOnlyOwned}
                    onPress={() => setTierOnlyOwned((v) => !v)}
                  />
                ) : null}
                <FilterChip
                  label="All Plans"
                  active={tierPlan === 'All'}
                  onPress={() => {
                    setTierPlan('All');
                    setTierEffect('All');
                  }}
                />
                {(['Sense', 'Logic', 'Anomaly'] as PlanType[]).map((pl) => (
                  <FilterChip
                    key={pl}
                    label={pl}
                    active={tierPlan === pl}
                    onPress={() => {
                      const next = tierPlan === pl ? 'All' : pl;
                      setTierPlan(next);
                      if (next !== 'All' && tierEffect !== 'All' && !PLAN_EFFECT_OPTIONS[next].includes(tierEffect)) {
                        setTierEffect('All');
                      }
                    }}
                    left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
                  />
                ))}
                {(['SSR', 'SR', 'R'] as RarityType[]).map((r) => (
                  <FilterChip
                    key={r}
                    label={r}
                    active={tierRarity === r}
                    onPress={() => setTierRarity(tierRarity === r ? 'All' : r)}
                  />
                ))}
              </ChipRail>

              {/* Context-aware Plan Power + Character rail */}
              <ChipRail>
                <FilterChip
                  label="All Effects"
                  active={tierEffect === 'All'}
                  onPress={() => setTierEffect('All')}
                />
                {(PLAN_EFFECT_OPTIONS[tierPlan] || PLAN_EFFECT_OPTIONS.All).map((ef) => (
                  <FilterChip
                    key={ef}
                    label={EFFECT_META[ef].short}
                    active={tierEffect === ef}
                    onPress={() => setTierEffect(tierEffect === ef ? 'All' : ef)}
                    left={
                      <View style={{ width: 15, height: 15, borderRadius: 7.5, backgroundColor: EFFECT_META[ef].color, alignItems: 'center', justifyContent: 'center' }}>
                        <Image source={EFFECT_ICONS[ef]} cachePolicy="none" style={{ width: 10, height: 10 }} contentFit="contain" />
                      </View>
                    }
                  />
                ))}
              </ChipRail>

              <ChipRail>
                <FilterChip label="All Idols" active={tierIdolId === null} onPress={() => setTierIdolId(null)} />
                {PLAYABLE_IDOLS.map((idl) => (
                  <FilterChip
                    key={idl.id}
                    label={settings.lang === 'ruby' ? idl.nameJp.split(' ').pop() || idl.nameJp : idl.en.split(' ')[0]}
                    active={tierIdolId === idl.id}
                    onPress={() => setTierIdolId(tierIdolId === idl.id ? null : idl.id)}
                    left={
                      IDOL_ICONS[idl.id] ? (
                        <Image source={IDOL_ICONS[idl.id]} style={{ width: 15, height: 15, borderRadius: 7.5 }} contentFit="cover" />
                      ) : undefined
                    }
                  />
                ))}
              </ChipRail>
            </>
          ) : (
            <>
              {/* Support Plan + Rarity + Owned rail (includes Free!) */}
              <ChipRail>
                {ownedSCount > 0 ? (
                  <FilterChip
                    label={`Owned (${ownedSCount})`}
                    active={tierOnlyOwned}
                    onPress={() => setTierOnlyOwned((v) => !v)}
                  />
                ) : null}
                <FilterChip label="All Plans" active={tierPlan === 'All'} onPress={() => setTierPlan('All')} />
                {(['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[]).map((pl) => (
                  <FilterChip
                    key={pl}
                    label={pl}
                    active={tierPlan === pl}
                    onPress={() => setTierPlan(tierPlan === pl ? 'All' : pl)}
                    left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
                  />
                ))}
                {(['SSR', 'SR', 'R'] as RarityType[]).map((r) => (
                  <FilterChip
                    key={r}
                    label={r}
                    active={tierRarity === r}
                    onPress={() => setTierRarity(tierRarity === r ? 'All' : r)}
                  />
                ))}
              </ChipRail>

              {/* Support Stat Type + Meta Tag rail */}
              <ChipRail>
                <FilterChip
                  label="All Stats"
                  active={tierAttr === 'All' && tierMetaTag === 'All'}
                  onPress={() => {
                    setTierAttr('All');
                    setTierMetaTag('All');
                  }}
                />
                {(['Vocal', 'Dance', 'Visual', 'Assist'] as AttrType[]).map((at) => {
                  const col = at === 'Vocal' ? theme.vo : at === 'Dance' ? theme.da : at === 'Visual' ? theme.vi : theme.as;
                  return (
                    <FilterChip
                      key={at}
                      label={at}
                      active={tierAttr === at}
                      onPress={() => setTierAttr(tierAttr === at ? 'All' : at)}
                      left={<AttrIcon type={at} color={tierAttr === at ? theme.brandInk : col} size={13} />}
                    />
                  );
                })}
                {['SP Rate', 'Stat Gain', 'Stamina Heal', 'Rest Meta', 'Card Upgrade'].map((mt) => (
                  <FilterChip
                    key={mt}
                    label={mt}
                    active={tierMetaTag === mt}
                    onPress={() => setTierMetaTag(tierMetaTag === mt ? 'All' : mt)}
                  />
                ))}
              </ChipRail>
            </>
          )}

          {tierGroups.length === 0 ? (
            <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, alignItems: 'center', paddingVertical: 22 }]}>
              <Text style={{ fontSize: 13, color: theme.textMuted }}>
                No ranked {tierKind === 'pidols' ? 'P-Idols' : 'Support Cards'} match "{tierQuery}".
              </Text>
            </View>
          ) : null}

          {tierGroups.map((g) => {
            const meta = TIER_META[g.tier];
            return (
              <View
                key={g.tier}
                style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 10 }]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <TierBadge tier={g.tier} large />
                  <Text style={{ flex: 1, fontSize: 11.5, color: theme.textSecondary }}>{meta.desc}</Text>
                </View>

                {tierKind === 'pidols' ? (
                  <View style={styles.tierGrid}>
                    {g.pIdols.map((p) => {
                      const idl = idolById.get(p.idolId);
                      const ownedP = collection.pIdols[String(p.id)];
                      const uri = resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl);
                      const title = pickLangText(settings.lang, p.titleEn, p.titleJp);
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => nav.push({ name: 'pIdol', id: p.id })}
                          style={[
                            styles.tierPidolCard,
                            {
                              backgroundColor: theme.surfaceElevated,
                              borderColor: ownedP ? theme.brand : theme.borderHairline,
                              borderWidth: ownedP ? 1.5 : 1,
                            },
                          ]}
                        >
                          <View style={styles.tierPidolThumbWrap}>
                            <Image
                              source={{ uri }}
                              placeholder={IDOL_ICONS[p.idolId]}
                              style={StyleSheet.absoluteFill}
                              contentFit="cover"
                              contentPosition="top"
                              cachePolicy="memory-disk"
                            />
                            <View style={styles.tierPlanDot}>
                              <PlanBadge plan={p.plan} iconOnly />
                            </View>
                            {ownedP ? (
                              <View style={{ position: 'absolute', bottom: 4, left: 4 }}>
                                <PIdolLevelStrip stLv={ownedP.stLv} bloomLb={ownedP.bloomLb} />
                              </View>
                            ) : p.isPreview && !p.hdBaseAsset ? (
                              <View style={[styles.upcomingPill, { backgroundColor: 'rgba(18, 18, 22, 0.72)' }]}>
                                <Text style={styles.upcomingPillText}>Upcoming</Text>
                              </View>
                            ) : null}
                          </View>
                          <View style={{ padding: 6 }}>
                            <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                              {title}
                            </Text>
                            <Text style={{ fontSize: 9.5, color: theme.textMuted }} numberOfLines={1}>
                              {idl ? pickLangText(settings.lang, idl.en.split(' ')[0], idl.nameJp) : ''}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : supportTierView === 'grid' ? (
                  <View style={styles.tierGrid}>
                    {g.supports.map((s) => {
                      const ownedS = collection.supports[s.id];
                      const uri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);
                      const title = pickLangText(settings.lang, s.nameEn, s.nameJp);
                      return (
                        <Pressable
                          key={s.id}
                          onPress={() => nav.push({ name: 'support', id: s.id })}
                          style={[
                            styles.tierSupGridCard,
                            {
                              backgroundColor: theme.surfaceElevated,
                              borderColor: ownedS ? theme.brand : theme.borderHairline,
                              borderWidth: ownedS ? 1.5 : 1,
                            },
                          ]}
                        >
                          <View style={styles.tierSupGridThumbWrap}>
                            <Image
                              source={{ uri }}
                              style={StyleSheet.absoluteFill}
                              contentFit="cover"
                              cachePolicy="memory-disk"
                            />
                            <View style={styles.tierRarityDot}>
                              <RarityBadge rarity={s.rarity} />
                            </View>
                            <View style={styles.tierPlanDot}>
                              <PlanBadge plan={s.plan} iconOnly />
                            </View>
                            {ownedS ? (
                              <View style={{ position: 'absolute', bottom: 4, left: 4 }}>
                                <SupportLbDiamonds
                                  lb={ownedS.lb}
                                  maxLevel={ownedS.level ?? s.lbLevels?.[ownedS.lb] ?? 60}
                                  compact
                                  darkBackdrop
                                />
                              </View>
                            ) : null}
                          </View>
                          <View style={{ padding: 7, gap: 4 }}>
                            <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                              {title}
                            </Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                              <AttrBadge type={s.type} />
                              {s.metaTags[0] ? (
                                <Text style={{ flex: 1, fontSize: 10, color: theme.textMuted }} numberOfLines={1}>
                                  {s.metaTags[0]}
                                </Text>
                              ) : null}
                            </View>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <View style={{ gap: 8 }}>
                    {g.supports.map((s) => {
                      const uri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);
                      const title = pickLangText(settings.lang, s.nameEn, s.nameJp);
                      return (
                        <Pressable
                          key={s.id}
                          onPress={() => nav.push({ name: 'support', id: s.id })}
                          style={[
                            styles.tierSupRow,
                            { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline },
                          ]}
                        >
                          <Image source={{ uri }} style={styles.tierSupThumb} contentFit="cover" cachePolicy="memory-disk" />
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                              {title}
                            </Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                              <AttrBadge type={s.type} />
                              <PlanBadge plan={s.plan} iconOnly />
                              <Text style={{ fontSize: 10.5, color: theme.textMuted }} numberOfLines={1}>
                                {s.metaTags.slice(0, 2).join(' · ')}
                              </Text>
                            </View>
                          </View>
                          <RarityBadge rarity={s.rarity} />
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </>
      ) : null}

      {/* ==================== 3. BEST BUILDS / WHAT TO EQUIP PER IDOL ==================== */}
      {subTab === 'builds' && buildRec ? (
        <>
          {/* Selected Idol Selector (with REAL variation portrait art) */}
          <Pressable
            onPress={() => setBuildPickerOpen(true)}
            style={[
              styles.card,
              {
                backgroundColor: theme.surfaceCard,
                borderColor: theme.brand,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 11,
              },
            ]}
          >
            {(() => {
              const idl = idolById.get(buildRec.pIdol.idolId);
              const portraitUri = resolvePackImage(
                settings.hdPackBaseUrl,
                buildRec.pIdol.hdBasePath,
                buildRec.pIdol.portraitUrl,
              );
              return (
                <>
                  <Image
                    source={{ uri: portraitUri }}
                    placeholder={IDOL_ICONS[buildRec.pIdol.idolId]}
                    style={[styles.buildPortrait, { borderColor: idl?.color || theme.borderHairline }]}
                    contentFit="cover"
                    contentPosition="top"
                    cachePolicy="memory-disk"
                  />
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <RarityBadge rarity={buildRec.pIdol.rarity} />
                      <PlanBadge plan={buildRec.pIdol.plan} />
                      <EffectBadge effect={buildRec.pIdol.recommendedEffect} compact />
                      {buildRec.tier ? <TierBadge tier={buildRec.tier} /> : null}
                    </View>
                    <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                      {pickLangText(settings.lang, buildRec.pIdol.titleEn, buildRec.pIdol.titleJp)}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                      {idl ? pickLangText(settings.lang, idl.en, idl.nameJp) : ''}
                    </Text>
                  </View>
                  <View style={[styles.swapPill, { backgroundColor: theme.brandTint }]}>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>Change</Text>
                    <ChevronDown size={13} color={theme.brandInk} />
                  </View>
                </>
              );
            })()}
          </Pressable>

          {/* Direct Launch into Centralized 1-Run Helper with this Idol */}
          <Pressable
            onPress={() => onChangeSubTab('run')}
            style={[styles.runLaunchBtn, { backgroundColor: theme.brand }]}
          >
            <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>
              Test Deck & Assist Live Run with This Idol →
            </Text>
          </Pressable>

          {/* Stat Priority & Deck Formula */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 7 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Target Stat & Deck Split</Text>
              <Pressable onPress={() => nav.push({ name: 'pIdol', id: buildRec.pIdol.id })}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>Idol Details →</Text>
              </Pressable>
            </View>
            <Text style={{ fontSize: 12, color: theme.textSecondary }}>{buildRec.statPlanText}</Text>
            <View style={[styles.flowStrip, { backgroundColor: theme.brandTint }]}>
              <Sparkles size={13} color={theme.brandInk} />
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>{buildRec.deckSlotSplit}</Text>
            </View>
          </View>

          {/* Best Support Cards to Equip */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
              Best Support Cards to Equip (6-Card Core)
            </Text>
            {buildRec.recommendedSupports.map(({ card: s, role, tier }) => {
              const uri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);
              return (
                <Pressable
                  key={s.id}
                  onPress={() => nav.push({ name: 'support', id: s.id })}
                  style={[styles.tierSupRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
                >
                  <Image source={{ uri }} style={styles.tierSupThumb} contentFit="cover" cachePolicy="memory-disk" />
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <View style={[styles.roleTag, { backgroundColor: theme.brandTint }]}>
                        <Text style={{ fontSize: 9.5, fontWeight: '800', color: theme.brandInk }}>{role}</Text>
                      </View>
                      {tier ? <TierBadge tier={tier} /> : null}
                    </View>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                      {pickLangText(settings.lang, s.nameEn, s.nameJp)}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: theme.textMuted }} numberOfLines={1}>
                      {s.metaTags.slice(0, 3).join(' · ')}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Recommended Legend LR Cards + Must-Pick Skill Cards */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
              Best Legend LR & Core Skill Cards
            </Text>
            {buildRec.recommendedLrCards.slice(0, 3).map((k) => {
              const uri = resolvePackImage(settings.hdPackBaseUrl, k.hdAsset ? `skills/${k.hdAsset}.webp` : undefined, k.iconUrl);
              return (
                <Pressable
                  key={`lr-${k.id}`}
                  onPress={() => nav.push({ name: 'skill', id: k.id })}
                  style={[styles.skillRecRow, { backgroundColor: theme.lrTint, borderColor: theme.lr }]}
                >
                  <GakumasSkillCardArt skill={k} uri={uri} size={56} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <RarityBadge rarity="LR" />
                      <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                        {pickLangText(settings.lang, k.nameEn, k.nameJp)}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }} numberOfLines={2}>
                      {pickLangText(settings.lang, k.descriptionEn, k.descriptionJp)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}

            {buildRec.mustPickSkills.map((k) => {
              const uri = resolvePackImage(settings.hdPackBaseUrl, k.hdAsset ? `skills/${k.hdAsset}.webp` : undefined, k.iconUrl);
              return (
                <Pressable
                  key={`sk-${k.id}`}
                  onPress={() => nav.push({ name: 'skill', id: k.id })}
                  style={[styles.skillRecRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
                >
                  <GakumasSkillCardArt skill={k} uri={uri} size={56} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <RarityBadge rarity={k.rarity} />
                      <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                        {pickLangText(settings.lang, k.nameEn, k.nameJp)}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }} numberOfLines={2}>
                      {pickLangText(settings.lang, k.descriptionEn, k.descriptionJp)}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Best Exam P-Drinks */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
              Best P-Drinks to Save for Exams
            </Text>
            {buildRec.recommendedDrinks.map((d) => {
              const uri = resolvePackImage(settings.hdPackBaseUrl, d.hdAsset ? `pdrinks/${d.hdAsset}.webp` : undefined, d.iconUrl);
              return (
                <View
                  key={d.id}
                  style={[styles.skillRecRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
                >
                  <Image source={{ uri }} style={styles.miniIcon} contentFit="contain" cachePolicy="memory-disk" />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <RarityBadge rarity={d.rarity} />
                      <Text style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                        {pickLangText(settings.lang, d.nameEn, d.nameJp)}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, color: theme.textSecondary, marginTop: 2 }}>
                      {pickLangText(settings.lang, d.descriptionEn, d.descriptionJp)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Memory Priorities & Exam Turn Plan */}
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Memory Priorities</Text>
            {buildRec.memoryPriorities.map((tip, i) => (
              <Text key={i} style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>
                • {tip}
              </Text>
            ))}
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary, marginTop: 4 }}>
              Exam Turn-by-Turn Rotation
            </Text>
            {buildRec.examRotation.map((rot, i) => (
              <View key={i} style={[styles.decisionBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
                <Text style={{ fontSize: 12, color: theme.textPrimary, lineHeight: 17 }}>{rot}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {/* ==================== 4. CENTRALIZED TIPS & TOOLS ==================== */}
      {subTab === 'tips' ? (
        <>
          <SegmentedControl
            value={tipsSub}
            onChange={setTipsSub}
            options={[
              { value: 'choices', label: 'Choices' },
              { value: 'compare', label: 'Compare' },
              { value: 'memories', label: 'True End' },
            ]}
          />

          {tipsSub === 'choices' ? (
            <>
              <Pressable
                onPress={() => onChangeSubTab('run')}
                style={[styles.flowStrip, { backgroundColor: theme.brandTint, justifyContent: 'space-between' }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk, flex: 1 }}>
                  Want choices auto-filtered for your exact 6-card Produce Run?
                </Text>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.brand }}>Run Helper →</Text>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput
                  value={choiceQuery}
                  onChangeText={setChoiceQuery}
                  placeholder="Search Produce or Support event..."
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.searchInput,
                    { flex: 1, backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
                  ]}
                />
                <Pressable
                  onPress={() => setDeckModalOpen(true)}
                  style={[styles.deckBtn, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brandInk }}>Deck ({pinnedDeck.length})</Text>
                </Pressable>
              </View>
              <SegmentedControl
                value={onlyDeck ? 'deck' : 'all'}
                onChange={(v) => setOnlyDeck(v === 'deck')}
                options={[
                  { value: 'deck', label: 'Active Deck Only' },
                  { value: 'all', label: `All Events (${allEventEntries.length})` },
                ]}
              />
              {/* Plan & Stat Filter Rail for Event Choices */}
              <ChipRail>
                {ownedSCount > 0 ? (
                  <FilterChip
                    label={`Owned (${ownedSCount})`}
                    active={choiceOnlyOwned}
                    onPress={() => setChoiceOnlyOwned((v) => !v)}
                  />
                ) : null}
                <FilterChip
                  label="All"
                  active={choicePlan === 'All' && choiceAttr === 'All' && !choiceOnlyOwned}
                  onPress={() => {
                    setChoicePlan('All');
                    setChoiceAttr('All');
                    setChoiceOnlyOwned(false);
                  }}
                />
                <FilterChip
                  label="Produce"
                  active={choicePlan === 'Produce'}
                  onPress={() => setChoicePlan(choicePlan === 'Produce' ? 'All' : 'Produce')}
                />
                {(['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[]).map((pl) => (
                  <FilterChip
                    key={pl}
                    label={pl}
                    active={choicePlan === pl}
                    onPress={() => setChoicePlan(choicePlan === pl ? 'All' : pl)}
                    left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
                  />
                ))}
                {(['Vocal', 'Dance', 'Visual', 'Assist'] as AttrType[]).map((at) => {
                  const col = at === 'Vocal' ? theme.vo : at === 'Dance' ? theme.da : at === 'Visual' ? theme.vi : theme.as;
                  return (
                    <FilterChip
                      key={at}
                      label={at}
                      active={choiceAttr === at}
                      onPress={() => setChoiceAttr(choiceAttr === at ? 'All' : at)}
                      left={<AttrIcon type={at} color={choiceAttr === at ? theme.brandInk : col} size={13} />}
                    />
                  );
                })}
              </ChipRail>
              {filteredChoices.map((ev) => (
                <View key={ev.id} style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 7 }]}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>{ev.sourceName}</Text>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>{ev.title}</Text>
                  {ev.choices.map((ch, idx) => (
                    <View key={idx} style={[styles.choiceBox, { backgroundColor: theme.surfaceElevated }]}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>{ch.label}</Text>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.pos, marginTop: 2 }}>{ch.out}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </>
          ) : null}

          {tipsSub === 'compare' && cardA && cardB ? (
            <>
              <View style={styles.row2}>
                <Pressable
                  onPress={() => setPickSlot('A')}
                  style={[styles.pickCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <AttrBadge type={cardA.type} />
                    {getSupportTier(cardA.id) ? <TierBadge tier={getSupportTier(cardA.id)!} /> : <RarityBadge rarity={cardA.rarity} />}
                  </View>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={2}>
                    {pickLangText(settings.lang, cardA.nameEn, cardA.nameJp)}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.brandInk, fontWeight: '700' }}>
                    LB{lbA} (Lv.{cardA.lbLevels[lbA]}) · Swap ▾
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setPickSlot('B')}
                  style={[styles.pickCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <AttrBadge type={cardB.type} />
                    {getSupportTier(cardB.id) ? <TierBadge tier={getSupportTier(cardB.id)!} /> : <RarityBadge rarity={cardB.rarity} />}
                  </View>
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={2}>
                    {pickLangText(settings.lang, cardB.nameEn, cardB.nameJp)}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.brandInk, fontWeight: '700' }}>
                    LB{lbB} (Lv.{cardB.lbLevels[lbB]}) · Swap ▾
                  </Text>
                </Pressable>
              </View>

              <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>CARD A LIMIT BREAK</Text>
                <View style={styles.lbRow}>
                  {[0, 1, 2, 3, 4].map((x) => (
                    <Pressable
                      key={x}
                      onPress={() => setLbA(x)}
                      style={[
                        styles.lbBtn,
                        { backgroundColor: lbA === x ? theme.brand : theme.surfaceCard, borderColor: lbA === x ? theme.brand : theme.borderControl },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: lbA === x ? '#FFF' : theme.textPrimary }}>LB{x}</Text>
                    </Pressable>
                  ))}
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginTop: 4 }}>CARD B LIMIT BREAK</Text>
                <View style={styles.lbRow}>
                  {[0, 1, 2, 3, 4].map((x) => (
                    <Pressable
                      key={x}
                      onPress={() => setLbB(x)}
                      style={[
                        styles.lbBtn,
                        { backgroundColor: lbB === x ? theme.brand : theme.surfaceCard, borderColor: lbB === x ? theme.brand : theme.borderControl },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: lbB === x ? '#FFF' : theme.textPrimary }}>LB{x}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.row2}>
                {[
                  { c: cardA, lb: lbA, tag: 'Card A' },
                  { c: cardB, lb: lbB, tag: 'Card B' },
                ].map(({ c, lb, tag }) => (
                  <View
                    key={tag}
                    style={[styles.card, { flex: 1, backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, padding: 10 }]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brandInk }}>
                      {tag} · {c.plan} · {c.availability}
                    </Text>
                    {c.passives.map((ps, i) => {
                      const val = ps.vals[lb];
                      const unlocked = val !== 'Locked';
                      return (
                        <Text key={i} style={{ fontSize: 11, color: unlocked ? theme.textPrimary : theme.textMuted, lineHeight: 15 }}>
                          • {unlocked ? val : `Locked (LB${ps.reqLb})`}
                        </Text>
                      );
                    })}
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {tipsSub === 'memories' ? (
            <>
              <SegmentedControl<'all' | 'todo' | 'done'>
                value={trueEndFilter}
                onChange={setTrueEndFilter}
                options={[
                  { value: 'all', label: `All (${PLAYABLE_IDOLS.length})` },
                  { value: 'todo', label: 'In Progress' },
                  { value: 'done', label: 'Completed' },
                ]}
              />
              <View style={[styles.cardTight, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                {PLAYABLE_IDOLS.filter((idl) => {
                  const doneCount = [0, 1, 2].filter((idx) => Boolean(trueEndChecks[`${idl.id}:${idx}`])).length;
                  if (trueEndFilter === 'done') return doneCount === 3;
                  if (trueEndFilter === 'todo') return doneCount < 3;
                  return true;
                }).map((idl, i) => {
                  const firstPIdol = P_IDOLS.find((p) => p.idolId === idl.id);
                  const doneCount = [0, 1, 2].filter((idx) => Boolean(trueEndChecks[`${idl.id}:${idx}`])).length;
                  return (
                    <Pressable
                      key={idl.id}
                      onPress={() => firstPIdol && nav.push({ name: 'pIdol', id: firstPIdol.id })}
                      style={[styles.rowItem, i > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
                    >
                      <IdolAvatar idolId={idl.id} color={idl.color} size={36} />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>
                          {pickLangText(settings.lang, idl.en, idl.nameJp)}
                        </Text>
                        <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                          {idl.trueEnd.stat} · {idl.trueEnd.mission}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.roleTag,
                          { backgroundColor: doneCount === 3 ? theme.posTint : theme.surfaceElevated },
                        ]}
                      >
                        <Text style={{ fontSize: 10.5, fontWeight: '800', color: doneCount === 3 ? theme.pos : theme.textSecondary }}>
                          {doneCount === 3 ? 'Done ✓' : `${doneCount}/3`}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}
        </>
      ) : null}

      {/* Top-Aligned P-Idol Picker Modal (Real Variation Portraits + Filters) */}
      <PIdolPickerModal
        visible={buildPickerOpen}
        title="Pick P-Idol for Build Guide"
        selectedId={buildPIdolId}
        onSelect={(p) => setBuildPIdolId(p.id)}
        onClose={() => setBuildPickerOpen(false)}
      />

      {/* Top-Aligned Support Compare Picker Modal */}
      <SupportPickerModal
        visible={pickSlot !== null}
        title={`Pick Support Card ${pickSlot ?? ''}`}
        selectedIds={[pickSlot === 'A' ? cmpA : cmpB]}
        onSelect={(s) => {
          if (pickSlot === 'A') setCmpA(s.id);
          else setCmpB(s.id);
        }}
        onClose={() => setPickSlot(null)}
      />

      {/* Top-Aligned Active Deck Pinner Modal */}
      <SupportPickerModal
        visible={deckModalOpen}
        title={`Active Produce Deck (${pinnedDeck.length})`}
        selectedIds={pinnedDeck}
        keepOpenOnSelect
        onSelect={(s) => togglePinDeck(s.id)}
        onClose={() => setDeckModalOpen(false)}
      />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  stickyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
  },
  container: { padding: 14, paddingBottom: 30, gap: 11 },
  title: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 9 },
  cardTight: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  stepPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  stepPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', letterSpacing: 0.4 },
  flowStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  shotCard: { borderRadius: 13, borderWidth: 1, overflow: 'hidden' },
  shotCaption: { paddingHorizontal: 8, paddingVertical: 6 },
  decisionBox: { borderRadius: 11, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 8 },
  nextBar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 8, borderTopWidth: 1 },
  tierGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tierPidolCard: { width: '31.3%', borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  tierPidolThumbWrap: { width: '100%', aspectRatio: 0.86, position: 'relative' },
  tierPlanDot: { position: 'absolute', top: 4, right: 4 },
  tierRarityDot: { position: 'absolute', top: 4, left: 4 },
  upcomingPill: {
    position: 'absolute',
    bottom: 5,
    left: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  upcomingPillText: { color: '#FFFFFF', fontSize: 8.5, fontWeight: '800', letterSpacing: 0.2 },
  viewToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 39,
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  viewToggleBtn: {
    width: 32,
    height: 31,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierSupGridCard: { width: '48.6%', borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  tierSupGridThumbWrap: { width: '100%', aspectRatio: 16 / 9, position: 'relative', backgroundColor: '#EAE6DF' },
  tierSupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  tierSupThumb: { width: 72, height: 42, borderRadius: 8, backgroundColor: '#EAE6DF' },
  swapPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
  },
  buildPortrait: {
    width: 54,
    height: 74,
    borderRadius: 10,
    borderWidth: 1.5,
    backgroundColor: '#EAE6DF',
  },
  runLaunchBtn: {
    height: 42,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  roleTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  skillRecRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  miniIcon: { width: 42, height: 42, borderRadius: 9, backgroundColor: '#EAE6DF' },
  row2: { flexDirection: 'row', gap: 9 },
  pickCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 11, gap: 6 },
  lbRow: { flexDirection: 'row', gap: 6 },
  lbBtn: { flex: 1, height: 34, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchInput: { height: 39, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  deckBtn: { height: 39, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, justifyContent: 'center' },
  choiceBox: { borderRadius: 11, padding: 10 },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
});
