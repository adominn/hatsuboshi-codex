import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowDown, ArrowUp, ArrowUpDown, Check, Maximize2, RotateCcw, SlidersHorizontal, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CollectionView } from '../components/CollectionView';
import { AttrBadge, AttrIcon, EffectBadge, GakumasSkillCardArt, PIdolLevelStrip, PlanBadge, RarityBadge, SsrTopAccent, SupportLbDiamonds } from '../components/GakumasBadges';
import { GakumasRichText } from '../components/GakumasRichText';
import { RubyText } from '../components/RubyText';
import { ChipRail, FilterChip, SegmentedControl, UnderlineTabs } from '../components/SegmentedControl';
import { SortSheetModal } from '../components/SortSheetModal';
import { useApp } from '../context/AppContext';
import {
  EFFECT_ICONS,
  EFFECT_META,
  IDOL_ICONS,
  normalizeEffectTag,
  pickLangSub,
  pickLangText,
  PLAN_EFFECT_OPTIONS,
  PLAN_LOGOS,
  resolvePackImage,
  resolveSkillCardIcon,
} from '../data/assets';
import { BASE_SKILL_CARDS, idolById, IDOLS, P_DRINKS, P_IDOLS, P_ITEMS, SUPPORT_CARDS } from '../data/catalog';
import { CHALLENGE_ITEMS } from '../data/curated';
import { matchesSearch } from '../lib/search';
import {
  PDRINK_SORT_OPTIONS,
  PDrinkSortKey,
  PIDOL_SORT_OPTIONS,
  pIdolSortHint,
  PIdolSortKey,
  PITEM_SORT_OPTIONS,
  PItemSortKey,
  SKILL_SORT_OPTIONS,
  SkillSortKey,
  SortDir,
  sortPDrinks,
  sortPIdols,
  sortPItems,
  sortSkillCards,
  sortSupportCards,
  SUPPORT_SORT_OPTIONS,
  SupportSortKey,
} from '../lib/sorting';
import { AttrType, EffectTag, PlanType, RarityType } from '../types/gakumas';
import { DexSubTab, NavigationActions } from '../types/navigation';

const SEARCH_PLACEHOLDERS: Record<DexSubTab, string> = {
  box: 'Search My Collection...',
  pidols: 'Search P-Idols...',
  supports: 'Search Support Cards...',
  skills: 'Search Skill Cards...',
  items: 'Search P-Items...',
  drinks: 'Search P-Drinks...',
  challenge: 'Challenge P-Items',
};

const PLAYABLE_IDOLS = IDOLS.filter((i) => i.id !== 14);

