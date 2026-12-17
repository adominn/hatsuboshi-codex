import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';

export function UnderlineTabs<T extends string>({
  options,
  value,
  onChange,
  scrollable = false,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  scrollable?: boolean;
}) {
  const { theme } = useApp();
  const content = options.map((opt) => {
    const active = opt.value === value;
    return (
      <Pressable
        key={opt.value}
        onPress={() => onChange(opt.value)}
        style={[
          styles.uTabBtn,
          !scrollable && { flex: 1 },
          scrollable && { paddingHorizontal: 14 },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            styles.uTabText,
            { color: active ? theme.brand : theme.textMuted, fontWeight: active ? '800' : '600' },
          ]}
        >
          {opt.label}
        </Text>
        <View style={[styles.uTabBar, { backgroundColor: active ? theme.brand : 'transparent' }]} />
      </Pressable>
    );
  });

  if (scrollable) {
    return (
      <View style={[styles.uTabWrap, { borderBottomColor: theme.borderHairline, backgroundColor: theme.bgCanvas }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 4 }}>
          {content}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.uTabWrap, styles.uTabRow, { borderBottomColor: theme.borderHairline, backgroundColor: theme.bgCanvas }]}>
      {content}
    </View>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  const { theme } = useApp();
  return (
    <View style={[styles.track, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            style={[
              styles.btn,
              active && { backgroundColor: theme.surfaceCard },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                { color: active ? theme.brandInk : theme.textSecondary },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ChipRail({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipRow}
    >
      {children}
    </ScrollView>
  );
}

export function FilterChip({
  label,
  active,
  onPress,
  left,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  left?: React.ReactNode;
}) {
  const { theme } = useApp();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? theme.brandTint : theme.surfaceCard,
          borderColor: active ? theme.brand : theme.borderHairline,
        },
      ]}
    >
      {left}
      <Text style={[styles.chipText, { color: active ? theme.brandInk : theme.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  btn: {
    flex: 1,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  chip: {
    height: 31,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  uTabWrap: {
    borderBottomWidth: 1,
  },
  uTabRow: {
    flexDirection: 'row',
  },
  uTabBtn: {
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  uTabText: {
    fontSize: 13,
    letterSpacing: -0.1,
  },
  uTabBar: {
    position: 'absolute',
    bottom: 0,
    left: 10,
    right: 10,
    height: 2.5,
    borderRadius: 2,
  },
});
