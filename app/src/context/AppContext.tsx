import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildTheme, ThemePalette } from '../theme/tokens';
import {
  DefaultArtMode,
  DefaultHajimeDiff,
  DefaultScenarioMode,
  LangMode,
  LightboxPayload,
  OshiId,
  SavedRunSetup,
  ThemeMode,
  TimezoneMode,
} from '../types/gakumas';

export interface AppSettings {
  themeMode: ThemeMode;
  oshi: OshiId;
  lang: LangMode;
  furigana: boolean;
  romajiSearch: boolean;
  timezone: TimezoneMode;
  plv: number;
  defaultArt: DefaultArtMode;
  defaultScenario: DefaultScenarioMode;
  defaultHajimeDiff: DefaultHajimeDiff;
  hdPackBaseUrl: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'light',
  oshi: 'hatsuboshi',
  lang: 'both',
  furigana: true,
  romajiSearch: true,
  timezone: 'local',
  plv: 40,
  defaultArt: 'base',
  defaultScenario: 'hajime',
  defaultHajimeDiff: 'master',
  hdPackBaseUrl: '',
};

const STORAGE_KEY = 'hatsuboshi_codex_state_v1';
const ICON_CACHE_REV_KEY = 'hatsuboshi_codex_asset_rev';
const CURRENT_ASSET_REV = '2026-12-17-r4';

/** Returns JST Gakumas day key (rolls over at 05:00 JST = UTC+9 minus 5h = UTC+4) */
export function getGakumasDayKey(now = new Date()): string {
  const shifted = new Date(now.getTime() + 4 * 3600 * 1000);
  return shifted.toISOString().slice(0, 10);
}

/** Returns JST Gakumas week key (Monday 05:00 JST rollover) */
export function getGakumasWeekKey(now = new Date()): string {
  const shifted = new Date(now.getTime() + 4 * 3600 * 1000);
  const day = shifted.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = (day + 6) % 7;
  const mon = new Date(shifted.getTime() - diffToMon * 86400 * 1000);
  return mon.toISOString().slice(0, 10);
}

export interface MissionCheckState {
  dayKey: string;
  weekKey: string;
  daily: Record<string, boolean>;
  weekly: Record<string, boolean>;
  event: Record<string, boolean>;
}

interface AppContextValue {
  settings: AppSettings;
  theme: ThemePalette;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
  resetProgress: () => void;
  trueEndChecks: Record<string, boolean>;
  toggleTrueEnd: (key: string) => void;
  pinnedDeck: string[];
  togglePinDeck: (id: string) => void;
  savedRunSetups: SavedRunSetup[];
  saveRunSetup: (setup: SavedRunSetup) => void;
  deleteRunSetup: (id: string) => void;
  missionChecks: MissionCheckState;
  toggleMission: (scope: 'daily' | 'weekly' | 'event', id: string) => void;
  resetMissions: (scope: 'daily' | 'weekly' | 'event') => void;
  lightbox: LightboxPayload | null;
  openLightbox: (payload: LightboxPayload) => void;
  closeLightbox: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function normalizeMissionState(raw?: Partial<MissionCheckState>): MissionCheckState {
  const curDay = getGakumasDayKey();
  const curWeek = getGakumasWeekKey();
  return {
    dayKey: curDay,
    weekKey: curWeek,
    daily: raw?.dayKey === curDay && raw.daily ? raw.daily : {},
    weekly: raw?.weekKey === curWeek && raw.weekly ? raw.weekly : {},
    event: raw?.event ? raw.event : {},
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [trueEndChecks, setTrueEndChecks] = useState<Record<string, boolean>>({});
  const [pinnedDeck, setPinnedDeck] = useState<string[]>([]);
  const [savedRunSetups, setSavedRunSetups] = useState<SavedRunSetup[]>([]);
  const [missionChecks, setMissionChecks] = useState<MissionCheckState>(() => normalizeMissionState());
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Clear Glide/expo-image disk cache once on APK asset upgrades so shifted Android R.drawable IDs never serve stale icons
    AsyncStorage.getItem(ICON_CACHE_REV_KEY)
      .then(async (rev) => {
        if (rev !== CURRENT_ASSET_REV) {
          try {
            await Image.clearDiskCache();
            await Image.clearMemoryCache();
          } catch {
            // ignore
          }
          await AsyncStorage.setItem(ICON_CACHE_REV_KEY, CURRENT_ASSET_REV);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed.settings) setSettings((prev) => ({ ...prev, ...parsed.settings }));
        if (parsed.trueEndChecks) setTrueEndChecks(parsed.trueEndChecks);
        if (Array.isArray(parsed.pinnedDeck)) setPinnedDeck(parsed.pinnedDeck);
        if (Array.isArray(parsed.savedRunSetups)) setSavedRunSetups(parsed.savedRunSetups);
        if (parsed.missionChecks) setMissionChecks(normalizeMissionState(parsed.missionChecks));
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ settings, trueEndChecks, pinnedDeck, savedRunSetups, missionChecks }),
    ).catch(() => {});
  }, [hydrated, settings, trueEndChecks, pinnedDeck, savedRunSetups, missionChecks]);

  const theme = useMemo(() => buildTheme(settings.themeMode, settings.oshi), [settings.themeMode, settings.oshi]);

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      theme,
      updateSettings: (patch) => setSettings((prev) => ({ ...prev, ...patch })),
      resetSettings: () => setSettings(DEFAULT_SETTINGS),
      resetProgress: () => {
        setTrueEndChecks({});
        setPinnedDeck([]);
        setMissionChecks(normalizeMissionState());
      },
      trueEndChecks,
      toggleTrueEnd: (key) => setTrueEndChecks((prev) => ({ ...prev, [key]: !prev[key] })),
      pinnedDeck,
      togglePinDeck: (id) =>
        setPinnedDeck((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
      savedRunSetups,
      saveRunSetup: (setup) =>
        setSavedRunSetups((prev) => {
          const exists = prev.some((x) => x.id === setup.id);
          if (exists) return prev.map((x) => (x.id === setup.id ? setup : x));
          return [setup, ...prev].slice(0, 50);
        }),
      deleteRunSetup: (id) => setSavedRunSetups((prev) => prev.filter((x) => x.id !== id)),
      missionChecks,
      toggleMission: (scope, id) =>
        setMissionChecks((prev) => {
          const fresh = normalizeMissionState(prev);
          return {
            ...fresh,
            [scope]: { ...fresh[scope], [id]: !fresh[scope][id] },
          };
        }),
      resetMissions: (scope) =>
        setMissionChecks((prev) => ({
          ...normalizeMissionState(prev),
          [scope]: {},
        })),
      lightbox,
      openLightbox: (payload) => setLightbox(payload),
      closeLightbox: () => setLightbox(null),
    }),
    [settings, theme, trueEndChecks, pinnedDeck, savedRunSetups, missionChecks, lightbox],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
