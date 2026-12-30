import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { HeartHandshake } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import {
  EFFECT_ICONS,
  EFFECT_META,
  IDOL_ICONS,
  normalizeEffectTag,
  PLAN_LOGOS,
  RANK_ICONS,
  RES_ICONS,
  resolveSkillCardIcon,
  STAT_ICONS,
} from '../data/assets';
import { LR_PRISM_COLORS, SSR_RAINBOW_COLORS } from '../theme/tokens';
import { AttrType, EffectTag, PlanType, RarityType, SkillCard } from '../types/gakumas';

export function PlanBadge({ plan, iconOnly = false }: { plan: PlanType; iconOnly?: boolean }) {
  const { theme } = useApp();
  const logo = PLAN_LOGOS[plan] || PLAN_LOGOS.Free;
  if (iconOnly) {
    return (
      <View style={[styles.planIconCircle, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <Image source={logo} cachePolicy="none" style={{ width: 17, height: 17 }} contentFit="contain" />
      </View>
    );
  }
  return (
    <View style={[styles.planPill, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
      <Image source={logo} cachePolicy="none" style={{ width: 15, height: 15 }} contentFit="contain" />
      <Text style={[styles.planText, { color: theme.textPrimary }]}>{plan}</Text>
    </View>
  );
}

/**
 * Authentic Gakumas 45°-rotated diamond buff icon (cyan-blue for Logic/Sense/Common, orange for Anomaly stances).
 */
export function GakumasDiamondIcon({
  icon,
  bgColor = '#19A8F6',
  size = 18,
}: {
  icon: number;
  bgColor?: string;
  size?: number;
}) {
  const box = Math.round(size * 0.74);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: box,
          height: box,
          borderRadius: Math.max(2, Math.round(box * 0.18)),
          backgroundColor: bgColor,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.92)',
          transform: [{ rotate: '45deg' }],
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Image
          source={icon}
          cachePolicy="none"
          style={{
            width: Math.round(box * 0.74),
            height: Math.round(box * 0.74),
            transform: [{ rotate: '-45deg' }],
          }}
          contentFit="contain"
        />
      </View>
    </View>
  );
}

/**
 * Official Gakumas Plan Effect / Power badge using the authentic diamond glyph.
 */
export function EffectBadge({
  effect,
  iconOnly = false,
  compact = false,
  darkBackdrop = false,
}: {
  effect: string;
  iconOnly?: boolean;
  compact?: boolean;
  darkBackdrop?: boolean;
}) {
  const tag = normalizeEffectTag(effect);
  if (!tag) {
    if (iconOnly) return null;
    return (
      <View style={[styles.effPill, { backgroundColor: darkBackdrop ? 'rgba(18,17,16,0.74)' : '#F2EFEA' }]}>
        <Text style={[styles.effText, { color: darkBackdrop ? '#FFFFFF' : '#4E4740' }]} numberOfLines={1}>
          {effect}
        </Text>
      </View>
    );
  }
  const meta = EFFECT_META[tag];
  const icon = EFFECT_ICONS[tag];
  const diamondBg =
    tag === 'Strength' || tag === 'Full Power'
      ? '#F27D24'
      : tag === 'Extra Play'
      ? '#E59224'
      : '#19A8F6';

  if (iconOnly) {
    return <GakumasDiamondIcon icon={icon} bgColor={diamondBg} size={compact ? 19 : 23} />;
  }

  return (
    <View
      style={[
        styles.effPill,
        compact && styles.effPillCompact,
        {
          backgroundColor: darkBackdrop ? 'rgba(16,15,14,0.8)' : meta.tint,
          borderColor: darkBackdrop ? 'rgba(255,255,255,0.22)' : `${meta.color}44`,
        },
      ]}
    >
      <GakumasDiamondIcon icon={icon} bgColor={diamondBg} size={compact ? 16 : 18} />
      <Text
        style={[
          styles.effText,
          compact && { fontSize: 10 },
          { color: darkBackdrop ? '#FFFFFF' : meta.ink },
        ]}
        numberOfLines={1}
      >
        {compact ? meta.short : tag}
      </Text>
    </View>
  );
}

/**
 * Official 4-petal Limit Break diamonds (LB0–LB4) + optional Level Cap badge (matches in-game Support Card tiles).
 */
export function SupportLbDiamonds({
  lb,
  maxLevel,
  compact = false,
  darkBackdrop = false,
}: {
  lb: number;
  maxLevel?: number;
  compact?: boolean;
  darkBackdrop?: boolean;
}) {
  const pip = compact ? 7 : 8.5;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: compact ? 3 : 4,
        backgroundColor: darkBackdrop ? 'rgba(15,14,13,0.72)' : 'transparent',
        paddingHorizontal: darkBackdrop ? 6 : 0,
        paddingVertical: darkBackdrop ? 2.5 : 0,
        borderRadius: darkBackdrop ? 999 : 0,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 3 : 4 }}>
        {[1, 2, 3, 4].map((step) => {
          const filled = lb >= step;
          return (
            <View
              key={step}
              style={{
                width: pip,
                height: pip,
                borderRadius: 2,
                transform: [{ rotate: '45deg' }],
                backgroundColor: filled ? '#FFB830' : darkBackdrop ? 'rgba(255,255,255,0.28)' : 'rgba(140,132,124,0.32)',
                borderWidth: 1,
                borderColor: filled ? '#FFF4CC' : 'rgba(255,255,255,0.45)',
              }}
            />
          );
        })}
      </View>
      {maxLevel ? (
        <Text
          style={{
            fontSize: compact ? 9.5 : 10.5,
            fontWeight: '800',
            color: darkBackdrop ? '#FFFFFF' : '#7D746B',
            marginLeft: 2,
          }}
        >
          Lv.{maxLevel}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Official P-Idol Special Training (✦0–6) & Talent Bloom (❖0–4) indicator strip.
 */
export function PIdolLevelStrip({
  stLv,
  bloomLb,
  darkBackdrop = true,
}: {
  stLv: number;
  bloomLb: number;
  darkBackdrop?: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: darkBackdrop ? 'rgba(15,14,13,0.74)' : 'rgba(255,255,255,0.9)',
        paddingHorizontal: 7,
        paddingVertical: 2.5,
        borderRadius: 999,
      }}
    >
      <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#FFD369' }}>✦{stLv}</Text>
      <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#7DD3FC' }}>❖{bloomLb}</Text>
    </View>
  );
}

/**
 * Official Gakumas Skill Card Renderer:
 * Uses the exact official in-game composited card icon (hexagonal frame, rarity border,
 * exact Param power, official diamond effect icons, '+' upgrade star, A/M arch, and green/blue cost badge).
 * Falls back cleanly to a framed artwork view only if a card has no composited sprite.
 */
export function GakumasSkillCardArt({
  skill,
  uri,
  size = 64,
}: {
  skill: SkillCard;
  uri?: string;
  size?: number;
}) {
  const { settings } = useApp();
  const hasOfficialCard = Boolean(skill.hdIconPath || skill.iconUrl);
  const officialUri = hasOfficialCard ? resolveSkillCardIcon(settings.hdPackBaseUrl, skill) : uri || '';

  if (hasOfficialCard && officialUri) {
    return (
      <View style={{ width: size, height: size, borderRadius: Math.round(size * 0.14), overflow: 'hidden' }}>
        <Image
          source={{ uri: officialUri }}
          style={{ width: size, height: size }}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
      </View>
    );
  }

  const isLg = size >= 78;
  const effs: EffectTag[] = (skill.effectTags || []).slice(0, 2);
  const borderColors: readonly [string, string, ...string[]] =
    skill.rarity === 'LR'
      ? LR_PRISM_COLORS
      : skill.rarity === 'SSR'
      ? SSR_RAINBOW_COLORS
      : skill.rarity === 'SR'
      ? ['#F2BD3E', '#DF8E1D']
      : skill.rarity === 'R'
      ? ['#5EB4F5', '#2F7CD9']
      : ['#D0CAC1', '#ABA49A'];

  return (
    <LinearGradient
      colors={borderColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        width: size,
        height: size,
        borderRadius: isLg ? 14 : 11,
        padding: isLg ? 2.5 : 2,
      }}
    >
      <View
        style={{
          flex: 1,
          borderRadius: isLg ? 11.5 : 9,
          overflow: 'hidden',
          backgroundColor: '#FAF8F4',
          position: 'relative',
        }}
      >
        {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" /> : null}
        {effs.length > 0 ? (
          <View style={styles.skEffStack}>
            {effs.map((ef) => (
              <GakumasDiamondIcon key={ef} icon={EFFECT_ICONS[ef]} size={isLg ? 19 : 15} />
            ))}
          </View>
        ) : null}
      </View>
    </LinearGradient>
  );
}

export function RarityBadge({ rarity, large = false }: { rarity: RarityType; large?: boolean }) {
  if (rarity === 'SSR') {
    return (
      <LinearGradient
        colors={[...SSR_RAINBOW_COLORS]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.ssrOuter, large && styles.ssrOuterLg]}
      >
        <View style={[styles.ssrInner, large && styles.ssrInnerLg]}>
          <Text style={[styles.ssrText, large && styles.ssrTextLg]}>SSR</Text>
        </View>
      </LinearGradient>
    );
  }
  if (rarity === 'LR') {
    return (
      <LinearGradient
        colors={[...LR_PRISM_COLORS]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.solidRarity, large && styles.solidRarityLg]}
      >
        <Text style={[styles.solidRarityText, large && styles.solidRarityTextLg]}>LR</Text>
      </LinearGradient>
    );
  }
  const colors: Record<'SR' | 'R' | 'N', { bg: string; fg: string }> = {
    SR: { bg: '#FFF1D4', fg: '#9C5E05' },
    R: { bg: '#E5F2FF', fg: '#1D62AD' },
    N: { bg: '#ECEAE4', fg: '#5D564E' },
  };
  const c = colors[rarity];
  return (
    <View style={[styles.solidRarity, large && styles.solidRarityLg, { backgroundColor: c.bg }]}>
      <Text style={[styles.solidRarityText, large && styles.solidRarityTextLg, { color: c.fg }]}>{rarity}</Text>
    </View>
  );
}

