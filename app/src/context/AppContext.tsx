import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildTheme, ThemePalette } from '../theme/tokens';
import {
  DefaultArtMode,
  DefaultHajimeDiff,
  DefaultScenarioMode,
  LangMode,
  LightboxPayload,
  OshiId,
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
  lightbox: LightboxPayload | null;
  openLightbox: (payload: LightboxPayload) => void;
  closeLightbox: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [trueEndChecks, setTrueEndChecks] = useState<Record<string, boolean>>({
    '1:0': true,
    '1:1': true,
  });
  const [pinnedDeck, setPinnedDeck] = useState<string[]>(['pidol:66', 's_card-3-0000', 's_card-3-0001']);
  const [lightbox, setLightbox] = useState<LightboxPayload | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed.settings) setSettings((prev) => ({ ...prev, ...parsed.settings }));
        if (parsed.trueEndChecks) setTrueEndChecks(parsed.trueEndChecks);
        if (Array.isArray(parsed.pinnedDeck)) setPinnedDeck(parsed.pinnedDeck);
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ settings, trueEndChecks, pinnedDeck })).catch(() => {});
  }, [hydrated, settings, trueEndChecks, pinnedDeck]);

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
      },
      trueEndChecks,
      toggleTrueEnd: (key) => setTrueEndChecks((prev) => ({ ...prev, [key]: !prev[key] })),
      pinnedDeck,
      togglePinDeck: (id) =>
        setPinnedDeck((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
      lightbox,
      openLightbox: (payload) => setLightbox(payload),
      closeLightbox: () => setLightbox(null),
    }),
    [settings, theme, trueEndChecks, pinnedDeck, lightbox],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
