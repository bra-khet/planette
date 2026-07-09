// CHANGED: Add a small action wrapper for raw text profile imports.
// WHY: UI/channel adapters need to reuse importProfile() and the state-store bridge without direct persistence writes.

import type { ImportedProfile, ImportSource } from '../friends/types.js';
import type { ProfilesStateController } from '../state/store.js';
import { importProfile, type ImportProfileOptions } from './importer.js';

export interface ImportProfileTextOptions extends ImportProfileOptions {
  source?: Extract<ImportSource, 'json' | 'paste' | 'qr'>;
}

export async function importProfileText(
  controller: ProfilesStateController,
  input: string,
  options: ImportProfileTextOptions = {}
): Promise<ImportedProfile> {
  const imported = await importProfile(input, options.source ?? 'paste', {
    now: options.now,
  });

  return controller.addImportedProfile(imported);
}
