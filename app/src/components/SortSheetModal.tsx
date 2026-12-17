import { ArrowDown, ArrowUp, Check, RotateCcw, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { SortDir, SortOption } from '../lib/sorting';

export function SortSheetModal<K extends string>({
  visible,
  title,
  options,
  activeKey,
  activeDir,
  defaultKey,
  defaultDir,
  onSelect,
  onToggleDir,
  onReset,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: SortOption<K>[];
  activeKey: K;
  activeDir: SortDir;
  defaultKey: K;
  defaultDir: SortDir;
  onSelect: (key: K, dir: SortDir) => void;
  onToggleDir: (dir: SortDir) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const { theme } = useApp();
  const currentOpt = options.find((o) => o.key === activeKey) || options[0];
  const isCustom = activeKey !== defaultKey || activeDir !== defaultDir;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.body, { backgroundColor: theme.surfaceCard }]} onPress={() => {}}>
          <View style={styles.head}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>{title}</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          {/* Direction toggle with human-readable labels for the active sort key */}
          <View style={styles.section}>
            <Text style={[styles.secLabel, { color: theme.textMuted }]}>ORDER</Text>
            <View style={styles.dirRow}>
              <Pressable
                onPress={() => onToggleDir('desc')}
                style={[
                  styles.dirBtn,
                  {
                    backgroundColor: activeDir === 'desc' ? theme.brandTint : theme.surfaceElevated,
                    borderColor: activeDir === 'desc' ? theme.brand : theme.borderControl,
                  },
                ]}
              >
                <ArrowDown size={14} color={activeDir === 'desc' ? theme.brandInk : theme.textSecondary} />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: activeDir === 'desc' ? theme.brandInk : theme.textSecondary,
                  }}
                >
                  {currentOpt.descLabel}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onToggleDir('asc')}
                style={[
                  styles.dirBtn,
                  {
                    backgroundColor: activeDir === 'asc' ? theme.brandTint : theme.surfaceElevated,
                    borderColor: activeDir === 'asc' ? theme.brand : theme.borderControl,
                  },
                ]}
              >
                <ArrowUp size={14} color={activeDir === 'asc' ? theme.brandInk : theme.textSecondary} />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: activeDir === 'asc' ? theme.brandInk : theme.textSecondary,
                  }}
                >
                  {currentOpt.ascLabel}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Sort field rows */}
          <View style={styles.section}>
            <Text style={[styles.secLabel, { color: theme.textMuted }]}>SORT BY</Text>
            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {options.map((opt) => {
                const selected = opt.key === activeKey;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => {
                      if (selected) {
                        onToggleDir(activeDir === 'desc' ? 'asc' : 'desc');
                      } else {
                        onSelect(opt.key, opt.defaultDir);
                      }
                    }}
                    style={[
                      styles.optRow,
                      {
                        backgroundColor: selected ? theme.brandTint : theme.surfaceElevated,
                        borderColor: selected ? theme.brand : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 13.5,
                        fontWeight: selected ? '800' : '600',
                        color: selected ? theme.brandInk : theme.textPrimary,
                      }}
                    >
                      {opt.label}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      {selected ? (
                        <>
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brandInk }}>
                            {activeDir === 'desc' ? opt.descLabel : opt.ascLabel}
                          </Text>
                          <Check size={15} color={theme.brandInk} />
                        </>
                      ) : (
                        <Text style={{ fontSize: 11, color: theme.textMuted }}>
                          {opt.defaultDir === 'desc' ? opt.descLabel : opt.ascLabel}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.footer}>
            {isCustom ? (
              <Pressable
                onPress={onReset}
                style={[styles.footBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderControl }]}
              >
                <RotateCcw size={13} color={theme.textPrimary} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Default</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={onClose}
              style={[styles.footBtn, { flex: 1.4, backgroundColor: theme.brand, borderColor: theme.brand }]}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>Done</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(12,10,10,0.48)',
    justifyContent: 'flex-end',
  },
  body: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
    maxHeight: '80%',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    gap: 7,
  },
  secLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  dirRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dirBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 11,
    borderWidth: 1,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 2,
  },
  footBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
});
