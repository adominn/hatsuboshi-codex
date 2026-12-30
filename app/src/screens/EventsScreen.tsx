import { Image } from 'expo-image';
import { ArrowUpDown, SlidersHorizontal, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SwipeableBannerArt } from '../components/GakumasBannerArt';
import { IdolAvatar, PlanBadge } from '../components/GakumasBadges';
import { ChipRail, FilterChip, SegmentedControl, UnderlineTabs } from '../components/SegmentedControl';
import { SortSheetModal } from '../components/SortSheetModal';
import { useApp } from '../context/AppContext';
import {
  IDOL_ICONS,
  pickLangSub,
  pickLangText,
  PLAN_LOGOS,
  resolvePackImage,
  resolvePIdolLandscapeBanner,
} from '../data/assets';
import {
  BANNERS,
  CONTEST_SEASONS,
  EVENTS,
  IDOL_ROAD_STAGES,
  idolById,
  IDOLS,
  pIdolById,
  supportById,
} from '../data/catalog';
import {
  BANNER_SORT_OPTIONS,
  BannerSortKey,
  EVENT_SORT_OPTIONS,
  EventSortKey,
  sortBanners,
  SortDir,
  sortEvents,
} from '../lib/sorting';
import { matchesSearch } from '../lib/search';
import { PlanType } from '../types/gakumas';
import { EventsSubTab, NavigationActions } from '../types/navigation';

const PLAYABLE_IDOLS = IDOLS.filter((i) => i.id !== 14);

