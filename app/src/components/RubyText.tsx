import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { RubySegment } from '../types/gakumas';

interface RubyTextProps {
  en: string;
  ruby?: RubySegment[];
  jpFallback?: string;
  compact?: boolean;
  style?: StyleProp<TextStyle>;
  subStyle?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

export function RubyText({ en, ruby, jpFallback, compact = false, style, subStyle, numberOfLines }: RubyTextProps) {
  const { settings, theme } = useApp();

  const renderRubyLine = (isSub: boolean) => {
    if (!ruby || ruby.length === 0) {
      return (
        <Text
          numberOfLines={numberOfLines}
          style={[isSub ? [styles.subText, { color: theme.textSecondary }, subStyle] : style]}
        >
          {jpFallback || en}
        </Text>
      );
    }

    if (!settings.furigana) {
      const plainJp = ruby.map(([base]) => base).join('');
      return (
        <Text
          numberOfLines={numberOfLines}
          style={[isSub ? [styles.subText, { color: theme.textSecondary }, subStyle] : style]}
        >
          {plainJp}
        </Text>
      );
    }

    return (
      <View style={styles.rubyRow}>
        {ruby.map(([base, rt], idx) => (
          <View key={`${base}-${idx}`} style={styles.rubySeg}>
            <Text style={[styles.rt, { color: theme.textMuted }]}>{rt ?? ' '}</Text>
            <Text style={[isSub ? [styles.subText, { color: theme.textSecondary }, subStyle] : style]}>{base}</Text>
          </View>
        ))}
      </View>
    );
  };

  if (settings.lang === 'en') {
    return (
      <Text numberOfLines={numberOfLines} style={style}>
        {en}
      </Text>
    );
  }

  if (settings.lang === 'ruby') {
    return renderRubyLine(false);
  }

  if (compact) {
    return (
      <Text numberOfLines={numberOfLines} style={style}>
        {en}
      </Text>
    );
  }

  return (
    <View>
      <Text numberOfLines={numberOfLines} style={style}>
        {en}
      </Text>
      {renderRubyLine(true)}
    </View>
  );
}

const styles = StyleSheet.create({
  rubyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
  },
  rubySeg: {
    alignItems: 'center',
  },
  rt: {
    fontSize: 9,
    lineHeight: 11,
  },
  subText: {
    fontSize: 12,
    lineHeight: 16,
  },
});
