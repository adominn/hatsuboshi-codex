import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AttrBadge, AttrIcon, EffectBadge, PIdolLevelStrip, PlanBadge, RarityBadge, SupportLbDiamonds, TierBadge } from './GakumasBadges';
import { ChipRail, FilterChip } from './SegmentedControl';
import { useApp } from '../context/AppContext';
import { IDOL_ICONS, pickLangText, PLAN_LOGOS, resolvePackImage } from '../data/assets';
import { getPIdolTier, getSupportTier, idolById, IDOLS, P_IDOLS, SUPPORT_CARDS } from '../data/catalog';
import { matchesSearch } from '../lib/search';
import { AttrType, PIdol, PlanType, RarityType, SupportCard } from '../types/gakumas';

const PLAYABLE_IDOLS = IDOLS.filter((i) => i.id !== 14);

/**
 * Top-aligned, keyboard-safe P-Idol variation picker with REAL card variation portraits,
 * Plan + Character + Rarity filters, and instant search (never hides behind keyboard!).
 */
export function PIdolPickerModal({
  visible,
  title = 'Pick P-Idol',
  selectedId,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title?: string;
  selectedId?: number | null;
  onSelect: (p: PIdol) => void;
  onClose: () => void;
}) {
  const { settings, theme, collection } = useApp();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [plan, setPlan] = useState<'All' | PlanType>('All');
  const [idolId, setIdolId] = useState<number | null>(null);
  const [rarity, setRarity] = useState<'All' | RarityType>('All');
  const ownedPCount = Object.keys(collection.pIdols).length;

  const filtered = useMemo(() => {
    const q = query.trim();
    return P_IDOLS.filter((p) => {
      if (onlyOwned && !collection.pIdols[String(p.id)]) return false;
      if (plan !== 'All' && p.plan !== plan) return false;
      if (idolId !== null && p.idolId !== idolId) return false;
      if (rarity !== 'All' && p.rarity !== rarity) return false;
      if (!q) return true;
      const idl = idolById.get(p.idolId);
      return matchesSearch(q, [p.titleEn, p.titleJp, idl?.en, idl?.nameJp, p.recommendedEffect, p.plan]);
    });
  }, [query, onlyOwned, collection.pIdols, plan, idolId, rarity]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.topBackdrop, { paddingTop: Math.max(16, insets.top + 8) }]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.topSheet, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
          onPress={() => {}}
        >
          <View style={styles.head}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
              {title} ({filtered.length})
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search idol, card variation, or effect..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.searchInput,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
            ]}
          />

          {/* Compact Plan & Rarity Filters */}
          <ChipRail>
            {ownedPCount > 0 ? (
              <FilterChip
                label={`Owned (${ownedPCount})`}
                active={onlyOwned}
                onPress={() => setOnlyOwned((v) => !v)}
              />
            ) : null}
            <FilterChip label="All" active={plan === 'All' && !onlyOwned} onPress={() => { setPlan('All'); setOnlyOwned(false); }} />
            {(['Sense', 'Logic', 'Anomaly'] as PlanType[]).map((pl) => (
              <FilterChip
                key={pl}
                label={pl}
                active={plan === pl}
                onPress={() => setPlan(plan === pl ? 'All' : pl)}
                left={<Image source={PLAN_LOGOS[pl]} style={{ width: 14, height: 14 }} contentFit="contain" />}
              />
            ))}
            {(['SSR', 'SR', 'R'] as RarityType[]).map((r) => (
              <FilterChip key={r} label={r} active={rarity === r} onPress={() => setRarity(rarity === r ? 'All' : r)} />
            ))}
          </ChipRail>

          {/* Compact Character Icon Filter */}
          <ChipRail>
            <FilterChip label="All Idols" active={idolId === null} onPress={() => setIdolId(null)} />
            {PLAYABLE_IDOLS.map((idl) => (
              <FilterChip
                key={idl.id}
                label={settings.lang === 'ruby' ? idl.nameJp.split(' ').pop() || idl.nameJp : idl.en.split(' ')[0]}
                active={idolId === idl.id}
                onPress={() => setIdolId(idolId === idl.id ? null : idl.id)}
                left={
                  IDOL_ICONS[idl.id] ? (
                    <Image source={IDOL_ICONS[idl.id]} style={styles.chipFace} contentFit="cover" />
                  ) : undefined
                }
              />
            ))}
          </ChipRail>

          <FlatList
            key="top-pidol-picker-list"
            data={filtered}
            keyExtractor={(p) => String(p.id)}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={12}
            maxToRenderPerBatch={14}
            style={{ flexGrow: 0, maxHeight: 440 }}
            renderItem={({ item: p }) => {
              const idl = idolById.get(p.idolId);
              const owned = collection.pIdols[String(p.id)];
              const tr = getPIdolTier(p.id);
              const portraitUri = resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl);
              const isSel = selectedId === p.id;
              return (
                <Pressable
                  onPress={() => {
                    onSelect(p);
                    onClose();
                  }}
                  style={[
                    styles.itemRow,
                    {
                      borderTopColor: theme.borderHairline,
                      backgroundColor: isSel ? theme.brandTint : 'transparent',
                    },
                  ]}
                >
                  <Image
                    source={{ uri: portraitUri }}
                    placeholder={IDOL_ICONS[p.idolId]}
                    style={[styles.varPortrait, { borderColor: idl?.color || theme.borderHairline }]}
                    contentFit="cover"
                    contentPosition="top"
                    cachePolicy="memory-disk"
                  />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                      {pickLangText(settings.lang, p.titleEn, p.titleJp)}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }} numberOfLines={1}>
                      {idl ? pickLangText(settings.lang, idl.en, idl.nameJp) : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <RarityBadge rarity={p.rarity} />
                      <PlanBadge plan={p.plan} iconOnly />
                      <EffectBadge effect={p.recommendedEffect} compact />
                      {owned ? <PIdolLevelStrip stLv={owned.stLv} bloomLb={owned.bloomLb} /> : null}
                    </View>
                  </View>
                  {tr ? <TierBadge tier={tr} /> : null}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text style={{ padding: 20, textAlign: 'center', color: theme.textMuted, fontSize: 12.5 }}>
                No matching P-Idols.
              </Text>
            }
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Top-aligned, keyboard-safe Support Card picker with real landscape artwork,
 * Stat Type + Plan filters, and instant search.
 */
