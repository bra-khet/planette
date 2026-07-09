// CHANGED: Add Phase 4 settings persistence boundary with adapter-backed JSON storage.
// WHY: Window/globe prefs need a tested single-writer seam independent of profiles.json.

export interface AppSettings {
  /** When false, idle auto-rotate is off (manual drag still works). */
  autoRotate: boolean;
  /** Radians per frame while auto-rotate is enabled. */
  autoRotateSpeed: number;
  /** How often sun/status uniforms refresh (ms). */
  sunUpdateIntervalMs: number;
  /** Prefer always-on-top widget behavior when the shell supports it. */
  alwaysOnTop: boolean;
}

export interface SettingsStorageAdapter {
  readText(): Promise<string | null>;
  writeText(value: string): Promise<void>;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  autoRotate: true,
  autoRotateSpeed: 0.0018,
  sunUpdateIntervalMs: 1_000,
  alwaysOnTop: false,
};

const MIN_AUTO_ROTATE_SPEED = 0;
const MAX_AUTO_ROTATE_SPEED = 0.02;
const MIN_SUN_UPDATE_MS = 250;
const MAX_SUN_UPDATE_MS = 60_000;

export class SettingsStore {
  constructor(private readonly storage: SettingsStorageAdapter) {}

  async load(): Promise<AppSettings> {
    const text = await this.storage.readText();

    // BUG FIX: Missing settings.json first-run
    // Fix: Treat missing/blank settings as defaults and seed settings.json so later saves/updates work without a manual create.
    // Sync: Keep tauri-settings-storage isMissingFileError covering Windows "cannot find the file" messages.
    if (text === null || text.trim() === '') {
      return this.save(createDefaultAppSettings());
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error(`Could not parse settings.json: ${getErrorMessage(error)}`);
    }

    return normalizeAppSettings(parsed, 'settings.json');
  }

  async save(settings: AppSettings): Promise<AppSettings> {
    const normalized = normalizeAppSettings(settings, 'settings.json');
    await this.storage.writeText(`${JSON.stringify(normalized, null, 2)}\n`);
    return normalized;
  }

  async update(partial: Partial<AppSettings>): Promise<AppSettings> {
    const current = await this.load();
    return this.save({
      ...current,
      ...partial,
    });
  }
}

export function createDefaultAppSettings(): AppSettings {
  return { ...DEFAULT_APP_SETTINGS };
}

export function normalizeAppSettings(value: unknown, path: string): AppSettings {
  const record = asRecord(value, path);

  return {
    autoRotate: asBoolean(record.autoRotate, `${path}.autoRotate`, DEFAULT_APP_SETTINGS.autoRotate),
    autoRotateSpeed: asClampedNumber(
      record.autoRotateSpeed,
      `${path}.autoRotateSpeed`,
      DEFAULT_APP_SETTINGS.autoRotateSpeed,
      MIN_AUTO_ROTATE_SPEED,
      MAX_AUTO_ROTATE_SPEED
    ),
    sunUpdateIntervalMs: Math.round(
      asClampedNumber(
        record.sunUpdateIntervalMs,
        `${path}.sunUpdateIntervalMs`,
        DEFAULT_APP_SETTINGS.sunUpdateIntervalMs,
        MIN_SUN_UPDATE_MS,
        MAX_SUN_UPDATE_MS
      )
    ),
    alwaysOnTop: asBoolean(
      record.alwaysOnTop,
      `${path}.alwaysOnTop`,
      DEFAULT_APP_SETTINGS.alwaysOnTop
    ),
  };
}

/**
 * Effective idle rotation step applied each frame.
 * Disabled auto-rotate becomes zero so drag still works independently.
 */
export function effectiveAutoRotateSpeed(settings: Pick<AppSettings, 'autoRotate' | 'autoRotateSpeed'>): number {
  return settings.autoRotate ? settings.autoRotateSpeed : 0;
}

function asRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${path} must be an object`);
  }

  return value as Record<string, unknown>;
}

function asBoolean(value: unknown, path: string, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== 'boolean') {
    throw new Error(`${path} must be a boolean`);
  }

  return value;
}

function asClampedNumber(
  value: unknown,
  path: string,
  fallback: number,
  min: number,
  max: number
): number {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${path} must be a finite number`);
  }

  if (value < min || value > max) {
    throw new Error(`${path} must be between ${min} and ${max}`);
  }

  return value;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
