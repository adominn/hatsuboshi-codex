import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GakumasDiamondIcon } from './GakumasBadges';
import { useApp } from '../context/AppContext';
import { EFFECT_ICONS, RES_ICONS, STAT_ICONS } from '../data/assets';

interface HighlightRule {
  pattern: RegExp;
  color: string;
  bg?: string;
  bold?: boolean;
  icon?: number;
  diamondBg?: string;
  isHeart?: 'green' | 'red';
  isStat?: 'Vocal' | 'Dance' | 'Visual';
}

const KEYWORD_RULES: HighlightRule[] = [
  // Constraint / Limit text in Gakumas Periwinkle Blue
  {
    pattern: /(No dupe|1x during lesson|1x per lesson|Once per lesson|1x during produce|重複不可|レッスン中1回|レッスン内1回|プロデュース中1回)/gi,
    color: '#6C84FF',
    bold: true,
  },
  // Official Attribute Colors (Vocal Pink, Dance Blue, Visual Gold)
  { pattern: /\b(Vocal|Vo\.?)\b|ボーカル/gi, color: '#E84D8A', bold: true, isStat: 'Vocal' },
  { pattern: /\b(Dance|Da\.?)\b|ダンス/gi, color: '#3B82F6', bold: true, isStat: 'Dance' },
  { pattern: /\b(Visual|Vi\.?)\b|ビジュアル/gi, color: '#D99B08', bold: true, isStat: 'Visual' },
  // Official Plan Buffs & Stances
  {
    pattern: /\b(Excellent Shape|Great Condition)\b|絶好調/gi,
    color: '#F59E0B',
    bold: true,
    icon: EFFECT_ICONS['Good Condition'],
    diamondBg: '#F59E0B',
  },
  {
    pattern: /\b(Good Condition|Good Shape)\b|好調/gi,
    color: '#38BDF8',
    bold: true,
    icon: EFFECT_ICONS['Good Condition'],
    diamondBg: '#19A8F6',
  },
  {
    pattern: /\b(Good Impression)\b|好印象/gi,
    color: '#38BDF8',
    bold: true,
    icon: EFFECT_ICONS['Good Impression'],
    diamondBg: '#19A8F6',
  },
  {
    pattern: /\b(Concentration|Focus)\b|集中/gi,
    color: '#38BDF8',
    bold: true,
    icon: EFFECT_ICONS['Concentration'],
    diamondBg: '#19A8F6',
  },
  {
    pattern: /\b(Motivation)\b|やる気/gi,
    color: '#38BDF8',
    bold: true,
    icon: EFFECT_ICONS['Motivation'],
    diamondBg: '#19A8F6',
  },
  {
    pattern: /\b(Shield|Genki)\b|元気/gi,
    color: '#38BDF8',
    bold: true,
    icon: EFFECT_ICONS['Shield'],
    diamondBg: '#19A8F6',
  },
  {
    pattern: /\b(Preservation|Leisure|Relax)\b|温存/gi,
    color: '#2DD4BF',
    bold: true,
    icon: EFFECT_ICONS['Preservation'],
    diamondBg: '#19A8F6',
  },
  {
    pattern: /\b(Strength|Confidence)\b|強気/gi,
    color: '#FB923C',
    bold: true,
    icon: EFFECT_ICONS['Strength'],
    diamondBg: '#F27D24',
  },
  {
    pattern: /\b(Full Power)\b|全力/gi,
    color: '#C084FC',
    bold: true,
    icon: EFFECT_ICONS['Full Power'],
    diamondBg: '#F27D24',
  },
  {
    pattern: /(Skill Card uses \+\d+|Extra Play|スキルカード使用数追加(?:\+\d+)?)/gi,
    color: '#38BDF8',
    bold: true,
    icon: EFFECT_ICONS['Extra Play'],
    diamondBg: '#19A8F6',
  },
  {
    pattern: /\b(Param(?:eter)?)\b|パラメータ/gi,
    color: '#60A5FA',
    bold: true,
    icon: RES_ICONS.param,
    diamondBg: '#19A8F6',
  },
  {
    pattern: /(Fixed Stamina|固定体力)/gi,
    color: '#F87171',
    bold: true,
    isHeart: 'red',
  },
  {
    pattern: /\b(Stamina)\b|体力/gi,
    color: '#34D399',
    bold: true,
    isHeart: 'green',
  },
  {
    pattern: /\b(SP Lesson|SP Rate|SP)\b/gi,
    color: '#F59E0B',
    bold: true,
  },
  {
    pattern: /\b(P-Points?|Pポイント)\b/gi,
    color: '#F59E0B',
    bold: true,
  },
];

// Combined token splitter built once
const COMBINED_REGEX = new RegExp(
  KEYWORD_RULES.map((r) => `(${r.pattern.source})`).join('|'),
  'gi',
);

