import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { clearOtaImageRegistry, setOtaImageRegistry } from '../data/assets';
import { applyCatalogOverride, CATALOG_MANIFEST, resetCatalogToBundled } from '../data/catalog';
import { applyReadingsOverride, resetReadingsToBundled } from './search';

export const GITHUB_OWNER = 'adominn';
export const GITHUB_REPO = 'hatsuboshi-codex';
export const APP_VERSION = '1.2.0';

const RAW_DATA_BASE = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/app/src/data/generated`;
const RAW_OTA_HD_BASE = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/data-ota/hd`;
const RELEASES_API_URL = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
const OTA_META_KEY = 'hatsuboshi_codex_ota_meta_v1';

const DEFAULT_DATA_FILES = [
  'idols.json',
  'p_idols.json',
  'support_cards.json',
  'skill_cards.json',
  'p_items.json',
  'p_drinks.json',
  'customizations.json',
  'events.json',
  'banners.json',
  'stages.json',
  'idol_road.json',
  'tiers.json',
  'missions.json',
  'readings.json',
];

export interface RemoteManifest {
  syncedAt: string;
  dataVersion?: string;
  source?: string;
  counts: Record<string, number>;
  otaImages?: string[];
  dataFiles?: string[];
}

export interface RemoteApkRelease {
  tagName: string;
  version: string;
  url: string;
  apkUrl?: string;
  apkName?: string;
  publishedAt?: string;
}

export interface OtaMeta {
  syncedAt: string;
  counts: Record<string, number>;
  downloadedImages: string[];
  remoteOtaImages: string[];
}

export interface UpdateCheckResult {
  hasDataUpdate: boolean;
  remoteManifest: RemoteManifest | null;
  availableApk: RemoteApkRelease | null;
  error?: string;
}

export interface DataUpdateProgress {
  stage: 'checking' | 'downloading' | 'images' | 'applying' | 'done' | 'up-to-date' | 'error';
  message: string;
  done: number;
  total: number;
}

function getOtaDataDir(): Directory {
  return new Directory(Paths.document, 'ota_data');
}

function getOtaHdDir(): Directory {
  return new Directory(Paths.document, 'ota_hd');
}

function ensureDir(dir: Directory) {
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
}

export function compareVersions(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return da > db ? 1 : -1;
  }
  return 0;
}

export function formatSyncDate(iso?: string): string {
  if (!iso) return 'Unknown';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toISOString().slice(0, 10);
}

