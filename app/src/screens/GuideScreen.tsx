import { Image } from 'expo-image';
import { ArrowRight, ChevronDown, Settings, Sparkles, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { AttrBadge, EffectBadge, GakumasSkillCardArt, IdolAvatar, PlanBadge, RarityBadge, TierBadge } from '../components/GakumasBadges';
import { RubyText } from '../components/RubyText';
import { ChipRail, FilterChip, SegmentedControl } from '../components/SegmentedControl';
import { useApp } from '../context/AppContext';
import { IDOL_ICONS, pickLangText, PLAN_LOGOS, resolvePackImage } from '../data/assets';
import {
  getPIdolTier,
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
import { EVENT_CHOICES, GLOSSARY, SCENARIOS } from '../data/curated';
import { buildRecommendationForPIdol, WALKTHROUGH_STEPS } from '../data/guideData';
import { AttrType, PlanType } from '../types/gakumas';
import { GuideSubTab, NavigationActions, ToolsSubTab } from '../types/navigation';

const TIER_ORDER: TierRank[] = ['SS', 'S', 'A', 'B', 'C'];
const TIER_META: Record<TierRank, { color: string; desc: string }> = {
  SS: { color: '#D93B72', desc: 'Top priority pulls — best-in-slot scoring & consistency' },
  S: { color: '#F36922', desc: 'Strong meta staples with clear advantages' },
  A: { color: '#2F82DE', desc: 'Solid performers & strong Contest / Sub-Memory picks' },
  B: { color: '#1F9E77', desc: 'Situational picks — shines on matching trends' },
  C: { color: '#8A8178', desc: 'Entry / legacy cards — playable with strong decks' },
};

export function GuideScreen({
  subTab,
  onChangeSubTab,
  initialBuildPIdolId,
  initialTipsTab = 'choices',
  initialCompareA,
  nav,
}: {
  subTab: GuideSubTab;
  onChangeSubTab: (s: GuideSubTab) => void;
  initialBuildPIdolId?: number;
  initialTipsTab?: ToolsSubTab;
  initialCompareA?: string;
  nav: NavigationActions;
}) {
  const { settings, theme, openLightbox, pinnedDeck, togglePinDeck } = useApp();

  // Walkthrough state
  const [walkPhase, setWalkPhase] = useState<'run' | 'endgame'>('run');

  // Tier List state
  const [tierKind, setTierKind] = useState<'pidols' | 'supports'>('pidols');
  const [tierMode, setTierMode] = useState<'legend' | 'hif'>('legend');
  const [tierPlan, setTierPlan] = useState<'All' | PlanType>('All');
  const [tierAttr, setTierAttr] = useState<'All' | AttrType>('All');

  // Best Builds state
  const defaultBuildId = useMemo(() => {
    const firstSs = TIERS.pIdols.legend.SS?.[0];
    return initialBuildPIdolId ?? firstSs ?? P_IDOLS[0]?.id ?? 1;
  }, [initialBuildPIdolId]);
  const [buildPIdolId, setBuildPIdolId] = useState<number>(defaultBuildId);
  const [buildPickerOpen, setBuildPickerOpen] = useState(false);
  const [buildPickerQuery, setBuildPickerQuery] = useState('');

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
  const [pickQuery, setPickQuery] = useState('');
  const [choiceQuery, setChoiceQuery] = useState('');
  const [onlyDeck, setOnlyDeck] = useState(false);
  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [glossaryQuery, setGlossaryQuery] = useState('');

  const visibleSteps = useMemo(
    () => WALKTHROUGH_STEPS.filter((s) => s.phase === walkPhase),
    [walkPhase],
  );

  // Tier List sections
  const tierGroups = useMemo(() => {
    if (tierKind === 'pidols') {
      const src = tierMode === 'legend' ? TIERS.pIdols.legend : TIERS.pIdols.hif;
      return TIER_ORDER.map((tier) => {
        const items = (src[tier] || [])
          .map((id) => pIdolById.get(id))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .filter((p) => tierPlan === 'All' || p.plan === tierPlan);
        return { tier, pIdols: items, supports: [] as typeof SUPPORT_CARDS };
      }).filter((g) => g.pIdols.length > 0);
    }
    const src = tierMode === 'hif' ? TIERS.supports.hif : TIERS.supports.legend;
    return (['SS', 'S', 'A'] as TierRank[])
      .map((tier) => {
        const items = (src[tier] || [])
          .map((id) => supportById.get(id))
          .filter((s): s is NonNullable<typeof s> => Boolean(s))
          .filter((s) => tierAttr === 'All' || s.type === tierAttr);
        return { tier, pIdols: [] as typeof P_IDOLS, supports: items };
      })
      .filter((g) => g.supports.length > 0);
  }, [tierKind, tierMode, tierPlan, tierAttr]);

  // Active Build Recommendation
  const selectedPIdol = pIdolById.get(buildPIdolId) || P_IDOLS[0];
  const buildRec = useMemo(
    () => (selectedPIdol ? buildRecommendationForPIdol(selectedPIdol) : null),
    [selectedPIdol],
  );
  const quickPickPIdols = useMemo(
    () =>
      (TIERS.pIdols.legend.SS || [])
        .slice(0, 8)
        .map((id) => pIdolById.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [],
  );
  const filteredBuildPIdols = useMemo(() => {
    const q = buildPickerQuery.trim().toLowerCase();
    if (!q) return P_IDOLS.slice(0, 60);
    return P_IDOLS.filter((p) => {
      const idl = idolById.get(p.idolId);
      return (
        p.titleEn.toLowerCase().includes(q) ||
        p.titleJp.toLowerCase().includes(q) ||
        (idl?.en.toLowerCase().includes(q) ?? false) ||
        (idl?.nameJp.toLowerCase().includes(q) ?? false) ||
        p.plan.toLowerCase().includes(q)
      );
    }).slice(0, 60);
  }, [buildPickerQuery]);

  // Tips & Tools data
  const cardA = supportById.get(cmpA) || SUPPORT_CARDS[0];
  const cardB = supportById.get(cmpB) || SUPPORT_CARDS[1] || SUPPORT_CARDS[0];
  const filteredPickerSupports = useMemo(() => {
    const q = pickQuery.trim().toLowerCase();
    if (!q) return SUPPORT_CARDS.slice(0, 50);
    return SUPPORT_CARDS.filter(
      (s) =>
        s.nameEn.toLowerCase().includes(q) ||
        s.nameJp.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q),
    ).slice(0, 50);
  }, [pickQuery]);

  const allEventEntries = useMemo(() => {
    const scEvents = SUPPORT_CARDS.flatMap((s) =>
      (s.events || [])
        .filter((ev) => ev.effectEn)
        .map((ev) => ({
          id: `${s.id}-ev-${ev.number}`,
          sourceId: s.id,
          sourceName: pickLangText(settings.lang, s.nameEn, s.nameJp),
          title: ev.titleEn,
          choices: [{ label: `Event ${ev.number} (Lv.${ev.unlockLv})`, out: ev.effectEn }],
        })),
    );
    const curated = EVENT_CHOICES.map((ev) => ({
      id: ev.id,
      sourceId: ev.sourceId,
      sourceName: ev.sourceName,
      title: ev.titleEn,
      choices: ev.choices.map((c, idx) => ({ label: `Choice ${idx + 1}: ${c.en}`, out: c.out })),
    }));
    return [...curated, ...scEvents];
  }, [settings.lang]);

  const filteredChoices = useMemo(() => {
    const q = choiceQuery.trim().toLowerCase();
    return allEventEntries
      .filter((ev) => {
        if (onlyDeck && !pinnedDeck.includes(ev.sourceId)) return false;
        if (q && !(ev.title.toLowerCase().includes(q) || ev.sourceName.toLowerCase().includes(q))) return false;
        return true;
      })
      .slice(0, 50);
  }, [allEventEntries, choiceQuery, onlyDeck, pinnedDeck]);

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return GLOSSARY.filter((g) => !q || g.title.toLowerCase().includes(q) || g.body.toLowerCase().includes(q));
  }, [glossaryQuery]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bgCanvas }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header */}
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>Producer Guide</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            Walkthrough, Tier Rankings, Best Builds & Tips
          </Text>
        </View>
        <Pressable
          onPress={() => nav.push({ name: 'settings' })}
          style={[styles.gearBtn, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
        >
          <Settings size={18} color={theme.textSecondary} />
        </Pressable>
      </View>

      {/* Main Guide Switcher */}
      <SegmentedControl
        value={subTab}
        onChange={onChangeSubTab}
        options={[
          { value: 'walkthrough', label: 'PlayRun' },
          { value: 'tiers', label: 'Tier List' },
          { value: 'builds', label: 'Builds' },
          { value: 'tips', label: 'Tips' },
        ]}
      />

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
            onChange={setTierKind}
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

          {tierKind === 'pidols' ? (
            <ChipRail>
              <FilterChip label="All Plans" active={tierPlan === 'All'} onPress={() => setTierPlan('All')} />
              {(['Sense', 'Logic', 'Anomaly'] as PlanType[]).map((pl) => (
                <FilterChip
                  key={pl}
                  label={pl}
                  active={tierPlan === pl}
                  onPress={() => setTierPlan(tierPlan === pl ? 'All' : pl)}
                  left={<Image source={PLAN_LOGOS[pl]} style={{ width: 14, height: 14 }} contentFit="contain" />}
                />
              ))}
            </ChipRail>
          ) : (
            <ChipRail>
              {(['All', 'Vocal', 'Dance', 'Visual', 'Assist'] as const).map((at) => (
                <FilterChip key={at} label={at} active={tierAttr === at} onPress={() => setTierAttr(at)} />
              ))}
            </ChipRail>
          )}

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
                      const uri = resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl);
                      const title = pickLangText(settings.lang, p.titleEn, p.titleJp);
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => nav.push({ name: 'pIdol', id: p.id })}
                          style={[
                            styles.tierPidolCard,
                            { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline },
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
          {/* Selected Idol Selector */}
          <Pressable
            onPress={() => {
              setBuildPickerQuery('');
              setBuildPickerOpen(true);
            }}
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
              return (
                <>
                  <IdolAvatar idolId={buildRec.pIdol.idolId} color={idl?.color} size={46} />
                  <View style={{ flex: 1, gap: 2 }}>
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
                      {idl ? pickLangText(settings.lang, idl.en, idl.nameJp) : ''} · {buildRec.pIdol.recommendedEffect}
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

          {/* Quick-Switch Top Meta P-Idols */}
          <ChipRail>
            {quickPickPIdols.map((p) => {
              const idl = idolById.get(p.idolId);
              const active = p.id === buildRec.pIdol.id;
              return (
                <FilterChip
                  key={p.id}
                  label={`${idl ? idl.en.split(' ')[0] : ''} · ${p.titleEn.slice(0, 12)}`}
                  active={active}
                  onPress={() => setBuildPIdolId(p.id)}
                  left={IDOL_ICONS[p.idolId] ? <Image source={IDOL_ICONS[p.idolId]} style={styles.chipFace} contentFit="cover" /> : undefined}
                />
              );
            })}
          </ChipRail>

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
              { value: 'glossary', label: 'Glossary' },
            ]}
          />

          {tipsSub === 'choices' ? (
            <>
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
                  onPress={() => {
                    setPickQuery('');
                    setPickSlot('A');
                  }}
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
                  onPress={() => {
                    setPickQuery('');
                    setPickSlot('B');
                  }}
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
            <View style={[styles.cardTight, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
              {IDOLS.filter((i) => i.id !== 14).map((idl, i) => {
                const firstPIdol = P_IDOLS.find((p) => p.idolId === idl.id);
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
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {tipsSub === 'glossary' ? (
            <>
              <TextInput
                value={glossaryQuery}
                onChangeText={setGlossaryQuery}
                placeholder="Search Anomaly, Rest Meta, Legend, True End..."
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.searchInput,
                  { backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
                ]}
              />
              <View style={[styles.cardTight, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                {SCENARIOS.map((sc, i) => (
                  <View
                    key={sc.id}
                    style={[{ padding: 12, gap: 4 }, i > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{sc.name}</Text>
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>Cap {sc.cap}</Text>
                    </View>
                    <Text style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>{sc.highlights}</Text>
                  </View>
                ))}
              </View>
              {filteredGlossary.map((g) => (
                <View key={g.id} style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 6 }]}>
                  <RubyText en={g.title} ruby={g.ruby} style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }} />
                  <Text style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 18 }}>{g.body}</Text>
                </View>
              ))}
            </>
          ) : null}
        </>
      ) : null}

      {/* P-Idol Picker Modal for Best Builds */}
      <Modal visible={buildPickerOpen} transparent animationType="slide" onRequestClose={() => setBuildPickerOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setBuildPickerOpen(false)}>
          <Pressable style={[styles.sheetBody, { backgroundColor: theme.surfaceCard }]} onPress={() => {}}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>Pick P-Idol for Build Guide</Text>
              <Pressable onPress={() => setBuildPickerOpen(false)}>
                <X size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
            <TextInput
              value={buildPickerQuery}
              onChangeText={setBuildPickerQuery}
              placeholder="Search idol, card title, or plan..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
              ]}
            />
            <FlatList
              key="guide-pidol-picker"
              data={filteredBuildPIdols}
              keyExtractor={(p) => String(p.id)}
              renderItem={({ item: p }) => {
                const idl = idolById.get(p.idolId);
                const tr = getPIdolTier(p.id);
                return (
                  <Pressable
                    onPress={() => {
                      setBuildPIdolId(p.id);
                      setBuildPickerOpen(false);
                    }}
                    style={[styles.rowItem, { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
                  >
                    <IdolAvatar idolId={p.idolId} color={idl?.color} size={34} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                        {pickLangText(settings.lang, p.titleEn, p.titleJp)}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>
                        {idl ? pickLangText(settings.lang, idl.en, idl.nameJp) : ''} · {p.plan} · {p.recommendedEffect}
                      </Text>
                    </View>
                    {tr ? <TierBadge tier={tr} /> : <RarityBadge rarity={p.rarity} />}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Support Compare Picker Modal */}
      <Modal visible={pickSlot !== null} transparent animationType="slide" onRequestClose={() => setPickSlot(null)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setPickSlot(null)}>
          <Pressable style={[styles.sheetBody, { backgroundColor: theme.surfaceCard }]} onPress={() => {}}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>Pick Support Card {pickSlot}</Text>
            <TextInput
              value={pickQuery}
              onChangeText={setPickQuery}
              placeholder="Filter by name or stat type..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.searchInput,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
              ]}
            />
            <FlatList
              key="guide-support-picker"
              data={filteredPickerSupports}
              keyExtractor={(s) => s.id}
              renderItem={({ item: s }) => (
                <Pressable
                  onPress={() => {
                    if (pickSlot === 'A') setCmpA(s.id);
                    else setCmpB(s.id);
                    setPickSlot(null);
                  }}
                  style={[styles.rowItem, { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
                >
                  <AttrBadge type={s.type} />
                  <Text style={{ flex: 1, fontSize: 13, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                    {pickLangText(settings.lang, s.nameEn, s.nameJp)}
                  </Text>
                  <RarityBadge rarity={s.rarity} />
                </Pressable>
              )}
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Active Deck Pinner Modal */}
      <Modal visible={deckModalOpen} transparent animationType="slide" onRequestClose={() => setDeckModalOpen(false)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setDeckModalOpen(false)}>
          <Pressable style={[styles.sheetBody, { backgroundColor: theme.surfaceCard }]} onPress={() => {}}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>Active Produce Deck</Text>
            <FlatList
              key="guide-deck-picker"
              data={SUPPORT_CARDS.slice(0, 60).map((s) => ({
                id: s.id,
                label: `${s.rarity} · ${pickLangText(settings.lang, s.nameEn, s.nameJp)}`,
              }))}
              keyExtractor={(item) => item.id}
              ItemSeparatorComponent={() => <View style={{ height: 7 }} />}
              renderItem={({ item }) => {
                const on = pinnedDeck.includes(item.id);
                return (
                  <Pressable
                    onPress={() => togglePinDeck(item.id)}
                    style={[
                      styles.deckRow,
                      {
                        backgroundColor: on ? theme.brandTint : theme.surfaceElevated,
                        borderColor: on ? theme.brand : theme.borderHairline,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: on ? theme.brandInk : theme.textPrimary }}>
                      {on ? '✓ ' : '○ '}
                      {item.label}
                    </Text>
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 30, gap: 11 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  sub: { fontSize: 11.5, marginTop: 1 },
  gearBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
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
  chipFace: { width: 16, height: 16, borderRadius: 8 },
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
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheetBody: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, gap: 10, maxHeight: '78%' },
  deckRow: { padding: 12, borderRadius: 12, borderWidth: 1 },
});
