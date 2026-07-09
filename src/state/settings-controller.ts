// CHANGED: Add a lightweight settings state controller for Phase 4 prefs.
// WHY: UI and GlobeScene need one subscription path for settings.json without touching storage directly.

import {
  SettingsStore,
  createDefaultAppSettings,
  type AppSettings,
} from '../settings/settings-store.js';

export type SettingsLoadStatus = 'idle' | 'loading' | 'saving' | 'ready' | 'error';

export interface SettingsStateSnapshot {
  settings: AppSettings;
  status: SettingsLoadStatus;
  errorMessage?: string;
}

export type SettingsListener = (snapshot: SettingsStateSnapshot) => void;

export class SettingsStateController {
  private settings: AppSettings = createDefaultAppSettings();
  private status: SettingsLoadStatus = 'idle';
  private errorMessage?: string;
  private readonly listeners = new Set<SettingsListener>();

  constructor(private readonly store: SettingsStore) {}

  subscribe(listener: SettingsListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): SettingsStateSnapshot {
    return {
      settings: cloneSettings(this.settings),
      status: this.status,
      errorMessage: this.errorMessage,
    };
  }

  async load(): Promise<AppSettings> {
    this.setStatus('loading');

    try {
      this.settings = await this.store.load();
      this.setStatus('ready');
      return cloneSettings(this.settings);
    } catch (error) {
      this.setError(error);
      throw error;
    }
  }

  async update(partial: Partial<AppSettings>): Promise<AppSettings> {
    this.setStatus('saving');

    try {
      this.settings = await this.store.update(partial);
      this.setStatus('ready');
      return cloneSettings(this.settings);
    } catch (error) {
      this.setError(error);
      throw error;
    }
  }

  private setStatus(status: SettingsLoadStatus, errorMessage?: string): void {
    this.status = status;
    this.errorMessage = errorMessage;
    this.emit();
  }

  private setError(error: unknown): void {
    this.setStatus(
      'error',
      error instanceof Error ? error.message : String(error)
    );
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}

function cloneSettings(settings: AppSettings): AppSettings {
  return { ...settings };
}