/** Builds a concise summary of what changed between two manifest count objects. */
export function diffManifestCounts(
  prev: Record<string, number>,
  next: Record<string, number>,
): string {
  const labels: Array<[string, string]> = [
    ['pIdols', 'P-Idols'],
    ['supportCards', 'Supports'],
    ['skillCards', 'Skills'],
    ['pItems', 'P-Items'],
    ['events', 'Events'],
    ['banners', 'Banners'],
    ['stages', 'Stages'],
  ];
  const parts: string[] = [];
  for (const [k, lbl] of labels) {
    const diff = (next[k] ?? 0) - (prev[k] ?? 0);
    if (diff > 0) parts.push(`+${diff} ${lbl}`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'Tiers, missions & translations refreshed';
}

function buildBundleFromJsonMap(parsed: Record<string, unknown>, manifest: RemoteManifest) {
  return {
    idols: parsed['idols.json'] as any,
    pIdols: parsed['p_idols.json'] as any,
    supportCards: parsed['support_cards.json'] as any,
    skillCards: parsed['skill_cards.json'] as any,
    pItems: parsed['p_items.json'] as any,
    pDrinks: parsed['p_drinks.json'] as any,
    customizations: parsed['customizations.json'] as any,
    events: parsed['events.json'] as any,
    banners: parsed['banners.json'] as any,
    stages: parsed['stages.json'] as any,
    idolRoadStages: parsed['idol_road.json'] as any,
    tiers: parsed['tiers.json'] as any,
    missions: parsed['missions.json'] as any,
    manifest: {
      syncedAt: manifest.syncedAt,
      dataVersion: manifest.dataVersion || formatSyncDate(manifest.syncedAt),
      source: manifest.source || CATALOG_MANIFEST.source,
      counts: manifest.counts || CATALOG_MANIFEST.counts,
      otaImages: manifest.otaImages || [],
      dataFiles: manifest.dataFiles || DEFAULT_DATA_FILES,
    },
  };
}

/** Loads previously downloaded OTA JSON data & image registry on app launch (instant local read). */
export async function hydrateOtaDataOnStartup(): Promise<{ applied: boolean; syncedAt: string }> {
  try {
    const metaRaw = await AsyncStorage.getItem(OTA_META_KEY);
    if (!metaRaw) return { applied: false, syncedAt: CATALOG_MANIFEST.syncedAt };

    const meta = JSON.parse(metaRaw) as OtaMeta;
    const bundledMs = Date.parse(CATALOG_MANIFEST.syncedAt || '') || 0;
    const otaMs = Date.parse(meta.syncedAt || '') || 0;

    // If the user installed a newer APK whose built-in data is strictly newer than old OTA cache, use built-in!
    if (otaMs < bundledMs) {
      await clearOtaDataAndReset();
      return { applied: false, syncedAt: CATALOG_MANIFEST.syncedAt };
    }

    const dataDir = getOtaDataDir();
    if (!dataDir.exists) {
      return { applied: false, syncedAt: CATALOG_MANIFEST.syncedAt };
    }

    const manifestFile = new File(dataDir, 'manifest.json');
    if (!manifestFile.exists) {
      return { applied: false, syncedAt: CATALOG_MANIFEST.syncedAt };
    }
    const manifest = JSON.parse(await manifestFile.text()) as RemoteManifest;
    const files = manifest.dataFiles && manifest.dataFiles.length > 0 ? manifest.dataFiles : DEFAULT_DATA_FILES;

    const parsed: Record<string, unknown> = {};
    for (const fname of files) {
      const f = new File(dataDir, fname);
      if (!f.exists) continue;
      parsed[fname] = JSON.parse(await f.text());
    }

    // Sanity check core arrays before hot-swapping
    if (!Array.isArray(parsed['p_idols.json']) || (parsed['p_idols.json'] as unknown[]).length < 100) {
      return { applied: false, syncedAt: CATALOG_MANIFEST.syncedAt };
    }

    applyCatalogOverride(buildBundleFromJsonMap(parsed, manifest));
    if (parsed['readings.json'] && typeof parsed['readings.json'] === 'object') {
      applyReadingsOverride(parsed['readings.json'] as Record<string, string>);
    }

    const hdDir = getOtaHdDir();
    setOtaImageRegistry(hdDir.uri, meta.downloadedImages || [], meta.remoteOtaImages || manifest.otaImages || []);
    return { applied: true, syncedAt: manifest.syncedAt };
  } catch {
    return { applied: false, syncedAt: CATALOG_MANIFEST.syncedAt };
  }
}

/** Checks GitHub for newer game data (`manifest.json`) AND newer Android APK releases. */
export async function checkForUpdates(): Promise<UpdateCheckResult> {
  const bust = Date.now();
  let remoteManifest: RemoteManifest | null = null;
  let availableApk: RemoteApkRelease | null = null;
  let errorMsg: string | undefined;

  try {
    const res = await fetch(`${RAW_DATA_BASE}/manifest.json?t=${bust}`, {
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    remoteManifest = (await res.json()) as RemoteManifest;
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : 'Network error checking data updates';
  }

  try {
    const relRes = await fetch(RELEASES_API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (relRes.ok) {
      const rel = await relRes.json();
      const tag = String(rel.tag_name || '');
      const ver = tag.replace(/^v/i, '');
      if (ver && compareVersions(ver, APP_VERSION) > 0) {
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const armApk = assets.find((a: any) => /arm64.*\.apk$/i.test(String(a.name || ''))) ||
          assets.find((a: any) => /\.apk$/i.test(String(a.name || '')));
        availableApk = {
          tagName: tag,
          version: ver,
          url: String(rel.html_url || `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`),
          apkUrl: armApk ? String(armApk.browser_download_url) : undefined,
          apkName: armApk ? String(armApk.name) : undefined,
          publishedAt: rel.published_at ? String(rel.published_at) : undefined,
        };
      }
    }
  } catch {
    // Non-fatal: GitHub Releases API check can be rate-limited; data update still works via raw.githubusercontent.com
  }

  const curMs = Date.parse(CATALOG_MANIFEST.syncedAt || '') || 0;
  const remMs = remoteManifest ? Date.parse(remoteManifest.syncedAt || '') || 0 : 0;
  const hasDataUpdate = Boolean(remoteManifest && remMs > curMs);

  return {
    hasDataUpdate,
    remoteManifest,
    availableApk,
    error: errorMsg,
  };
}

/**
 * 1-Button OTA Update:
 * Downloads latest JSON datasets + any newly added WebP artwork from GitHub,
 * validates integrity, persists locally for offline use, and hot-reloads the app immediately!
 */
export async function downloadAndApplyDataUpdate(
  onProgress?: (p: DataUpdateProgress) => void,
  force = false,
): Promise<{
  ok: boolean;
  updated: boolean;
  summary: string;
  syncedAt: string;
  newImages: number;
  availableApk: RemoteApkRelease | null;
  error?: string;
}> {
  const prevCounts = { ...CATALOG_MANIFEST.counts };
  const prevSyncedAt = CATALOG_MANIFEST.syncedAt;

  onProgress?.({ stage: 'checking', message: 'Checking GitHub for updates...', done: 0, total: 1 });
  const check = await checkForUpdates();

  if (!check.remoteManifest) {
    const msg = check.error || 'Could not reach GitHub. Check your internet connection.';
    onProgress?.({ stage: 'error', message: msg, done: 0, total: 1 });
    return {
      ok: false,
      updated: false,
      summary: msg,
      syncedAt: prevSyncedAt,
      newImages: 0,
      availableApk: check.availableApk,
      error: msg,
    };
  }

  const remote = check.remoteManifest;
  if (!force && !check.hasDataUpdate) {
    const upMsg = `Already up to date (${formatSyncDate(prevSyncedAt)})`;
    onProgress?.({ stage: 'up-to-date', message: upMsg, done: 1, total: 1 });
    return {
      ok: true,
      updated: false,
      summary: upMsg,
      syncedAt: prevSyncedAt,
      newImages: 0,
      availableApk: check.availableApk,
    };
  }

  const files = remote.dataFiles && remote.dataFiles.length > 0 ? remote.dataFiles : DEFAULT_DATA_FILES;
  const bust = Date.now();
  const parsed: Record<string, unknown> = {};
  const rawStrings: Record<string, string> = {};

  try {
    for (let i = 0; i < files.length; i++) {
      const fname = files[i];
      onProgress?.({
        stage: 'downloading',
        message: `Downloading ${fname.replace('.json', '')} (${i + 1}/${files.length})...`,
        done: i,
        total: files.length,
      });
      const res = await fetch(`${RAW_DATA_BASE}/${fname}?t=${bust}`, {
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) throw new Error(`Failed to fetch ${fname} (HTTP ${res.status})`);
      const txt = await res.text();
      parsed[fname] = JSON.parse(txt);
      rawStrings[fname] = txt;
    }

    // Safety validation before touching disk or live catalog
    if (!Array.isArray(parsed['p_idols.json']) || (parsed['p_idols.json'] as unknown[]).length < 100) {
      throw new Error('Downloaded P-Idol dataset looked incomplete — update cancelled safely.');
    }
    if (!Array.isArray(parsed['support_cards.json']) || (parsed['support_cards.json'] as unknown[]).length < 100) {
      throw new Error('Downloaded Support dataset looked incomplete — update cancelled safely.');
    }

    // Persist JSON files locally in Paths.document/ota_data
    const dataDir = getOtaDataDir();
    ensureDir(dataDir);
    for (const [fname, content] of Object.entries(rawStrings)) {
      const f = new File(dataDir, fname);
      f.create({ intermediates: true, overwrite: true });
      f.write(content);
    }
    const manifestFile = new File(dataDir, 'manifest.json');
    manifestFile.create({ intermediates: true, overwrite: true });
    manifestFile.write(JSON.stringify(remote, null, 2));

    // Download any newly added OTA WebP artwork from `data-ota` branch
    const remoteOtaImages = Array.isArray(remote.otaImages) ? remote.otaImages : [];
    const hdDir = getOtaHdDir();
    ensureDir(hdDir);
    const downloadedSet = new Set<string>();
    let newlyDownloaded = 0;

    if (remoteOtaImages.length > 0) {
      // Load previously downloaded paths so we skip existing files
      try {
        const oldMetaRaw = await AsyncStorage.getItem(OTA_META_KEY);
        if (oldMetaRaw) {
          const oldMeta = JSON.parse(oldMetaRaw) as OtaMeta;
          for (const rel of oldMeta.downloadedImages || []) downloadedSet.add(rel);
        }
      } catch {
        // ignore
      }

      const toDownload = remoteOtaImages.filter((rel) => {
        const clean = rel.replace(/^\/+/, '');
        if (!downloadedSet.has(clean)) return true;
        const f = new File(hdDir, clean);
        return !f.exists;
      });

      for (let i = 0; i < toDownload.length; i++) {
        const rel = toDownload[i].replace(/^\/+/, '');
        onProgress?.({
          stage: 'images',
          message: `Saving new artwork (${i + 1}/${toDownload.length})...`,
          done: i,
          total: toDownload.length,
        });
        try {
          const parts = rel.split('/');
          const fileName = parts.pop()!;
          const subDir = parts.length > 0 ? new Directory(hdDir, ...parts) : hdDir;
          ensureDir(subDir);
          const dstFile = new File(subDir, fileName);
          await File.downloadFileAsync(`${RAW_OTA_HD_BASE}/${rel}`, dstFile, { idempotent: true });
          downloadedSet.add(rel);
          newlyDownloaded += 1;
        } catch {
          // Non-fatal: individual images still fall back to raw.githubusercontent.com/data-ota/hd/<rel>
        }
      }
    }

    onProgress?.({ stage: 'applying', message: 'Applying update...', done: 1, total: 1 });

    const meta: OtaMeta = {
      syncedAt: remote.syncedAt,
      counts: remote.counts,
      downloadedImages: [...downloadedSet],
      remoteOtaImages,
    };
    await AsyncStorage.setItem(OTA_META_KEY, JSON.stringify(meta));

    applyCatalogOverride(buildBundleFromJsonMap(parsed, remote));
    if (parsed['readings.json'] && typeof parsed['readings.json'] === 'object') {
      applyReadingsOverride(parsed['readings.json'] as Record<string, string>);
    }
    setOtaImageRegistry(hdDir.uri, meta.downloadedImages, remoteOtaImages);
    try {
      await Image.clearMemoryCache();
    } catch {
      // ignore
    }

    const diffText = diffManifestCounts(prevCounts, remote.counts);
    const summary = newlyDownloaded > 0 ? `${diffText} · ${newlyDownloaded} new images` : diffText;
    onProgress?.({ stage: 'done', message: `Updated! ${summary}`, done: 1, total: 1 });

    return {
      ok: true,
      updated: true,
      summary,
      syncedAt: remote.syncedAt,
      newImages: newlyDownloaded,
      availableApk: check.availableApk,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Update failed';
    onProgress?.({ stage: 'error', message: msg, done: 0, total: 1 });
    return {
      ok: false,
      updated: false,
      summary: msg,
      syncedAt: prevSyncedAt,
      newImages: 0,
      availableApk: check.availableApk,
      error: msg,
    };
  }
}

/** Removes downloaded OTA data/images and restores the built-in APK database immediately. */
export async function clearOtaDataAndReset() {
  try {
    const dataDir = getOtaDataDir();
    if (dataDir.exists) dataDir.delete();
  } catch {
    // ignore
  }
  try {
    const hdDir = getOtaHdDir();
    if (hdDir.exists) hdDir.delete();
  } catch {
    // ignore
  }
  await AsyncStorage.removeItem(OTA_META_KEY);
  clearOtaImageRegistry();
  resetCatalogToBundled();
  resetReadingsToBundled();
  try {
    await Image.clearMemoryCache();
  } catch {
    // ignore
  }
}
