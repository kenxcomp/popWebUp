export type PrefetchMode = "hover" | "shift-hover" | "off";

export interface PopWebUpSettings {
  enabled: boolean;
  blocklist: string[];
  prefetchMode: PrefetchMode;
}

export const DEFAULT_SETTINGS: PopWebUpSettings = {
  enabled: true,
  blocklist: [],
  prefetchMode: "hover"
};

function normalizePrefetchMode(value: unknown): PrefetchMode {
  return value === "off" || value === "shift-hover" ? value : "hover";
}

const KEY = "popwebup_settings";

export async function loadSettings(): Promise<PopWebUpSettings> {
  const stored = await chrome.storage.sync.get(KEY);
  const value = stored[KEY] as Partial<PopWebUpSettings> | undefined;
  return {
    enabled: value?.enabled ?? DEFAULT_SETTINGS.enabled,
    blocklist: Array.isArray(value?.blocklist)
      ? (value!.blocklist as string[])
      : DEFAULT_SETTINGS.blocklist,
    prefetchMode: normalizePrefetchMode(value?.prefetchMode)
  };
}

export async function saveSettings(next: PopWebUpSettings): Promise<void> {
  await chrome.storage.sync.set({ [KEY]: next });
}

export type SettingsChangeListener = (next: PopWebUpSettings) => void;

export function subscribeSettings(listener: SettingsChangeListener): () => void {
  const handler = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: chrome.storage.AreaName
  ) => {
    if (areaName !== "sync") return;
    if (!(KEY in changes)) return;
    const newValue = changes[KEY]?.newValue as Partial<PopWebUpSettings> | undefined;
    listener({
      enabled: newValue?.enabled ?? DEFAULT_SETTINGS.enabled,
      blocklist: Array.isArray(newValue?.blocklist)
        ? (newValue!.blocklist as string[])
        : DEFAULT_SETTINGS.blocklist,
      prefetchMode: normalizePrefetchMode(newValue?.prefetchMode)
    });
  };
  chrome.storage.onChanged.addListener(handler);
  return () => chrome.storage.onChanged.removeListener(handler);
}

export async function ensureDefaultsInstalled(): Promise<void> {
  const stored = await chrome.storage.sync.get(KEY);
  if (!stored[KEY]) {
    await saveSettings(DEFAULT_SETTINGS);
  }
}