export function RankEmblem({ rank, size = 'md' }: { rank: string; size?: 'sm' | 'md' | 'lg' }) {
  const officialIcon = RANK_ICONS[rank];
  const dim = size === 'lg' ? 44 : size === 'sm' ? 24 : 34;

  if (officialIcon) {
    return (
      <View style={{ width: dim, height: dim, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={officialIcon} style={{ width: dim, height: dim }} contentFit="contain" />
      </View>
    );
  }

  const isPrism = rank.startsWith('SS');
  const isGold = rank === 'S+' || rank === 'S';
  const isSilver = rank === 'A+' || rank === 'A';
  const pad = size === 'lg' ? { h: 36, px: 14, fs: 18 } : size === 'sm' ? { h: 22, px: 8, fs: 11 } : { h: 28, px: 11, fs: 14 };

  if (isPrism) {
    return (
      <LinearGradient
        colors={['#FF67B3', '#FFB347', '#35C8F4', '#9866FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.rankPill, { height: pad.h, paddingHorizontal: pad.px }]}
      >
        <Text style={[styles.rankText, { fontSize: pad.fs, color: '#FFFFFF' }]}>{rank}</Text>
      </LinearGradient>
    );
  }
  const bg = isGold ? '#F4B93B' : isSilver ? '#5B8CE6' : '#857B72';
  return (
    <View style={[styles.rankPill, { height: pad.h, paddingHorizontal: pad.px, backgroundColor: bg }]}>
      <Text style={[styles.rankText, { fontSize: pad.fs, color: '#FFFFFF' }]}>{rank}</Text>
    </View>
  );
}

export function AttrIcon({ type, color, size = 13 }: { type: AttrType; color: string; size?: number }) {
  if (type === 'Vocal') {
    return <Image source={STAT_ICONS.Vocal} style={{ width: size, height: size, tintColor: color }} contentFit="contain" />;
  }
  if (type === 'Dance') {
    return <Image source={STAT_ICONS.Dance} style={{ width: size, height: size, tintColor: color }} contentFit="contain" />;
  }
  if (type === 'Visual') {
    return <Image source={STAT_ICONS.Visual} style={{ width: size, height: size, tintColor: color }} contentFit="contain" />;
  }
  return <HeartHandshake size={size} color={color} strokeWidth={2.4} />;
}

export function AttrBadge({ type }: { type: AttrType }) {
  const { theme } = useApp();
  const map: Record<AttrType, { bg: string; ink: string }> = {
    Vocal: { bg: theme.voTint, ink: theme.voInk },
    Dance: { bg: theme.daTint, ink: theme.daInk },
    Visual: { bg: theme.viTint, ink: theme.viInk },
    Assist: { bg: theme.asTint, ink: theme.asInk },
  };
  const colors = map[type];
  return (
    <View style={[styles.attrPill, { backgroundColor: colors.bg }]}>
      <AttrIcon type={type} color={colors.ink} size={13} />
      <Text style={[styles.attrText, { color: colors.ink }]}>{type}</Text>
    </View>
  );
}

export function SsrTopAccent({ rarity }: { rarity: RarityType }) {
  if (rarity !== 'SSR' && rarity !== 'LR') return null;
  return (
    <LinearGradient
      colors={rarity === 'LR' ? [...LR_PRISM_COLORS] : [...SSR_RAINBOW_COLORS]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.ssrStrip}
    />
  );
}

export function TierBadge({ tier, large = false }: { tier: 'SS' | 'S' | 'A' | 'B' | 'C' | 'D'; large?: boolean }) {
  const palette: Record<'SS' | 'S' | 'A' | 'B' | 'C' | 'D', { bg: string; fg: string }> = {
    SS: { bg: '#D93B72', fg: '#FFFFFF' },
    S: { bg: '#F36922', fg: '#FFFFFF' },
    A: { bg: '#2F82DE', fg: '#FFFFFF' },
    B: { bg: '#1F9E77', fg: '#FFFFFF' },
    C: { bg: '#7D746B', fg: '#FFFFFF' },
    D: { bg: '#5E6470', fg: '#FFFFFF' },
  };
  const { bg, fg } = palette[tier];
  if (tier === 'SS') {
    return (
      <LinearGradient
        colors={['#FF5A9D', '#FF7B29', '#F5B82E']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.tierPill, large && styles.tierPillLg]}
      >
        <Text style={[styles.tierText, large && styles.tierTextLg, { color: fg }]}>TIER SS</Text>
      </LinearGradient>
    );
  }
  return (
    <View style={[styles.tierPill, large && styles.tierPillLg, { backgroundColor: bg }]}>
      <Text style={[styles.tierText, large && styles.tierTextLg, { color: fg }]}>
        {large ? `TIER ${tier}` : tier}
      </Text>
    </View>
  );
}

export function IdolAvatar({ idolId, color, size = 38 }: { idolId: number; color?: string; size?: number }) {
  const { theme } = useApp();
  const src = IDOL_ICONS[idolId];
  return (
    <Image
      source={src || { uri: `https://gkimg.ris.moe/idols/${idolId}.png` }}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        borderWidth: 1.5,
        borderColor: color || theme.borderHairline,
        backgroundColor: theme.surfaceElevated,
      }}
      contentFit="cover"
    />
  );
}

const styles = StyleSheet.create({
  planIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  effPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingLeft: 3,
    paddingRight: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
    flexShrink: 1,
  },
  effPillCompact: {
    paddingLeft: 2.5,
    paddingRight: 6,
    paddingVertical: 2,
  },
  effIconBox: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  effText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  skPowerPill: {
    position: 'absolute',
    top: 2,
    left: 2,
    backgroundColor: 'rgba(20,18,16,0.82)',
    paddingHorizontal: 4.5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  skPowerText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  skPlusBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#F25C2A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  skPlusText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    lineHeight: 13,
  },
  skEffStack: {
    position: 'absolute',
    bottom: 2,
    left: 2,
    gap: 2,
  },
  skCatPill: {
    position: 'absolute',
    bottom: 2,
    alignSelf: 'center',
    paddingHorizontal: 4.5,
    paddingVertical: 0.5,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  skCatText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
  },
  skHeartWrap: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skHeartText: {
    position: 'absolute',
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 0.5 },
    textShadowRadius: 1.5,
  },
  tierPill: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierPillLg: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tierText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  tierTextLg: {
    fontSize: 11.5,
  },
  planPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 24,
    paddingLeft: 4,
    paddingRight: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  planText: {
    fontSize: 11,
    fontWeight: '700',
  },
  ssrOuter: {
    borderRadius: 999,
    padding: 1.5,
  },
  ssrOuterLg: {
    padding: 2,
  },
  ssrInner: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  ssrInnerLg: {
    paddingHorizontal: 10,
    paddingVertical: 2.5,
  },
  ssrText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
    color: '#C73382',
  },
  ssrTextLg: {
    fontSize: 12,
  },
  solidRarity: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidRarityLg: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  solidRarityText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  solidRarityTextLg: {
    fontSize: 12,
  },
  rankPill: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  attrPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  attrText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  ssrStrip: {
    height: 3.5,
    width: '100%',
  },
});