export function SupportPickerModal({
  visible,
  title = 'Pick Support Card',
  selectedIds = [],
  recommendedPlan,
  keepOpenOnSelect = false,
  showLbSelector = false,
  initialLb = null,
  onSelect,
  onSelectWithLb,
  onClose,
}: {
  visible: boolean;
  title?: string;
  selectedIds?: string[];
  recommendedPlan?: PlanType;
  keepOpenOnSelect?: boolean;
  showLbSelector?: boolean;
  initialLb?: number | null;
  onSelect: (s: SupportCard) => void;
  onSelectWithLb?: (s: SupportCard, lb: number | null) => void;
  onClose: () => void;
}) {
  const { settings, theme, collection } = useApp();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [onlyOwned, setOnlyOwned] = useState(false);
  const [attr, setAttr] = useState<'All' | AttrType>('All');
  const [plan, setPlan] = useState<'All' | PlanType>('All');
  const [chosenLb, setChosenLb] = useState<number | null>(initialLb);
  const ownedSCount = Object.keys(collection.supports).length;

  useEffect(() => {
    if (visible) setChosenLb(initialLb);
  }, [visible, initialLb]);

  const filtered = useMemo(() => {
    const q = query.trim();
    return SUPPORT_CARDS.filter((s) => {
      if (onlyOwned && !collection.supports[s.id]) return false;
      if (attr !== 'All' && s.type !== attr) return false;
      if (plan !== 'All' && s.plan !== plan) return false;
      if (!q) return true;
      const chars = (s.characterIds || []).flatMap((cid) => {
        const idl = idolById.get(cid);
        return idl ? [idl.en, idl.nameJp] : [];
      });
      return matchesSearch(q, [s.nameEn, s.nameJp, s.type, s.plan, ...s.metaTags, ...chars]);
    });
  }, [query, onlyOwned, collection.supports, attr, plan]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.topBackdrop, { paddingTop: Math.max(16, insets.top + 8) }]}
        onPress={onClose}
      >
        <Pressable
          style={[styles.topSheet, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
          onPress={() => {}}
        >
          <View style={styles.head}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
              {title} ({filtered.length})
            </Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search support card, tag (Rest, SP Rate)..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.searchInput,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
            ]}
          />

          <ChipRail>
            {ownedSCount > 0 ? (
              <FilterChip
                label={`Owned (${ownedSCount})`}
                active={onlyOwned}
                onPress={() => setOnlyOwned((v) => !v)}
              />
            ) : null}
            <FilterChip label="All Stats" active={attr === 'All' && !onlyOwned} onPress={() => { setAttr('All'); setOnlyOwned(false); }} />
            {(['Vocal', 'Dance', 'Visual', 'Assist'] as AttrType[]).map((at) => {
              const col = at === 'Vocal' ? theme.vo : at === 'Dance' ? theme.da : at === 'Visual' ? theme.vi : theme.as;
              return (
                <FilterChip
                  key={at}
                  label={at}
                  active={attr === at}
                  onPress={() => setAttr(attr === at ? 'All' : at)}
                  left={<AttrIcon type={at} color={attr === at ? theme.brandInk : col} size={13} />}
                />
              );
            })}
          </ChipRail>

          <ChipRail>
            <FilterChip label="All Plans" active={plan === 'All'} onPress={() => setPlan('All')} />
            {(['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[]).map((pl) => (
              <FilterChip
                key={pl}
                label={pl}
                active={plan === pl}
                onPress={() => setPlan(plan === pl ? 'All' : pl)}
                left={<Image source={PLAN_LOGOS[pl]} style={{ width: 14, height: 14 }} contentFit="contain" />}
              />
            ))}
          </ChipRail>

          {/* Optional Limit Break / Level selector right inside Support Picker! */}
          {showLbSelector ? (
            <View style={[styles.lbBar, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: theme.textPrimary }}>
                  Your Card Uncap / Level (Optional)
                </Text>
                <SupportLbDiamonds lb={chosenLb === null ? 4 : chosenLb} compact />
              </View>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                {(
                  [
                    [null, 'Max'],
                    [0, 'LB0'],
                    [1, 'LB1'],
                    [2, 'LB2'],
                    [3, 'LB3'],
                    [4, 'LB4'],
                  ] as Array<[number | null, string]>
                ).map(([val, lbl]) => {
                  const active = chosenLb === val;
                  return (
                    <Pressable
                      key={lbl}
                      onPress={() => setChosenLb(val)}
                      style={[
                        styles.lbOptBtn,
                        {
                          backgroundColor: active ? theme.brand : theme.surfaceCard,
                          borderColor: active ? theme.brand : theme.borderControl,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: active ? '#FFF' : theme.textPrimary }}>
                        {lbl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <FlatList
            key="top-support-picker-list"
            data={filtered}
            keyExtractor={(s) => s.id}
            keyboardShouldPersistTaps="handled"
            initialNumToRender={12}
            maxToRenderPerBatch={14}
            style={{ flexGrow: 0, maxHeight: showLbSelector ? 370 : 440 }}
            renderItem={({ item: s }) => {
              const ownedSup = collection.supports[s.id];
              const uri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);
              const tr = getSupportTier(s.id);
              const picked = selectedIds.includes(s.id);
              const offPlan = recommendedPlan && s.plan !== 'Free' && s.plan !== recommendedPlan;
              const effLb = chosenLb !== null ? chosenLb : ownedSup ? ownedSup.lb : 4;
              const effLv =
                chosenLb === null && ownedSup?.level
                  ? ownedSup.level
                  : s.lbLevels?.[effLb] ?? (s.rarity === 'SSR' ? 40 + effLb * 5 : 30 + effLb * 5);
              return (
                <Pressable
                  onPress={() => {
                    if (onSelectWithLb) onSelectWithLb(s, chosenLb !== null ? chosenLb : ownedSup ? ownedSup.lb : null);
                    else onSelect(s);
                    if (!keepOpenOnSelect) onClose();
                  }}
                  style={[
                    styles.itemRow,
                    {
                      borderTopColor: theme.borderHairline,
                      backgroundColor: picked ? theme.brandTint : 'transparent',
                      opacity: offPlan ? 0.62 : 1,
                    },
                  ]}
                >
                  <Image source={{ uri }} style={styles.supThumb} contentFit="cover" cachePolicy="memory-disk" />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                      {pickLangText(settings.lang, s.nameEn, s.nameJp)}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <AttrBadge type={s.type} />
                      <PlanBadge plan={s.plan} iconOnly />
                      {ownedSup ? (
                        <SupportLbDiamonds lb={effLb} maxLevel={effLv} compact />
                      ) : (
                        <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textSecondary }}>Lv.{effLv}</Text>
                      )}
                      {offPlan ? (
                        <Text style={{ fontSize: 10, fontWeight: '700', color: theme.neg }}>Off-Plan</Text>
                      ) : (
                        <Text style={{ fontSize: 10.5, color: theme.textMuted }} numberOfLines={1}>
                          {s.metaTags.slice(0, 2).join(' · ')}
                        </Text>
                      )}
                    </View>
                  </View>
                  {tr ? <TierBadge tier={tr} /> : <RarityBadge rarity={s.rarity} />}
                </Pressable>
              );
            }}
            ListEmptyComponent={
              <Text style={{ padding: 20, textAlign: 'center', color: theme.textMuted, fontSize: 12.5 }}>
                No matching Support Cards.
              </Text>
            }
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  topBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(12,10,10,0.56)',
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
  },
  topSheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 9,
    maxHeight: '86%',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  chipFace: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderTopWidth: 1,
  },
  varPortrait: {
    width: 46,
    height: 62,
    borderRadius: 9,
    borderWidth: 1.5,
    backgroundColor: '#EAE6DF',
  },
  supThumb: {
    width: 72,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#EAE6DF',
  },
  lbBar: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 9,
    gap: 6,
  },
  lbOptBtn: {
    flex: 1,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
