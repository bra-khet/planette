// CHANGED: Add the Phase 3 pure importer schema gate.
// WHY: QR, paste, file, and future channel adapters need one canonical parser before persistence or globe rendering.

import type {
  ImportedProfile,
  ImportSource,
  MyProfile,
  ProfileLocation,
} from '../friends/types.js';

export type ProfileImportErrorCode =
  | 'invalid-source'
  | 'invalid-json'
  | 'invalid-profile'
  | 'unsupported-input';

export interface ImportProfileOptions {
  now?: () => number;
}

export type ImportProfileInput = string | Blob;

export class ProfileImportError extends Error {
  constructor(
    readonly code: ProfileImportErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'ProfileImportError';
  }
}

export async function importProfile(
  input: ImportProfileInput,
  source: ImportSource,
  options: ImportProfileOptions = {}
): Promise<ImportedProfile> {
  const importSource = normalizeImportSource(source);
  const rawText = await readImportText(input);
  const parsedProfile = parseRawProfileJson(rawText);
  const profile = normalizeMyProfile(parsedProfile, 'profile');
  const importedAt = options.now?.() ?? Date.now();

  if (!Number.isFinite(importedAt)) {
    throw new ProfileImportError('invalid-profile', 'importedAt clock must return a finite number');
  }

  return {
    ...profile,
    id: createImportedProfileId(profile),
    source: importSource,
    importedAt,
  };
}

function normalizeImportSource(source: ImportSource): ImportSource {
  if (source === 'qr' || source === 'json' || source === 'manual' || source === 'paste') {
    return source;
  }

  throw new ProfileImportError('invalid-source', 'Import source must be qr, json, manual, or paste');
}

async function readImportText(input: ImportProfileInput): Promise<string> {
  if (typeof input === 'string') {
    return input;
  }

  if (isBlobLike(input)) {
    return input.text();
  }

  throw new ProfileImportError('unsupported-input', 'Import input must be raw JSON text or a text Blob');
}

function parseRawProfileJson(rawText: string): unknown {
  try {
    return JSON.parse(rawText);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ProfileImportError('invalid-json', `Could not parse raw profile JSON: ${detail}`);
  }
}

function normalizeMyProfile(value: unknown, path: string): MyProfile {
  const record = asRecord(value, path);
  const profile: MyProfile = {
    displayName: asNonEmptyString(record.displayName, `${path}.displayName`),
    locations: normalizeLocations(record.locations, `${path}.locations`),
  };

  const avatarIcon = asOptionalString(record.avatarIcon, `${path}.avatarIcon`);
  if (avatarIcon !== undefined) {
    profile.avatarIcon = avatarIcon;
  }

  if (record.exportedAt !== undefined) {
    profile.exportedAt = asFiniteNumber(record.exportedAt, `${path}.exportedAt`);
  }

  return profile;
}

function normalizeLocations(value: unknown, path: string): ProfileLocation[] {
  if (!Array.isArray(value)) {
    throw new ProfileImportError('invalid-profile', `${path} must be an array`);
  }

  if (value.length === 0) {
    throw new ProfileImportError(
      'invalid-profile',
      `${path} must include at least one location`
    );
  }

  return value.map((location, index) => normalizeLocation(location, `${path}[${index}]`));
}

function normalizeLocation(value: unknown, path: string): ProfileLocation {
  const record = asRecord(value, path);
  const location: ProfileLocation = {
    name: asNonEmptyString(record.name, `${path}.name`),
    lat: asCoordinate(record.lat, -90, 90, `${path}.lat`),
    lon: asCoordinate(record.lon, -180, 180, `${path}.lon`),
  };

  const note = asOptionalString(record.note, `${path}.note`);
  if (note !== undefined) {
    location.note = note;
  }

  return location;
}

function createImportedProfileId(profile: MyProfile): string {
  const identityPayload = {
    displayName: profile.displayName,
    locations: profile.locations.map((location) => {
      const normalizedLocation: ProfileLocation = {
        name: location.name,
        lat: location.lat,
        lon: location.lon,
      };

      if (location.note !== undefined) {
        normalizedLocation.note = location.note;
      }

      return normalizedLocation;
    }),
    ...(profile.avatarIcon !== undefined ? { avatarIcon: profile.avatarIcon } : {}),
  };

  return `profile-${hashString(JSON.stringify(identityPayload))}`;
}

function hashString(value: string): string {
  let hash = 0xcbf29ce484222325n;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = BigInt.asUintN(64, hash * 0x100000001b3n);
  }

  return hash.toString(16).padStart(16, '0');
}

function asRecord(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ProfileImportError('invalid-profile', `${path} must be an object`);
  }

  return value as Record<string, unknown>;
}

function asNonEmptyString(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    throw new ProfileImportError('invalid-profile', `${path} must be a string`);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw new ProfileImportError('invalid-profile', `${path} is required`);
  }

  return trimmed;
}

function asOptionalString(value: unknown, path: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new ProfileImportError('invalid-profile', `${path} must be a string`);
  }

  return value.trim() || undefined;
}

function asFiniteNumber(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ProfileImportError('invalid-profile', `${path} must be a finite number`);
  }

  return value;
}

function asCoordinate(value: unknown, min: number, max: number, path: string): number {
  const coordinate = asFiniteNumber(value, path);

  if (coordinate < min || coordinate > max) {
    throw new ProfileImportError('invalid-profile', `${path} must be between ${min} and ${max}`);
  }

  return coordinate;
}

function isBlobLike(value: unknown): value is Blob {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { text?: unknown }).text === 'function'
  );
}