function findLeadingIcon(line: string): { icon?: number; diamondBg?: string; isHeart?: 'green' | 'red'; isStat?: 'Vocal' | 'Dance' | 'Visual' } | null {
  for (const rule of KEYWORD_RULES) {
    rule.pattern.lastIndex = 0;
    if ((rule.icon || rule.isHeart || rule.isStat) && rule.pattern.test(line)) {
      return { icon: rule.icon, diamondBg: rule.diamondBg, isHeart: rule.isHeart, isStat: rule.isStat };
    }
  }
  return null;
}

function isConstraintLine(line: string): boolean {
  const s = line.trim();
  return /^(No dupe|1x during|1x per|Once per|重複不可|レッスン中1回|レッスン内1回|プロデュース中1回)/i.test(s);
}

/**
 * Native Gakumas-style description renderer:
 * - Splits effect lines with official leading diamond / heart / stat icons
 * - Highlights Vocal (pink), Dance (blue), Visual (gold), buff keywords (cyan/orange),
 *   Stamina (green/red), and constraint lines ('No dupe · 1x during lesson') in Gakumas periwinkle blue!
 */
export function GakumasRichText({
  text,
  fontSize = 12.5,
  lineHeight = 19,
  showLineIcons = true,
  numberOfLines,
}: {
  text: string;
  fontSize?: number;
  lineHeight?: number;
  showLineIcons?: boolean;
  numberOfLines?: number;
}) {
  const { theme } = useApp();
  const isLight = theme.mode === 'light';
  const rawLines = (text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length === 0) return null;

  // Compact single-block mode for list previews with line clamping
  if (numberOfLines) {
    return (
      <Text style={{ fontSize, lineHeight, color: theme.textSecondary }} numberOfLines={numberOfLines}>
        {renderColoredRuns(rawLines.join(' · '), isLight, theme.textSecondary)}
      </Text>
    );
  }

  return (
    <View style={{ gap: 6 }}>
      {rawLines.map((line, idx) => {
        const constraint = isConstraintLine(line);
        const lead = !constraint && showLineIcons ? findLeadingIcon(line) : null;
        return (
          <View key={idx} style={styles.lineRow}>
            {showLineIcons && !constraint ? (
              <View style={styles.leadBox}>
                {lead?.icon ? (
                  <GakumasDiamondIcon icon={lead.icon} bgColor={lead.diamondBg || '#19A8F6'} size={17} />
                ) : lead?.isHeart ? (
                  <Image
                    source={RES_ICONS.stamina}
                    style={{ width: 15, height: 15, tintColor: lead.isHeart === 'red' ? '#EF4444' : '#22C55E' }}
                    contentFit="contain"
                  />
                ) : lead?.isStat ? (
                  <Image
                    source={STAT_ICONS[lead.isStat]}
                    style={{
                      width: 14,
                      height: 14,
                      tintColor:
                        lead.isStat === 'Vocal' ? theme.vo : lead.isStat === 'Dance' ? theme.da : theme.vi,
                    }}
                    contentFit="contain"
                  />
                ) : (
                  <Text style={{ fontSize: 10, color: theme.textMuted }}>✦</Text>
                )}
              </View>
            ) : null}
            <Text
              style={{
                flex: 1,
                fontSize,
                lineHeight,
                color: constraint ? (isLight ? '#4F67E8' : '#7C93FF') : theme.textPrimary,
                fontWeight: constraint ? '700' : '500',
              }}
            >
              {constraint ? line : renderColoredRuns(line, isLight, theme.textPrimary)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function renderColoredRuns(line: string, isLight: boolean, baseColor: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  COMBINED_REGEX.lastIndex = 0;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = COMBINED_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(
        <Text key={`t-${k++}`} style={{ color: baseColor }}>
          {line.slice(lastIndex, match.index)}
        </Text>,
      );
    }
    const token = match[0];
    let color = baseColor;
    let bold = false;
    for (const rule of KEYWORD_RULES) {
      rule.pattern.lastIndex = 0;
      if (rule.pattern.test(token)) {
        color = isLight ? adjustLightColor(rule.color) : rule.color;
        bold = Boolean(rule.bold);
        break;
      }
    }
    parts.push(
      <Text key={`h-${k++}`} style={{ color, fontWeight: bold ? '800' : '600' }}>
        {token}
      </Text>,
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(
      <Text key={`t-${k++}`} style={{ color: baseColor }}>
        {line.slice(lastIndex)}
      </Text>,
    );
  }
  return parts;
}

function adjustLightColor(hex: string): string {
  // Deepen bright dark-mode accents slightly for razor contrast on warm light cards
  const map: Record<string, string> = {
    '#38BDF8': '#0B7EC4',
    '#60A5FA': '#1D64CC',
    '#2DD4BF': '#0D8A72',
    '#FB923C': '#C84B0E',
    '#C084FC': '#7C3AED',
    '#34D399': '#158A52',
    '#F87171': '#CC2E3A',
    '#6C84FF': '#4A63E6',
    '#F59E0B': '#B86E00',
  };
  return map[hex] || hex;
}

const styles = StyleSheet.create({
  lineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  leadBox: {
    width: 18,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
