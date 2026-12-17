import { Image } from 'expo-image';
import { ChevronLeft, Code2, ExternalLink, Sparkles } from 'lucide-react-native';
import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SegmentedControl } from '../components/SegmentedControl';
import { useApp } from '../context/AppContext';
import { FURILENS_LOGO, IDOL_ICONS } from '../data/assets';
import { OSHI_OPTIONS } from '../theme/tokens';
import { NavigationActions } from '../types/navigation';

const GITHUB_PROFILE_URL = 'https://github.com/adominn';
const FURILENS_REPO_URL = 'https://github.com/adominn/FuriLens';

export function SettingsScreen({ nav }: { nav: NavigationActions }) {
  const { settings, theme, updateSettings } = useApp();
  const [cleared, setCleared] = useState(false);

  const clearImageCache = async () => {
    try {
      await Image.clearDiskCache();
      await Image.clearMemoryCache();
    } catch {
      // ignore
    }
    setCleared(true);
  };

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bgCanvas }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.backBar}>
        <Pressable
          onPress={nav.pop}
          style={[styles.backBtn, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
        >
          <ChevronLeft size={17} color={theme.textPrimary} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Back</Text>
        </Pressable>
        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>Settings</Text>
      </View>

      <Text style={{ fontSize: 21, fontWeight: '800', color: theme.textPrimary }}>Settings</Text>

      {/* Language & Reading */}
      <View style={[styles.group, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <Text style={[styles.groupHead, { color: theme.textMuted }]}>LANGUAGE & READING</Text>
        <View style={styles.rowCol}>
          <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Card Text Display</Text>
          <SegmentedControl
            value={settings.lang}
            onChange={(v) => updateSettings({ lang: v })}
            options={[
              { value: 'en', label: 'English' },
              { value: 'ruby', label: 'JP + Ruby' },
              { value: 'both', label: 'EN + JP' },
            ]}
          />
        </View>
        <View style={[styles.row, { borderTopColor: theme.borderHairline }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Show Furigana Readings</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>Display kana above kanji in cards & choices</Text>
          </View>
          <Switch
            value={settings.furigana}
            onValueChange={(v) => updateSettings({ furigana: v })}
            trackColor={{ false: theme.borderControl, true: theme.brand }}
          />
        </View>
      </View>

      {/* Theme & Oshi Accent */}
      <View style={[styles.group, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <Text style={[styles.groupHead, { color: theme.textMuted }]}>THEME & OSHI ACCENT</Text>
        <View style={styles.rowCol}>
          <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Appearance</Text>
          <SegmentedControl
            value={settings.themeMode}
            onChange={(v) => updateSettings({ themeMode: v })}
            options={[
              { value: 'light', label: 'Hatsuboshi Light' },
              { value: 'dark', label: 'Stage Dark' },
            ]}
          />
        </View>
        <View style={[styles.rowCol, { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}>
          <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Oshi Idol Accent Color</Text>
          <View style={styles.oshiGrid}>
            {OSHI_OPTIONS.map((o) => {
              const active = settings.oshi === o.id;
              return (
                <Pressable
                  key={o.id}
                  onPress={() => updateSettings({ oshi: o.id })}
                  style={[
                    styles.oshiBtn,
                    {
                      backgroundColor: active ? theme.brandTint : theme.surfaceElevated,
                      borderColor: active ? theme.brand : theme.borderHairline,
                    },
                  ]}
                >
                  {o.idolId ? (
                    <Image
                      source={IDOL_ICONS[o.idolId]}
                      style={[styles.oshiFace, { borderColor: o.color }]}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={[styles.oshiStar, { backgroundColor: o.color }]}>
                      <Sparkles size={15} color="#FFF" />
                    </View>
                  )}
                  <Text style={{ fontSize: 11, fontWeight: '700', color: active ? theme.brandInk : theme.textPrimary }}>
                    {o.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {/* Producer Defaults */}
      <View style={[styles.group, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <Text style={[styles.groupHead, { color: theme.textMuted }]}>PRODUCER PROFILE</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Producer Level (PLv)</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>Marks locked Skill Cards in Dex</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              onPress={() => updateSettings({ plv: Math.max(1, settings.plv - 5) })}
              style={[styles.plvBtn, { borderColor: theme.borderControl, backgroundColor: theme.surfaceElevated }]}
            >
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>−5</Text>
            </Pressable>
            <Text style={{ fontSize: 15, fontWeight: '800', minWidth: 28, textAlign: 'center', color: theme.textPrimary }}>
              {settings.plv}
            </Text>
            <Pressable
              onPress={() => updateSettings({ plv: Math.min(80, settings.plv + 5) })}
              style={[styles.plvBtn, { borderColor: theme.borderControl, backgroundColor: theme.surfaceElevated }]}
            >
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>+5</Text>
            </Pressable>
          </View>
        </View>
        <View style={[styles.rowCol, { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}>
          <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Daily Reset Clock (05:00 JST)</Text>
          <SegmentedControl
            value={settings.timezone}
            onChange={(v) => updateSettings({ timezone: v })}
            options={[
              { value: 'local', label: 'Device Local' },
              { value: 'jst', label: 'JST (UTC+9)' },
            ]}
          />
        </View>
        <View style={[styles.row, { borderTopColor: theme.borderHairline }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Image Cache</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
              {cleared ? 'Cleared ✓' : 'Free temporary image memory'}
            </Text>
          </View>
          <Pressable
            onPress={clearImageCache}
            style={[styles.clearBtn, { borderColor: theme.borderControl, backgroundColor: theme.surfaceElevated }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }}>Clear</Text>
          </Pressable>
        </View>
      </View>

      {/* Companion App & Developer GitHub */}
      <View style={[styles.group, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
        <Text style={[styles.groupHead, { color: theme.textMuted }]}>MORE FROM @ADOMINN</Text>

        {/* FuriLens Companion Recommendation */}
        <Pressable
          onPress={() => openUrl(FURILENS_REPO_URL)}
          style={[styles.row, { borderTopWidth: 0 }]}
        >
          <Image source={FURILENS_LOGO} style={styles.appLogo} contentFit="cover" />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>FuriLens</Text>
              <View style={[styles.recBadge, { backgroundColor: theme.brandTint }]}>
                <Text style={{ fontSize: 9.5, fontWeight: '800', color: theme.brandInk }}>Recommended</Text>
              </View>
            </View>
            <Text style={{ fontSize: 11.5, color: theme.textSecondary, lineHeight: 16 }}>
              Live Android kanji furigana & tap-to-peek dictionary overlay built for playing Gakuen Idolmaster.
            </Text>
          </View>
          <ExternalLink size={16} color={theme.textMuted} />
        </Pressable>

        {/* Developer GitHub */}
        <Pressable
          onPress={() => openUrl(GITHUB_PROFILE_URL)}
          style={[styles.row, { borderTopColor: theme.borderHairline }]}
        >
          <View style={[styles.ghIconBox, { backgroundColor: theme.surfaceElevated, borderColor: theme.borderHairline }]}>
            <Code2 size={19} color={theme.textPrimary} />
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>GitHub · @adominn</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
              github.com/adominn — Releases, updates & credits
            </Text>
          </View>
          <ExternalLink size={16} color={theme.textMuted} />
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 32, gap: 12 },
  backBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  groupHead: { fontSize: 11, fontWeight: '800', paddingHorizontal: 13, paddingTop: 11, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderTopWidth: 1 },
  rowCol: { padding: 13, gap: 7 },
  rowTitle: { fontSize: 13, fontWeight: '700' },
  oshiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  oshiBtn: { width: '23%', borderRadius: 12, borderWidth: 1.5, paddingVertical: 8, alignItems: 'center', gap: 5 },
  oshiFace: { width: 32, height: 32, borderRadius: 16, borderWidth: 2 },
  oshiStar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  plvBtn: { width: 32, height: 30, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  clearBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  appLogo: { width: 44, height: 44, borderRadius: 11, backgroundColor: '#1E1D1B' },
  recBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  ghIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
