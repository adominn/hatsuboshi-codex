import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildTheme, ThemePalette } from '../theme/tokens';
import { CATALOG_MANIFEST, P_IDOLS, pIdolById, SUPPORT_CARDS, supportById } from '../data/catalog';
import {
  checkForUpdates,
  clearOtaDataAndReset,
  DataUpdateProgress,
  downloadAndApplyDataUpdate,
  hydrateOtaDataOnStartup,
  RemoteApkRelease,
  RemoteManifest,
} from '../lib/dataUpdater';
import {
  DefaultArtMode,
  DefaultHajimeDiff,
  DefaultScenarioMode,
  LangMode,
  LightboxPayload,
  OshiId,
  OwnedPIdolEntry,
  OwnedSupportEntry,
  RarityType,
  SavedRunSetup,
  ThemeMode,
  TimezoneMode,
  UserCollectionState,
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
const CURRENT_ASSET_REV = '2026-12-30-r6';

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
  collection: UserCollectionState;
  toggleOwnedPIdol: (id: number, defaults?: Partial<OwnedPIdolEntry>) => void;
  setOwnedPIdol: (id: number, entry: OwnedPIdolEntry | null) => void;
  toggleOwnedSupport: (id: string, defaults?: Partial<OwnedSupportEntry>) => void;
  setOwnedSupport: (id: string, entry: OwnedSupportEntry | null) => void;
  bulkAddCollectionByRarity: (kind: 'pidols' | 'supports', rarities: RarityType[]) => void;
  exportCollectionJson: () => string;
  importCollectionJson: (rawJson: string) => { ok: boolean; pIdols: number; supports: number; error?: string };
  clearCollection: () => void;
  dataRevision: number;
  dataSyncedAt: string;
  dataIsOta: boolean;
  updateBusy: boolean;
  updateProgress: DataUpdateProgress | null;
  availableDataUpdate: RemoteManifest | null;
  availableApkRelease: RemoteApkRelease | null;
  checkForUpdatesNow: () => Promise<void>;
  runOneButtonDataUpdate: (force?: boolean) => Promise<void>;
  resetToBuiltInData: () => Promise<void>;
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

const EMPTY_COLLECTION: UserCollectionState = { pIdols: {}, supports: {} };

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? Math.round(val) : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeCollectionState(raw?: unknown): UserCollectionState {
  if (!raw || typeof raw !== 'object') return EMPTY_COLLECTION;
  const obj = raw as Record<string, unknown>;
  const pIdols: Record<string, OwnedPIdolEntry> = {};
  const supports: Record<string, OwnedSupportEntry> = {};

  if (obj.pIdols && typeof obj.pIdols === 'object') {
    for (const [k, v] of Object.entries(obj.pIdols as Record<string, unknown>)) {
      const pid = Number(k);
      if (!pIdolById.has(pid)) continue;
      const entry = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
      pIdols[String(pid)] = {
        stLv: clampInt(entry.stLv, 0, 6, 3),
        bloomLb: clampInt(entry.bloomLb, 0, 4, 0),
      };
    }
  } else if (Array.isArray(obj.pIdolIds)) {
    for (const id of obj.pIdolIds) {
      const pid = Number(id);
      if (pIdolById.has(pid)) pIdols[String(pid)] = { stLv: 3, bloomLb: 0 };
    }
  }

  if (obj.supports && typeof obj.supports === 'object') {
    for (const [k, v] of Object.entries(obj.supports as Record<string, unknown>)) {
      const card = supportById.get(k);
      if (!card) continue;
      const entry = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
      const lb = clampInt(entry.lb, 0, 4, 0);
      const maxLv = card.lbLevels?.[lb] ?? 60;
      const level = entry.level !== undefined ? clampInt(entry.level, 1, 60, maxLv) : undefined;
      supports[k] = level !== undefined ? { lb, level } : { lb };
    }
  } else if (Array.isArray(obj.supportIds)) {
    for (const id of obj.supportIds) {
      const sid = String(id);
      if (supportById.has(sid)) supports[sid] = { lb: 0 };
    }
  }

  return { pIdols, supports };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [trueEndChecks, setTrueEndChecks] = useState<Record<string, boolean>>({});
  const [pinnedDeck, setPinnedDeck] = useState<string[]>([]);
  const [savedRunSetups, setSavedRunSetups] = useState<SavedRunSetup[]>([]);
  const [missionChecks, setMissionChecks] = useState<MissionCheckState>(() => normalizeMissionState());
  const [collection, setCollection] = useState<UserCollectionState>(EMPTY_COLLECTION);
  const [dataRevision, setDataRevision] = useState(0);
  const [dataSyncedAt, setDataSyncedAt] = useState<string>(CATALOG_MANIFEST.syncedAt);
  const [dataIsOta, setDataIsOta] = useState(false);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<DataUpdateProgress | null>(null);
  const [availableDataUpdate, setAvailableDataUpdate] = useState<RemoteManifest | null>(null);
  const [availableApkRelease, setAvailableApkRelease] = useState<RemoteApkRelease | null>(null);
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
        if (parsed.collection) setCollection(normalizeCollectionState(parsed.collection));
      })
      .catch(() => {})
      .finally(() => setHydrated(true));

    // Hydrate any previously downloaded OTA data from local storage, then silently check GitHub for updates
    hydrateOtaDataOnStartup()
      .then((res) => {
        if (res.applied) {
          setDataIsOta(true);
          setDataSyncedAt(res.syncedAt);
          setDataRevision((r) => r + 1);
        }
        return checkForUpdates();
      })
      .then((chk) => {
        if (chk.hasDataUpdate && chk.remoteManifest) setAvailableDataUpdate(chk.remoteManifest);
        if (chk.availableApk) setAvailableApkRelease(chk.availableApk);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ settings, trueEndChecks, pinnedDeck, savedRunSetups, missionChecks, collection }),
    ).catch(() => {});
  }, [hydrated, settings, trueEndChecks, pinnedDeck, savedRunSetups, missionChecks, collection]);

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
      collection,
      toggleOwnedPIdol: (id, defaults) =>
        setCollection((prev) => {
          const key = String(id);
          if (prev.pIdols[key]) {
            const next = { ...prev.pIdols };
            delete next[key];
            return { ...prev, pIdols: next };
          }
          const card = pIdolById.get(id);
          const defBloom = defaults?.bloomLb ?? (card && card.rarity !== 'SSR' ? 4 : 0);
          const defSt = defaults?.stLv ?? 3;
          return {
            ...prev,
            pIdols: { ...prev.pIdols, [key]: { stLv: clampInt(defSt, 0, 6, 3), bloomLb: clampInt(defBloom, 0, 4, 0) } },
          };
        }),
      setOwnedPIdol: (id, entry) =>
        setCollection((prev) => {
          const key = String(id);
          if (!entry) {
            if (!prev.pIdols[key]) return prev;
            const next = { ...prev.pIdols };
            delete next[key];
            return { ...prev, pIdols: next };
          }
          return {
            ...prev,
            pIdols: {
              ...prev.pIdols,
              [key]: { stLv: clampInt(entry.stLv, 0, 6, 3), bloomLb: clampInt(entry.bloomLb, 0, 4, 0) },
            },
          };
        }),
      toggleOwnedSupport: (id, defaults) =>
        setCollection((prev) => {
          if (prev.supports[id]) {
            const next = { ...prev.supports };
            delete next[id];
            return { ...prev, supports: next };
          }
          const card = supportById.get(id);
          const defLb = defaults?.lb ?? (card && card.rarity !== 'SSR' ? 4 : 0);
          return {
            ...prev,
            supports: {
              ...prev.supports,
              [id]: {
                lb: clampInt(defLb, 0, 4, 0),
                ...(defaults?.level !== undefined ? { level: clampInt(defaults.level, 1, 60, 60) } : {}),
              },
            },
          };
        }),
      setOwnedSupport: (id, entry) =>
        setCollection((prev) => {
          if (!entry) {
            if (!prev.supports[id]) return prev;
            const next = { ...prev.supports };
            delete next[id];
            return { ...prev, supports: next };
          }
          return {
            ...prev,
            supports: {
              ...prev.supports,
              [id]: {
                lb: clampInt(entry.lb, 0, 4, 0),
                ...(entry.level !== undefined ? { level: clampInt(entry.level, 1, 60, 60) } : {}),
              },
            },
          };
        }),
      bulkAddCollectionByRarity: (kind, rarities) =>
        setCollection((prev) => {
          const rSet = new Set(rarities);
          if (kind === 'pidols') {
            const next = { ...prev.pIdols };
            for (const p of P_IDOLS) {
              if (!p.isPreview && rSet.has(p.rarity) && !next[String(p.id)]) {
                next[String(p.id)] = { stLv: 3, bloomLb: p.rarity === 'SSR' ? 0 : 4 };
              }
            }
            return { ...prev, pIdols: next };
          }
          const next = { ...prev.supports };
          for (const s of SUPPORT_CARDS) {
            if (rSet.has(s.rarity) && !next[s.id]) {
              next[s.id] = { lb: s.rarity === 'SSR' ? 0 : 4 };
            }
          }
          return { ...prev, supports: next };
        }),
      exportCollectionJson: () =>
        JSON.stringify(
          {
            app: 'hatsuboshi-codex',
            version: 1,
            exportedAt: new Date().toISOString(),
            pIdols: collection.pIdols,
            supports: collection.supports,
          },
          null,
          2,
        ),
      importCollectionJson: (rawJson) => {
        try {
          const parsed = JSON.parse(rawJson.trim());
          const normalized = normalizeCollectionState(parsed);
          const pCount = Object.keys(normalized.pIdols).length;
          const sCount = Object.keys(normalized.supports).length;
          if (pCount === 0 && sCount === 0) {
            return { ok: false, pIdols: 0, supports: 0, error: 'No matching P-Idol or Support Card IDs found in JSON.' };
          }
          setCollection((prev) => ({
            pIdols: { ...prev.pIdols, ...normalized.pIdols },
            supports: { ...prev.supports, ...normalized.supports },
          }));
          return { ok: true, pIdols: pCount, supports: sCount };
        } catch {
          return { ok: false, pIdols: 0, supports: 0, error: 'Invalid JSON format. Paste a Hatsuboshi Codex export JSON.' };
        }
      },
      clearCollection: () => setCollection(EMPTY_COLLECTION),
      dataRevision,
      dataSyncedAt,
      dataIsOta,
      updateBusy,
      updateProgress,
      availableDataUpdate,
      availableApkRelease,
      checkForUpdatesNow: async () => {
        if (updateBusy) return;
        setUpdateBusy(true);
        setUpdateProgress({ stage: 'checking', message: 'Checking GitHub...', done: 0, total: 1 });
        try {
          const chk = await checkForUpdates();
          setAvailableDataUpdate(chk.hasDataUpdate ? chk.remoteManifest : null);
          setAvailableApkRelease(chk.availableApk);
          if (chk.error && !chk.remoteManifest) {
            setUpdateProgress({ stage: 'error', message: chk.error, done: 0, total: 1 });
          } else if (chk.hasDataUpdate) {
            setUpdateProgress({ stage: 'done', message: 'New game data available!', done: 1, total: 1 });
          } else {
            setUpdateProgress({ stage: 'up-to-date', message: 'Already up to date ✓', done: 1, total: 1 });
          }
        } finally {
          setUpdateBusy(false);
        }
      },
      runOneButtonDataUpdate: async (force = false) => {
        if (updateBusy) return;
        setUpdateBusy(true);
        try {
          const res = await downloadAndApplyDataUpdate((p) => setUpdateProgress(p), force);
          if (res.availableApk) setAvailableApkRelease(res.availableApk);
          if (res.ok && res.updated) {
            setDataIsOta(true);
            setDataSyncedAt(res.syncedAt);
            setAvailableDataUpdate(null);
            setDataRevision((r) => r + 1);
          }
        } finally {
          setUpdateBusy(false);
        }
      },
      resetToBuiltInData: async () => {
        if (updateBusy) return;
        setUpdateBusy(true);
        try {
          await clearOtaDataAndReset();
          setDataIsOta(false);
          setDataSyncedAt(CATALOG_MANIFEST.syncedAt);
          setUpdateProgress(null);
          setAvailableDataUpdate(null);
          setDataRevision((r) => r + 1);
        } finally {
          setUpdateBusy(false);
        }
      },
      lightbox,
      openLightbox: (payload) => setLightbox(payload),
      closeLightbox: () => setLightbox(null),
    }),
    [
      settings,
      theme,
      trueEndChecks,
      pinnedDeck,
      savedRunSetups,
      missionChecks,
      collection,
      dataRevision,
      dataSyncedAt,
      dataIsOta,
      updateBusy,
      updateProgress,
      availableDataUpdate,
      availableApkRelease,
      lightbox,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
