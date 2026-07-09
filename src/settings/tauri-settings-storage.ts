// CHANGED: Add the Tauri app-data adapter for the SettingsStore JSON document.
// WHY: Phase 4 prefs need durable settings.json while keeping SettingsStore as the only writer.

import {
  BaseDirectory,
  mkdir,
  readTextFile,
  writeTextFile,
} from '@tauri-apps/plugin-fs';
import { SettingsStore, type SettingsStorageAdapter } from './settings-store.js';

export const SETTINGS_FILE_NAME = 'settings.json';

interface TauriSettingsFsApi {
  baseDirectory: unknown;
  mkdir(path: string, options: { baseDir: unknown; recursive: boolean }): Promise<void>;
  readTextFile(path: string, options: { baseDir: unknown }): Promise<string>;
  writeTextFile(path: string, contents: string, options: { baseDir: unknown }): Promise<void>;
}

const defaultFsApi: TauriSettingsFsApi = {
  baseDirectory: BaseDirectory.AppData,
  mkdir: (path, options) => mkdir(path, options as Parameters<typeof mkdir>[1]),
  readTextFile: (path, options) => readTextFile(
    path,
    options as Parameters<typeof readTextFile>[1]
  ),
  writeTextFile: (path, contents, options) => writeTextFile(
    path,
    contents,
    options as Parameters<typeof writeTextFile>[2]
  ),
};

export function createTauriSettingsStorageAdapter(
  fsApi: TauriSettingsFsApi = defaultFsApi
): SettingsStorageAdapter {
  return {
    async readText(): Promise<string | null> {
      try {
        return await fsApi.readTextFile(SETTINGS_FILE_NAME, {
          baseDir: fsApi.baseDirectory,
        });
      } catch (error) {
        if (isMissingFileError(error)) {
          return null;
        }

        throw error;
      }
    },

    async writeText(value: string): Promise<void> {
      await fsApi.mkdir('', {
        baseDir: fsApi.baseDirectory,
        recursive: true,
      });
      await fsApi.writeTextFile(SETTINGS_FILE_NAME, value, {
        baseDir: fsApi.baseDirectory,
      });
    },
  };
}

export function createTauriSettingsStore(
  fsApi: TauriSettingsFsApi = defaultFsApi
): SettingsStore {
  return new SettingsStore(createTauriSettingsStorageAdapter(fsApi));
}

export function isMissingFileError(error: unknown): boolean {
  // Tauri plugin-fs may throw Error, plain objects, or strings depending on platform.
  const message = extractErrorMessage(error).toLowerCase();
  return message.includes('not found')
    || message.includes('notfound')
    || message.includes('no such file')
    || message.includes('cannot find the file')
    || message.includes('cannot find the path')
    || message.includes('os error 2')
    || message.includes('erroros:2')
    || message.includes('"kind":"notfound"');
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}