export function EventsScreen({
  subTab,
  onChangeSubTab,
  nav,
}: {
  subTab: EventsSubTab;
  onChangeSubTab: (s: EventsSubTab) => void;
  nav: NavigationActions;
}) {
  const { settings, theme, openLightbox } = useApp();
  const [eventSection, setEventSection] = useState<'current' | 'past'>('current');
  const [bannerSection, setBannerSection] = useState<'current' | 'past'>('current');
  const [query, setQuery] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('All');
  const [bannerType, setBannerType] = useState<'All' | 'Fes' | 'Limited' | 'Platina'>('All');
  const [bannerPlan, setBannerPlan] = useState<'All' | PlanType>('All');
  const [bannerIdolId, setBannerIdolId] = useState<number | null>(null);
  const [contestPlan, setContestPlan] = useState<'All' | PlanType>('All');
  const [roadPlan, setRoadPlan] = useState<'All' | PlanType>('All');
  const [filterOpen, setFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [eventSort, setEventSort] = useState<{ key: EventSortKey; dir: SortDir }>({ key: 'releaseOrder', dir: 'desc' });
  const [bannerSort, setBannerSort] = useState<{ key: BannerSortKey; dir: SortDir }>({ key: 'releaseDate', dir: 'desc' });
  const [seasonIdx, setSeasonIdx] = useState(0);
  const [roadIdolId, setRoadIdolId] = useState<number>(1);

  const eventTypes = useMemo(() => ['All', ...new Set(EVENTS.map((e) => e.type))], []);
  const currentEvents = useMemo(() => EVENTS.slice(0, 2), []);
  const pastEvents = useMemo(() => EVENTS.slice(2), []);

  const currentBanners = useMemo(() => BANNERS.slice(0, 2), []);
  const pastBanners = useMemo(() => BANNERS.slice(2), []);

  const displayedEvents = useMemo(() => {
    if (eventSection === 'current') return currentEvents;
    const q = query.trim();
    const list = pastEvents.filter((e) => {
      if (eventTypeFilter !== 'All' && e.type !== eventTypeFilter) return false;
      if (!q) return true;
      const featNames = (e.featuredIdolIds || []).flatMap((id) => {
        const idl = idolById.get(id);
        return idl ? [idl.en, idl.nameJp] : [];
      });
      return matchesSearch(q, [e.nameEn, e.nameJp, e.type, ...featNames]);
    });
    return sortEvents(list, eventSort.key, eventSort.dir, settings.lang);
  }, [eventSection, currentEvents, pastEvents, query, eventTypeFilter, eventSort, settings.lang]);

  const displayedBanners = useMemo(() => {
    const baseList = bannerSection === 'current' ? currentBanners : pastBanners;
    if (bannerSection === 'current' && bannerPlan === 'All' && bannerIdolId === null) return currentBanners;
    const q = query.trim();
    const list = (bannerSection === 'current' ? BANNERS : baseList).filter((b) => {
      if (bannerType !== 'All' && b.type !== bannerType) return false;
      if (bannerPlan !== 'All') {
        const pMatch = b.featuredPIdolIds.some((pid) => pIdolById.get(pid)?.plan === bannerPlan);
        const sMatch = (b.featuredSupportIds || []).some((sid) => supportById.get(sid)?.plan === bannerPlan);
        if (!pMatch && !sMatch) return false;
      }
      if (bannerIdolId !== null) {
        const pMatch = b.featuredPIdolIds.some((pid) => pIdolById.get(pid)?.idolId === bannerIdolId);
        const sMatch = (b.featuredSupportIds || []).some((sid) => (supportById.get(sid)?.characterIds || []).includes(bannerIdolId));
        if (!pMatch && !sMatch) return false;
      }
      if (!q) return true;
      const featFields = [
        ...b.featuredPIdolIds.flatMap((pid) => {
          const p = pIdolById.get(pid);
          const idl = p ? idolById.get(p.idolId) : undefined;
          return [p?.titleEn, p?.titleJp, idl?.en, idl?.nameJp];
        }),
        ...(b.featuredSupportIds || []).flatMap((sid) => {
          const s = supportById.get(sid);
          return [s?.nameEn, s?.nameJp];
        }),
      ];
      return matchesSearch(q, [b.nameEn, b.nameJp, b.startDate, b.notesEn, ...featFields]);
    });
    return sortBanners(list, bannerSort.key, bannerSort.dir, settings.lang);
  }, [bannerSection, currentBanners, pastBanners, query, bannerType, bannerPlan, bannerIdolId, bannerSort, settings.lang]);

  const activeSeason = CONTEST_SEASONS[seasonIdx] || CONTEST_SEASONS[0];
  const roadIdols = useMemo(() => {
    const ids = new Set(IDOL_ROAD_STAGES.map((r) => r.idolId));
    return IDOLS.filter((i) => ids.has(i.id));
  }, []);
  const activeRoadStages = useMemo(
    () =>
      IDOL_ROAD_STAGES.filter(
        (r) => r.idolId === roadIdolId && (roadPlan === 'All' || !r.plan || r.plan === roadPlan),
      ),
    [roadIdolId, roadPlan],
  );

  const activePastFilterCount =
    subTab === 'events'
      ? eventTypeFilter !== 'All'
        ? 1
        : 0
      : (bannerType !== 'All' ? 1 : 0) + (bannerPlan !== 'All' ? 1 : 0) + (bannerIdolId !== null ? 1 : 0);
  const isCustomPastSort =
    subTab === 'events'
      ? eventSort.key !== 'releaseOrder' || eventSort.dir !== 'desc'
      : bannerSort.key !== 'releaseDate' || bannerSort.dir !== 'desc';

  const headerBlock = (
    <View style={{ gap: 10, paddingBottom: 10 }}>
      <View style={styles.topRow}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>Events & Modes</Text>
      </View>

      <View style={{ marginHorizontal: -14 }}>
        <UnderlineTabs<EventsSubTab>
          value={subTab}
          onChange={(v) => {
            setQuery('');
            onChangeSubTab(v);
          }}
          options={[
            { value: 'events', label: 'Events' },
            { value: 'banners', label: 'Banners' },
            { value: 'contest', label: 'Contest' },
            { value: 'road', label: 'Idol Road' },
          ]}
        />
      </View>

      {subTab === 'events' ? (
        <>
          <SegmentedControl
            value={eventSection}
            onChange={(v) => {
              setQuery('');
              setEventSection(v);
            }}
            options={[
              { value: 'current', label: `Current (${currentEvents.length})` },
              { value: 'past', label: `Past Archive (${pastEvents.length})` },
            ]}
          />
          {eventSection === 'past' ? (
            <View style={styles.searchRow}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search past Story Events..."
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
                    backgroundColor: isCustomPastSort ? theme.brandTint : theme.surfaceCard,
                    borderColor: isCustomPastSort ? theme.brand : theme.borderControl,
                  },
                ]}
              >
                <ArrowUpDown size={15} color={isCustomPastSort ? theme.brandInk : theme.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => setFilterOpen(true)}
                style={[
                  styles.filterBtn,
                  {
                    backgroundColor: activePastFilterCount > 0 ? theme.brand : theme.surfaceCard,
                    borderColor: activePastFilterCount > 0 ? theme.brand : theme.borderControl,
                  },
                ]}
              >
                <SlidersHorizontal size={15} color={activePastFilterCount > 0 ? '#FFF' : theme.textPrimary} />
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: activePastFilterCount > 0 ? '#FFF' : theme.textPrimary }}>
                  Filter{activePastFilterCount > 0 ? ` (${activePastFilterCount})` : ''}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}

      {subTab === 'banners' ? (
        <>
          <SegmentedControl
            value={bannerSection}
            onChange={(v) => {
              setQuery('');
              setBannerSection(v);
            }}
            options={[
              { value: 'current', label: `Current (${currentBanners.length})` },
              { value: 'past', label: `Past Banners (${pastBanners.length})` },
            ]}
          />
          <ChipRail>
            <FilterChip
              label="All Plans"
              active={bannerPlan === 'All' && bannerIdolId === null}
              onPress={() => {
                setBannerPlan('All');
                setBannerIdolId(null);
              }}
            />
            {(['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[]).map((pl) => (
              <FilterChip
                key={pl}
                label={pl}
                active={bannerPlan === pl}
                onPress={() => setBannerPlan(bannerPlan === pl ? 'All' : pl)}
                left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
              />
            ))}
            {PLAYABLE_IDOLS.map((idl) => (
              <FilterChip
                key={idl.id}
                label={settings.lang === 'ruby' ? idl.nameJp.split(' ').pop() || idl.nameJp : idl.en.split(' ')[0]}
                active={bannerIdolId === idl.id}
                onPress={() => setBannerIdolId(bannerIdolId === idl.id ? null : idl.id)}
                left={
                  IDOL_ICONS[idl.id] ? (
                    <Image source={IDOL_ICONS[idl.id]} style={{ width: 15, height: 15, borderRadius: 7.5 }} contentFit="cover" />
                  ) : undefined
                }
              />
            ))}
          </ChipRail>
          {bannerSection === 'past' ? (
            <View style={styles.searchRow}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search past banners (idol, title, year)..."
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
                    backgroundColor: isCustomPastSort ? theme.brandTint : theme.surfaceCard,
                    borderColor: isCustomPastSort ? theme.brand : theme.borderControl,
                  },
                ]}
              >
                <ArrowUpDown size={15} color={isCustomPastSort ? theme.brandInk : theme.textPrimary} />
              </Pressable>
              <Pressable
                onPress={() => setFilterOpen(true)}
                style={[
                  styles.filterBtn,
                  {
                    backgroundColor: activePastFilterCount > 0 ? theme.brand : theme.surfaceCard,
                    borderColor: activePastFilterCount > 0 ? theme.brand : theme.borderControl,
                  },
                ]}
              >
                <SlidersHorizontal size={15} color={activePastFilterCount > 0 ? '#FFF' : theme.textPrimary} />
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: activePastFilterCount > 0 ? '#FFF' : theme.textPrimary }}>
                  Filter{activePastFilterCount > 0 ? ` (${activePastFilterCount})` : ''}
                </Text>
              </Pressable>
            </View>
          ) : null}
        </>
      ) : null}
    </View>
  );

  const archiveFilterModal = (
    <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}>
      <Pressable style={styles.sheetBackdrop} onPress={() => setFilterOpen(false)}>
        <Pressable style={[styles.sheetBody, { backgroundColor: theme.surfaceCard }]} onPress={() => {}}>
          <View style={styles.sheetHead}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>
              {subTab === 'events' ? 'Filter Past Events' : 'Filter Past Banners'}
            </Text>
            <Pressable onPress={() => setFilterOpen(false)} style={styles.sheetClose}>
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>
          <View style={styles.wrapChips}>
            {subTab === 'events'
              ? eventTypes.map((et) => (
                  <FilterChip
                    key={et}
                    label={et}
                    active={eventTypeFilter === et}
                    onPress={() => {
                      setEventTypeFilter(et);
                      setFilterOpen(false);
                    }}
                  />
                ))
              : (['All', 'Fes', 'Limited', 'Platina'] as const).map((bt) => (
                  <FilterChip
                    key={bt}
                    label={bt === 'All' ? 'All Pools' : bt}
                    active={bannerType === bt}
                    onPress={() => {
                      setBannerType(bt);
                      setFilterOpen(false);
                    }}
                  />
                ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );

  const archiveSortModal =
    subTab === 'events' ? (
      <SortSheetModal
        visible={sortOpen}
        title="Sort Past Events"
        options={EVENT_SORT_OPTIONS}
        activeKey={eventSort.key}
        activeDir={eventSort.dir}
        defaultKey="releaseOrder"
        defaultDir="desc"
        onSelect={(key, dir) => setEventSort({ key, dir })}
        onToggleDir={(dir) => setEventSort((prev) => ({ ...prev, dir }))}
        onReset={() => setEventSort({ key: 'releaseOrder', dir: 'desc' })}
        onClose={() => setSortOpen(false)}
      />
    ) : subTab === 'banners' ? (
      <SortSheetModal
        visible={sortOpen}
        title="Sort Past Banners"
        options={BANNER_SORT_OPTIONS}
        activeKey={bannerSort.key}
        activeDir={bannerSort.dir}
        defaultKey="releaseDate"
        defaultDir="desc"
        onSelect={(key, dir) => setBannerSort({ key, dir })}
        onToggleDir={(dir) => setBannerSort((prev) => ({ ...prev, dir }))}
        onReset={() => setBannerSort({ key: 'releaseDate', dir: 'desc' })}
        onClose={() => setSortOpen(false)}
      />
    ) : null;

  // 1. EVENTS (Exact 2.8:1 Unsquished Official Story Event Banners + Current vs Past Archive!)
  if (subTab === 'events') {
    return (
      <>
        <FlatList
          key="events-list"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.container}
          data={displayedEvents}
          keyExtractor={(ev) => ev.id}
          ListHeaderComponent={headerBlock}
          ListFooterComponent={
            eventSection === 'current' ? (
              <Pressable
                onPress={() => setEventSection('past')}
                style={[styles.archiveCta, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.brandInk }}>
                  Browse Past Story Events Archive ({pastEvents.length}) →
                </Text>
              </Pressable>
            ) : undefined
          }
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item: ev }) => {
            const bannerUri = resolvePackImage(settings.hdPackBaseUrl, ev.hdBannerPath, '');
            const title = pickLangText(settings.lang, ev.nameEn, ev.nameJp);
            const subJp = pickLangSub(settings.lang, ev.nameEn, ev.nameJp);
            return (
              <Pressable
                onPress={() => nav.push({ name: 'event', id: ev.id })}
                style={[styles.bannerCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              >
                {bannerUri ? (
                  <Pressable
                    onPress={() =>
                      openLightbox({
                        title,
                        images: [{ uri: bannerUri, label: ev.type, subtitle: ev.badge }],
                      })
                    }
                    style={styles.eventBannerWrap}
                  >
                    <Image
                      source={{ uri: bannerUri }}
                      style={styles.eventBannerImg}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                  </Pressable>
                ) : null}
                <View style={styles.bannerBody}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <View style={[styles.solidPill, { backgroundColor: ev.accent }]}>
                      <Text style={styles.solidPillText}>{ev.type}</Text>
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>{ev.badge}</Text>
                  </View>
                  <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }}>{title}</Text>
                  {subJp ? <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 1 }}>{subJp}</Text> : null}
                  <Text style={{ fontSize: 12, color: theme.textSecondary, marginTop: 4 }}>{ev.summaryEn}</Text>
                </View>
              </Pressable>
            );
          }}
        />
        {archiveFilterModal}
        {archiveSortModal}
      </>
    );
  }

  // 2. BANNERS (16:9 Uncropped Landscape Framing + Swipeable Multi-Slides + Current vs Past Archive!)
  if (subTab === 'banners') {
    return (
      <>
        <FlatList
          key="banners-list"
          style={{ flex: 1, backgroundColor: theme.bgCanvas }}
          contentContainerStyle={styles.container}
          data={displayedBanners}
          keyExtractor={(b) => b.id}
          ListHeaderComponent={headerBlock}
          ListFooterComponent={
            bannerSection === 'current' ? (
              <Pressable
                onPress={() => setBannerSection('past')}
                style={[styles.archiveCta, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.brandInk }}>
                  View Past Banner History ({pastBanners.length}) →
                </Text>
              </Pressable>
            ) : undefined
          }
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          ItemSeparatorComponent={() => <View style={{ height: 11 }} />}
          renderItem={({ item: b }) => {
            const title = pickLangText(settings.lang, b.nameEn, b.nameJp);
            const subJp = pickLangSub(settings.lang, b.nameEn, b.nameJp);

            // Card displays crisp 16:9 official landscape banner art (`cidol_land/...`);
            // Lightbox shows full vertical 720x1280 portrait art!
            const pEntries = b.featuredPIdolIds
              .map((pid) => {
                const p = pIdolById.get(pid);
                if (!p) return null;
                const idl = idolById.get(p.idolId);
                return {
                  landUri: resolvePIdolLandscapeBanner(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl),
                  fullUri: resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl),
                  fallbackSource: IDOL_ICONS[p.idolId],
                  label: `${idl ? pickLangText(settings.lang, idl.en, idl.nameJp) : ''} — ${pickLangText(settings.lang, p.titleEn, p.titleJp)}`,
                  subtitle: `${p.rarity} · ${p.plan}`,
                };
              })
              .filter((x): x is NonNullable<typeof x> => Boolean(x));

            const sEntries = (b.featuredSupportIds || [])
              .map((sid) => {
                const sc = supportById.get(sid);
                if (!sc) return null;
                const uri = resolvePackImage(settings.hdPackBaseUrl, sc.hdPath, sc.artworkUrl);
                return {
                  landUri: uri,
                  fullUri: uri,
                  fallbackSource: undefined,
                  label: pickLangText(settings.lang, sc.nameEn, sc.nameJp),
                  subtitle: `${sc.rarity} ${sc.type} Support`,
                };
              })
              .filter((x): x is NonNullable<typeof x> => Boolean(x));

            const allEntries = [...pEntries, ...sEntries];
            const cardSlides = allEntries.map((e) => ({
              uri: e.landUri,
              label: e.label,
              subtitle: e.subtitle,
              contentPosition: 'center' as const,
            }));
            const lightboxImages = allEntries.map((e) => ({
              uri: e.fullUri,
              label: e.label,
              subtitle: e.subtitle,
              fallbackSource: e.fallbackSource,
            }));

            return (
              <View style={[styles.bannerCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
                <SwipeableBannerArt
                  accent={b.accent}
                  slides={cardSlides}
                  height={202}
                  title={title}
                  subtitle={`${b.startDate} · Spark ${b.spark}`}
                  onPressSlide={(idx) => {
                    if (lightboxImages.length > 0) {
                      openLightbox({
                        title,
                        initialIndex: idx,
                        images: lightboxImages,
                      });
                    }
                  }}
                  topLeft={
                    <>
                      <View style={[styles.solidPill, { backgroundColor: b.accent }]}>
                        <Text style={styles.solidPillText}>{b.type}</Text>
                      </View>
                      <View style={[styles.solidPill, { backgroundColor: 'rgba(18,17,16,0.7)' }]}>
                        <Text style={styles.solidPillText}>{b.rate}</Text>
                      </View>
                    </>
                  }
                />
                <Pressable onPress={() => nav.push({ name: 'banner', id: b.id })} style={styles.bannerBody}>
                  {subJp ? <Text style={{ fontSize: 11, color: theme.textMuted, marginBottom: 2 }}>{subJp}</Text> : null}
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Text style={{ flex: 1, fontSize: 12, color: theme.textSecondary }}>{b.notesEn}</Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brandInk }}>Details →</Text>
                  </View>
                </Pressable>
              </View>
            );
          }}
        />
        {archiveFilterModal}
        {archiveSortModal}
      </>
    );
  }

  // 3 & 4. CONTEST SEASONS + IDOL ROAD
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bgCanvas }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {headerBlock}

      {subTab === 'contest' && activeSeason ? (
        <>
          <ChipRail>
            {CONTEST_SEASONS.slice(0, 14).map((cs, idx) => (
              <FilterChip
                key={cs.season}
                label={`Season ${cs.season}${idx === 0 ? ' (Latest)' : ''}`}
                active={seasonIdx === idx}
                onPress={() => setSeasonIdx(idx)}
              />
            ))}
          </ChipRail>
          <ChipRail>
            <FilterChip label="All Plans" active={contestPlan === 'All'} onPress={() => setContestPlan('All')} />
            {(['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[]).map((pl) => (
              <FilterChip
                key={pl}
                label={pl}
                active={contestPlan === pl}
                onPress={() => setContestPlan(contestPlan === pl ? 'All' : pl)}
                left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
              />
            ))}
          </ChipRail>
          <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
              Contest Season {activeSeason.season}
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
              Grade 1: 1 unit/slot · Grade 3+: 2 units · Grade 6+: 3 units (Main + Sub Memory each)
            </Text>
          </View>
          {activeSeason.stages
            .filter((st) => contestPlan === 'All' || st.plan === contestPlan)
            .map((st, idx) => {
            const desc = pickLangText(settings.lang, st.descriptionEn || st.description, st.descriptionJp || st.description);
            return (
              <View
                key={st.id}
                style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 8 }]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
                      Slot {st.stage ?? idx + 1}
                    </Text>
                    <PlanBadge plan={st.plan} />
                    <View style={[styles.miniPill, { backgroundColor: theme.surfaceElevated }]}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>{st.totalTurns}T</Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Pressable
                      onPress={() =>
                        nav.openRunForContest(
                          st.plan,
                          st.criteria,
                          `Season ${activeSeason.season} · Slot ${st.stage ?? idx + 1}`,
                        )
                      }
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>Farm Memory</Text>
                    </Pressable>
                    <Pressable onPress={() => nav.openContestSim(idx)}>
                      <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.brandInk }}>Simulate →</Text>
                    </Pressable>
                  </View>
                </View>
                <View style={styles.trendBar}>
                  <View style={{ flex: st.criteria[0], backgroundColor: theme.vo }} />
                  <View style={{ flex: st.criteria[1], backgroundColor: theme.da }} />
                  <View style={{ flex: st.criteria[2], backgroundColor: theme.vi }} />
                </View>
                <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                  Vo {st.criteria[0]}% / Da {st.criteria[1]}% / Vi {st.criteria[2]}% · Turns ({st.turnCounts.join('/')})
                </Text>
                {desc ? (
                  <View style={[styles.effectWell, { backgroundColor: theme.surfaceElevated }]}>
                    <Text style={{ fontSize: 11.5, color: theme.textPrimary }}>{desc}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </>
      ) : null}

      {subTab === 'road' ? (
        <>
          <ChipRail>
            {roadIdols.map((idl) => (
              <FilterChip
                key={idl.id}
                label={settings.lang === 'ruby' ? idl.nameJp.split(' ').pop() || idl.nameJp : idl.en.split(' ')[0]}
                active={roadIdolId === idl.id}
                onPress={() => setRoadIdolId(idl.id)}
                left={
                  IDOL_ICONS[idl.id] ? (
                    <Image source={IDOL_ICONS[idl.id]} style={{ width: 17, height: 17, borderRadius: 8.5 }} contentFit="cover" />
                  ) : undefined
                }
              />
            ))}
          </ChipRail>
          <ChipRail>
            <FilterChip label="All Plans" active={roadPlan === 'All'} onPress={() => setRoadPlan('All')} />
            {(['Sense', 'Logic', 'Anomaly', 'Free'] as PlanType[]).map((pl) => (
              <FilterChip
                key={pl}
                label={pl}
                active={roadPlan === pl}
                onPress={() => setRoadPlan(roadPlan === pl ? 'All' : pl)}
                left={<Image source={PLAN_LOGOS[pl]} cachePolicy="none" style={{ width: 14, height: 14 }} contentFit="contain" />}
              />
            ))}
          </ChipRail>
          {(() => {
            const idol = idolById.get(roadIdolId);
            return idol ? (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: theme.surfaceCard,
                    borderColor: theme.borderHairline,
                    borderLeftWidth: 4,
                    borderLeftColor: idol.color,
                    gap: 8,
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <IdolAvatar idolId={idol.id} color={idol.color} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                      {pickLangText(settings.lang, idol.en, idol.nameJp)} — Idol Road
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                      Unlock: Producer Mission #60 + {idol.en.split(' ')[0]} True End
                    </Text>
                  </View>
                </View>
                <Text style={{ fontSize: 11.5, color: theme.textSecondary, lineHeight: 16 }}>
                  Milestones: Stage 10 / 15 / 25 unlock Hajime outfits · Jewels, Producer EXP & Master Notes.
                </Text>
              </View>
            ) : null;
          })()}
          {activeRoadStages.map((st, idx) => {
            const desc = pickLangText(settings.lang, st.descriptionEn || st.description, st.descriptionJp || st.description);
            return (
              <View
                key={`${st.stageId}-${idx}`}
                style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 7 }]}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>Stage {idx + 1}</Text>
                    {st.plan ? <PlanBadge plan={st.plan} iconOnly /> : null}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {st.targetScore ? (
                      <View style={[styles.miniPill, { backgroundColor: theme.surfaceElevated }]}>
                        <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.textSecondary }}>
                          Target {st.targetScore}
                        </Text>
                      </View>
                    ) : null}
                    <View style={[styles.miniPill, { backgroundColor: theme.brandTint }]}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>{st.totalTurns}T</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.trendBar}>
                  <View style={{ flex: st.criteria[0], backgroundColor: theme.vo }} />
                  <View style={{ flex: st.criteria[1], backgroundColor: theme.da }} />
                  <View style={{ flex: st.criteria[2], backgroundColor: theme.vi }} />
                </View>
                <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                  Vo {st.criteria[0]}% / Da {st.criteria[1]}% / Vi {st.criteria[2]}% · Turn Split ({st.turnCounts.join('/')})
                </Text>
                {desc ? (
                  <View style={[styles.effectWell, { backgroundColor: theme.surfaceElevated }]}>
                    <Text style={{ fontSize: 11.5, color: theme.textPrimary, lineHeight: 16 }}>{desc}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 28, gap: 11 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
  bannerCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  eventBannerWrap: { width: '100%', aspectRatio: 2.8, backgroundColor: '#FFFFFF' },
  eventBannerImg: { width: '100%', height: '100%' },
  solidPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  solidPillText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' },
  bannerBody: { padding: 12 },
  archiveCta: {
    marginTop: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 6 },
  miniPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  trendBar: { flexDirection: 'row', height: 9, borderRadius: 999, overflow: 'hidden' },
  effectWell: { borderRadius: 10, padding: 9 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.52)', justifyContent: 'flex-end' },
  sheetBody: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, gap: 14 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetClose: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  wrapChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12 },
});
