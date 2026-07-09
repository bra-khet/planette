// CHANGED: Centralize Phase 4 empty-state copy for profiles and the globe glance view.
// WHY: Empty friends/places/import should feel intentional and guide the first successful action.

export const EMPTY_PLACES_COPY =
  'No places yet — add an approximate location so your QR can be shared.';

export const EMPTY_FRIENDS_COPY =
  'No friends yet — add one manually, or import a QR / JSON below.';

export const EMPTY_QR_COPY =
  'Add a display name and place, then Preview QR.';

export const EMPTY_GLOBE_FRIENDS_HINT =
  'No friend dots yet — open profiles to add or import friends.';

export function placesEmptyMessage(): string {
  return EMPTY_PLACES_COPY;
}

export function friendsEmptyMessage(): string {
  return EMPTY_FRIENDS_COPY;
}

export function qrEmptyMessage(): string {
  return EMPTY_QR_COPY;
}

/** Returns a short HUD/globe hint when the imported friend list is empty; otherwise null. */
export function globeEmptyFriendsHint(friendCount: number): string | null {
  if (!Number.isFinite(friendCount) || friendCount > 0) {
    return null;
  }

  return EMPTY_GLOBE_FRIENDS_HINT;
}
