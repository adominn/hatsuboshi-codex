import { Image } from 'expo-image';
import { CheckCircle2, ChevronLeft, Code2, Download, ExternalLink, RefreshCw, RotateCcw, Sparkles } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SegmentedControl } from '../components/SegmentedControl';
import { useApp } from '../context/AppContext';
import { FURILENS_LOGO, IDOL_ICONS } from '../data/assets';
import { CATALOG_MANIFEST } from '../data/catalog';
import { APP_VERSION, formatSyncDate } from '../lib/dataUpdater';
import { OSHI_OPTIONS } from '../theme/tokens';
import { DefaultArtMode, DefaultHajimeDiff, DefaultScenarioMode } from '../types/gakumas';
import { NavigationActions } from '../types/navigation';

const GITHUB_PROFILE_URL = 'https://github.com/adominn';
const FURILENS_REPO_URL = 'https://github.com/adominn/FuriLens';

export function SettingsScreen({ nav, showBack = false }: { nav: NavigationActions; showBack?: boolean }) {
  const {
    settings,
    theme,
    updateSettings,
    resetProgress,
    resetSettings,
    trueEndChecks,
    pinnedDeck,
    dataSyncedAt,
    dataIsOta,
    updateBusy,
    updateProgress,
    availableDataUpdate,
    availableApkRelease,
    runOneButtonDataUpdate,
    resetToBuiltInData,
  } = useApp();
  const [cleared, setCleared] = useState(false);
  const [confirmResetProg, setConfirmResetProg] = useState(false);
  const [progDone, setProgDone] = useState(false);

  const clearImageCache = async () => {
    try {
      await Image.clearDiskCache();
      await Image.clearMemoryCache();
    } catch {
      // ignore
    }
    setCleared(true);
  };

  const handleResetProgress = () => {
    if (!confirmResetProg) {
      setConfirmResetProg(true);
      setProgDone(false);
      return;
    }
    resetProgress();
    setConfirmResetProg(false);
    setProgDone(true);
  };

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => {});
  };

  const checkedCount = Object.values(trueEndChecks).filter(Boolean).length;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bgCanvas }}>
      {/* Sticky Top Header */}
      <View
        style={[
          styles.stickyHead,
          { backgroundColor: theme.bgCanvas, borderBottomColor: theme.borderHairline },
        ]}
      >
        {showBack ? (
          <Pressable
            onPress={nav.pop}
            style={[styles.backBtn, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
          >
            <ChevronLeft size={17} color={theme.textPrimary} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Back</Text>
          </Pressable>
        ) : (
          <View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>Settings</Text>
            <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
              Theme, Oshi Accent, Language & Producer Defaults
            </Text>
          </View>
        )}
        <Pressable
          onPress={() => {
            resetSettings();
            setCleared(false);
          }}
          style={[styles.resetPill, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}
        >
          <RotateCcw size={13} color={theme.textSecondary} />
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textSecondary }}>Defaults</Text>
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* 1-Button Live Game Data & App Updater */}
        <View
          style={[
            styles.group,
            {
              backgroundColor: theme.surfaceCard,
              borderColor: availableDataUpdate || availableApkRelease ? theme.brand : theme.borderHairline,
            },
          ]}
        >
          <Text style={[styles.groupHead, { color: theme.textMuted }]}>GAME DATA & APP UPDATES</Text>
          <View style={{ padding: 13, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                  Data Synced: {formatSyncDate(dataSyncedAt)}
                  {dataIsOta ? ' (Live OTA)' : ' (Built-in)'}
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                  {CATALOG_MANIFEST.counts.pIdols} P-Idols · {CATALOG_MANIFEST.counts.supportCards} Supports · {CATALOG_MANIFEST.counts.skillCards} Skills · v{APP_VERSION}
                </Text>
              </View>
              {availableDataUpdate ? (
                <View style={[styles.recBadge, { backgroundColor: theme.brandTint }]}>
                  <Text style={{ fontSize: 9.5, fontWeight: '800', color: theme.brandInk }}>NEW DATA</Text>
                </View>
              ) : null}
            </View>

            {/* Primary 1-Button Update Trigger */}
            <Pressable
              disabled={updateBusy}
              onPress={() => runOneButtonDataUpdate(false)}
              style={[
                styles.updateBtn,
                { backgroundColor: updateBusy ? theme.surfaceElevated : theme.brand },
              ]}
            >
              {updateBusy ? (
                <ActivityIndicator size="small" color={theme.brand} />
              ) : (
                <RefreshCw size={15} color="#FFFFFF" />
              )}
              <Text style={{ fontSize: 13, fontWeight: '800', color: updateBusy ? theme.textPrimary : '#FFFFFF' }}>
                {updateBusy
                  ? updateProgress?.message || 'Updating...'
                  : availableDataUpdate
                  ? `Update Game Data (${formatSyncDate(availableDataUpdate.syncedAt)})`
                  : 'Update Game Data'}
              </Text>
            </Pressable>

            {/* Progress Bar while downloading */}
            {updateBusy && updateProgress && updateProgress.total > 1 ? (
              <View style={[styles.progTrack, { backgroundColor: theme.surfaceElevated }]}>
                <View
                  style={[
                    styles.progFill,
                    {
                      backgroundColor: theme.brand,
                      width: `${Math.min(100, Math.round((updateProgress.done / updateProgress.total) * 100))}%`,
                    },
                  ]}
                />
              </View>
            ) : null}

            {/* Last Update Status Feedback */}
            {!updateBusy && updateProgress ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {(updateProgress.stage === 'done' || updateProgress.stage === 'up-to-date') ? (
                  <CheckCircle2 size={14} color={theme.pos} />
                ) : null}
                <Text
                  style={{
                    flex: 1,
                    fontSize: 11.5,
                    fontWeight: '600',
                    color: updateProgress.stage === 'error' ? theme.neg : theme.textSecondary,
                  }}
                >
                  {updateProgress.message}
                </Text>
              </View>
            ) : null}

            {/* Optional New APK Release Alert */}
            {availableApkRelease ? (
              <Pressable
                onPress={() => openUrl(availableApkRelease.apkUrl || availableApkRelease.url)}
                style={[styles.apkBanner, { backgroundColor: theme.brandTint, borderColor: theme.brand }]}
              >
                <Download size={16} color={theme.brand} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brandInk }}>
                    New App Version {availableApkRelease.tagName} Available
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                    Tap to download the updated Android APK from GitHub Releases
                  </Text>
                </View>
                <ExternalLink size={14} color={theme.brandInk} />
              </Pressable>
            ) : null}

            {/* Secondary actions: Force Re-sync / Reset OTA */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Pressable disabled={updateBusy} onPress={() => runOneButtonDataUpdate(true)}>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>
                  Force Re-download Data
                </Text>
              </Pressable>
              {dataIsOta ? (
                <Pressable disabled={updateBusy} onPress={() => resetToBuiltInData()}>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.neg }}>
                    Reset to Built-in
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </View>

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

        {/* Theme & All 14 Oshi Idol Accents */}
        <View style={[styles.group, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={[styles.groupHead, { color: theme.textMuted }]}>THEME & OSHI ACCENT (ALL 14 IDOLS)</Text>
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
                    {o.idolId && IDOL_ICONS[o.idolId] ? (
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
                    <Text
                      style={{ fontSize: 10.5, fontWeight: '700', color: active ? theme.brandInk : theme.textPrimary }}
                      numberOfLines={1}
                    >
                      {o.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Display & Produce Defaults */}
        <View style={[styles.group, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={[styles.groupHead, { color: theme.textMuted }]}>DISPLAY & PRODUCE DEFAULTS</Text>
          <View style={styles.rowCol}>
            <View>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>P-Idol Card Artwork Style</Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }}>
                Default illustration shown on P-Idol cards in Dex & Detail
              </Text>
            </View>
            <SegmentedControl<DefaultArtMode>
              value={settings.defaultArt}
              onChange={(v) => updateSettings({ defaultArt: v })}
              options={[
                { value: 'base', label: 'Base Illustration' },
                { value: 'awakened', label: 'Awakened ★' },
              ]}
            />
          </View>
          <View style={[styles.rowCol, { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}>
            <View>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Default Produce Scenario</Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }}>
                Pre-selected in Rank Calculator & Tier List mode
              </Text>
            </View>
            <SegmentedControl<DefaultScenarioMode>
              value={settings.defaultScenario}
              onChange={(v) => updateSettings({ defaultScenario: v })}
              options={[
                { value: 'hajime', label: 'Hajime' },
                { value: 'nia', label: 'N.I.A' },
                { value: 'hif', label: 'H.I.F' },
              ]}
            />
          </View>
          <View style={[styles.rowCol, { borderTopWidth: 1, borderTopColor: theme.borderHairline }]}>
            <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Default Hajime Difficulty</Text>
            <SegmentedControl<DefaultHajimeDiff>
              value={settings.defaultHajimeDiff}
              onChange={(v) => updateSettings({ defaultHajimeDiff: v })}
              options={[
                { value: 'regular', label: 'Reg' },
                { value: 'pro', label: 'Pro' },
                { value: 'master', label: 'Master' },
                { value: 'legend', label: 'Legend' },
              ]}
            />
          </View>
        </View>

        {/* Producer Profile & Storage */}
        <View style={[styles.group, { backgroundColor: theme.surfaceCard, borderColor: theme.borderHairline }]}>
          <Text style={[styles.groupHead, { color: theme.textMuted }]}>PRODUCER PROFILE & DATA</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Producer Level (PLv)</Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>Marks locked Skill Cards in Dex</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Pressable
                onPress={() => updateSettings({ plv: Math.max(1, settings.plv - 5) })}
                style={[styles.plvBtn, { borderColor: theme.borderControl, backgroundColor: theme.surfaceElevated }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }}>−5</Text>
              </Pressable>
              <Pressable
                onPress={() => updateSettings({ plv: Math.max(1, settings.plv - 1) })}
                style={[styles.plvBtn, { borderColor: theme.borderControl, backgroundColor: theme.surfaceElevated }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }}>−1</Text>
              </Pressable>
              <Text style={{ fontSize: 14.5, fontWeight: '800', minWidth: 26, textAlign: 'center', color: theme.textPrimary }}>
                {settings.plv}
              </Text>
              <Pressable
                onPress={() => updateSettings({ plv: Math.min(80, settings.plv + 1) })}
                style={[styles.plvBtn, { borderColor: theme.borderControl, backgroundColor: theme.surfaceElevated }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }}>+1</Text>
              </Pressable>
              <Pressable
                onPress={() => updateSettings({ plv: Math.min(80, settings.plv + 5) })}
                style={[styles.plvBtn, { borderColor: theme.borderControl, backgroundColor: theme.surfaceElevated }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }}>+5</Text>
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
          <View style={[styles.row, { borderTopColor: theme.borderHairline }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>Saved Checklists & Pinned Deck</Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                {progDone
                  ? 'Cleared ✓'
                  : `${checkedCount} True End checks · ${pinnedDeck.length} pinned cards`}
              </Text>
            </View>
            <Pressable
              onPress={handleResetProgress}
              style={[
                styles.clearBtn,
                {
                  borderColor: confirmResetProg ? theme.neg : theme.borderControl,
                  backgroundColor: confirmResetProg ? theme.negTint : theme.surfaceElevated,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '700',
                  color: confirmResetProg ? theme.neg : theme.textPrimary,
                }}
              >
                {confirmResetProg ? 'Confirm?' : 'Reset'}
              </Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  stickyHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  title: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  container: { padding: 14, paddingBottom: 32, gap: 12 },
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
  resetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  groupHead: { fontSize: 11, fontWeight: '800', paddingHorizontal: 13, paddingTop: 11, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderTopWidth: 1 },
  rowCol: { padding: 13, gap: 7 },
  rowTitle: { fontSize: 13, fontWeight: '700' },
  oshiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  oshiBtn: { width: '18.4%', borderRadius: 11, borderWidth: 1.5, paddingVertical: 7, paddingHorizontal: 2, alignItems: 'center', gap: 4 },
  oshiFace: { width: 30, height: 30, borderRadius: 15, borderWidth: 2 },
  oshiStar: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  plvBtn: { width: 28, height: 28, borderRadius: 7, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  clearBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  appLogo: { width: 44, height: 44, borderRadius: 11, backgroundColor: '#1E1D1B' },
  recBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  updateBtn: {
    height: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  progTrack: { height: 6, borderRadius: 999, overflow: 'hidden' },
  progFill: { height: '100%', borderRadius: 999 },
  apkBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  ghIconBox: {
    width: 40,
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
