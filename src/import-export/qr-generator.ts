// CHANGED: Add the Phase 3 QR export payload contract.
// WHY: QR image styling needs a compact, validated MyProfile JSON payload before channel adapters exist.

import type { MyProfile, ProfileLocation } from '../friends/types.js';

export type ProfileExportErrorCode = 'invalid-profile';

export interface CreateProfileExportPayloadOptions {
  now?: () => number;
}

export class ProfileExportError extends Error {
  constructor(
    readonly code: ProfileExportErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'ProfileExportError';
  }
}

export function createProfileExportPayload(
  profile: MyProfile,
  options: CreateProfileExportPayloadOptions = {}
): string {
  const exportedAt = options.now?.() ?? Date.now();

  if (!Number.isFinite(exportedAt)) {
    throw new ProfileExportError('invalid-profile', 'exportedAt clock must return a finite number');
  }

  return JSON.stringify({
    ...normalizeExportProfile(profile, 'profile'),
    exportedAt,
  });
}

function normalizeExportProfile(profile: MyProfile, path: string): MyProfile {
  const normalized: MyProfile = {
    displayName: asNonEmptyString(profile.displayName, `${path}.displayName`),
    locations: normalizeLocations(profile.locations, `${path}.locations`),
  };

  const avatarIcon = asOptionalString(profile.avatarIcon, `${path}.avatarIcon`);
  if (avatarIcon !== undefined) {
    normalized.avatarIcon = avatarIcon;
  }

  return normalized;
}

function normalizeLocations(value: ProfileLocation[], path: string): ProfileLocation[] {
  if (!Array.isArray(value)) {
    throw new ProfileExportError('invalid-profile', `${path} must be an array`);
  }

  if (value.length === 0) {
    throw new ProfileExportError(
      'invalid-profile',
      `${path} must include at least one location`
    );
  }

  return value.map((location, index) => normalizeLocation(location, `${path}[${index}]`));
}

function normalizeLocation(value: ProfileLocation, path: string): ProfileLocation {
  const location: ProfileLocation = {
    name: asNonEmptyString(value.name, `${path}.name`),
    lat: asCoordinate(value.lat, -90, 90, `${path}.lat`),
    lon: asCoordinate(value.lon, -180, 180, `${path}.lon`),
  };

  const note = asOptionalString(value.note, `${path}.note`);
  if (note !== undefined) {
    location.note = note;
  }

  return location;
}

function asNonEmptyString(value: string, path: string): string {
  if (typeof value !== 'string') {
    throw new ProfileExportError('invalid-profile', `${path} must be a string`);
  }

  const trimmed = value.trim();
  if (!trimmed) {
    throw new ProfileExportError('invalid-profile', `${path} is required`);
  }

  return trimmed;
}

function asOptionalString(value: string | undefined, path: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new ProfileExportError('invalid-profile', `${path} must be a string`);
  }

  return value.trim() || undefined;
}

function asCoordinate(value: number, min: number, max: number, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new ProfileExportError('invalid-profile', `${path} must be between ${min} and ${max}`);
  }

  return value;
}
