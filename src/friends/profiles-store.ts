// CHANGED: Add the Phase 2 profile persistence boundary with adapter-backed JSON storage.
// WHY: UI, importer, and globe dots need one tested writer for profiles.json before Tauri fs wiring lands.

import type { ImportedProfile, ImportSource, MyProfile, ProfileLocation } from './types.js';

export interface ProfilesDocument {
  myProfile: MyProfile;
  imported: ImportedProfile[];
}

export interface ProfilesStorageAdapter {
  readText(): Promise<string | null>;
  writeText(value: string): Promise<void>;
}

export class ProfilesStore {
  constructor(private readonly storage: ProfilesStorageAdapter) {}

  async load(): Promise<ProfilesDocument> {
    const text = await this.storage.readText();

    if (text === null || text.trim() === '') {
      return createEmptyProfilesDocument();
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error(`Could not parse profiles.json: ${getErrorMessage(error)}`);
    }

    return normalizeProfilesDocument(parsed, 'profiles.json');
  }

  async save(document: ProfilesDocument): Promise<void> {
    const normalized = normalizeProfilesDocument(document, 'profiles.json');
    await this.storage.writeText(`${JSON.stringify(normalized, null, 2)}\n`);
  }

  async upsertImported(profile: ImportedProfile): Promise<ProfilesDocument> {
    const document = await this.load();
    const normalizedProfile = normalizeImportedProfile(profile, 'profiles.json.imported[]');
    const existingIndex = document.imported.findIndex((candidate) => {
      return candidate.id === normalizedProfile.id;
    });

    if (existingIndex === -1) {
      document.imported.push(normalizedProfile);
    } else {
      document.imported[existingIndex] = normalizedProfile;
    }

    await this.save(document);
    return document;
  }
}

export function createEmptyProfilesDocument(): ProfilesDocument {
  return {
    myProfile: {
      displayName: '',
      locations: [],
    },
    imported: [],
  };
}

function normalizeProfilesDocument(value: unknown, path: string): ProfilesDocument {
  const record = asRecord(value, path);
  const myProfile = normalizeMyProfile(record.myProfile, `${path}.myProfile`);

  if (!Array.isArray(record.imported)) {
    throw new Error(`${path}.imported must be an array`);
  }

  return {
    myProfile,
    imported: record.imported.map((profile, index) => {
      return normalizeImportedProfile(profile, `${path}.imported[${index}]`);
    }),
  };
}

function normalizeMyProfile(value: unknown, path: string): MyProfile {
  const record = asRecord(value, path);
  const profile: MyProfile = {
    displayName: asString(record.displayName, `${path}.displayName`),
    locations: normalizeLocations(record.locations, `${path}.locations`),
  };

  if (record.avatarIcon !== undefined) {
    profile.avatarIcon = asString(record.avatarIcon, `${path}.avatarIcon`);
  }

  if (record.exportedAt !== undefined) {
    profile.exportedAt = asFiniteNumber(record.exportedAt, `${path}.exportedAt`);
  }

  return profile;
}

function normalizeImportedProfile(value: unknown, path: string): ImportedProfile {
  const record = asRecord(value, path);
  const base = normalizeMyProfile(record, path);
  const profile: ImportedProfile = {
    id: asString(record.id, `${path}.id`),
    displayName: base.displayName,
    locations: base.locations,
    source: normalizeImportSource(record.source, `${path}.source`),
    importedAt: asFiniteNumber(record.importedAt, `${path}.importedAt`),
  };

  if (base.avatarIcon !== undefined) {
    profile.avatarIcon = base.avatarIcon;
  }

  if (base.exportedAt !== undefined) {
    profile.exportedAt = base.exportedAt;
  }

  if (record.lastSeen !== undefined) {
    profile.lastSeen = asFiniteNumber(record.lastSeen, `${path}.lastSeen`);
  }

  return profile;
}

function normalizeLocations(value: unknown, path: string): ProfileLocation[] {
  if (!Array.isArray(value)) {
    throw new Error(`${path} must be an array`);
  }

  return value.map((location, index) => normalizeLocation(location, `${path}[${index}]`));
}

function normalizeLocation(value: unknown, path: string): ProfileLocation {
  const record = asRecord(value, path);
  const location: ProfileLocation = {
    name: asString(record.name, `${path}.name`),
    lat: asCoordinate(record.lat, -90, 90, `${path}.lat`),
    lon: asCoordinate(record.lon, -180, 180, `${path}.lon`),
  };

  if (record.note !== undefined) {
    location.note = asString(record.note, `${path}.note`);
  }

  return location;
}

function normalizeImportSource(value: unknown, path: string): ImportSource {
  if (value === 'qr' || value === 'json' || value === 'manual' || value === 'paste') {
    return value;
  }

  throw new Error(`${path} must be a known import source`);
}

function asRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${path} must be an object`);
  }

  return value as Record<string, unknown>;
}

function asString(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    throw new Error(`${path} must be a string`);
  }

  return value;
}

function asFiniteNumber(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${path} must be a finite number`);
  }

  return value;
}

function asCoordinate(value: unknown, min: number, max: number, path: string): number {
  const coordinate = asFiniteNumber(value, path);

  if (coordinate < min || coordinate > max) {
    throw new Error(`${path} must be between ${min} and ${max}`);
  }

  return coordinate;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