export function DexScreen({
  subTab,
  onChangeSubTab,
  nav,
}: {
  subTab: DexSubTab;
  onChangeSubTab: (s: DexSubTab) => void;
  nav: NavigationActions;
}) {
  const { settings, theme, openLightbox, collection } = useApp();
  const [query, setQuery] = useState('');
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [ownFilter, setOwnFilter] = useState<'All' | 'Owned' | 'Missing'>('All');

  const [pIdolSort, setPIdolSort] = useState<{ key: PIdolSortKey; dir: SortDir }>({ key: 'releaseDate', dir: 'desc' });
  const [supportSort, setSupportSort] = useState<{ key: SupportSortKey; dir: SortDir }>({ key: 'releaseDate', dir: 'desc' });
  const [skillSort, setSkillSort] = useState<{ key: SkillSortKey; dir: SortDir }>({ key: 'rarity', dir: 'desc' });
  const [pItemSort, setPItemSort] = useState<{ key: PItemSortKey; dir: SortDir }>({ key: 'rarity', dir: 'desc' });
  const [pDrinkSort, setPDrinkSort] = useState<{ key: PDrinkSortKey; dir: SortDir }>({ key: 'rarity', dir: 'desc' });

  const [planFilter, setPlanFilter] = useState<'All' | PlanType>('All');
  const [rarityFilter, setRarityFilter] = useState<'All' | RarityType>('All');
  const [idolFilter, setIdolFilter] = useState<number | null>(null);
  const [effectFilter, setEffectFilter] = useState<'All' | EffectTag>('All');
  const [poolFilter, setPoolFilter] = useState<'All' | 'Limited' | 'Permanent' | 'Event'>('All');
  const [attrFilter, setAttrFilter] = useState<'All' | AttrType>('All');
  const [skillCat, setSkillCat] = useState<'All' | 'Active' | 'Mental' | 'LR'>('All');
  const [sourceFilter, setSourceFilter] = useState<'All' | 'produce' | 'pIdol' | 'pSupport'>('All');
  const [supMeta, setSupMeta] = useState('All');
  const [challengeVar, setChallengeVar] = useState<Record<string, 'original' | 'red' | 'purple'>>({
    'ch-gripper': 'original',
    'ch-heels': 'red',
    'ch-ball': 'purple',
  });

  // Context-aware Plan -> Plan Power / Effect options (e.g. Logic -> Good Impression, Motivation)
  const visibleEffectOptions = useMemo<EffectTag[]>(() => {
    const base = PLAN_EFFECT_OPTIONS[planFilter] || PLAN_EFFECT_OPTIONS.All;
    if (subTab === 'skills' || subTab === 'items' || subTab === 'drinks') {
      return [...base, 'Shield', 'Extra Play'];
    }
    return base;
  }, [planFilter, subTab]);

  const handleSelectPlan = (nextPlan: 'All' | PlanType) => {
    setPlanFilter(nextPlan);
    if (effectFilter !== 'All') {
      const allowed = new Set<EffectTag>([
        ...(PLAN_EFFECT_OPTIONS[nextPlan] || PLAN_EFFECT_OPTIONS.All),
        ...(subTab === 'skills' || subTab === 'items' || subTab === 'drinks' ? (['Shield', 'Extra Play'] as EffectTag[]) : []),
      ]);
      if (!allowed.has(effectFilter)) {
        setEffectFilter('All');
      }
    }
  };

  const activeFilterTags = useMemo(() => {
    const tags: Array<{ key: string; label: string; clear: () => void }> = [];
    if ((subTab === 'pidols' || subTab === 'supports') && idolFilter !== null) {
      const idl = idolById.get(idolFilter);
      tags.push({
        key: 'idol',
        label: idl ? pickLangText(settings.lang, idl.en.split(' ')[0], idl.nameJp) : `Idol #${idolFilter}`,
        clear: () => setIdolFilter(null),
      });
    }
    if (rarityFilter !== 'All') {
      tags.push({ key: 'rar', label: rarityFilter, clear: () => setRarityFilter('All') });
    }
    if (planFilter !== 'All') {
      tags.push({ key: 'plan', label: planFilter, clear: () => handleSelectPlan('All') });
    }
    if (effectFilter !== 'All') {
      tags.push({ key: 'eff', label: effectFilter, clear: () => setEffectFilter('All') });
    }
    if ((subTab === 'pidols' || subTab === 'supports') && ownFilter !== 'All') {
      tags.push({ key: 'own', label: ownFilter, clear: () => setOwnFilter('All') });
    }
    if ((subTab === 'pidols' || subTab === 'supports') && poolFilter !== 'All') {
      tags.push({ key: 'pool', label: poolFilter, clear: () => setPoolFilter('All') });
    }
    if (subTab === 'supports' && attrFilter !== 'All') {
      tags.push({ key: 'attr', label: attrFilter, clear: () => setAttrFilter('All') });
    }
    if (subTab === 'supports' && supMeta !== 'All') {
      tags.push({ key: 'meta', label: supMeta, clear: () => setSupMeta('All') });
    }
    if (subTab === 'skills' && skillCat !== 'All') {
      tags.push({ key: 'cat', label: skillCat === 'LR' ? 'Legend LR' : skillCat, clear: () => setSkillCat('All') });
    }
    if ((subTab === 'skills' || subTab === 'items') && sourceFilter !== 'All') {
      const lbl = sourceFilter === 'produce' ? 'Produce' : sourceFilter === 'pIdol' ? 'Idol Unique' : 'Support';
      tags.push({ key: 'src', label: lbl, clear: () => setSourceFilter('All') });
    }
    return tags;
  }, [subTab, idolFilter, rarityFilter, planFilter, effectFilter, ownFilter, poolFilter, attrFilter, supMeta, skillCat, sourceFilter, settings.lang]);

  const resetFilters = () => {
    setPlanFilter('All');
    setRarityFilter('All');
    setIdolFilter(null);
    setEffectFilter('All');
    setOwnFilter('All');
    setPoolFilter('All');
    setAttrFilter('All');
    setSupMeta('All');
    setSkillCat('All');
    setSourceFilter('All');
  };

  const filteredPIdols = useMemo(() => {
    const q = query.trim();
    const list = P_IDOLS.filter((p) => {
      if (planFilter !== 'All' && p.plan !== planFilter) return false;
      if (rarityFilter !== 'All' && p.rarity !== rarityFilter) return false;
      if (idolFilter !== null && p.idolId !== idolFilter) return false;
      if (effectFilter !== 'All' && normalizeEffectTag(p.recommendedEffect) !== effectFilter) return false;
      if (poolFilter === 'Limited' && !p.isLimited) return false;
      if (poolFilter === 'Permanent' && p.isLimited) return false;
      if (ownFilter === 'Owned' && !collection.pIdols[String(p.id)]) return false;
      if (ownFilter === 'Missing' && (Boolean(collection.pIdols[String(p.id)]) || p.isPreview)) return false;
      if (!q) return true;
      const idol = idolById.get(p.idolId);
      return matchesSearch(q, [p.titleEn, p.titleJp, idol?.en, idol?.nameJp, p.recommendedEffect, p.plan]);
    });
    return sortPIdols(list, pIdolSort.key, pIdolSort.dir, settings.lang);
  }, [query, planFilter, rarityFilter, idolFilter, effectFilter, poolFilter, ownFilter, collection.pIdols, pIdolSort, settings.lang]);

  const filteredSupports = useMemo(() => {
    const q = query.trim();
    const list = SUPPORT_CARDS.filter((s) => {
      if (planFilter !== 'All' && s.plan !== planFilter) return false;
      if (rarityFilter !== 'All' && s.rarity !== rarityFilter) return false;
      if (attrFilter !== 'All' && s.type !== attrFilter) return false;
      if (idolFilter !== null && !(s.characterIds || []).includes(idolFilter)) return false;
      if (poolFilter !== 'All' && s.availability !== poolFilter) return false;
      if (supMeta !== 'All' && !s.metaTags.includes(supMeta)) return false;
      if (effectFilter !== 'All' && !(s.effectTags || []).includes(effectFilter)) return false;
      if (ownFilter === 'Owned' && !collection.supports[s.id]) return false;
      if (ownFilter === 'Missing' && Boolean(collection.supports[s.id])) return false;
      if (!q) return true;
      const chars = (s.characterIds || []).flatMap((cid) => {
        const idl = idolById.get(cid);
        return idl ? [idl.en, idl.nameJp] : [];
      });
      return matchesSearch(q, [
        s.nameEn,
        s.nameJp,
        s.type,
        s.plan,
        ...s.metaTags,
        ...s.passives.map((ps) => ps.label),
        ...chars,
      ]);
    });
    return sortSupportCards(list, supportSort.key, supportSort.dir, settings.lang);
  }, [query, planFilter, rarityFilter, attrFilter, idolFilter, poolFilter, supMeta, effectFilter, ownFilter, collection.supports, supportSort, settings.lang]);

  const filteredSkills = useMemo(() => {
    const q = query.trim();
    const list = BASE_SKILL_CARDS.filter((s) => {
      if (skillCat === 'LR' && s.rarity !== 'LR') return false;
      if ((skillCat === 'Active' || skillCat === 'Mental') && s.category !== skillCat) return false;
      if (sourceFilter !== 'All' && s.sourceType !== sourceFilter) return false;
      if (planFilter !== 'All' && s.plan !== planFilter) return false;
      if (rarityFilter !== 'All' && s.rarity !== rarityFilter) return false;
      if (effectFilter !== 'All' && !(s.effectTags || []).includes(effectFilter)) return false;
      if (!q) return true;
      return matchesSearch(q, [s.nameEn, s.nameJp, s.descriptionEn, s.descriptionJp, s.plan, ...(s.effectTags || [])]);
    });
    return sortSkillCards(list, skillSort.key, skillSort.dir, settings.lang);
  }, [query, planFilter, rarityFilter, skillCat, sourceFilter, effectFilter, skillSort, settings.lang]);

  const filteredItems = useMemo(() => {
    const q = query.trim();
    const list = P_ITEMS.filter((it) => {
      if (planFilter !== 'All' && it.plan !== planFilter) return false;
      if (rarityFilter !== 'All' && it.rarity !== rarityFilter) return false;
      if (sourceFilter !== 'All' && it.sourceType !== sourceFilter) return false;
      if (effectFilter !== 'All' && !(it.effectTags || []).includes(effectFilter)) return false;
      if (!q) return true;
      return matchesSearch(q, [it.nameEn, it.nameJp, it.descriptionEn, it.descriptionJp, it.plan, ...(it.effectTags || [])]);
    });
    return sortPItems(list, pItemSort.key, pItemSort.dir, settings.lang);
  }, [query, planFilter, rarityFilter, sourceFilter, effectFilter, pItemSort, settings.lang]);

  const filteredDrinks = useMemo(() => {
    const q = query.trim();
    const list = P_DRINKS.filter((d) => {
      if (planFilter !== 'All' && d.plan !== planFilter) return false;
      if (rarityFilter !== 'All' && d.rarity !== rarityFilter) return false;
      if (effectFilter !== 'All' && !(d.effectTags || []).includes(effectFilter)) return false;
      if (!q) return true;
      return matchesSearch(q, [d.nameEn, d.nameJp, d.descriptionEn, d.descriptionJp, d.plan, ...(d.effectTags || [])]);
    });
    return sortPDrinks(list, pDrinkSort.key, pDrinkSort.dir, settings.lang);
  }, [query, planFilter, rarityFilter, effectFilter, pDrinkSort, settings.lang]);

  const activeSortInfo = useMemo(() => {
    if (subTab === 'pidols') {
      const opt = PIDOL_SORT_OPTIONS.find((o) => o.key === pIdolSort.key) || PIDOL_SORT_OPTIONS[0];
      return {
        label: opt.label,
        dir: pIdolSort.dir,
        isCustom: pIdolSort.key !== 'releaseDate' || pIdolSort.dir !== 'desc',
        flip: () => setPIdolSort((prev) => ({ ...prev, dir: prev.dir === 'desc' ? 'asc' : 'desc' })),
      };
    }
    if (subTab === 'supports') {
      const opt = SUPPORT_SORT_OPTIONS.find((o) => o.key === supportSort.key) || SUPPORT_SORT_OPTIONS[0];
      return {
        label: opt.label,
        dir: supportSort.dir,
        isCustom: supportSort.key !== 'releaseDate' || supportSort.dir !== 'desc',
        flip: () => setSupportSort((prev) => ({ ...prev, dir: prev.dir === 'desc' ? 'asc' : 'desc' })),
      };
    }
    if (subTab === 'skills') {
      const opt = SKILL_SORT_OPTIONS.find((o) => o.key === skillSort.key) || SKILL_SORT_OPTIONS[0];
      return {
        label: opt.label,
        dir: skillSort.dir,
        isCustom: skillSort.key !== 'rarity' || skillSort.dir !== 'desc',
        flip: () => setSkillSort((prev) => ({ ...prev, dir: prev.dir === 'desc' ? 'asc' : 'desc' })),
      };
    }
    if (subTab === 'items') {
      const opt = PITEM_SORT_OPTIONS.find((o) => o.key === pItemSort.key) || PITEM_SORT_OPTIONS[0];
      return {
        label: opt.label,
        dir: pItemSort.dir,
        isCustom: pItemSort.key !== 'rarity' || pItemSort.dir !== 'desc',
        flip: () => setPItemSort((prev) => ({ ...prev, dir: prev.dir === 'desc' ? 'asc' : 'desc' })),
      };
    }
    const opt = PDRINK_SORT_OPTIONS.find((o) => o.key === pDrinkSort.key) || PDRINK_SORT_OPTIONS[0];
    return {
      label: opt.label,
      dir: pDrinkSort.dir,
      isCustom: pDrinkSort.key !== 'rarity' || pDrinkSort.dir !== 'desc',
      flip: () => setPDrinkSort((prev) => ({ ...prev, dir: prev.dir === 'desc' ? 'asc' : 'desc' })),
    };
  }, [subTab, pIdolSort, supportSort, skillSort, pItemSort, pDrinkSort]);

  const currentCount =
    subTab === 'pidols'
      ? filteredPIdols.length
      : subTab === 'supports'
      ? filteredSupports.length
      : subTab === 'skills'
      ? filteredSkills.length
      : subTab === 'items'
      ? filteredItems.length
      : filteredDrinks.length;

  const dexTabStrip = (
    <View style={{ marginHorizontal: -14 }}>
      <UnderlineTabs<DexSubTab>
        scrollable
        value={subTab}
        onChange={onChangeSubTab}
        options={[
          { value: 'box', label: 'My Box' },
          { value: 'pidols', label: 'P-Idols' },
          { value: 'supports', label: 'Supports' },
          { value: 'skills', label: 'Skills' },
          { value: 'items', label: 'P-Items' },
          { value: 'drinks', label: 'P-Drinks' },
          { value: 'challenge', label: 'Challenge' },
        ]}
      />
    </View>
  );

  const header = (
    <View style={{ gap: 9, paddingBottom: 10 }}>
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>Dex</Text>
          <Text style={[styles.sub, { color: theme.textMuted }]}>
            {subTab === 'pidols'
              ? `${filteredPIdols.length} of ${P_IDOLS.length} P-Idols`
              : subTab === 'supports'
              ? `${filteredSupports.length} of ${SUPPORT_CARDS.length} Support Cards`
              : subTab === 'skills'
              ? `${filteredSkills.length} Skill Cards · PLv.${settings.plv}`
              : subTab === 'items'
              ? `${filteredItems.length} of ${P_ITEMS.length} P-Items`
              : subTab === 'drinks'
              ? `${filteredDrinks.length} of ${P_DRINKS.length} P-Drinks`
              : 'Master & Legend Challenge Items'}
          </Text>
        </View>
      </View>

      {/* Main Dex Sub-Tab Switcher (Clean Underline Tabs!) */}
      {dexTabStrip}

      {/* Compact Search + Sort + Filter Bar (Single Row, No Stacked Chips!) */}
      {subTab !== 'challenge' ? (
        <View style={styles.searchRow}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={SEARCH_PLACEHOLDERS[subTab]}
            placeholderTextColor={theme.textMuted}
            style={[
              styles.searchInput,
              { flex: 1, backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
            ]}
          />
          <Pressable
            onPress={() => setSortOpen(true)}
            style={[
              styles.sortBtn,
              {
                backgroundColor: activeSortInfo.isCustom ? theme.brandTint : theme.surfaceCard,
                borderColor: activeSortInfo.isCustom ? theme.brand : theme.borderControl,
              },
            ]}
          >
            <ArrowUpDown size={15} color={activeSortInfo.isCustom ? theme.brandInk : theme.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => setFilterOpen(true)}
            style={[
              styles.filterBtn,
              {
                backgroundColor: activeFilterTags.length > 0 ? theme.brand : theme.surfaceCard,
                borderColor: activeFilterTags.length > 0 ? theme.brand : theme.borderControl,
              },
            ]}
          >
            <SlidersHorizontal size={15} color={activeFilterTags.length > 0 ? '#FFFFFF' : theme.textPrimary} />
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: activeFilterTags.length > 0 ? '#FFFFFF' : theme.textPrimary }}>
              Filter{activeFilterTags.length > 0 ? ` (${activeFilterTags.length})` : ''}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Quick Inline Plan Rail (Sense · Logic · Anomaly · Free) right below Search! */}
      {subTab !== 'challenge' ? (
        <ChipRail>
          <FilterChip label="All Plans" active={planFilter === 'All'} onPress={() => handleSelectPlan('All')} />
          {(subTab === 'pidols'
            ? (['Sense', 'Logic', 'Anomaly'] as PlanType[])
            : (['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[])
          ).map((pl) => (
            <FilterChip
              key={pl}
              label={pl}
              active={planFilter === pl}
              onPress={() => handleSelectPlan(planFilter === pl ? 'All' : pl)}
              left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
            />
          ))}
        </ChipRail>
      ) : null}

      {/* Only show compact active sort/filter pills when non-default sort or filters are applied */}
      {subTab !== 'challenge' && (activeFilterTags.length > 0 || activeSortInfo.isCustom) ? (
        <ChipRail>
          {activeSortInfo.isCustom ? (
            <Pressable
              onPress={activeSortInfo.flip}
              style={[styles.activeTag, { backgroundColor: theme.surfaceCard, borderColor: theme.brand }]}
            >
              {activeSortInfo.dir === 'desc' ? (
                <ArrowDown size={12} color={theme.brandInk} />
              ) : (
                <ArrowUp size={12} color={theme.brandInk} />
              )}
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>
                {activeSortInfo.label}
              </Text>
            </Pressable>
          ) : null}
          {activeFilterTags.map((t) => (
            <Pressable
              key={t.key}
              onPress={t.clear}
              style={[styles.activeTag, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>{t.label}</Text>
              <X size={12} color={theme.brandInk} />
            </Pressable>
          ))}
          {activeFilterTags.length > 0 ? (
            <Pressable
              onPress={resetFilters}
              style={[styles.activeTag, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
            >
              <RotateCcw size={11} color={theme.textSecondary} />
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textSecondary }}>Clear</Text>
            </Pressable>
          ) : null}
        </ChipRail>
      ) : null}
    </View>
  );

  // Clean Bottom Sheet Filter Modal
  const filterModal = (
    <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}>
      <Pressable style={styles.sheetBackdrop} onPress={() => setFilterOpen(false)}>
        <Pressable style={[styles.sheetBody, { backgroundColor: theme.surfaceCard }]} onPress={() => {}}>
          <View style={styles.sheetHead}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
              Filter {subTab === 'pidols' ? 'P-Idols' : subTab === 'supports' ? 'Support Cards' : subTab === 'skills' ? 'Skill Cards' : subTab === 'items' ? 'P-Items' : 'P-Drinks'}
            </Text>
            <Pressable onPress={() => setFilterOpen(false)} style={styles.sheetClose}>
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 10 }}>
            {/* Ownership Filter (P-Idols & Supports) */}
            {subTab === 'pidols' || subTab === 'supports' ? (
              <View style={styles.filterSec}>
                <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>MY COLLECTION</Text>
                <View style={styles.wrapChips}>
                  {(['All', 'Owned', 'Missing'] as const).map((ow) => (
                    <FilterChip key={ow} label={ow} active={ownFilter === ow} onPress={() => setOwnFilter(ow)} />
                  ))}
                </View>
              </View>
            ) : null}

            {/* Character / Idol (P-Idols & Supports) */}
            {subTab === 'pidols' || subTab === 'supports' ? (
              <View style={styles.filterSec}>
                <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>CHARACTER</Text>
                <View style={styles.wrapChips}>
                  <FilterChip label="All Idols" active={idolFilter === null} onPress={() => setIdolFilter(null)} />
                  {PLAYABLE_IDOLS.map((idl) => (
                    <FilterChip
                      key={idl.id}
                      label={settings.lang === 'ruby' ? idl.nameJp.split(' ').pop() || idl.nameJp : idl.en.split(' ')[0]}
                      active={idolFilter === idl.id}
                      onPress={() => setIdolFilter(idolFilter === idl.id ? null : idl.id)}
                      left={
                        IDOL_ICONS[idl.id] ? (
                          <Image source={IDOL_ICONS[idl.id]} style={styles.chipFace} contentFit="cover" />
                        ) : undefined
                      }
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* Rarity / Tier */}
            <View style={styles.filterSec}>
              <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>TIER / RARITY</Text>
              <View style={styles.wrapChips}>
                {(['All', 'SSR', 'SR', 'R'] as const).map((r) => (
                  <FilterChip
                    key={r}
                    label={r === 'All' ? 'All Tiers' : r}
                    active={rarityFilter === r}
                    onPress={() => setRarityFilter(r)}
                  />
                ))}
              </View>
            </View>

            {/* Plan */}
            <View style={styles.filterSec}>
              <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>PLAN</Text>
              <View style={styles.wrapChips}>
                <FilterChip label="All Plans" active={planFilter === 'All'} onPress={() => handleSelectPlan('All')} />
                {(subTab === 'pidols' ? (['Sense', 'Logic', 'Anomaly'] as PlanType[]) : (['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[])).map((pl) => (
                  <FilterChip
                    key={pl}
                    label={pl}
                    active={planFilter === pl}
                    onPress={() => handleSelectPlan(planFilter === pl ? 'All' : pl)}
                    left={<Image source={PLAN_LOGOS[pl]} style={{ width: 15, height: 15 }} contentFit="contain" />}
                  />
                ))}
              </View>
            </View>

            {/* Context-Aware Plan Power / Effect Filter with Official Gakumas Logos! */}
            <View style={styles.filterSec}>
              <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>
                {planFilter === 'All' || planFilter === 'Free'
                  ? 'PLAN POWER / EFFECT'
                  : `${planFilter.toUpperCase()} PLAN POWER`}
              </Text>
              <View style={styles.wrapChips}>
                <FilterChip label="All" active={effectFilter === 'All'} onPress={() => setEffectFilter('All')} />
                {visibleEffectOptions.map((ef) => {
                  const meta = EFFECT_META[ef];
                  return (
                    <FilterChip
                      key={ef}
                      label={ef}
                      active={effectFilter === ef}
                      onPress={() => setEffectFilter(effectFilter === ef ? 'All' : ef)}
                      left={
                        <View style={[styles.effChipIcon, { backgroundColor: meta.color }]}>
                          <Image source={EFFECT_ICONS[ef]} style={{ width: 11, height: 11 }} contentFit="contain" />
                        </View>
                      }
                    />
                  );
                })}
              </View>
            </View>

            {/* Card Source Filter (Skills & P-Items) */}
            {subTab === 'skills' || subTab === 'items' ? (
              <View style={styles.filterSec}>
                <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>SOURCE</Text>
                <View style={styles.wrapChips}>
                  {(
                    [
                      ['All', 'All Sources'],
                      ['produce', 'Produce Pool'],
                      ['pIdol', 'Idol Unique'],
                      ['pSupport', 'Support Card'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <FilterChip
                      key={val}
                      label={lbl}
                      active={sourceFilter === val}
                      onPress={() => setSourceFilter(val)}
                    />
                  ))}
                </View>
              </View>
            ) : null}

            {/* P-Idol Pool */}
            {subTab === 'pidols' ? (
              <View style={styles.filterSec}>
                <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>AVAILABILITY</Text>
                <View style={styles.wrapChips}>
                  {(['All', 'Limited', 'Permanent'] as const).map((pl) => (
                    <FilterChip key={pl} label={pl} active={poolFilter === pl} onPress={() => setPoolFilter(pl)} />
                  ))}
                </View>
              </View>
            ) : null}

            {/* Support Stat Type (Official Icons!), Meta & Pool */}
            {subTab === 'supports' ? (
              <>
                <View style={styles.filterSec}>
                  <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>STAT TYPE</Text>
                  <View style={styles.wrapChips}>
                    <FilterChip label="All" active={attrFilter === 'All'} onPress={() => setAttrFilter('All')} />
                    {(['Vocal', 'Dance', 'Visual', 'Assist'] as AttrType[]).map((at) => {
                      const col = at === 'Vocal' ? theme.vo : at === 'Dance' ? theme.da : at === 'Visual' ? theme.vi : theme.as;
                      return (
                        <FilterChip
                          key={at}
                          label={at}
                          active={attrFilter === at}
                          onPress={() => setAttrFilter(attrFilter === at ? 'All' : at)}
                          left={<AttrIcon type={at} color={attrFilter === at ? theme.brandInk : col} size={14} />}
                        />
                      );
                    })}
                  </View>
                </View>
                <View style={styles.filterSec}>
                  <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>SKILL / META TAG</Text>
                  <View style={styles.wrapChips}>
                    {(['All', 'Rest Meta', 'SP Rate', 'Stat Gain', 'Stamina Heal', 'P-Point / Shop', 'Card Delete', 'Card Upgrade'] as const).map((mt) => (
                      <FilterChip key={mt} label={mt} active={supMeta === mt} onPress={() => setSupMeta(mt)} />
                    ))}
                  </View>
                </View>
                <View style={styles.filterSec}>
                  <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>POOL</Text>
                  <View style={styles.wrapChips}>
                    {(['All', 'Limited', 'Event', 'Permanent'] as const).map((pl) => (
                      <FilterChip key={pl} label={pl} active={poolFilter === pl} onPress={() => setPoolFilter(pl)} />
                    ))}
                  </View>
                </View>
              </>
            ) : null}

            {/* Skill Category */}
            {subTab === 'skills' ? (
              <View style={styles.filterSec}>
                <Text style={[styles.filterSecLabel, { color: theme.textMuted }]}>CATEGORY</Text>
                <View style={styles.wrapChips}>
                  {(['All', 'Active', 'Mental', 'LR'] as const).map((c) => (
                    <FilterChip key={c} label={c === 'LR' ? 'Legend LR' : c} active={skillCat === c} onPress={() => setSkillCat(c)} />
                  ))}
                </View>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.sheetFooter}>
            <Pressable
              onPress={resetFilters}
              style={[styles.sheetBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Reset All</Text>
            </Pressable>
            <Pressable
              onPress={() => setFilterOpen(false)}
              style={[styles.sheetBtn, { flex: 1.5, backgroundColor: theme.brand, borderColor: theme.brand }]}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>Show {currentCount} Results</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );

  const sortModal =
    subTab === 'pidols' ? (
      <SortSheetModal
        visible={sortOpen}
        title="Sort P-Idols"
        options={PIDOL_SORT_OPTIONS}
        activeKey={pIdolSort.key}
        activeDir={pIdolSort.dir}
        defaultKey="releaseDate"
        defaultDir="desc"
        onSelect={(key, dir) => setPIdolSort({ key, dir })}
        onToggleDir={(dir) => setPIdolSort((prev) => ({ ...prev, dir }))}
        onReset={() => setPIdolSort({ key: 'releaseDate', dir: 'desc' })}
        onClose={() => setSortOpen(false)}
      />
    ) : subTab === 'supports' ? (
      <SortSheetModal
        visible={sortOpen}
        title="Sort Support Cards"
        options={SUPPORT_SORT_OPTIONS}
        activeKey={supportSort.key}
        activeDir={supportSort.dir}
        defaultKey="releaseDate"
        defaultDir="desc"
        onSelect={(key, dir) => setSupportSort({ key, dir })}
        onToggleDir={(dir) => setSupportSort((prev) => ({ ...prev, dir }))}
        onReset={() => setSupportSort({ key: 'releaseDate', dir: 'desc' })}
        onClose={() => setSortOpen(false)}
      />
    ) : subTab === 'skills' ? (
      <SortSheetModal
        visible={sortOpen}
        title="Sort Skill Cards"
        options={SKILL_SORT_OPTIONS}
        activeKey={skillSort.key}
        activeDir={skillSort.dir}
        defaultKey="rarity"
        defaultDir="desc"
        onSelect={(key, dir) => setSkillSort({ key, dir })}
        onToggleDir={(dir) => setSkillSort((prev) => ({ ...prev, dir }))}
        onReset={() => setSkillSort({ key: 'rarity', dir: 'desc' })}
        onClose={() => setSortOpen(false)}
      />
    ) : subTab === 'items' ? (
      <SortSheetModal
        visible={sortOpen}
        title="Sort P-Items"
        options={PITEM_SORT_OPTIONS}
        activeKey={pItemSort.key}
        activeDir={pItemSort.dir}
        defaultKey="rarity"
        defaultDir="desc"
        onSelect={(key, dir) => setPItemSort({ key, dir })}
        onToggleDir={(dir) => setPItemSort((prev) => ({ ...prev, dir }))}
        onReset={() => setPItemSort({ key: 'rarity', dir: 'desc' })}
        onClose={() => setSortOpen(false)}
      />
    ) : subTab === 'drinks' ? (
      <SortSheetModal
        visible={sortOpen}
        title="Sort P-Drinks"
        options={PDRINK_SORT_OPTIONS}
        activeKey={pDrinkSort.key}
        activeDir={pDrinkSort.dir}
        defaultKey="rarity"
        defaultDir="desc"
        onSelect={(key, dir) => setPDrinkSort({ key, dir })}
        onToggleDir={(dir) => setPDrinkSort((prev) => ({ ...prev, dir }))}
        onReset={() => setPDrinkSort({ key: 'rarity', dir: 'desc' })}
        onClose={() => setSortOpen(false)}
      />
    ) : null;

  // 0. MY COLLECTION BOX
  if (subTab === 'box') {
    const ownedP = Object.keys(collection.pIdols).length;
    const ownedS = Object.keys(collection.supports).length;
    const boxTopHeader = (
      <View style={{ gap: 9 }}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>Dex</Text>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              {ownedP} P-Idols · {ownedS} Support Cards in My Box
            </Text>
          </View>
        </View>
        {dexTabStrip}
      </View>
    );
    return <CollectionView topHeader={boxTopHeader} nav={nav} />;
  }

  // 1. P-IDOLS
  if (subTab === 'pidols') {
    return (
      <>
        <FlatList
          key="dex-pidols-2col"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.listPad}
          data={filteredPIdols}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={{ gap: 10 }}
          ListHeaderComponent={header}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          renderItem={({ item: p }) => {
            const idol = idolById.get(p.idolId);
            const ownedP = collection.pIdols[String(p.id)];
            const preferredArt = settings.defaultArt === 'awakened' && p.hdAwakenedPath ? p.hdAwakenedPath : p.hdBasePath;
            const cardUri = resolvePackImage(settings.hdPackBaseUrl, preferredArt, p.portraitUrl);
            const displayTitle = pickLangText(settings.lang, p.titleEn, p.titleJp);
            const subJp = pickLangSub(settings.lang, p.titleEn, p.titleJp);
            const idolName = idol ? pickLangText(settings.lang, idol.en, idol.nameJp) : `Idol #${p.idolId}`;
            const sortMetric =
              pIdolSort.key !== 'releaseDate' || pIdolSort.dir !== 'desc'
                ? pIdolSortHint(p, pIdolSort.key)
                : null;
            return (
              <Pressable
                onPress={() => nav.push({ name: 'pIdol', id: p.id })}
                style={[styles.fullCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              >
                <SsrTopAccent rarity={p.rarity} />
                <View style={[styles.pidolFullArt, { backgroundColor: `${idol?.color || theme.brand}22`, borderBottomColor: idol?.color || theme.brand }]}>
                  <Image
                    source={{ uri: cardUri }}
                    placeholder={IDOL_ICONS[p.idolId]}
                    placeholderContentFit="contain"
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    contentPosition="top"
                    cachePolicy="memory-disk"
                    transition={140}
                  />
                  <LinearGradient
                    colors={['rgba(0,0,0,0.22)', 'rgba(0,0,0,0.02)', 'rgba(0,0,0,0.62)']}
                    locations={[0, 0.48, 1]}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.artCornerTop}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <RarityBadge rarity={p.rarity} />
                      {ownedP ? <PIdolLevelStrip stLv={ownedP.stLv} bloomLb={ownedP.bloomLb} /> : null}
                    </View>
                    <PlanBadge plan={p.plan} iconOnly />
                  </View>
                  <View style={styles.artCornerBottom}>
                    <EffectBadge effect={p.recommendedEffect} compact darkBackdrop />
                    {p.isLimited ? (
                      <View style={styles.limitedDot}>
                        <Text style={{ color: '#FFF', fontSize: 9.5, fontWeight: '800' }}>LIM</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
                <View style={styles.cardBody}>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]} numberOfLines={2}>
                    {displayTitle}
                  </Text>
                  {subJp ? (
                    <Text style={[styles.cardSubJp, { color: theme.textMuted }]} numberOfLines={1}>
                      {subJp}
                    </Text>
                  ) : null}
                  <Text style={[styles.cardSub, { color: theme.textSecondary }]} numberOfLines={1}>
                    {idolName}
                  </Text>
                  {sortMetric ? (
                    <Text style={[styles.sortMetric, { color: theme.brandInk }]} numberOfLines={1}>
                      {sortMetric}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            );
          }}
        />
        {filterModal}
        {sortModal}
      </>
    );
  }

  // 2. SUPPORTS
  if (subTab === 'supports') {
    return (
      <>
        <FlatList
          key="dex-supports-1col"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.listPad}
          data={filteredSupports}
          keyExtractor={(s) => s.id}
          ListHeaderComponent={header}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item: s }) => {
            const ownedS = collection.supports[s.id];
            const dispLb = ownedS ? ownedS.lb : 4;
            const dispLv = ownedS
              ? ownedS.level ?? s.lbLevels?.[ownedS.lb] ?? 60
              : s.lbLevels?.[4] ?? (s.rarity === 'SSR' ? 60 : s.rarity === 'SR' ? 50 : 40);
            const artUri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);
            const title = pickLangText(settings.lang, s.nameEn, s.nameJp);
            const subJp = pickLangSub(settings.lang, s.nameEn, s.nameJp);
            return (
              <Pressable
                onPress={() => nav.push({ name: 'support', id: s.id })}
                style={[styles.wideCard, { backgroundColor: theme.surfaceCard, borderColor: ownedS ? theme.brand : theme.borderHairline }]}
              >
                <SsrTopAccent rarity={s.rarity} />
                <View style={styles.supportWideArt}>
                  <Image
                    source={{ uri: artUri }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    contentPosition="center"
                    cachePolicy="memory-disk"
                    transition={140}
                  />
                  <LinearGradient
                    colors={['rgba(0,0,0,0.28)', 'rgba(0,0,0,0.04)', 'rgba(0,0,0,0.72)']}
                    locations={[0, 0.45, 1]}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.artCornerTop}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <RarityBadge rarity={s.rarity} />
                      {ownedS ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: theme.brand, paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 999 }}>
                          <Check size={10} color="#FFFFFF" />
                          <Text style={{ color: '#FFFFFF', fontSize: 9.5, fontWeight: '900' }}>OWNED</Text>
                        </View>
                      ) : null}
                    </View>
                    <PlanBadge plan={s.plan} iconOnly />
                  </View>
                  <View style={styles.supportBottomRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 }}>
                      <SupportLbDiamonds lb={dispLb} maxLevel={dispLv} compact darkBackdrop />
                      <AttrBadge type={s.type} />
                    </View>
                    <View style={styles.spPill}>
                      <Text style={styles.spPillText}>
                        {s.availability}
                        {s.releaseDate ? ` · ${s.releaseDate}` : ` · ${s.passives.length} Skills`}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.cardBody}>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]} numberOfLines={2}>
                    {title}
                  </Text>
                  {subJp ? (
                    <Text style={[styles.cardSubJp, { color: theme.textMuted }]} numberOfLines={1}>
                      {subJp}
                    </Text>
                  ) : null}
                  <Text style={[styles.cardSub, { color: theme.textSecondary }]} numberOfLines={1}>
                    {s.metaTags.join(' · ')}
                    {s.passives[0] ? ` · ${s.passives[0].label}` : ''}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
        {filterModal}
        {sortModal}
      </>
    );
  }

  // 3. SKILLS
  if (subTab === 'skills') {
    return (
      <>
        <FlatList
          key="dex-skills-1col"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.listPad}
          data={filteredSkills}
          keyExtractor={(s) => String(s.id)}
          ListHeaderComponent={header}
          initialNumToRender={16}
          maxToRenderPerBatch={16}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item: k }) => {
            const locked = k.unlockPlv > settings.plv;
            const cardIconUri = resolveSkillCardIcon(settings.hdPackBaseUrl, k);
            const rawArtUri = resolvePackImage(
              settings.hdPackBaseUrl,
              k.hdAsset ? `skills/${k.hdAsset}.webp` : undefined,
              k.iconUrl,
            );
            const title = pickLangText(settings.lang, k.nameEn, k.nameJp);
            const subJp = pickLangSub(settings.lang, k.nameEn, k.nameJp);
            const desc = pickLangText(settings.lang, k.descriptionEn, k.descriptionJp);
            return (
              <Pressable
                onPress={() => nav.push({ name: 'skill', id: k.id })}
                style={[styles.entityCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              >
                <Pressable
                  onPress={() =>
                    openLightbox({
                      title,
                      images: [
                        { uri: cardIconUri, label: `${k.plan} · ${k.category}` },
                        ...(rawArtUri && rawArtUri !== cardIconUri ? [{ uri: rawArtUri, label: 'Clean Card Artwork' }] : []),
                      ],
                    })
                  }
                >
                  <GakumasSkillCardArt skill={k} size={66} />
                </Pressable>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.badgeRow}>
                    <RarityBadge rarity={k.rarity} />
                    <PlanBadge plan={k.plan} iconOnly />
                    {(k.effectTags || []).slice(0, 2).map((ef) => (
                      <EffectBadge key={ef} effect={ef} compact />
                    ))}
                    {k.unlockPlv > 1 ? (
                      <View style={[styles.pillMini, { backgroundColor: locked ? theme.negTint : theme.posTint }]}>
                        <Text style={[styles.pillMiniText, { color: locked ? theme.neg : theme.pos }]}>
                          PLv.{k.unlockPlv}{locked ? ' Locked' : ''}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {title}
                  </Text>
                  {subJp ? (
                    <Text style={[styles.cardSubJp, { color: theme.textMuted }]} numberOfLines={1}>
                      {subJp}
                    </Text>
                  ) : null}
                  <GakumasRichText
                    text={desc || 'Tap to inspect card details & customizations'}
                    fontSize={11.5}
                    lineHeight={16}
                    numberOfLines={2}
                  />
                </View>
              </Pressable>
            );
          }}
        />
        {filterModal}
        {sortModal}
      </>
    );
  }

  // 4. P-ITEMS
  if (subTab === 'items') {
    return (
      <>
        <FlatList
          key="dex-items-1col"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.listPad}
          data={filteredItems}
          keyExtractor={(it) => String(it.id)}
          ListHeaderComponent={header}
          initialNumToRender={16}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item: it }) => {
            const iconUri = resolvePackImage(
              settings.hdPackBaseUrl,
              it.hdIconPath || (it.hdAsset ? `pitems/${it.hdAsset}.webp` : undefined),
              it.iconUrl,
            );
            const title = pickLangText(settings.lang, it.nameEn, it.nameJp);
            const subJp = pickLangSub(settings.lang, it.nameEn, it.nameJp);
            const desc = pickLangText(settings.lang, it.descriptionEn, it.descriptionJp);
            return (
              <View style={[styles.entityCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                <Pressable
                  onPress={() =>
                    openLightbox({
                      title,
                      images: [{ uri: iconUri, label: `${it.plan} P-Item` }],
                    })
                  }
                >
                  <Image source={{ uri: iconUri }} style={styles.entityThumb} contentFit="cover" cachePolicy="memory-disk" />
                </Pressable>
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={styles.badgeRow}>
                    <RarityBadge rarity={it.rarity} />
                    <PlanBadge plan={it.plan} iconOnly />
                    {(it.effectTags || []).slice(0, 2).map((ef) => (
                      <EffectBadge key={ef} effect={ef} compact />
                    ))}
                    {it.contestPower > 0 ? (
                      <View style={[styles.pillMini, { backgroundColor: theme.surfaceElevated }]}>
                        <Text style={[styles.pillMiniText, { color: theme.textSecondary }]}>Power {it.contestPower}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{title}</Text>
                  {subJp ? <Text style={[styles.cardSubJp, { color: theme.textMuted }]}>{subJp}</Text> : null}
                  <GakumasRichText text={desc || it.sourceType} fontSize={11.5} lineHeight={16} numberOfLines={2} />
                </View>
              </View>
            );
          }}
        />
        {filterModal}
        {sortModal}
      </>
    );
  }

  // 5. P-DRINKS
  if (subTab === 'drinks') {
    return (
      <>
        <FlatList
          key="dex-drinks-1col"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.listPad}
          data={filteredDrinks}
          keyExtractor={(d) => String(d.id)}
          ListHeaderComponent={header}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item: d }) => {
            const iconUri = resolvePackImage(
              settings.hdPackBaseUrl,
              d.hdAsset ? `pdrinks/${d.hdAsset}.webp` : undefined,
              d.iconUrl,
            );
            const title = pickLangText(settings.lang, d.nameEn, d.nameJp);
            const subJp = pickLangSub(settings.lang, d.nameEn, d.nameJp);
            const desc = pickLangText(settings.lang, d.descriptionEn, d.descriptionJp);
            return (
              <View style={[styles.wideCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                <SsrTopAccent rarity={d.rarity} />
                <Pressable
                  onPress={() => openLightbox({ title, images: [{ uri: iconUri, label: `${d.plan} P-Drink` }] })}
                  style={{ padding: 12, gap: 8 }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Image source={{ uri: iconUri }} style={styles.entityThumb} contentFit="contain" cachePolicy="memory-disk" />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{title}</Text>
                      {subJp ? <Text style={[styles.cardSubJp, { color: theme.textMuted }]}>{subJp}</Text> : null}
                      <Text style={[styles.cardSub, { color: theme.textMuted }]}>Unlocks at PLv.{d.unlockPlv}</Text>
                    </View>
                    <RarityBadge rarity={d.rarity} />
                    <PlanBadge plan={d.plan} iconOnly />
                  </View>
                  {(d.effectTags || []).length > 0 ? (
                    <View style={styles.badgeRow}>
                      {(d.effectTags || []).slice(0, 3).map((ef) => (
                        <EffectBadge key={ef} effect={ef} compact />
                      ))}
                    </View>
                  ) : null}
                  <View style={[styles.effectWell, { backgroundColor: theme.surfaceElevated }]}>
                    <GakumasRichText text={desc} fontSize={12.5} lineHeight={18} showLineIcons />
                  </View>
                </Pressable>
              </View>
            );
          }}
        />
        {filterModal}
        {sortModal}
      </>
    );
  }

  // 6. CHALLENGE P-ITEMS
  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bgCanvas }} contentContainerStyle={styles.listPad}>
      {header}
      <View style={[styles.noticeCard, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: theme.brandInk }}>Master & Legend Mode Challenge P-Items</Text>
        <Text style={{ fontSize: 11.5, color: theme.textSecondary, marginTop: 3 }}>
          Equip 1 item per slot (up to 3 slots) to raise stat caps (1800 / 3000) and score multipliers in exchange for run handicaps.
        </Text>
      </View>
      <View style={{ gap: 10, marginTop: 10 }}>
        {CHALLENGE_ITEMS.map((ch) => {
          const curV = challengeVar[ch.id] || 'original';
          const info = ch.variants[curV];
          const iconUri = `https://gkimg.ris.moe/p_items/icons/${ch.pItemIconId}.webp`;
          return (
            <View
              key={ch.id}
              style={[styles.wideCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, padding: 13, gap: 9 }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Pressable onPress={() => openLightbox({ title: ch.nameEn, images: [{ uri: iconUri, label: curV }] })}>
                  <Image
                    source={{ uri: iconUri }}
                    style={[
                      styles.entityThumb,
                      curV === 'red' && { borderWidth: 2, borderColor: theme.chRed },
                      curV === 'purple' && { borderWidth: 2, borderColor: theme.chPurple },
                    ]}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>SLOT {ch.slot}</Text>
                  <RubyText en={ch.nameEn} ruby={ch.ruby} style={[styles.cardTitle, { color: theme.textPrimary }]} compact />
                </View>
                <Maximize2 size={15} color={theme.textMuted} />
              </View>
              <SegmentedControl
                value={curV}
                onChange={(v) => setChallengeVar((prev) => ({ ...prev, [ch.id]: v }))}
                options={[
                  { value: 'original', label: 'Original' },
                  { value: 'red', label: 'Red' },
                  { value: 'purple', label: 'Purple' },
                ]}
              />
              <View style={[styles.effectWell, { backgroundColor: theme.surfaceElevated, gap: 5 }]}>
                <Text style={{ fontSize: 12, color: theme.pos }}>
                  <Text style={{ fontWeight: '700' }}>Bonus: </Text>
                  {info.reward}
                </Text>
                <Text style={{ fontSize: 12, color: theme.neg }}>
                  <Text style={{ fontWeight: '700' }}>Handicap: </Text>
                  {info.handicap}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  listPad: { padding: 14, paddingBottom: 28 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  sub: { fontSize: 11.5, marginTop: 1 },
  gearBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchInput: { height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
  sortBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtn: {
    height: 40,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  activeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipFace: { width: 18, height: 18, borderRadius: 9 },
  effChipIcon: {
    width: 17,
    height: 17,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullCard: { flex: 1, marginBottom: 10, borderRadius: 15, borderWidth: 1, overflow: 'hidden' },
  pidolFullArt: { aspectRatio: 0.72, width: '100%', padding: 8, justifyContent: 'space-between', borderBottomWidth: 2.5 },
  artCornerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  artCornerBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  artBottomChip: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    backgroundColor: 'rgba(18,17,16,0.72)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
    flexShrink: 1,
  },
  limitedDot: { backgroundColor: '#E84D4D', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  cardBody: { padding: 10, gap: 2 },
  cardTitle: { fontSize: 13, fontWeight: '700', lineHeight: 17 },
  cardSubJp: { fontSize: 10.5, lineHeight: 14 },
  cardSub: { fontSize: 11.5, lineHeight: 15 },
  sortMetric: { fontSize: 10.5, fontWeight: '700', marginTop: 2 },
  wideCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  supportWideArt: { aspectRatio: 16 / 9, width: '100%', padding: 10, justifyContent: 'space-between' },
  supportBottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  spPill: { backgroundColor: 'rgba(18,17,16,0.74)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  spPillText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' },
  entityCard: { flexDirection: 'row', gap: 10, padding: 11, borderRadius: 15, borderWidth: 1, alignItems: 'flex-start' },
  entityThumb: { width: 54, height: 54, borderRadius: 11, backgroundColor: '#EAE6DF' },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  pillMini: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  pillMiniText: { fontSize: 10.5, fontWeight: '700' },
  effectWell: { borderRadius: 11, padding: 10 },
  noticeCard: { borderRadius: 14, borderWidth: 1, padding: 12 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.52)', justifyContent: 'flex-end' },
  sheetBody: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, gap: 12, maxHeight: '82%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetClose: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  filterSec: { gap: 7 },
  filterSecLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.4 },
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  sheetFooter: { flexDirection: 'row', gap: 8, paddingTop: 4 },
  sheetBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
