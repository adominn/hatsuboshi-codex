import { Image } from 'expo-image';
import {
  Check,
  Download,
  Info,
  LayoutGrid,
  List,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { IDOL_ICONS, pickLangText, PLAN_LOGOS, resolvePackImage } from '../data/assets';
import { getPIdolTier, getSupportTier, idolById, IDOLS, P_IDOLS, SUPPORT_CARDS } from '../data/catalog';
import { SPECIAL_TRAINING_STEPS, TALENT_BLOOM_STEPS } from '../data/curated';
import { matchesSearch } from '../lib/search';
import { AttrType, PIdol, PlanType, RarityType, SupportCard } from '../types/gakumas';
import { NavigationActions } from '../types/navigation';
import {
  AttrBadge,
  AttrIcon,
  EffectBadge,
  PIdolLevelStrip,
  PlanBadge,
  RarityBadge,
  SupportLbDiamonds,
  TierBadge,
} from './GakumasBadges';
import { ChipRail, FilterChip, SegmentedControl } from './SegmentedControl';

const PLAYABLE_IDOLS = IDOLS.filter((i) => i.id !== 14);
const RELEASED_PIDOLS = P_IDOLS.filter((p) => !p.isPreview);

export function CollectionView({
  topHeader,
  nav,
}: {
  topHeader?: React.ReactNode;
  nav: NavigationActions;
}) {
  const {
    settings,
    theme,
    collection,
    toggleOwnedPIdol,
    setOwnedPIdol,
    toggleOwnedSupport,
    setOwnedSupport,
    bulkAddCollectionByRarity,
    exportCollectionJson,
    importCollectionJson,
    clearCollection,
  } = useApp();
  const insets = useSafeAreaInsets();

  const [kind, setKind] = useState<'pidols' | 'supports'>('pidols');
  const ownedPCount = Object.keys(collection.pIdols).length;
  const ownedSCount = Object.keys(collection.supports).length;
  const activeOwnedCount = kind === 'pidols' ? ownedPCount : ownedSCount;

  const [ownMode, setOwnMode] = useState<'owned' | 'missing' | 'all'>(() =>
    ownedPCount > 0 ? 'owned' : 'all',
  );
  const [quickSelect, setQuickSelect] = useState(false);
  const [supportView, setSupportView] = useState<'grid' | 'list'>('grid');
  const [query, setQuery] = useState('');
  const [plan, setPlan] = useState<'All' | PlanType>('All');
  const [rarity, setRarity] = useState<'All' | RarityType>('All');
  const [idolId, setIdolId] = useState<number | null>(null);
  const [attr, setAttr] = useState<'All' | AttrType>('All');

  // Progression Editor Sheet state
  const [editPIdol, setEditPIdol] = useState<PIdol | null>(null);
  const [editSupport, setEditSupport] = useState<SupportCard | null>(null);
  const [draftStLv, setDraftStLv] = useState(3);
  const [draftBloomLb, setDraftBloomLb] = useState(0);
  const [draftSupLb, setDraftSupLb] = useState(0);
  const [draftSupLv, setDraftSupLv] = useState<number>(40);

  // Sync / Backup JSON Modal state
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncTab, setSyncTab] = useState<'export' | 'import' | 'how'>('how');
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const statsSummary = useMemo(() => {
    const pRar = { SSR: [0, 0], SR: [0, 0], R: [0, 0] };
    for (const p of RELEASED_PIDOLS) {
      const r = (p.rarity === 'SSR' || p.rarity === 'SR' ? p.rarity : 'R') as 'SSR' | 'SR' | 'R';
      pRar[r][1] += 1;
      if (collection.pIdols[String(p.id)]) pRar[r][0] += 1;
    }
    const sRar = { SSR: [0, 0], SR: [0, 0], R: [0, 0] };
    for (const s of SUPPORT_CARDS) {
      const r = (s.rarity === 'SSR' || s.rarity === 'SR' ? s.rarity : 'R') as 'SSR' | 'SR' | 'R';
      sRar[r][1] += 1;
      if (collection.supports[s.id]) sRar[r][0] += 1;
    }
    return { pRar, sRar };
  }, [collection]);

  const filteredPIdols = useMemo(() => {
    const q = query.trim();
    return P_IDOLS.filter((p) => {
      const isOwned = Boolean(collection.pIdols[String(p.id)]);
      if (ownMode === 'owned' && !isOwned) return false;
      if (ownMode === 'missing' && (isOwned || p.isPreview)) return false;
      if (plan !== 'All' && p.plan !== plan) return false;
      if (rarity !== 'All' && p.rarity !== rarity) return false;
      if (idolId !== null && p.idolId !== idolId) return false;
      if (!q) return true;
      const idl = idolById.get(p.idolId);
      return matchesSearch(q, [p.titleEn, p.titleJp, idl?.en, idl?.nameJp, p.recommendedEffect, p.plan]);
    });
  }, [collection.pIdols, ownMode, plan, rarity, idolId, query]);

  const filteredSupports = useMemo(() => {
    const q = query.trim();
    return SUPPORT_CARDS.filter((s) => {
      const isOwned = Boolean(collection.supports[s.id]);
      if (ownMode === 'owned' && !isOwned) return false;
      if (ownMode === 'missing' && isOwned) return false;
      if (plan !== 'All' && s.plan !== plan) return false;
      if (rarity !== 'All' && s.rarity !== rarity) return false;
      if (attr !== 'All' && s.type !== attr) return false;
      if (!q) return true;
      const chars = (s.characterIds || []).flatMap((cid) => {
        const idl = idolById.get(cid);
        return idl ? [idl.en, idl.nameJp] : [];
      });
      return matchesSearch(q, [s.nameEn, s.nameJp, s.type, s.plan, ...s.metaTags, ...chars]);
    });
  }, [collection.supports, ownMode, plan, rarity, attr, query]);

  const openPIdolSheet = (p: PIdol) => {
    const entry = collection.pIdols[String(p.id)];
    setDraftStLv(entry?.stLv ?? 3);
    setDraftBloomLb(entry?.bloomLb ?? (p.rarity === 'SSR' ? 0 : 4));
    setEditPIdol(p);
  };

  const openSupportSheet = (s: SupportCard) => {
    const entry = collection.supports[s.id];
    const lb = entry?.lb ?? (s.rarity === 'SSR' ? 0 : 4);
    const maxLv = s.lbLevels?.[lb] ?? (s.rarity === 'SSR' ? 40 + lb * 5 : 30 + lb * 5);
    setDraftSupLb(lb);
    setDraftSupLv(entry?.level ?? maxLv);
    setEditSupport(s);
  };

  const handleShareExport = async () => {
    try {
      const json = exportCollectionJson();
      await Share.share({
        title: 'Hatsuboshi Codex — My Collection Backup',
        message: json,
      });
    } catch {
      // ignore dismissed share sheet
    }
  };

  const handleImportSubmit = () => {
    const res = importCollectionJson(importText);
    if (res.ok) {
      setImportStatus({
        ok: true,
        msg: `Imported ${res.pIdols} P-Idols & ${res.supports} Support Cards into your box!`,
      });
      setImportText('');
      setOwnMode('owned');
    } else {
      setImportStatus({ ok: false, msg: res.error || 'Could not parse collection JSON.' });
    }
  };

  const pTotal = RELEASED_PIDOLS.length;
  const sTotal = SUPPORT_CARDS.length;
  const pPct = pTotal > 0 ? Math.min(100, Math.round((ownedPCount / pTotal) * 100)) : 0;
  const sPct = sTotal > 0 ? Math.min(100, Math.round((ownedSCount / sTotal) * 100)) : 0;

  const listHeader = (
    <View style={{ gap: 10, paddingBottom: 10 }}>
      {topHeader}

      {/* Dashboard Summary Card */}
      <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>My Collection</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
              Track owned P-Idols & Supports with real Uncap / Level
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setSyncOpen(true);
              setImportStatus(null);
              setConfirmClear(false);
            }}
            style={[styles.pillBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
          >
            <Info size={13} color={theme.textSecondary} />
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textPrimary }}>Sync / Backup</Text>
          </Pressable>
        </View>

        {/* Progress Bars */}
        <View style={{ flexDirection: 'row', gap: 9 }}>
          <Pressable
            onPress={() => setKind('pidols')}
            style={[
              styles.progBox,
              {
                backgroundColor: kind === 'pidols' ? theme.brandTint : theme.surfaceElevated,
                borderColor: kind === 'pidols' ? theme.brand : theme.borderHairline,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.textPrimary }}>P-Idols</Text>
              <Text style={{ fontSize: 13, fontWeight: '900', color: theme.brandInk }}>
                {ownedPCount}/{pTotal}
              </Text>
            </View>
            <View style={[styles.progTrack, { backgroundColor: theme.surfaceCard }]}>
              <View style={[styles.progFill, { width: `${pPct}%`, backgroundColor: theme.brand }]} />
            </View>
            <Text style={{ fontSize: 10, color: theme.textSecondary }}>
              SSR {statsSummary.pRar.SSR[0]}/{statsSummary.pRar.SSR[1]} · SR {statsSummary.pRar.SR[0]}/{statsSummary.pRar.SR[1]}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setKind('supports')}
            style={[
              styles.progBox,
              {
                backgroundColor: kind === 'supports' ? theme.brandTint : theme.surfaceElevated,
                borderColor: kind === 'supports' ? theme.brand : theme.borderHairline,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.textPrimary }}>Supports</Text>
              <Text style={{ fontSize: 13, fontWeight: '900', color: theme.brandInk }}>
                {ownedSCount}/{sTotal}
              </Text>
            </View>
            <View style={[styles.progTrack, { backgroundColor: theme.surfaceCard }]}>
              <View style={[styles.progFill, { width: `${sPct}%`, backgroundColor: theme.brand }]} />
            </View>
            <Text style={{ fontSize: 10, color: theme.textSecondary }}>
              SSR {statsSummary.sRar.SSR[0]}/{statsSummary.sRar.SSR[1]} · SR {statsSummary.sRar.SR[0]}/{statsSummary.sRar.SR[1]}
            </Text>
          </Pressable>
        </View>

        {/* Quick Batch Mode Bar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <Pressable
            onPress={() => {
              const next = !quickSelect;
              setQuickSelect(next);
              if (next && ownMode === 'owned' && activeOwnedCount === 0) {
                setOwnMode('all');
              }
            }}
            style={[
              styles.quickBtn,
              {
                backgroundColor: quickSelect ? theme.brand : theme.surfaceElevated,
                borderColor: quickSelect ? theme.brand : theme.borderControl,
              },
            ]}
          >
            <Zap size={13} color={quickSelect ? '#FFFFFF' : theme.brand} />
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: quickSelect ? '#FFFFFF' : theme.textPrimary }}>
              {quickSelect ? 'Quick Select: ON (Tap cards)' : 'Quick Select'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => bulkAddCollectionByRarity(kind, ['R', 'SR'])}
            style={[styles.pillBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
          >
            <Plus size={12} color={theme.textSecondary} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }}>All R & SR</Text>
          </Pressable>

          <Pressable
            onPress={() => bulkAddCollectionByRarity(kind, ['R'])}
            style={[styles.pillBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
          >
            <Plus size={12} color={theme.textSecondary} />
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }}>All R</Text>
          </Pressable>
        </View>

        {quickSelect ? (
          <View style={[styles.hintStrip, { backgroundColor: theme.brandTint }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>
              Quick Select ON — tap any card below to mark Owned ✓ or Unowned. Turn off to edit LB / Training levels.
            </Text>
          </View>
        ) : null}
      </View>

      {/* Ownership Filter Switcher */}
      <SegmentedControl<'owned' | 'missing' | 'all'>
        value={ownMode}
        onChange={setOwnMode}
        options={[
          { value: 'owned', label: `Owned (${kind === 'pidols' ? ownedPCount : ownedSCount})` },
          {
            value: 'missing',
            label: `Missing (${kind === 'pidols' ? Math.max(0, pTotal - ownedPCount) : Math.max(0, sTotal - ownedSCount)})`,
          },
          { value: 'all', label: `All (${kind === 'pidols' ? P_IDOLS.length : sTotal})` },
        ]}
      />

      {/* Search + Grid/List Toggle (for Supports) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={kind === 'pidols' ? 'Search P-Idol, character, or effect...' : 'Search Support Card or tag...'}
          placeholderTextColor={theme.textMuted}
          style={[
            styles.searchInput,
            { flex: 1, backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
          ]}
        />
        {kind === 'supports' ? (
          <View style={[styles.viewToggle, { backgroundColor: theme.surfaceCard, borderColor: theme.borderControl }]}>
            <Pressable
              accessibilityLabel="Grid view"
              onPress={() => setSupportView('grid')}
              style={[styles.viewToggleBtn, supportView === 'grid' && { backgroundColor: theme.brandTint }]}
            >
              <LayoutGrid size={16} color={supportView === 'grid' ? theme.brand : theme.textMuted} />
            </Pressable>
            <Pressable
              accessibilityLabel="List view"
              onPress={() => setSupportView('list')}
              style={[styles.viewToggleBtn, supportView === 'list' && { backgroundColor: theme.brandTint }]}
            >
              <List size={16} color={supportView === 'list' ? theme.brand : theme.textMuted} />
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Plan & Rarity Filters */}
      <ChipRail>
        <FilterChip label="All" active={plan === 'All' && rarity === 'All'} onPress={() => { setPlan('All'); setRarity('All'); }} />
        {(kind === 'pidols' ? (['Sense', 'Logic', 'Anomaly'] as PlanType[]) : (['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[])).map((pl) => (
          <FilterChip
            key={pl}
            label={pl}
            active={plan === pl}
            onPress={() => setPlan(plan === pl ? 'All' : pl)}
            left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
          />
        ))}
        {(['SSR', 'SR', 'R'] as RarityType[]).map((r) => (
          <FilterChip key={r} label={r} active={rarity === r} onPress={() => setRarity(rarity === r ? 'All' : r)} />
        ))}
      </ChipRail>

      {/* Character Filter (P-Idols) or Attribute Filter (Supports) */}
      {kind === 'pidols' ? (
        <ChipRail>
          <FilterChip label="All Idols" active={idolId === null} onPress={() => setIdolId(null)} />
          {PLAYABLE_IDOLS.map((idl) => (
            <FilterChip
              key={idl.id}
              label={settings.lang === 'ruby' ? idl.nameJp.split(' ').pop() || idl.nameJp : idl.en.split(' ')[0]}
              active={idolId === idl.id}
              onPress={() => setIdolId(idolId === idl.id ? null : idl.id)}
              left={IDOL_ICONS[idl.id] ? <Image source={IDOL_ICONS[idl.id]} style={styles.chipFace} contentFit="cover" /> : undefined}
            />
          ))}
        </ChipRail>
      ) : (
        <ChipRail>
          <FilterChip label="All Stats" active={attr === 'All'} onPress={() => setAttr('All')} />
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
      )}
    </View>
  );

  const emptyBlock = (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, alignItems: 'center', paddingVertical: 22 },
      ]}
    >
      <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
        {ownMode === 'owned' && activeOwnedCount === 0
          ? `Your ${kind === 'pidols' ? 'P-Idol' : 'Support Card'} Box is empty`
          : 'No matching cards found'}
      </Text>
      <Text style={{ fontSize: 12, color: theme.textMuted, textAlign: 'center', lineHeight: 17 }}>
        {ownMode === 'owned' && activeOwnedCount === 0
          ? 'Switch to All + Quick Select to tap the SSRs you own, or add all R & SR cards in 1 tap.'
          : 'Try adjusting your search or filter chips above.'}
      </Text>
      {ownMode === 'owned' && activeOwnedCount === 0 ? (
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
          <Pressable
            onPress={() => {
              setOwnMode('all');
              setQuickSelect(true);
            }}
            style={[styles.quickBtn, { backgroundColor: theme.brand, borderColor: theme.brand }]}
          >
            <Zap size={13} color="#FFFFFF" />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>Start Quick Select</Text>
          </Pressable>
          <Pressable
            onPress={() => bulkAddCollectionByRarity(kind, ['R', 'SR'])}
            style={[styles.pillBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
          >
            <Plus size={13} color={theme.textPrimary} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>+ All R & SR</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  // Progression & Sync Modals
  const modals = (
    <>
      {/* 1. P-Idol Ownership & Progression Modal */}
      <Modal visible={editPIdol !== null} transparent animationType="fade" onRequestClose={() => setEditPIdol(null)}>
        <Pressable
          style={[styles.backdrop, { paddingTop: Math.max(18, insets.top + 10) }]}
          onPress={() => setEditPIdol(null)}
        >
          {editPIdol ? (
            <Pressable
              style={[styles.sheet, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              onPress={() => {}}
            >
              {(() => {
                const p = editPIdol;
                const idl = idolById.get(p.idolId);
                const owned = collection.pIdols[String(p.id)];
                const uri = resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl);
                const tr = getPIdolTier(p.id);
                return (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                      <Image
                        source={{ uri }}
                        placeholder={IDOL_ICONS[p.idolId]}
                        style={[styles.modalPortrait, { borderColor: idl?.color || theme.borderHairline }]}
                        contentFit="cover"
                        contentPosition="top"
                      />
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                          {pickLangText(settings.lang, p.titleEn, p.titleJp)}
                        </Text>
                        <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                          {idl ? pickLangText(settings.lang, idl.en, idl.nameJp) : ''}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <RarityBadge rarity={p.rarity} />
                          <PlanBadge plan={p.plan} />
                          {tr ? <TierBadge tier={tr} /> : null}
                        </View>
                      </View>
                      <Pressable onPress={() => setEditPIdol(null)} style={styles.closeBtn}>
                        <X size={18} color={theme.textSecondary} />
                      </Pressable>
                    </View>

                    {/* Special Training 0..6 */}
                    <View style={{ gap: 5 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                          Special Training (特訓 ✦0–6)
                        </Text>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>✦{draftStLv}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 5 }}>
                        {SPECIAL_TRAINING_STEPS.map((s) => (
                          <Pressable
                            key={s.lv}
                            onPress={() => setDraftStLv(s.lv)}
                            style={[
                              styles.stepBtn,
                              {
                                backgroundColor: draftStLv === s.lv ? theme.brand : theme.surfaceElevated,
                                borderColor: draftStLv === s.lv ? theme.brand : theme.borderControl,
                              },
                            ]}
                          >
                            <Text style={{ fontSize: 11.5, fontWeight: '800', color: draftStLv === s.lv ? '#FFF' : theme.textPrimary }}>
                              {s.lv}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>

                    {/* Talent Bloom LB0..4 */}
                    <View style={{ gap: 5 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                          Talent Bloom / Uncap (才能開花 ❖0–4)
                        </Text>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>LB{draftBloomLb}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {TALENT_BLOOM_STEPS.map((b) => (
                          <Pressable
                            key={b.lb}
                            onPress={() => setDraftBloomLb(b.lb)}
                            style={[
                              styles.stepBtn,
                              {
                                backgroundColor: draftBloomLb === b.lb ? theme.brand : theme.surfaceElevated,
                                borderColor: draftBloomLb === b.lb ? theme.brand : theme.borderControl,
                              },
                            ]}
                          >
                            <Text style={{ fontSize: 11.5, fontWeight: '800', color: draftBloomLb === b.lb ? '#FFF' : theme.textPrimary }}>
                              LB{b.lb}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>

                    {/* Save / Remove Actions */}
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable
                        onPress={() => {
                          setOwnedPIdol(p.id, { stLv: draftStLv, bloomLb: draftBloomLb });
                          setEditPIdol(null);
                        }}
                        style={[styles.primaryAction, { flex: 1, backgroundColor: theme.brand }]}
                      >
                        <Check size={15} color="#FFFFFF" />
                        <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
                          {owned ? 'Save Progression' : 'Add to My Collection'}
                        </Text>
                      </Pressable>
                      {owned ? (
                        <Pressable
                          onPress={() => {
                            setOwnedPIdol(p.id, null);
                            setEditPIdol(null);
                          }}
                          style={[styles.iconDangerBtn, { backgroundColor: theme.negTint, borderColor: theme.neg }]}
                        >
                          <Trash2 size={15} color={theme.neg} />
                        </Pressable>
                      ) : null}
                    </View>

                    {/* Shortcuts */}
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable
                        onPress={() => {
                          const pId = p.id;
                          setEditPIdol(null);
                          nav.push({ name: 'pIdol', id: pId });
                        }}
                        style={[styles.secAction, { flex: 1, backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>Card Detail →</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          const pId = p.id;
                          setEditPIdol(null);
                          nav.openBuildForPIdol(pId);
                        }}
                        style={[styles.secAction, { flex: 1, backgroundColor: theme.brandTint, borderColor: theme.brand }]}
                      >
                        <Sparkles size={13} color={theme.brandInk} />
                        <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>Best Build →</Text>
                      </Pressable>
                    </View>
                  </>
                );
              })()}
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>

      {/* 2. Support Card Ownership & Uncap Modal */}
      <Modal visible={editSupport !== null} transparent animationType="fade" onRequestClose={() => setEditSupport(null)}>
        <Pressable
          style={[styles.backdrop, { paddingTop: Math.max(18, insets.top + 10) }]}
          onPress={() => setEditSupport(null)}
        >
          {editSupport ? (
            <Pressable
              style={[styles.sheet, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              onPress={() => {}}
            >
              {(() => {
                const s = editSupport;
                const owned = collection.supports[s.id];
                const uri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);
                const tr = getSupportTier(s.id);
                const capLv = s.lbLevels?.[draftSupLb] ?? (s.rarity === 'SSR' ? 40 + draftSupLb * 5 : 30 + draftSupLb * 5);
                return (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11 }}>
                      <Image source={{ uri }} style={styles.modalSupArt} contentFit="cover" />
                      <View style={{ flex: 1, gap: 4 }}>
                        <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={2}>
                          {pickLangText(settings.lang, s.nameEn, s.nameJp)}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <RarityBadge rarity={s.rarity} />
                          <AttrBadge type={s.type} />
                          <PlanBadge plan={s.plan} iconOnly />
                          {tr ? <TierBadge tier={tr} /> : null}
                        </View>
                      </View>
                      <Pressable onPress={() => setEditSupport(null)} style={styles.closeBtn}>
                        <X size={18} color={theme.textSecondary} />
                      </Pressable>
                    </View>

                    {/* Limit Break LB0..4 */}
                    <View style={{ gap: 5 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                          Limit Break / Uncap (上限解放)
                        </Text>
                        <SupportLbDiamonds lb={draftSupLb} maxLevel={capLv} compact />
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {[0, 1, 2, 3, 4].map((x) => {
                          const lvCap = s.lbLevels?.[x] ?? (s.rarity === 'SSR' ? 40 + x * 5 : 30 + x * 5);
                          return (
                            <Pressable
                              key={x}
                              onPress={() => {
                                setDraftSupLb(x);
                                setDraftSupLv(lvCap);
                              }}
                              style={[
                                styles.stepBtn,
                                {
                                  height: 40,
                                  backgroundColor: draftSupLb === x ? theme.brand : theme.surfaceElevated,
                                  borderColor: draftSupLb === x ? theme.brand : theme.borderControl,
                                },
                              ]}
                            >
                              <Text style={{ fontSize: 11.5, fontWeight: '800', color: draftSupLb === x ? '#FFF' : theme.textPrimary }}>
                                LB{x}
                              </Text>
                              <Text style={{ fontSize: 9.5, color: draftSupLb === x ? 'rgba(255,255,255,0.85)' : theme.textMuted }}>
                                Lv.{lvCap}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>

                    {/* Current Card Level Adjuster */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                        Current Level (Cap Lv.{capLv})
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Pressable
                          onPress={() => setDraftSupLv((v) => Math.max(1, v - 5))}
                          style={[styles.lvMiniBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }}>−5</Text>
                        </Pressable>
                        <Text style={{ minWidth: 42, textAlign: 'center', fontSize: 13.5, fontWeight: '800', color: theme.brandInk }}>
                          Lv.{Math.min(capLv, draftSupLv)}
                        </Text>
                        <Pressable
                          onPress={() => setDraftSupLv((v) => Math.min(capLv, v + 5))}
                          style={[styles.lvMiniBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }}>+5</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => setDraftSupLv(capLv)}
                          style={[styles.lvMiniBtn, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
                        >
                          <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.brandInk }}>Max</Text>
                        </Pressable>
                      </View>
                    </View>

                    {/* Save / Remove */}
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable
                        onPress={() => {
                          setOwnedSupport(s.id, { lb: draftSupLb, level: Math.min(capLv, draftSupLv) });
                          setEditSupport(null);
                        }}
                        style={[styles.primaryAction, { flex: 1, backgroundColor: theme.brand }]}
                      >
                        <Check size={15} color="#FFFFFF" />
                        <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
                          {owned ? 'Save Uncap & Level' : 'Add to My Collection'}
                        </Text>
                      </Pressable>
                      {owned ? (
                        <Pressable
                          onPress={() => {
                            setOwnedSupport(s.id, null);
                            setEditSupport(null);
                          }}
                          style={[styles.iconDangerBtn, { backgroundColor: theme.negTint, borderColor: theme.neg }]}
                        >
                          <Trash2 size={15} color={theme.neg} />
                        </Pressable>
                      ) : null}
                    </View>

                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable
                        onPress={() => {
                          const sid = s.id;
                          setEditSupport(null);
                          nav.push({ name: 'support', id: sid });
                        }}
                        style={[styles.secAction, { flex: 1, backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>Card Detail →</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          const sid = s.id;
                          setEditSupport(null);
                          nav.openCompareWith(sid);
                        }}
                        style={[styles.secAction, { flex: 1, backgroundColor: theme.brandTint, borderColor: theme.brand }]}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>Compare LB →</Text>
                      </Pressable>
                    </View>
                  </>
                );
              })()}
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>

      {/* 3. Account Sync Info & JSON Backup / Import Modal */}
      <Modal visible={syncOpen} transparent animationType="fade" onRequestClose={() => setSyncOpen(false)}>
        <Pressable
          style={[styles.backdrop, { paddingTop: Math.max(18, insets.top + 10) }]}
          onPress={() => setSyncOpen(false)}
        >
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, maxHeight: '86%' }]}
            onPress={() => {}}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
                Collection Sync & Backup
              </Text>
              <Pressable onPress={() => setSyncOpen(false)} style={styles.closeBtn}>
                <X size={18} color={theme.textSecondary} />
              </Pressable>
            </View>

            <SegmentedControl<'how' | 'export' | 'import'>
              value={syncTab}
              onChange={(v) => {
                setSyncTab(v);
                setImportStatus(null);
              }}
              options={[
                { value: 'how', label: 'Game Sync Info' },
                { value: 'export', label: 'Export JSON' },
                { value: 'import', label: 'Import JSON' },
              ]}
            />

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {syncTab === 'how' ? (
                <View style={{ gap: 9 }}>
                  <View style={[styles.infoBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }}>
                      Why isn’t there a Bandai Namco login button?
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>
                      Gakuen Idolmaster has no public account API, and Android sandboxes the game’s private save folder. Intercepting encrypted game traffic violates Bandai Namco’s Terms of Service and can risk your game account.
                    </Text>
                  </View>

                  <View style={[styles.infoBox, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.brandInk }}>
                      Fastest Safe Setup (Under 45 Seconds)
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.textPrimary, lineHeight: 17 }}>
                      1. Tap “+ All R & SR” to mark all common cards owned at once.{'\n'}
                      2. Turn on “Quick Select”, filter by SSR, and tap the SSR P-Idols & Supports you own while looking at your in-game idol/support list.{'\n'}
                      3. Use Export / Import JSON anytime to sync your exact box between your phone and MuMuPlayer!
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 4 }}>
                    <Text style={{ fontSize: 12, color: theme.textMuted }}>
                      {ownedPCount} P-Idols · {ownedSCount} Supports saved
                    </Text>
                    <Pressable
                      onPress={() => {
                        if (!confirmClear) {
                          setConfirmClear(true);
                          return;
                        }
                        clearCollection();
                        setConfirmClear(false);
                      }}
                      style={[
                        styles.pillBtn,
                        {
                          backgroundColor: confirmClear ? theme.negTint : theme.surfaceElevated,
                          borderColor: confirmClear ? theme.neg : theme.borderControl,
                        },
                      ]}
                    >
                      <Trash2 size={12} color={confirmClear ? theme.neg : theme.textSecondary} />
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: confirmClear ? theme.neg : theme.textSecondary }}>
                        {confirmClear ? 'Tap Again to Clear All' : 'Reset Collection'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : syncTab === 'export' ? (
                <View style={{ gap: 9 }}>
                  <Text style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>
                    Share or save your collection JSON to Google Keep, Drive, Discord, or clipboard to transfer between your phone and MuMuPlayer:
                  </Text>
                  <Pressable
                    onPress={handleShareExport}
                    style={[styles.primaryAction, { backgroundColor: theme.brand }]}
                  >
                    <Share2 size={15} color="#FFFFFF" />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
                      Share / Save Backup JSON
                    </Text>
                  </Pressable>
                  <TextInput
                    value={exportCollectionJson()}
                    editable={false}
                    multiline
                    selectTextOnFocus
                    style={[
                      styles.jsonBox,
                      { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline, color: theme.textSecondary },
                    ]}
                  />
                </View>
              ) : (
                <View style={{ gap: 9 }}>
                  <Text style={{ fontSize: 12, color: theme.textSecondary, lineHeight: 17 }}>
                    Paste your exported Hatsuboshi Codex JSON below to merge it into your collection:
                  </Text>
                  <TextInput
                    value={importText}
                    onChangeText={setImportText}
                    multiline
                    placeholder='{"app":"hatsuboshi-codex","pIdols":{...},"supports":{...}}'
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.jsonBox,
                      { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl, color: theme.textPrimary },
                    ]}
                  />
                  {importStatus ? (
                    <Text style={{ fontSize: 12, fontWeight: '700', color: importStatus.ok ? theme.brandInk : theme.neg }}>
                      {importStatus.msg}
                    </Text>
                  ) : null}
                  <Pressable
                    onPress={handleImportSubmit}
                    style={[styles.primaryAction, { backgroundColor: theme.brand }]}
                  >
                    <Upload size={15} color="#FFFFFF" />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
                      Import & Merge Collection
                    </Text>
                  </Pressable>
                </View>
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );

  // ==================== P-IDOL 3-COLUMN COLLECTION GRID ====================
  if (kind === 'pidols') {
    return (
      <>
        <FlatList
          key="collection-pidols-3col"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.listPad}
          data={filteredPIdols}
          keyExtractor={(p) => String(p.id)}
          numColumns={3}
          columnWrapperStyle={{ gap: 8 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={emptyBlock}
          initialNumToRender={15}
          maxToRenderPerBatch={15}
          windowSize={7}
          renderItem={({ item: p }) => {
            const owned = collection.pIdols[String(p.id)];
            const idl = idolById.get(p.idolId);
            const useAwak =
              (owned ? owned.stLv >= 3 && settings.defaultArt === 'awakened' : settings.defaultArt === 'awakened') &&
              Boolean(p.hdAwakenedPath);
            const artPath = useAwak ? p.hdAwakenedPath : p.hdBasePath;
            const uri = resolvePackImage(settings.hdPackBaseUrl, artPath, p.portraitUrl);
            const title = pickLangText(settings.lang, p.titleEn, p.titleJp);

            return (
              <Pressable
                onPress={() => {
                  if (quickSelect) toggleOwnedPIdol(p.id);
                  else openPIdolSheet(p);
                }}
                style={[
                  styles.pidolCell,
                  {
                    backgroundColor: theme.surfaceCard,
                    borderColor: owned ? theme.brand : theme.borderHairline,
                    borderWidth: owned ? 1.5 : 1,
                    opacity: owned ? 1 : 0.56,
                  },
                ]}
              >
                <View style={styles.pidolThumb}>
                  <Image
                    source={{ uri }}
                    placeholder={IDOL_ICONS[p.idolId]}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    contentPosition="top"
                    cachePolicy="memory-disk"
                  />
                  <View style={styles.cornerTopLeft}>
                    <RarityBadge rarity={p.rarity} />
                  </View>
                  <View style={styles.cornerTopRight}>
                    <PlanBadge plan={p.plan} iconOnly />
                  </View>
                  {owned ? (
                    <View style={styles.cornerBottomLeft}>
                      <PIdolLevelStrip stLv={owned.stLv} bloomLb={owned.bloomLb} />
                    </View>
                  ) : p.isPreview && !p.hdBaseAsset ? (
                    <View style={[styles.upcomingPill, { backgroundColor: 'rgba(18,18,22,0.75)' }]}>
                      <Text style={styles.upcomingText}>Upcoming</Text>
                    </View>
                  ) : null}
                  <View
                    style={[
                      styles.checkCircle,
                      { backgroundColor: owned ? theme.brand : 'rgba(18,18,22,0.55)' },
                    ]}
                  >
                    {owned ? <Check size={12} color="#FFFFFF" /> : <Plus size={12} color="#FFFFFF" />}
                  </View>
                </View>
                <View style={{ padding: 6, gap: 1 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                    {title}
                  </Text>
                  <Text style={{ fontSize: 9.5, color: theme.textMuted }} numberOfLines={1}>
                    {idl ? pickLangText(settings.lang, idl.en.split(' ')[0], idl.nameJp) : ''}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
        {modals}
      </>
    );
  }

  // ==================== SUPPORT CARD 2-COLUMN GRID OR LIST ====================
  if (supportView === 'grid') {
    return (
      <>
        <FlatList
          key="collection-supports-2col"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.listPad}
          data={filteredSupports}
          keyExtractor={(s) => s.id}
          numColumns={2}
          columnWrapperStyle={{ gap: 8 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={emptyBlock}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          renderItem={({ item: s }) => {
            const owned = collection.supports[s.id];
            const uri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);
            const title = pickLangText(settings.lang, s.nameEn, s.nameJp);
            const effLv = owned
              ? owned.level ?? s.lbLevels?.[owned.lb] ?? 60
              : undefined;
            return (
              <Pressable
                onPress={() => {
                  if (quickSelect) toggleOwnedSupport(s.id);
                  else openSupportSheet(s);
                }}
                style={[
                  styles.supGridCell,
                  {
                    backgroundColor: theme.surfaceCard,
                    borderColor: owned ? theme.brand : theme.borderHairline,
                    borderWidth: owned ? 1.5 : 1,
                    opacity: owned ? 1 : 0.56,
                  },
                ]}
              >
                <View style={styles.supThumbWrap}>
                  <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" />
                  <View style={styles.cornerTopLeft}>
                    <RarityBadge rarity={s.rarity} />
                  </View>
                  <View style={styles.cornerTopRight}>
                    <PlanBadge plan={s.plan} iconOnly />
                  </View>
                  {owned ? (
                    <View style={styles.cornerBottomLeft}>
                      <SupportLbDiamonds lb={owned.lb} maxLevel={effLv} compact darkBackdrop />
                    </View>
                  ) : null}
                  <View
                    style={[
                      styles.checkCircle,
                      { backgroundColor: owned ? theme.brand : 'rgba(18,18,22,0.55)' },
                    ]}
                  >
                    {owned ? <Check size={12} color="#FFFFFF" /> : <Plus size={12} color="#FFFFFF" />}
                  </View>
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
          }}
        />
        {modals}
      </>
    );
  }

  return (
    <>
      <FlatList
        key="collection-supports-1col"
        style={{ flex: 1, backgroundColor: theme.bgCanvas }}
        contentContainerStyle={styles.listPad}
        data={filteredSupports}
        keyExtractor={(s) => s.id}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={emptyBlock}
        initialNumToRender={14}
        maxToRenderPerBatch={14}
        renderItem={({ item: s }) => {
          const owned = collection.supports[s.id];
          const uri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);
          const title = pickLangText(settings.lang, s.nameEn, s.nameJp);
          const effLv = owned ? owned.level ?? s.lbLevels?.[owned.lb] ?? 60 : undefined;
          return (
            <Pressable
              onPress={() => {
                if (quickSelect) toggleOwnedSupport(s.id);
                else openSupportSheet(s);
              }}
              style={[
                styles.supListRow,
                {
                  backgroundColor: theme.surfaceCard,
                  borderColor: owned ? theme.brand : theme.borderHairline,
                  borderWidth: owned ? 1.5 : 1,
                  opacity: owned ? 1 : 0.62,
                },
              ]}
            >
              <Image source={{ uri }} style={styles.supListThumb} contentFit="cover" cachePolicy="memory-disk" />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                  {title}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <RarityBadge rarity={s.rarity} />
                  <AttrBadge type={s.type} />
                  <PlanBadge plan={s.plan} iconOnly />
                  {owned ? <SupportLbDiamonds lb={owned.lb} maxLevel={effLv} compact /> : null}
                </View>
              </View>
              <View
                style={[
                  styles.listCheckCircle,
                  { backgroundColor: owned ? theme.brand : theme.surfaceElevated, borderColor: owned ? theme.brand : theme.borderControl },
                ]}
              >
                {owned ? <Check size={14} color="#FFFFFF" /> : <Plus size={14} color={theme.textSecondary} />}
              </View>
            </Pressable>
          );
        }}
      />
      {modals}
    </>
  );
}

const styles = StyleSheet.create({
  listPad: { padding: 14, paddingBottom: 32 },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 10 },
  progBox: { flex: 1, borderRadius: 12, borderWidth: 1, padding: 9, gap: 5 },
  progTrack: { height: 6, borderRadius: 999, overflow: 'hidden' },
  progFill: { height: '100%', borderRadius: 999 },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  hintStrip: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  searchInput: { height: 39, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13 },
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
  chipFace: { width: 16, height: 16, borderRadius: 8 },
  pidolCell: { flex: 1, maxWidth: '32%', borderRadius: 12, overflow: 'hidden' },
  pidolThumb: { width: '100%', aspectRatio: 0.84, position: 'relative', backgroundColor: '#EAE6DF' },
  supGridCell: { flex: 1, maxWidth: '48.9%', borderRadius: 12, overflow: 'hidden' },
  supThumbWrap: { width: '100%', aspectRatio: 16 / 9, position: 'relative', backgroundColor: '#EAE6DF' },
  cornerTopLeft: { position: 'absolute', top: 4, left: 4 },
  cornerTopRight: { position: 'absolute', top: 4, right: 4 },
  cornerBottomLeft: { position: 'absolute', bottom: 4, left: 4 },
  checkCircle: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  upcomingPill: { position: 'absolute', bottom: 5, left: 5, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  upcomingText: { color: '#FFF', fontSize: 8.5, fontWeight: '800' },
  supListRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 9, borderRadius: 13 },
  supListThumb: { width: 74, height: 44, borderRadius: 8, backgroundColor: '#EAE6DF' },
  listCheckCircle: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12,10,10,0.58)',
    justifyContent: 'flex-start',
    paddingHorizontal: 14,
  },
  sheet: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 11 },
  closeBtn: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  modalPortrait: { width: 56, height: 74, borderRadius: 10, borderWidth: 1.5, backgroundColor: '#EAE6DF' },
  modalSupArt: { width: 88, height: 52, borderRadius: 9, backgroundColor: '#EAE6DF' },
  stepBtn: { flex: 1, height: 34, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lvMiniBtn: { height: 28, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primaryAction: {
    height: 40,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  iconDangerBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  secAction: {
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  infoBox: { borderRadius: 12, borderWidth: 1, padding: 11, gap: 5 },
  jsonBox: { minHeight: 115, maxHeight: 190, borderRadius: 12, borderWidth: 1, padding: 10, fontSize: 11.5, textAlignVertical: 'top' },
});
