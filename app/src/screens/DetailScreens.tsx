import { Image } from 'expo-image';
import { Check, ChevronLeft, Maximize2, Plus } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SwipeableBannerArt } from '../components/GakumasBannerArt';
import {
  AttrBadge,
  AttrIcon,
  EffectBadge,
  GakumasSkillCardArt,
  IdolAvatar,
  PIdolLevelStrip,
  PlanBadge,
  RarityBadge,
  SsrTopAccent,
  SupportLbDiamonds,
  TierBadge,
} from '../components/GakumasBadges';
import { GakumasRichText } from '../components/GakumasRichText';
import { SegmentedControl } from '../components/SegmentedControl';
import { useApp } from '../context/AppContext';
import {
  IDOL_ICONS,
  pickLangSub,
  pickLangText,
  RES_ICONS,
  resolvePackImage,
  resolvePIdolLandscapeBanner,
  resolveSkillCardIcon,
} from '../data/assets';
import {
  BANNERS,
  customizationById,
  EVENTS,
  findPlusSkill,
  getPIdolTier,
  getSupportTier,
  idolById,
  pIdolById,
  pItemById,
  skillById,
  supportById,
} from '../data/catalog';
import { SPECIAL_TRAINING_STEPS, TALENT_BLOOM_STEPS } from '../data/curated';
import { NavigationActions } from '../types/navigation';

