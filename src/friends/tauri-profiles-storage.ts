// CHANGED: Add the Tauri app-data adapter for the ProfilesStore JSON document.
// WHY: Phase 2 persistence needs durable profiles.json storage while keeping ProfilesStore as the only writer.

import {
  BaseDirectory,
  mkdir,
  readTextFile,
  writeTextFile,
} from '@tauri-apps/plugin-fs';
import { ProfilesStore, type ProfilesStorageAdapter } from './profiles-store.js';

export const PROFILES_FILE_NAME = 'profiles.json';

interface TauriProfilesFsApi {
  baseDirectory: unknown;
  mkdir(path: string, options: { baseDir: unknown; recursive: boolean }): Promise<void>;
  readTextFile(path: string, options: { baseDir: unknown }): Promise<string>;
  writeTextFile(path: string, contents: string, options: { baseDir: unknown }): Promise<void>;
}

const defaultFsApi: TauriProfilesFsApi = {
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

export function createTauriProfilesStorageAdapter(
  fsApi: TauriProfilesFsApi = defaultFsApi
): ProfilesStorageAdapter {
  return {
    async readText(): Promise<string | null> {
      try {
        return await fsApi.readTextFile(PROFILES_FILE_NAME, {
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
      await fsApi.writeTextFile(PROFILES_FILE_NAME, value, {
        baseDir: fsApi.baseDirectory,
      });
    },
  };
}

export function createTauriProfilesStore(
  fsApi: TauriProfilesFsApi = defaultFsApi
): ProfilesStore {
  return new ProfilesStore(createTauriProfilesStorageAdapter(fsApi));
}

function isMissingFileError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return message.includes('not found')
    || message.includes('notfound')
    || message.includes('no such file')
    || message.includes('os error 2');
}
