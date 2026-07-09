// CHANGED: Add the Phase 2 profile state bridge for UI actions.
// WHY: Profile editor and manual friend forms need one store-backed path to mutate profiles.json.

import {
  createEmptyProfilesDocument,
  ProfilesStore,
  type ProfilesDocument,
} from '../friends/profiles-store.js';
import type { ImportedProfile, MyProfile, ProfileLocation } from '../friends/types.js';

export type ProfilesStateStatus = 'idle' | 'loading' | 'saving' | 'ready' | 'error';

export interface ProfilesStateSnapshot {
  document: ProfilesDocument;
  status: ProfilesStateStatus;
  errorMessage?: string;
}

export interface ProfileLocationInput {
  name: string;
  lat: number;
  lon: number;
  note?: string;
}

export interface ManualFriendInput {
  displayName: string;
  lat: number;
  lon: number;
  locationName?: string;
  note?: string;
}

export interface AddMyLocationOptions {
  pendingDisplayName?: string;
}

export type ProfilesStateListener = (snapshot: ProfilesStateSnapshot) => void;

export class ProfilesStateController {
  private document: ProfilesDocument = createEmptyProfilesDocument();
  private status: ProfilesStateStatus = 'idle';
  private errorMessage: string | undefined;
  private readonly listeners = new Set<ProfilesStateListener>();

  constructor(
    private readonly store: ProfilesStore,
    private readonly now: () => number = () => Date.now()
  ) {}

  subscribe(listener: ProfilesStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());

    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): ProfilesStateSnapshot {
    return {
      document: cloneProfilesDocument(this.document),
      status: this.status,
      errorMessage: this.errorMessage,
    };
  }

  async load(): Promise<ProfilesDocument> {
    this.setStatus('loading');

    try {
      this.document = await this.store.load();
      this.setStatus('ready');
      return this.getSnapshot().document;
    } catch (error) {
      this.setError(error);
      throw error;
    }
  }

  async saveMyProfile(myProfile: MyProfile): Promise<ProfilesDocument> {
    return this.persistDocument({
      ...this.document,
      myProfile: normalizeMyProfileInput(myProfile),
    });
  }

  async addMyLocation(
    location: ProfileLocationInput,
    options: AddMyLocationOptions = {}
  ): Promise<ProfilesDocument> {
    const pendingDisplayName = options.pendingDisplayName?.trim();
    const nextProfile: MyProfile = {
      ...this.document.myProfile,
      // BUG FIX: Unsaved display name wiped when adding a place
      // Fix: Merge a non-empty pending display name from the profile editor before persisting.
      ...(pendingDisplayName ? { displayName: pendingDisplayName } : {}),
      locations: [
        ...this.document.myProfile.locations,
        normalizeLocationInput(location),
      ],
    };

    return this.saveMyProfile(nextProfile);
  }

  async addManualFriend(input: ManualFriendInput): Promise<ImportedProfile> {
    const profile = createManualImportedProfile(input, this.now);

    return this.addImportedProfile(profile);
  }

  // CHANGED: Add the Phase 3 importer-to-store bridge.
  // WHY: Import adapters need one state/controller path to persist ImportedProfile results without direct store writes.
  async addImportedProfile(profile: ImportedProfile): Promise<ImportedProfile> {
    this.setStatus('saving');
    try {
      this.document = await this.store.upsertImported(profile);
      this.setStatus('ready');
      return profile;
    } catch (error) {
      this.setError(error);
      throw error;
    }
  }

  private async persistDocument(document: ProfilesDocument): Promise<ProfilesDocument> {
    this.setStatus('saving');

    try {
      await this.store.save(document);
      this.document = document;
      this.setStatus('ready');
      return this.getSnapshot().document;
    } catch (error) {
      this.setError(error);
      throw error;
    }
  }

  private setStatus(status: ProfilesStateStatus): void {
    this.status = status;
    this.errorMessage = undefined;
    this.emit();
  }

  private setError(error: unknown): void {
    this.status = 'error';
    this.errorMessage = getErrorMessage(error);
    this.emit();
  }

  private emit(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}

export function createManualImportedProfile(
  input: ManualFriendInput,
  now: () => number = () => Date.now()
): ImportedProfile {
  const displayName = assertNonEmptyString(input.displayName, 'Friend name');
  const importedAt = now();

  return {
    id: `manual-${importedAt}-${slugify(displayName)}`,
    displayName,
    locations: [
      normalizeLocationInput({
        name: input.locationName?.trim() || 'Approximate location',
        lat: input.lat,
        lon: input.lon,
        note: input.note,
      }),
    ],
    source: 'manual',
    importedAt,
  };
}

function normalizeMyProfileInput(profile: MyProfile): MyProfile {
  const normalized: MyProfile = {
    displayName: profile.displayName.trim(),
    locations: profile.locations.map(normalizeLocationInput),
  };

  if (profile.avatarIcon !== undefined) {
    normalized.avatarIcon = profile.avatarIcon;
  }

  if (profile.exportedAt !== undefined) {
    normalized.exportedAt = profile.exportedAt;
  }

  return normalized;
}

function normalizeLocationInput(input: ProfileLocationInput): ProfileLocation {
  const location: ProfileLocation = {
    name: assertNonEmptyString(input.name, 'Location name'),
    lat: normalizeCoordinate(input.lat, -90, 90, 'Latitude'),
    lon: normalizeCoordinate(input.lon, -180, 180, 'Longitude'),
  };

  const note = input.note?.trim();
  if (note) {
    location.note = note;
  }

  return location;
}

function cloneProfilesDocument(document: ProfilesDocument): ProfilesDocument {
  return {
    myProfile: {
      ...document.myProfile,
      locations: document.myProfile.locations.map((location) => ({ ...location })),
    },
    imported: document.imported.map((profile) => ({
      ...profile,
      locations: profile.locations.map((location) => ({ ...location })),
    })),
  };
}

function assertNonEmptyString(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error(`${label} is required`);
  }

  return trimmed;
}

function normalizeCoordinate(value: number, min: number, max: number, label: string): number {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${label} must be between ${min} and ${max}`);
  }

  return value;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'friend';
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