function BackBar({ onBack, right }: { onBack: () => void; right?: React.ReactNode }) {
  const { theme } = useApp();
  return (
    <View
      style={[
        styles.backBarSticky,
        { backgroundColor: theme.bgCanvas, borderBottomColor: theme.borderHairline },
      ]}
    >
      <Pressable
        onPress={onBack}
        style={[styles.backBtn, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
      >
        <ChevronLeft size={17} color={theme.textPrimary} />
        <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Back</Text>
      </Pressable>
      {right}
    </View>
  );
}

// ==================== P-IDOL DETAIL (Swipeable HD Base/Awakened Hero + Real Stats!) ====================
export function PIdolDetailScreen({ id, nav }: { id: number; nav: NavigationActions }) {
  const {
    settings,
    theme,
    trueEndChecks,
    toggleTrueEnd,
    pinnedDeck,
    togglePinDeck,
    openLightbox,
    collection,
    setOwnedPIdol,
  } = useApp();
  const p = pIdolById.get(id);
  const idol = p ? idolById.get(p.idolId) : undefined;
  const ownedEntry = p ? collection.pIdols[String(p.id)] : undefined;
  const [stLv, setStLv] = useState(() => ownedEntry?.stLv ?? 3);
  const [bloomLb, setBloomLb] = useState(() => ownedEntry?.bloomLb ?? 2);

  const handleSetStLv = (lv: number) => {
    setStLv(lv);
    if (p && ownedEntry) setOwnedPIdol(p.id, { stLv: lv, bloomLb });
  };
  const handleSetBloomLb = (lbVal: number) => {
    setBloomLb(lbVal);
    if (p && ownedEntry) setOwnedPIdol(p.id, { stLv, bloomLb: lbVal });
  };

  if (!p || !idol) return null;

  const title = pickLangText(settings.lang, p.titleEn, p.titleJp);
  const subJp = pickLangSub(settings.lang, p.titleEn, p.titleJp);
  const idolName = pickLangText(settings.lang, idol.en, idol.nameJp);

  const sigSkillBase = p.uniqueSkillBaseId ? skillById.get(p.uniqueSkillBaseId) : undefined;
  const sigSkillPlus = p.uniqueSkillPlusId ? skillById.get(p.uniqueSkillPlusId) : undefined;
  const sigItemBase = p.uniqueItemBaseId ? pItemById.get(p.uniqueItemBaseId) : undefined;
  const sigItemPlus = p.uniqueItemPlusId ? pItemById.get(p.uniqueItemPlusId) : undefined;

  const skillAwakened = stLv >= 3;
  const itemUpgraded = bloomLb >= 2;
  const activeSkill = (skillAwakened && sigSkillPlus) || sigSkillBase;
  const activeItem = (itemUpgraded && sigItemPlus) || sigItemBase;

  const baseArtUri = resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl);
  const awakenedArtUri = resolvePackImage(
    settings.hdPackBaseUrl,
    p.hdAwakenedPath,
    sigSkillPlus?.iconUrl || p.portraitUrl,
  );
  const baseSlide = { uri: baseArtUri, label: 'Base Illustration', subtitle: `${p.rarity} · ${p.plan}` };
  const awakenedSlide = p.hdAwakenedAsset
    ? { uri: awakenedArtUri, label: 'Lv.3 Awakened Art ★', subtitle: p.recommendedEffect }
    : null;
  const heroSlides =
    settings.defaultArt === 'awakened' && awakenedSlide
      ? [awakenedSlide, baseSlide]
      : awakenedSlide
      ? [baseSlide, awakenedSlide]
      : [baseSlide];

  const pinId = `pidol:${p.id}`;
  const isPinned = pinnedDeck.includes(pinId);
  const teItems = [idol.trueEnd.affection, idol.trueEnd.stat, idol.trueEnd.mission];
  const st = p.stats || { vo: 65, da: 65, vi: 65, stamina: 30, voGrowth: 10, daGrowth: 10, viGrowth: 10 };
  const bloomBonus = TALENT_BLOOM_STEPS[bloomLb].multAdd;
  const pTier = getPIdolTier(p.id);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      <BackBar onBack={nav.pop} right={<PlanBadge plan={p.plan} />} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>

      {/* Full-Width Swipeable Crystal-Clear HD Hero */}
      <View style={[styles.heroCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <SsrTopAccent rarity={p.rarity} />
        <SwipeableBannerArt
          accent={idol.color}
          slides={heroSlides}
          height={310}
          title={title}
          subtitle={`${idolName} · ${p.recommendedEffect}${p.releaseDate ? ` · ${p.releaseDate}` : ''}`}
          topLeft={
            <>
              <RarityBadge rarity={p.rarity} large />
              <PIdolLevelStrip stLv={stLv} bloomLb={bloomLb} />
              {pTier ? <TierBadge tier={pTier} large /> : null}
              {p.isLimited ? (
                <View style={styles.limBadge}>
                  <Text style={{ color: '#FFF', fontSize: 10.5, fontWeight: '800' }}>LIMITED</Text>
                </View>
              ) : null}
            </>
          }
          onPressSlide={(idx) =>
            openLightbox({
              title: `${idolName} — ${title}`,
              initialIndex: idx,
              images: heroSlides.map((sl) => ({ ...sl, fallbackSource: IDOL_ICONS[p.idolId] })),
            })
          }
        />

        <View style={{ padding: 13, gap: 11 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <PlanBadge plan={p.plan} />
            <EffectBadge effect={p.recommendedEffect} />
            {subJp ? <Text style={{ fontSize: 12, color: theme.textMuted }}>{subJp}</Text> : null}
          </View>

          {/* Native Colored Vo / Da / Vi Horizontal Stat Bars + Total + Stamina + Growth % */}
          {(() => {
            const voVal = st.vo + (stLv >= 4 ? 15 : 0);
            const daVal = st.da + (stLv >= 4 ? 12 : 0);
            const viVal = st.vi + (stLv >= 4 ? 8 : 0);
            const totalStats = voVal + daVal + viVal;
            const stamVal = st.stamina + (stLv >= 1 ? 2 : 0) + (stLv >= 5 ? 3 : 0);
            const maxStat = Math.max(voVal, daVal, viVal, 150);
            const rows = [
              { label: 'Vo', attr: 'Vocal' as const, val: voVal, growth: st.voGrowth + bloomBonus, col: theme.vo },
              { label: 'Da', attr: 'Dance' as const, val: daVal, growth: st.daGrowth + bloomBonus, col: theme.da },
              { label: 'Vi', attr: 'Visual' as const, val: viVal, growth: st.viGrowth + bloomBonus, col: theme.vi },
            ];
            return (
              <View style={[styles.statBarsCard, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                  <View style={{ flex: 1, gap: 6 }}>
                    {rows.map((r) => (
                      <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                        <AttrIcon type={r.attr} color={r.col} size={13} />
                        <Text style={{ width: 20, fontSize: 11, fontWeight: '800', color: r.col }}>{r.label}</Text>
                        <View style={[styles.statBarTrack, { backgroundColor: theme.surfaceCard }]}>
                          <View
                            style={{
                              width: `${Math.min(100, Math.round((r.val / maxStat) * 100))}%`,
                              height: '100%',
                              borderRadius: 999,
                              backgroundColor: r.col,
                            }}
                          />
                        </View>
                        <Text style={{ width: 32, textAlign: 'right', fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }}>
                          {r.val}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <View style={[styles.totalCol, { borderLeftColor: theme.borderHairline }]}>
                    <Text style={{ fontSize: 9.5, fontWeight: '700', color: theme.textMuted }}>TOTAL</Text>
                    <Text style={{ fontSize: 16, fontWeight: '900', color: theme.textPrimary }}>{totalStats}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 3 }}>
                      <Image source={RES_ICONS.stamina} style={{ width: 12, height: 12, tintColor: theme.as }} contentFit="contain" />
                      <Text style={{ fontSize: 12, fontWeight: '800', color: theme.as }}>{stamVal}</Text>
                    </View>
                    <Text style={{ fontSize: 9.5, fontWeight: '700', color: theme.brandInk }}>
                      {stLv >= 6 ? '+12% SP' : stLv >= 2 ? '+6% SP' : 'Base'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.growthRow, { borderTopColor: theme.borderHairline }]}>
                  {rows.map((r) => (
                    <View key={r.label} style={{ flex: 1, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 3 }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '900', color: r.col }}>▲</Text>
                      <Text style={{ fontSize: 11.5, fontWeight: '800', color: theme.textPrimary }}>
                        {r.growth.toFixed(1)}%
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            );
          })()}

          {/* My Collection Ownership Toggle */}
          <Pressable
            onPress={() => {
              if (ownedEntry) setOwnedPIdol(p.id, null);
              else setOwnedPIdol(p.id, { stLv, bloomLb });
            }}
            style={[
              styles.actionBtn,
              {
                flexDirection: 'row',
                gap: 6,
                backgroundColor: ownedEntry ? theme.brandTint : theme.surfaceElevated,
                borderColor: ownedEntry ? theme.brand : theme.borderControl,
              },
            ]}
          >
            {ownedEntry ? <Check size={14} color={theme.brandInk} /> : <Plus size={14} color={theme.textPrimary} />}
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: ownedEntry ? theme.brandInk : theme.textPrimary }}>
              {ownedEntry
                ? `In My Collection (✦${ownedEntry.stLv} · LB${ownedEntry.bloomLb}) — Tap to Remove`
                : `Add to My Collection (✦${stLv} · LB${bloomLb})`}
            </Text>
          </Pressable>

          {/* Special Training Lv.0-6 */}
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                {settings.lang === 'en' ? 'Special Training (Lv.0–6)' : 'Special Training (特訓 Lv.0–6)'}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>Lv.{stLv}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {SPECIAL_TRAINING_STEPS.map((s) => (
                <Pressable
                  key={s.lv}
                  onPress={() => handleSetStLv(s.lv)}
                  style={[
                    styles.stepBtn,
                    {
                      backgroundColor: stLv === s.lv ? theme.brand : theme.surfaceCard,
                      borderColor: stLv === s.lv ? theme.brand : theme.borderControl,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: stLv === s.lv ? '#FFF' : theme.textPrimary }}>{s.lv}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>{SPECIAL_TRAINING_STEPS[stLv].summary}</Text>
          </View>

          {/* Talent Bloom LB0-4 */}
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                {settings.lang === 'en' ? 'Talent Bloom / Uncap (LB0–4)' : 'Talent Bloom / Uncap (才能開花)'}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>LB{bloomLb}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {TALENT_BLOOM_STEPS.map((b) => (
                <Pressable
                  key={b.lb}
                  onPress={() => handleSetBloomLb(b.lb)}
                  style={[
                    styles.stepBtn,
                    {
                      backgroundColor: bloomLb === b.lb ? theme.brand : theme.surfaceCard,
                      borderColor: bloomLb === b.lb ? theme.brand : theme.borderControl,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: bloomLb === b.lb ? '#FFF' : theme.textPrimary }}>LB{b.lb}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>{TALENT_BLOOM_STEPS[bloomLb].summary}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => nav.openBuildForPIdol(p.id)}
              style={[styles.actionBtn, { backgroundColor: theme.brand, borderColor: theme.brand }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#FFFFFF' }}>Best Equip & Build</Text>
            </Pressable>
            <Pressable
              onPress={() => togglePinDeck(pinId)}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: isPinned ? theme.brandTint : theme.surfaceCard,
                  borderColor: isPinned ? theme.brand : theme.borderControl,
                },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: isPinned ? theme.brandInk : theme.textPrimary }}>
                {isPinned ? 'Pinned ✓' : '+ Event Helper'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Unique Skill Card (Strictly respects EN mode!) */}
      {activeSkill ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>
              Unique Skill Card {skillAwakened ? '(+ Lv.3)' : '(Base)'}
            </Text>
            <Pressable onPress={() => nav.push({ name: 'skill', id: activeSkill.id })}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brandInk }}>Inspect →</Text>
            </Pressable>
          </View>
          {(() => {
            const skCardUri = resolveSkillCardIcon(settings.hdPackBaseUrl, activeSkill);
            const skArtUri = resolvePackImage(
              settings.hdPackBaseUrl,
              activeSkill.hdAsset ? `skills/${activeSkill.hdAsset}.webp` : undefined,
              activeSkill.iconUrl,
            );
            const skName = pickLangText(settings.lang, activeSkill.nameEn, activeSkill.nameJp);
            const skDesc = pickLangText(settings.lang, activeSkill.descriptionEn, activeSkill.descriptionJp);
            return (
              <>
                <Pressable
                  onPress={() =>
                    openLightbox({
                      title: skName,
                      images: [
                        { uri: skCardUri, label: 'In-Game Skill Card' },
                        ...(skArtUri && skArtUri !== skCardUri ? [{ uri: skArtUri, label: 'Clean Card Artwork' }] : []),
                      ],
                    })
                  }
                  style={[styles.skillBannerRow, { backgroundColor: theme.surfaceElevated }]}
                >
                  <GakumasSkillCardArt skill={activeSkill} size={68} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>{skName}</Text>
                    <View style={{ flexDirection: 'row', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                      {(activeSkill.effectTags || []).slice(0, 2).map((ef) => (
                        <EffectBadge key={ef} effect={ef} compact />
                      ))}
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>
                        {activeSkill.category} · Cost {activeSkill.contestPower}
                      </Text>
                    </View>
                    <GakumasRichText text={skDesc} fontSize={12} lineHeight={17} />
                  </View>
                </Pressable>
              </>
            );
          })()}
        </View>
      ) : null}

      {/* Unique P-Item (Strictly respects EN mode!) */}
      {activeItem ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>
            Unique P-Item {itemUpgraded ? '(LB2+ Upgraded)' : '(LB0)'} · Power {activeItem.contestPower}
          </Text>
          {(() => {
            const itIcon = resolvePackImage(
              settings.hdPackBaseUrl,
              activeItem.hdIconPath || (activeItem.hdAsset ? `pitems/${activeItem.hdAsset}.webp` : undefined),
              activeItem.iconUrl,
            );
            const itName = pickLangText(settings.lang, activeItem.nameEn, activeItem.nameJp);
            const itDesc = pickLangText(settings.lang, activeItem.descriptionEn, activeItem.descriptionJp);
            return (
              <Pressable
                onPress={() => openLightbox({ title: itName, images: [{ uri: itIcon, label: 'Unique P-Item' }] })}
                style={[styles.skillBannerRow, { backgroundColor: theme.surfaceElevated }]}
              >
                <Image source={{ uri: itIcon }} style={styles.skillSquareIcon} contentFit="cover" cachePolicy="memory-disk" />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>{itName}</Text>
                  <GakumasRichText text={itDesc} fontSize={12} lineHeight={17} />
                </View>
              </Pressable>
            );
          })()}
        </View>
      ) : null}

      {/* True End Checklist */}
      <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>
          True End Conditions ({idol.en.split(' ')[0]})
        </Text>
        {teItems.map((txt, idx) => {
          const key = `${idol.id}:${idx}`;
          const done = !!trueEndChecks[key];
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
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: done ? theme.brandInk : theme.textPrimary }}>
                {done ? '✓ ' : '○ '}
                {txt}
              </Text>
            </Pressable>
          );
        })}
      </View>
      </ScrollView>
    </View>
  );
}

// ==================== SUPPORT DETAIL (Real 1152x648 HD Hero + Real Passives + Real Events!) ====================
export function SupportDetailScreen({ id, nav }: { id: string; nav: NavigationActions }) {
  const { settings, theme, pinnedDeck, togglePinDeck, openLightbox, collection, setOwnedSupport } = useApp();
  const s = supportById.get(id);
  const ownedSup = s ? collection.supports[s.id] : undefined;
  const [lb, setLb] = useState(() => ownedSup?.lb ?? 4);

  const handleSetLb = (nextLb: number) => {
    setLb(nextLb);
    if (s && ownedSup) {
      const nextCap = s.lbLevels?.[nextLb] ?? 60;
      setOwnedSupport(s.id, { lb: nextLb, level: nextCap });
    }
  };

  if (!s) return null;
  const isPinned = pinnedDeck.includes(s.id);
  const sTier = getSupportTier(s.id);
  const title = pickLangText(settings.lang, s.nameEn, s.nameJp);
  const subJp = pickLangSub(settings.lang, s.nameEn, s.nameJp);
  const artUri = resolvePackImage(settings.hdPackBaseUrl, s.hdPath, s.artworkUrl);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      <BackBar
        onBack={nav.pop}
        right={
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <PlanBadge plan={s.plan} />
            <AttrBadge type={s.type} />
          </View>
        }
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>

      <View style={[styles.heroCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <SsrTopAccent rarity={s.rarity} />
        <SwipeableBannerArt
          accent={s.type === 'Vocal' ? theme.vo : s.type === 'Dance' ? theme.da : s.type === 'Visual' ? theme.vi : theme.as}
          slides={[{ uri: artUri, label: `${s.rarity} ${s.type} Support`, subtitle: `${s.plan} · ${s.availability}` }]}
          height={210}
          title={title}
          subtitle={`${s.metaTags.join(' · ')} · ${s.availability}`}
          topLeft={
            <>
              <RarityBadge rarity={s.rarity} large />
              <SupportLbDiamonds lb={lb} maxLevel={s.lbLevels[lb]} darkBackdrop />
              {sTier ? <TierBadge tier={sTier} large /> : null}
            </>
          }
          onPressSlide={() =>
            openLightbox({
              title,
              images: [{ uri: artUri, label: 'Full Support Card Artwork', subtitle: `${s.type} · ${s.plan}` }],
            })
          }
        />

        <View style={{ padding: 13, gap: 10 }}>
          {subJp || (s.effectTags && s.effectTags.length > 0) ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {(s.effectTags || []).map((ef) => (
                <EffectBadge key={ef} effect={ef} />
              ))}
              {subJp ? <Text style={{ fontSize: 12, color: theme.textMuted }}>{subJp}</Text> : null}
            </View>
          ) : null}
          {/* My Collection Ownership Toggle */}
          <Pressable
            onPress={() => {
              if (ownedSup) setOwnedSupport(s.id, null);
              else setOwnedSupport(s.id, { lb, level: s.lbLevels[lb] });
            }}
            style={[
              styles.actionBtn,
              {
                flexDirection: 'row',
                gap: 6,
                backgroundColor: ownedSup ? theme.brandTint : theme.surfaceElevated,
                borderColor: ownedSup ? theme.brand : theme.borderControl,
              },
            ]}
          >
            {ownedSup ? <Check size={14} color={theme.brandInk} /> : <Plus size={14} color={theme.textPrimary} />}
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: ownedSup ? theme.brandInk : theme.textPrimary }}>
              {ownedSup
                ? `In My Collection (LB${ownedSup.lb} · Lv.${ownedSup.level ?? s.lbLevels[ownedSup.lb]}) — Tap to Remove`
                : `Add to My Collection (LB${lb} · Lv.${s.lbLevels[lb]})`}
            </Text>
          </Pressable>

          <View style={{ flexDirection: 'row', gap: 6 }}>
            {[0, 1, 2, 3, 4].map((x) => (
              <Pressable
                key={x}
                onPress={() => handleSetLb(x)}
                style={[
                  styles.stepBtn,
                  {
                    height: 40,
                    backgroundColor: lb === x ? theme.brand : theme.surfaceCard,
                    borderColor: lb === x ? theme.brand : theme.borderControl,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: lb === x ? '#FFF' : theme.textPrimary }}>LB{x}</Text>
                <Text style={{ fontSize: 9.5, color: lb === x ? 'rgba(255,255,255,0.85)' : theme.textMuted }}>Lv.{s.lbLevels[x]}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => nav.openCompareWith(s.id)}
              style={[styles.actionBtn, { backgroundColor: theme.brand, borderColor: theme.brand }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#FFFFFF' }}>Compare Card</Text>
            </Pressable>
            <Pressable
              onPress={() => togglePinDeck(s.id)}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: isPinned ? theme.brandTint : theme.surfaceCard,
                  borderColor: isPinned ? theme.brand : theme.borderControl,
                },
              ]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: isPinned ? theme.brandInk : theme.textPrimary }}>
                {isPinned ? 'Pinned ✓' : '+ Event Helper'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Real Support Passives */}
      <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>
          Support Passives (LB{lb} · Lv.{s.lbLevels[lb]})
        </Text>
        {s.passives.length === 0 ? (
          <Text style={{ fontSize: 12, color: theme.textMuted }}>No passive data listed.</Text>
        ) : (
          s.passives.map((ps, idx) => {
            const val = ps.vals[lb];
            const unlocked = val !== 'Locked';
            return (
              <View key={`${idx}-${ps.label}`} style={[styles.passiveRow, { borderBottomColor: theme.borderHairline }]}>
                <View style={[styles.lvBadge, { backgroundColor: unlocked ? theme.brandTint : theme.surfaceElevated }]}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: unlocked ? theme.brandInk : theme.textMuted }}>
                    Lv.{ps.minLv ?? 1}
                  </Text>
                </View>
                {unlocked ? (
                  <View style={{ flex: 1 }}>
                    <GakumasRichText text={val} fontSize={12.5} lineHeight={17} showLineIcons={false} />
                  </View>
                ) : (
                  <Text style={{ flex: 1, fontSize: 12.5, color: theme.textMuted, lineHeight: 17 }}>
                    {`${ps.label} (Unlocks at LB${ps.reqLb})`}
                  </Text>
                )}
              </View>
            );
          })
        )}
      </View>

      {/* Real Support Events */}
      {s.events && s.events.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>
            Support Events ({s.events.length})
          </Text>
          {s.events.map((ev) => (
            <View key={ev.number} style={[styles.effectWell, { backgroundColor: theme.surfaceElevated, gap: 3 }]}>
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }}>
                Event {ev.number} (Lv.{ev.unlockLv}): {ev.titleEn}
              </Text>
              {ev.effectEn ? (
                <Text style={{ fontSize: 12, color: theme.pos, fontWeight: '600' }}>{ev.effectEn}</Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {/* Real Flavor Quotes */}
      {s.flavorsEn && s.flavorsEn.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>Card Dialogue</Text>
          {s.flavorsEn.map((fl, i) => (
            <Text key={i} style={{ fontSize: 12, color: theme.textSecondary, fontStyle: 'italic' }}>
              “{fl}”
            </Text>
          ))}
        </View>
      ) : null}
      </ScrollView>
    </View>
  );
}

// ==================== SKILL CARD DETAIL (Strict EN/JP!) ====================
export function SkillDetailScreen({ id, nav }: { id: number; nav: NavigationActions }) {
  const { settings, theme, openLightbox } = useApp();
  const base = skillById.get(id);
  const [mode, setMode] = useState<'base' | 'plus'>('base');
  const [pickedCustoms, setPickedCustoms] = useState<number[]>([]);

  if (!base) return null;
  const plus = base.upgraded ? base : findPlusSkill(base);
  const shown = mode === 'plus' && plus ? plus : base;
  const locked = base.unlockPlv > settings.plv;
  const availCustoms = base.availableCustomizations
    .map((cid) => customizationById.get(cid))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const title = pickLangText(settings.lang, shown.nameEn, shown.nameJp);
  const subJp = pickLangSub(settings.lang, shown.nameEn, shown.nameJp);
  const desc = pickLangText(settings.lang, shown.descriptionEn, shown.descriptionJp);
  const iconUri = resolvePackImage(
    settings.hdPackBaseUrl,
    shown.hdAsset ? `skills/${shown.hdAsset}.webp` : undefined,
    shown.iconUrl,
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      <BackBar
        onBack={nav.pop}
        right={
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <RarityBadge rarity={base.rarity} large />
            <PlanBadge plan={base.plan} />
          </View>
        }
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>

      <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline, gap: 10 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable
            onPress={() => {
              const cardIconUri = resolveSkillCardIcon(settings.hdPackBaseUrl, shown);
              openLightbox({
                title,
                images: [
                  { uri: cardIconUri, label: mode === 'plus' ? 'In-Game Card (+)' : 'In-Game Skill Card', subtitle: `${shown.plan} · Cost ${shown.contestPower}` },
                  ...(iconUri && iconUri !== cardIconUri
                    ? [{ uri: iconUri, label: 'Clean Illustration Artwork', subtitle: shown.rarity }]
                    : []),
                ],
              });
            }}
          >
            <GakumasSkillCardArt skill={shown} size={92} />
          </Pressable>
          <View style={{ flex: 1, gap: 5 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary }}>{title}</Text>
            {subJp ? <Text style={{ fontSize: 12, color: theme.textMuted }}>{subJp}</Text> : null}
            <View style={{ flexDirection: 'row', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
              {(shown.effectTags || []).map((ef) => (
                <EffectBadge key={ef} effect={ef} compact />
              ))}
              {typeof shown.staminaCost === 'number' && shown.staminaCost > 0 ? (
                <View style={[styles.miniPill, { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: shown.isTrueStamina ? theme.negTint : theme.posTint }]}>
                  <Image
                    source={RES_ICONS.stamina}
                    style={{ width: 11, height: 11, tintColor: shown.isTrueStamina ? theme.neg : theme.pos }}
                    contentFit="contain"
                  />
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: shown.isTrueStamina ? theme.neg : theme.pos }}>
                    {shown.isTrueStamina ? `True -${shown.staminaCost}` : `-${shown.staminaCost}`}
                  </Text>
                </View>
              ) : null}
              {shown.paramPower ? (
                <View style={[styles.miniPill, { backgroundColor: theme.brandTint }]}>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.brandInk }}>Param +{shown.paramPower}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
          <View style={[styles.miniPill, { backgroundColor: theme.surfaceElevated }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>{base.category}</Text>
          </View>
          <View style={[styles.miniPill, { backgroundColor: theme.surfaceElevated }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>
              Memory Cost {shown.contestPower + pickedCustoms.length * 36}
            </Text>
          </View>
          <View style={[styles.miniPill, { backgroundColor: locked ? theme.negTint : theme.posTint }]}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: locked ? theme.neg : theme.pos }}>
              PLv.{base.unlockPlv}{locked ? ` (Need +${base.unlockPlv - settings.plv})` : ' Unlocked ✓'}
            </Text>
          </View>
          {base.forceInitialHand ? (
            <View style={[styles.miniPill, { backgroundColor: theme.brandTint }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>1st Turn Hand</Text>
            </View>
          ) : null}
          {base.limit ? (
            <View style={[styles.miniPill, { backgroundColor: theme.brandTint }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brandInk }}>{base.limit}x / Lesson</Text>
            </View>
          ) : null}
        </View>

        {plus && plus.id !== base.id ? (
          <SegmentedControl
            value={mode}
            onChange={setMode}
            options={[
              { value: 'base', label: 'Base' },
              { value: 'plus', label: '+ Upgraded' },
            ]}
          />
        ) : null}

        <View style={[styles.effectWell, { backgroundColor: theme.surfaceElevated }]}>
          <GakumasRichText text={desc} fontSize={13.5} lineHeight={20} showLineIcons />
        </View>
      </View>

      {availCustoms.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>N.I.A / Legend Customizations</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>{pickedCustoms.length}/2 (+36 Power ea)</Text>
          </View>
          {availCustoms.slice(0, 6).map((cm) => {
            const on = pickedCustoms.includes(cm.id);
            const cmName = pickLangText(settings.lang, cm.nameEn || cm.name, cm.nameJp || cm.name);
            const cmDesc = pickLangText(settings.lang, cm.descriptionEn || cm.description, cm.descriptionJp || cm.description);
            return (
              <Pressable
                key={cm.id}
                onPress={() =>
                  setPickedCustoms((prev) =>
                    prev.includes(cm.id) ? prev.filter((x) => x !== cm.id) : prev.length < 2 ? [...prev, cm.id] : prev,
                  )
                }
                style={[
                  styles.checkRow,
                  {
                    backgroundColor: on ? theme.brandTint : theme.surfaceElevated,
                    borderColor: on ? theme.brand : theme.borderHairline,
                  },
                ]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: on ? theme.brandInk : theme.textPrimary }}>
                  {on ? '✓ ' : '○ '}
                  {cmName} · {cm.price} P-Pts
                </Text>
                <View style={{ marginTop: 3 }}>
                  <GakumasRichText text={cmDesc} fontSize={11.5} lineHeight={16} showLineIcons={false} />
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      </ScrollView>
    </View>
  );
}

// ==================== EVENT DETAIL (Full Chapters, Featured Idols & Event Strategy!) ====================
export function EventDetailScreen({ id, nav }: { id: string; nav: NavigationActions }) {
  const { settings, theme, openLightbox } = useApp();
  const ev = EVENTS.find((e) => e.id === id) || EVENTS[0];
  const title = pickLangText(settings.lang, ev.nameEn, ev.nameJp);
  const subJp = pickLangSub(settings.lang, ev.nameEn, ev.nameJp);
  const bannerUri = resolvePackImage(settings.hdPackBaseUrl, ev.hdBannerPath, '');
  const chapters = ev.chapters || [];
  const missions = ev.missions || [];
  const featuredIdols = (ev.featuredIdolIds || [])
    .map((iid) => idolById.get(iid))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const tips = ev.guideTips || [];

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      <BackBar onBack={nav.pop} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
        <View style={[styles.heroCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          {bannerUri ? (
          <Pressable
            onPress={() => openLightbox({ title, images: [{ uri: bannerUri, label: ev.type, subtitle: ev.badge }] })}
            style={{ width: '100%', aspectRatio: 2.8, backgroundColor: '#FFFFFF', position: 'relative' }}
          >
            <Image source={{ uri: bannerUri }} style={{ width: '100%', height: '100%' }} contentFit="cover" cachePolicy="memory-disk" />
            <View style={[styles.zoomChip, { position: 'absolute', right: 8, top: 8 }]}>
              <Maximize2 size={12} color="#FFF" />
              <Text style={{ color: '#FFF', fontSize: 10.5, fontWeight: '700' }}>View</Text>
            </View>
          </Pressable>
        ) : null}
        <View style={{ padding: 13, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <View style={[styles.miniPill, { backgroundColor: ev.accent }]}>
              <Text style={{ color: '#FFF', fontSize: 11, fontWeight: '700' }}>{ev.type}</Text>
            </View>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>{ev.badge}</Text>
            {chapters.length > 0 ? (
              <View style={[styles.miniPill, { backgroundColor: theme.brandTint }]}>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.brandInk }}>{chapters.length} Episodes</Text>
              </View>
            ) : null}
          </View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: theme.textPrimary }}>{title}</Text>
          {subJp ? <Text style={{ fontSize: 12.5, color: theme.textMuted }}>{subJp}</Text> : null}
          <Text style={{ fontSize: 13, color: theme.textSecondary, lineHeight: 19 }}>{ev.summaryEn}</Text>
        </View>
      </View>

      {/* Featured Characters */}
      {featuredIdols.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
            Featured Idols ({featuredIdols.length})
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {featuredIdols.map((idl) => (
              <View
                key={idl.id}
                style={[
                  styles.featuredChip,
                  { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline },
                ]}
              >
                <IdolAvatar idolId={idl.id} color={idl.color} size={28} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>
                  {pickLangText(settings.lang, idl.en, idl.nameJp)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Real Event Story Chapters */}
      {chapters.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
            Story Episodes ({chapters.length})
          </Text>
          {chapters.map((ch, idx) => (
            <View
              key={ch.id}
              style={[
                styles.chapterRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline },
              ]}
            >
              <View style={[styles.chapterNum, { backgroundColor: theme.brandTint }]}>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.brandInk }}>{idx + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>
                  {pickLangText(settings.lang, ch.titleEn, ch.titleJp)}
                </Text>
                {settings.lang === 'both' && ch.titleJp && ch.titleJp !== ch.titleEn ? (
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{ch.titleJp}</Text>
                ) : null}
              </View>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>
                {ch.reward || 'Jewels'}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Real Event Missions */}
      {missions.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
            Event Missions ({missions.length})
          </Text>
          {missions.map((m, idx) => (
            <View
              key={m.id}
              style={[
                styles.chapterRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: theme.borderHairline },
              ]}
            >
              <View style={[styles.chapterNum, { backgroundColor: theme.posTint }]}>
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: theme.pos }}>✓</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }}>
                  {pickLangText(settings.lang, m.titleEn, m.titleJp)}
                </Text>
                {settings.lang === 'both' && m.titleJp && m.titleJp !== m.titleEn ? (
                  <Text style={{ fontSize: 11, color: theme.textMuted }}>{m.titleJp}</Text>
                ) : null}
              </View>
              {m.reward ? (
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: theme.brandInk, maxWidth: 96, textAlign: 'right' }}>
                  {m.reward}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {/* How This Event Works & Rewards Priority */}
      {tips.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>
            How to Farm & Reward Priority
          </Text>
          {tips.map((tip, i) => (
            <View key={i} style={[styles.effectWell, { backgroundColor: theme.surfaceElevated }]}>
              <Text style={{ fontSize: 12, color: theme.textPrimary, lineHeight: 18 }}>• {tip}</Text>
            </View>
          ))}
        </View>
      ) : null}
      </ScrollView>
    </View>
  );
}

// ==================== BANNER DETAIL (Rates, Spark, Real Variation Cards, Stats, Skills & Pull Value!) ====================
export function BannerDetailScreen({ id, nav }: { id: string; nav: NavigationActions }) {
  const { settings, theme, openLightbox } = useApp();
  const b = BANNERS.find((x) => x.id === id) || BANNERS[0];
  const title = pickLangText(settings.lang, b.nameEn, b.nameJp);
  const subJp = pickLangSub(settings.lang, b.nameEn, b.nameJp);

  const isFes = b.type === 'Fes';
  const isLimited = b.type === 'Limited' || b.type === 'Birthday' || isFes;
  const sparkJewels = (b.spark || 200) * 250;

  const bannerEntries = [
    ...b.featuredPIdolIds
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
      .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    ...(b.featuredSupportIds || [])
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
      .filter((x): x is NonNullable<typeof x> => Boolean(x)),
  ];
  const slides = bannerEntries.map((e) => ({
    uri: e.landUri,
    label: e.label,
    subtitle: e.subtitle,
    contentPosition: 'center' as const,
  }));
  const lightboxSlides = bannerEntries.map((e) => ({
    uri: e.fullUri,
    label: e.label,
    subtitle: e.subtitle,
    fallbackSource: e.fallbackSource,
  }));

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      <BackBar onBack={nav.pop} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
        <View style={[styles.heroCard, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <SwipeableBannerArt
          accent={b.accent}
          slides={slides}
          height={210}
          title={title}
          subtitle={`${b.rate} · Spark ${b.spark} pts · ${b.startDate}`}
          onPressSlide={(idx) => openLightbox({ title, initialIndex: idx, images: lightboxSlides })}
        />
        <View style={{ padding: 13, gap: 10 }}>
          {subJp ? <Text style={{ fontSize: 12, color: theme.textMuted }}>{subJp}</Text> : null}
          <Text style={{ fontSize: 12.5, color: theme.textSecondary, lineHeight: 18 }}>{b.notesEn}</Text>

          {/* Gacha Rates & Spark Pity Breakdown */}
          <View style={styles.statGrid}>
            <View style={[styles.statBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textMuted }}>SSR RATE</Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.brandInk }}>{isFes ? '7.5%' : '5.0%'}</Text>
              <Text style={{ fontSize: 9.5, color: theme.textMuted }}>{isFes ? '1.5× Fes' : '0.75% Pickup'}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textMuted }}>SPARK</Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{b.spark} pts</Text>
              <Text style={{ fontSize: 9.5, color: theme.textMuted }}>{sparkJewels.toLocaleString()} Jewels</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: theme.textMuted }}>POOL</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: isLimited ? '#E84D4D' : theme.pos }}>
                {isLimited ? b.type : 'Permanent'}
              </Text>
              <Text style={{ fontSize: 9.5, color: theme.textMuted }}>{isLimited ? 'Time-Limited' : 'Joins Platina'}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Featured Pickup P-Idols with REAL Variation Card Art, Stats, Tier & Unique Skill! */}
      {b.featuredPIdolIds.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
            Featured Pickup P-Idols ({b.featuredPIdolIds.length})
          </Text>
          {b.featuredPIdolIds.map((pid) => {
            const p = pIdolById.get(pid);
            const idl = p ? idolById.get(p.idolId) : undefined;
            if (!p) return null;
            const pTier = getPIdolTier(p.id);
            const cardUri = resolvePackImage(settings.hdPackBaseUrl, p.hdBasePath, p.portraitUrl);
            const sigSk = p.uniqueSkillBaseId ? skillById.get(p.uniqueSkillBaseId) : undefined;
            return (
              <View
                key={pid}
                style={[styles.bannerFeaturedCard, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
              >
                <Pressable onPress={() => nav.push({ name: 'pIdol', id: pid })} style={{ flexDirection: 'row', gap: 11 }}>
                  <Image
                    source={{ uri: cardUri }}
                    placeholder={IDOL_ICONS[p.idolId]}
                    style={styles.bannerVarPortrait}
                    contentFit="cover"
                    contentPosition="top"
                    cachePolicy="memory-disk"
                  />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <RarityBadge rarity={p.rarity} />
                      <PlanBadge plan={p.plan} iconOnly />
                      <EffectBadge effect={p.recommendedEffect} compact />
                      {pTier ? <TierBadge tier={pTier} /> : null}
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
                      {pickLangText(settings.lang, p.titleEn, p.titleJp)}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
                      {idl ? pickLangText(settings.lang, idl.en, idl.nameJp) : ''}
                    </Text>
                    {p.stats ? (
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted }}>
                        Vo {p.stats.vo} (+{p.stats.voGrowth}%) · Da {p.stats.da} (+{p.stats.daGrowth}%) · Vi {p.stats.vi} (+{p.stats.viGrowth}%)
                      </Text>
                    ) : null}
                    {sigSk ? (
                      <Text style={{ fontSize: 11, color: theme.brandInk, fontWeight: '600' }} numberOfLines={1}>
                        Signature: {pickLangText(settings.lang, sigSk.nameEn, sigSk.nameJp)}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <Pressable
                    onPress={() => nav.push({ name: 'pIdol', id: pid })}
                    style={[styles.miniCta, { backgroundColor: theme.surfaceCard, borderColor: theme.borderControl }]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textPrimary }}>Full Details</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => nav.openBuildForPIdol(pid)}
                    style={[styles.miniCta, { backgroundColor: theme.brand, borderColor: theme.brand }]}
                  >
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' }}>Best Build →</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Featured Support Cards with Real Landscape Art & Tier */}
      {b.featuredSupportIds && b.featuredSupportIds.length > 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
            Featured Support Cards ({b.featuredSupportIds.length})
          </Text>
          {b.featuredSupportIds.map((sid) => {
            const sc = supportById.get(sid);
            if (!sc) return null;
            const sTier = getSupportTier(sc.id);
            const sUri = resolvePackImage(settings.hdPackBaseUrl, sc.hdPath, sc.artworkUrl);
            return (
              <Pressable
                key={sid}
                onPress={() => nav.push({ name: 'support', id: sid })}
                style={[styles.featuredRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}
              >
                <Image source={{ uri: sUri }} style={styles.bannerSupThumb} contentFit="cover" cachePolicy="memory-disk" />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <AttrBadge type={sc.type} />
                    {sTier ? <TierBadge tier={sTier} /> : <RarityBadge rarity={sc.rarity} />}
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                    {pickLangText(settings.lang, sc.nameEn, sc.nameJp)}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted }} numberOfLines={1}>
                    {sc.metaTags.slice(0, 3).join(' · ')}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 30, gap: 11 },
  backBarSticky: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    paddingLeft: 8,
    paddingRight: 13,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  featuredChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingLeft: 5,
    paddingRight: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
  },
  chapterNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerFeaturedCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 10,
  },
  bannerVarPortrait: {
    width: 62,
    height: 86,
    borderRadius: 10,
    backgroundColor: '#EAE6DF',
  },
  bannerSupThumb: {
    width: 72,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#EAE6DF',
  },
  miniCta: {
    flex: 1,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  limBadge: {
    backgroundColor: '#E84D4D',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statGrid: { flexDirection: 'row', gap: 7 },
  statBox: {
    flex: 1,
    borderRadius: 11,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  statBarsCard: { borderRadius: 13, borderWidth: 1, padding: 11, gap: 9 },
  statBarTrack: { flex: 1, height: 8, borderRadius: 999, overflow: 'hidden' },
  totalCol: { width: 62, borderLeftWidth: 1, paddingLeft: 10, alignItems: 'center', justifyContent: 'center', gap: 1 },
  growthRow: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 8 },
  zoomChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(18,17,16,0.72)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  stepBtn: { flex: 1, height: 34, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  actionBtn: { flex: 1, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, borderWidth: 1, padding: 13, gap: 8 },
  skillBannerRow: { flexDirection: 'row', gap: 10, padding: 10, borderRadius: 12, alignItems: 'center' },
  skillSquareIcon: { width: 58, height: 58, borderRadius: 12, backgroundColor: '#EAE6DF' },
  skillDetailIcon: { width: 78, height: 78, borderRadius: 14, backgroundColor: '#EAE6DF' },
  checkRow: { padding: 10, borderRadius: 11, borderWidth: 1 },
  passiveRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, borderBottomWidth: 1, gap: 8 },
  lvBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 999, marginTop: 1 },
  miniPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  effectWell: { borderRadius: 11, padding: 11 },
  featuredRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
});
