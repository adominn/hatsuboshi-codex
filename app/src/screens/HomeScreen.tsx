import { Image } from 'expo-image';
import { BookmarkCheck, RefreshCw, Sparkles } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SwipeableBannerArt } from '../components/GakumasBannerArt';
import { EffectBadge, GakumasSkillCardArt, PlanBadge, RarityBadge } from '../components/GakumasBadges';
import { useApp } from '../context/AppContext';
import {
  IDOL_ICONS,
  pickLangSub,
  pickLangText,
  resolvePackImage,
  resolvePIdolLandscapeBanner,
} from '../data/assets';
import {
  BANNERS,
  BASE_SKILL_CARDS,
  CATALOG_MANIFEST,
  EVENTS,
  idolById,
  P_DRINKS,
  P_IDOLS,
  pIdolById,
  SUPPORT_CARDS,
} from '../data/catalog';
import { GLOSSARY } from '../data/curated';
import { matchesSearch } from '../lib/search';
import { NavigationActions } from '../types/navigation';

export function HomeScreen({ nav }: { nav: NavigationActions }) {
  const {
    settings,
    theme,
    updateSettings,
    openLightbox,
    collection,
    dataRevision,
    updateBusy,
    updateProgress,
    availableDataUpdate,
    availableApkRelease,
    runOneButtonDataUpdate,
  } = useApp();
  const [query, setQuery] = useState('');
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const ownedPCount = Object.keys(collection.pIdols).length;
  const ownedSCount = Object.keys(collection.supports).length;

  const latestBanners = useMemo(() => BANNERS.slice(0, 3), [dataRevision]);
  const latestEvents = useMemo(() => EVENTS.slice(0, 2), [dataRevision]);

  const searchResults = useMemo(() => {
    const q = query.trim();
    if (!q) return null;
    const pIdols = P_IDOLS.filter((p) => {
      const idol = idolById.get(p.idolId);
      return matchesSearch(q, [p.titleEn, p.titleJp, idol?.en, idol?.nameJp, p.plan, p.recommendedEffect]);
    }).slice(0, 5);
    const supports = SUPPORT_CARDS.filter((s) =>
      matchesSearch(q, [s.nameEn, s.nameJp, s.type, s.plan, ...s.metaTags]),
    ).slice(0, 4);
    const skills = BASE_SKILL_CARDS.filter((s) =>
      matchesSearch(q, [s.nameEn, s.nameJp, s.descriptionEn, s.descriptionJp, s.plan, ...(s.effectTags || [])]),
    ).slice(0, 5);
    const drinks = P_DRINKS.filter((d) =>
      matchesSearch(q, [d.nameEn, d.nameJp, d.descriptionEn, d.descriptionJp, d.plan]),
    ).slice(0, 3);
    const guides = GLOSSARY.filter((g) => matchesSearch(q, [g.title, g.body])).slice(0, 3);
    return {
      pIdols,
      supports,
      skills,
      drinks,
      guides,
      total: pIdols.length + supports.length + skills.length + drinks.length + guides.length,
    };
  }, [query]);

  const tzLabel = settings.timezone === 'jst' ? 'JST · Reset 05:00' : 'Local · Reset 04:00';
  const featuredPIdols = useMemo(() => P_IDOLS.filter((p) => p.rarity === 'SSR').slice(0, 4), [dataRevision]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      {/* Sticky Top Bar */}
      <View
        style={[
          styles.stickyHead,
          { backgroundColor: theme.bgCanvas, borderBottomColor: theme.borderHairline },
        ]}
      >
        <View style={styles.brandRow}>
          <View style={[styles.brandIcon, { backgroundColor: theme.brand }]}>
            <Sparkles size={17} color="#FFFFFF" />
          </View>
          <View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>Hatsuboshi Codex</Text>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              PLv.{settings.plv} · {tzLabel}
            </Text>
          </View>
        </View>
        <View style={styles.topActions}>
          <Pressable
            accessibilityLabel="Update game data"
            disabled={updateBusy}
            onPress={() => {
              setShowUpdateBanner(true);
              runOneButtonDataUpdate(false);
            }}
            style={[
              styles.updateIconBtn,
              {
                backgroundColor: availableDataUpdate || availableApkRelease ? theme.brandTint : theme.surfaceCard,
                borderColor: availableDataUpdate || availableApkRelease ? theme.brand : theme.borderHairline,
              },
            ]}
          >
            {updateBusy ? (
              <ActivityIndicator size="small" color={theme.brand} />
            ) : (
              <RefreshCw size={15} color={availableDataUpdate || availableApkRelease ? theme.brand : theme.textSecondary} />
            )}
            {!updateBusy && (availableDataUpdate || availableApkRelease) ? (
              <View style={[styles.updateDot, { backgroundColor: theme.brand }]} />
            ) : null}
          </Pressable>
          <Pressable
            onPress={() =>
              updateSettings({ lang: settings.lang === 'both' ? 'en' : settings.lang === 'en' ? 'ruby' : 'both' })
            }
            style={[styles.langPill, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
          >
            <Text style={[styles.langText, { color: theme.textSecondary }]}>
              {settings.lang === 'en' ? 'EN' : settings.lang === 'ruby' ? 'JP' : 'EN/JP'}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >

      {/* Inline 1-Button Update Progress / Available Banner */}
      {(showUpdateBanner && updateProgress) || availableDataUpdate ? (
        <Pressable
          onPress={() => {
            if (!updateBusy) {
              setShowUpdateBanner(true);
              runOneButtonDataUpdate(false);
            }
          }}
          style={[
            styles.updateStrip,
            {
              backgroundColor: availableDataUpdate ? theme.brandTint : theme.surfaceCard,
              borderColor: availableDataUpdate ? theme.brand : theme.borderHairline,
            },
          ]}
        >
          <RefreshCw size={14} color={availableDataUpdate ? theme.brand : theme.textSecondary} />
          <Text
            style={{
              flex: 1,
              fontSize: 11.5,
              fontWeight: '700',
              color: updateProgress?.stage === 'error' ? theme.neg : availableDataUpdate ? theme.brandInk : theme.textPrimary,
            }}
            numberOfLines={1}
          >
            {updateProgress?.message || 'New game data available — tap to update'}
          </Text>
          {!updateBusy && !availableDataUpdate ? (
            <Pressable onPress={() => setShowUpdateBanner(false)}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>Hide</Text>
            </Pressable>
          ) : null}
        </Pressable>
      ) : null}

      {/* Global Search */}
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={`Search ${CATALOG_MANIFEST.counts.pIdols} P-Idols, ${CATALOG_MANIFEST.counts.supportCards} supports, ${CATALOG_MANIFEST.counts.skillCards} skills...`}
        placeholderTextColor={theme.textMuted}
        style={[
          styles.searchInput,
          { backgroundColor: theme.surfaceCard, borderColor: theme.borderControl, color: theme.textPrimary },
        ]}
      />

      {searchResults ? (
        <View style={[styles.cardTight, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={[styles.searchCount, { color: theme.textMuted, borderBottomColor: theme.borderHairline }]}>
            {searchResults.total} results for "{query}"
          </Text>
          {searchResults.pIdols.map((p) => {
            const idol = idolById.get(p.idolId);
            const title = pickLangText(settings.lang, p.titleEn, p.titleJp);
            const portraitUri = resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl);
            return (
              <Pressable
                key={`p-${p.id}`}
                onPress={() => nav.push({ name: 'pIdol', id: p.id })}
                style={[styles.rowItem, { borderTopColor: theme.borderHairline }]}
              >
                <Image
                  source={{ uri: portraitUri }}
                  placeholder={IDOL_ICONS[p.idolId]}
                  style={[styles.miniPortrait, { borderColor: idol?.color || theme.borderHairline }]}
                  contentFit="cover"
                  contentPosition="top"
                  cachePolicy="memory-disk"
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {title}
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                    {idol ? pickLangText(settings.lang, idol.en, idol.nameJp) : ''} · {p.recommendedEffect}
                  </Text>
                </View>
                <PlanBadge plan={p.plan} iconOnly />
                <RarityBadge rarity={p.rarity} />
              </Pressable>
            );
          })}
          {searchResults.supports.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => nav.push({ name: 'support', id: s.id })}
              style={[styles.rowItem, { borderTopColor: theme.borderHairline }]}
            >
              <Image
                source={{ uri: resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl) }}
                style={styles.miniThumb}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                  {pickLangText(settings.lang, s.nameEn, s.nameJp)}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
                  {s.type} Support · {s.metaTags.join(' · ')}
                </Text>
              </View>
              <RarityBadge rarity={s.rarity} />
            </Pressable>
          ))}
          {searchResults.skills.map((s) => (
            <Pressable
              key={`sk-${s.id}`}
              onPress={() => nav.push({ name: 'skill', id: s.id })}
              style={[styles.rowItem, { borderTopColor: theme.borderHairline }]}
            >
              <GakumasSkillCardArt
                skill={s}
                uri={resolvePackImage(settings.hdPackBaseUrl, s.hdAsset ? `skills/${s.hdAsset}.webp` : undefined, s.iconUrl)}
                size={48}
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                  {pickLangText(settings.lang, s.nameEn, s.nameJp)}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
                  {s.category} · Cost {s.contestPower} · {pickLangText(settings.lang, s.descriptionEn, s.descriptionJp)}
                </Text>
              </View>
              <RarityBadge rarity={s.rarity} />
            </Pressable>
          ))}
          {searchResults.drinks.map((d) => (
            <Pressable
              key={`dr-${d.id}`}
              onPress={() => nav.switchTab('dex', 'drinks')}
              style={[styles.rowItem, { borderTopColor: theme.borderHairline }]}
            >
              <Image
                source={{
                  uri: resolvePackImage(settings.hdPackBaseUrl, d.hdAsset ? `pdrinks/${d.hdAsset}.webp` : undefined, d.iconUrl),
                }}
                style={styles.miniThumb}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                  {pickLangText(settings.lang, d.nameEn, d.nameJp)}
                </Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
                  {pickLangText(settings.lang, d.descriptionEn, d.descriptionJp)}
                </Text>
              </View>
              <RarityBadge rarity={d.rarity} />
            </Pressable>
          ))}
          {searchResults.guides.map((g) => (
            <Pressable
              key={g.id}
              onPress={() => nav.switchTab('guide', 'learn')}
              style={[styles.rowItem, { borderTopColor: theme.borderHairline }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>{g.title}</Text>
                <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
                  {g.body}
                </Text>
              </View>
            </Pressable>
          ))}
          {searchResults.total === 0 ? (
            <Text style={{ padding: 16, textAlign: 'center', color: theme.textMuted, fontSize: 12.5 }}>
              No matches. Try "Saki", "Campus", "Anomaly", "Rest", or "Legend".
            </Text>
          ) : null}
        </View>
      ) : (
        <>
          {/* Latest Banners & Story Events Carousel */}
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.textPrimary }]}>Latest Banners & Events</Text>
            <Pressable onPress={() => nav.switchTab('events', 'banners')}>
              <Text style={[styles.link, { color: theme.brandInk }]}>All {BANNERS.length} Banners →</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.liveRail}>
            {latestBanners.map((b) => {
              const slides = b.featuredPIdolIds
                .map((pid) => {
                  const p = pIdolById.get(pid);
                  if (!p) return null;
                  const idl = idolById.get(p.idolId);
                  return {
                    uri: resolvePIdolLandscapeBanner(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl),
                    label: idl ? pickLangText(settings.lang, idl.en, idl.nameJp) : pickLangText(settings.lang, p.titleEn, p.titleJp),
                    contentPosition: 'center' as const,
                  };
                })
                .filter((x): x is { uri: string; label: string; contentPosition: 'center' } => Boolean(x));
              const bTitle = pickLangText(settings.lang, b.nameEn, b.nameJp);
              return (
                <View
                  key={b.id}
                  style={[styles.liveCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
                >
                  <SwipeableBannerArt
                    accent={b.accent}
                    slides={slides}
                    height={146}
                    title={bTitle}
                    subtitle={b.startDate}
                    onPressSlide={() => nav.push({ name: 'banner', id: b.id })}
                    topLeft={
                      <View style={[styles.pillBadge, { backgroundColor: b.accent }]}>
                        <Text style={styles.pillWhiteText}>{b.type} · {b.rate}</Text>
                      </View>
                    }
                  />
                  <Pressable onPress={() => nav.push({ name: 'banner', id: b.id })} style={{ paddingHorizontal: 11, paddingVertical: 8 }}>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }} numberOfLines={1}>
                      {b.notesEn}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
            {latestEvents.map((ev) => {
              const bannerUri = resolvePackImage(settings.hdPackBaseUrl, ev.hdBannerPath, '');
              const evTitle = pickLangText(settings.lang, ev.nameEn, ev.nameJp);
              return (
                <View
                  key={ev.id}
                  style={[styles.liveCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
                >
                  <SwipeableBannerArt
                    accent={ev.accent}
                    slides={bannerUri ? [{ uri: bannerUri, label: ev.type, contentPosition: 'center' }] : []}
                    height={146}
                    title={evTitle}
                    onPressSlide={() => nav.push({ name: 'event', id: ev.id })}
                    topLeft={
                      <View style={[styles.pillBadge, { backgroundColor: ev.accent }]}>
                        <Text style={styles.pillWhiteText}>{ev.type}</Text>
                      </View>
                    }
                  />
                  <Pressable onPress={() => nav.push({ name: 'event', id: ev.id })} style={{ paddingHorizontal: 11, paddingVertical: 8 }}>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }} numberOfLines={1}>
                      {ev.summaryEn}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>

          {/* My Collection Banner Card */}
          <Pressable
            onPress={() => nav.switchTab('dex', 'box')}
            style={[
              styles.collectionCard,
              { backgroundColor: theme.surfaceCard, borderColor: ownedPCount + ownedSCount > 0 ? theme.brand : theme.borderHairline },
            ]}
          >
            <View style={[styles.collectionIconBox, { backgroundColor: theme.brandTint }]}>
              <BookmarkCheck size={19} color={theme.brand} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
                My Collection Box
              </Text>
              <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                {ownedPCount + ownedSCount > 0
                  ? `${ownedPCount}/${P_IDOLS.filter((p) => !p.isPreview).length} P-Idols · ${ownedSCount}/${SUPPORT_CARDS.length} Supports owned`
                  : 'Track your owned P-Idols, Support uncaps & auto-build decks'}
              </Text>
            </View>
            <View style={[styles.tagMini, { backgroundColor: theme.brandTint }]}>
              <Text style={[styles.tagMiniText, { color: theme.brandInk }]}>
                {ownedPCount + ownedSCount > 0 ? 'Manage →' : 'Set Up →'}
              </Text>
            </View>
          </Pressable>

          {/* Quick Launch 2x3 Grid */}
          <Text style={[styles.secTitle, { color: theme.textPrimary }]}>Quick Launch</Text>
          <View style={styles.grid2}>
            {[
              { title: 'Run Helper', tag: 'Setup + Live', sub: 'Save decks, check fit & live run choices', tab: 'guide' as const, subTab: 'run', bg: theme.brandTint, fg: theme.brandInk },
              { title: 'Mechanics Lab', tag: 'Visual', sub: 'Interactive Logic, Sense & Anomaly guides', tab: 'guide' as const, subTab: 'learn', bg: theme.daTint, fg: theme.daInk },
              { title: 'Daily Missions', tag: '05:00 JST', sub: 'Track daily & weekly Jewel missions', tab: 'guide' as const, subTab: 'missions', bg: theme.asTint, fg: theme.asInk },
              { title: 'Tier Rankings', tag: 'SS / S / A', sub: 'P-Idol & Support Card meta tiers', tab: 'guide' as const, subTab: 'tiers', bg: theme.voTint, fg: theme.voInk },
              { title: 'Best Builds', tag: 'Loadouts', sub: 'Best Supports, Skills & Drinks per idol', tab: 'guide' as const, subTab: 'builds', bg: theme.viTint, fg: theme.viInk },
              { title: 'Rank Calculator', tag: 'Score', sub: 'Hajime, Legend, N.I.A & H.I.F', tab: 'calc' as const, subTab: 'rank', bg: theme.lrTint, fg: theme.lr },
            ].map((tile) => (
              <Pressable
                key={tile.title}
                onPress={() => nav.switchTab(tile.tab, tile.subTab)}
                style={[styles.tile, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
              >
                <View style={styles.tileTop}>
                  <Text style={[styles.tileTitle, { color: theme.textPrimary }]}>{tile.title}</Text>
                  <View style={[styles.tagMini, { backgroundColor: tile.bg }]}>
                    <Text style={[styles.tagMiniText, { color: tile.fg }]}>{tile.tag}</Text>
                  </View>
                </View>
                <Text style={[styles.tileSub, { color: theme.textMuted }]}>{tile.sub}</Text>
              </Pressable>
            ))}
          </View>

          {/* Latest Real SSR P-Idols */}
          <View style={styles.secHead}>
            <Text style={[styles.secTitle, { color: theme.textPrimary }]}>Newest P-Idols</Text>
            <Pressable onPress={() => nav.switchTab('dex', 'pidols')}>
              <Text style={[styles.link, { color: theme.brandInk }]}>Browse {P_IDOLS.length} →</Text>
            </Pressable>
          </View>
          <View style={[styles.cardTight, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
            {featuredPIdols.map((p, i) => {
              const idol = idolById.get(p.idolId);
              const title = pickLangText(settings.lang, p.titleEn, p.titleJp);
              const subJp = pickLangSub(settings.lang, p.titleEn, p.titleJp);
              const baseUri = resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl);
              const awakUri = resolvePackImage(settings.hdPackBaseUrl, p.hdAwakenedPath, p.portraitUrl);
              return (
                <Pressable
                  key={p.id}
                  onPress={() => nav.push({ name: 'pIdol', id: p.id })}
                  style={[styles.rowItem, i > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}
                >
                  <Pressable
                    onPress={() =>
                      openLightbox({
                        title,
                        images: [
                          { uri: baseUri, label: 'Base Illustration', subtitle: p.plan, fallbackSource: IDOL_ICONS[p.idolId] },
                          ...(p.hdAwakenedAsset
                            ? [{ uri: awakUri, label: 'Lv.3 Awakened Art', subtitle: p.recommendedEffect, fallbackSource: IDOL_ICONS[p.idolId] }]
                            : []),
                        ],
                      })
                    }
                  >
                    <Image
                      source={{ uri: baseUri }}
                      placeholder={IDOL_ICONS[p.idolId]}
                      style={[styles.miniPortrait, { borderColor: idol?.color || theme.borderHairline }]}
                      contentFit="cover"
                      contentPosition="top"
                      cachePolicy="memory-disk"
                    />
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                      {title}
                    </Text>
                    <Text style={[styles.rowSub, { color: theme.textSecondary }]} numberOfLines={1}>
                      {idol ? pickLangText(settings.lang, idol.en, idol.nameJp) : ''} · {p.recommendedEffect}
                      {subJp ? ` · ${subJp}` : ''}
                    </Text>
                  </View>
                  <EffectBadge effect={p.recommendedEffect} iconOnly compact />
                  <PlanBadge plan={p.plan} iconOnly />
                  <RarityBadge rarity={p.rarity} />
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  stickyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  container: { padding: 14, paddingBottom: 28, gap: 12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandIcon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  sub: { fontSize: 11.5, marginTop: 1 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  langPill: { height: 32, paddingHorizontal: 11, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  langText: { fontSize: 12, fontWeight: '700' },
  updateIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  updateDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  updateStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  gearBtn: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchInput: { height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 13, fontSize: 13.5 },
  secHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  secTitle: { fontSize: 14, fontWeight: '700' },
  link: { fontSize: 12.5, fontWeight: '700' },
  liveRail: { gap: 10, paddingRight: 8 },
  liveCard: { width: 286, borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  collectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: 15,
    borderWidth: 1,
    padding: 12,
  },
  collectionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillWhiteText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48.6%', borderRadius: 14, borderWidth: 1, padding: 11, gap: 4 },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  tileTitle: { fontSize: 13, fontWeight: '700', flexShrink: 1 },
  tileSub: { fontSize: 11, lineHeight: 15 },
  tagMini: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  tagMiniText: { fontSize: 10, fontWeight: '700' },
  cardTight: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  searchCount: { paddingHorizontal: 13, paddingVertical: 9, fontSize: 11.5, fontWeight: '700', borderBottomWidth: 1 },
  rowItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  rowTitle: { fontSize: 13, fontWeight: '700' },
  rowSub: { fontSize: 11.5, marginTop: 1 },
  miniThumb: { width: 42, height: 42, borderRadius: 9, backgroundColor: '#EAE6DF' },
  miniPortrait: { width: 40, height: 52, borderRadius: 8, borderWidth: 1.5, backgroundColor: '#EAE6DF' },
});
