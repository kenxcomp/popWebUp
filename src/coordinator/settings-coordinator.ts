import {
  loadSettings,
  saveSettings,
  subscribeSettings,
  DEFAULT_SETTINGS,
  type PopWebUpSettings,
  type PrefetchMode
} from "../molecules/settings-store";
import { isHostBlocked } from "../atoms/domain-matcher";

export class SettingsCoordinator {
  private current: PopWebUpSettings = DEFAULT_SETTINGS;
  private unsubscribe: (() => void) | null = null;
  private listeners = new Set<(s: PopWebUpSettings) => void>();

  async init(): Promise<void> {
    this.current = await loadSettings();
    this.unsubscribe = subscribeSettings((next) => {
      this.current = next;
      for (const l of this.listeners) l(next);
    });
  }

  dispose(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.listeners.clear();
  }

  get(): PopWebUpSettings {
    return this.current;
  }

  async update(next: PopWebUpSettings): Promise<void> {
    await saveSettings(next);
  }

  isEnabled(): boolean {
    return this.current.enabled;
  }

  isHostBlocked(host: string): boolean {
    return isHostBlocked(host, this.current.blocklist);
  }

  getPrefetchMode(): PrefetchMode {
    return this.current.prefetchMode;
  }

  onChange(listener: (s: PopWebUpSettings) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
