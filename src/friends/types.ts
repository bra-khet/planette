// CHANGED: Add the Phase 2 profile domain types from the v0 roadmap.
// WHY: Storage, import/export, status, and globe dots need one shared profile shape.

export type ImportSource = 'qr' | 'json' | 'manual' | 'paste';

export interface ProfileLocation {
  name: string;
  lat: number;
  lon: number;
  note?: string;
}

export interface MyProfile {
  displayName: string;
  locations: ProfileLocation[];
  avatarIcon?: string;
  exportedAt?: number;
}

export interface ImportedProfile extends MyProfile {
  id: string;
  source: ImportSource;
  importedAt: number;
  lastSeen?: number;
}
