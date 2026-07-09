// CHANGED: Cover empty-state copy helpers for Phase 4 polish.
// WHY: Empty friends/places UX should stay intentional and testable without DOM coupling.

import {
  EMPTY_FRIENDS_COPY,
  EMPTY_GLOBE_FRIENDS_HINT,
  EMPTY_PLACES_COPY,
  EMPTY_QR_COPY,
  friendsEmptyMessage,
  globeEmptyFriendsHint,
  placesEmptyMessage,
  qrEmptyMessage,
} from './empty-states.js';

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

assertEqual(placesEmptyMessage(), EMPTY_PLACES_COPY, 'places empty copy');
assertEqual(friendsEmptyMessage(), EMPTY_FRIENDS_COPY, 'friends empty copy');
assertEqual(qrEmptyMessage(), EMPTY_QR_COPY, 'qr empty copy');
assertEqual(globeEmptyFriendsHint(0), EMPTY_GLOBE_FRIENDS_HINT, 'zero friends shows globe hint');
assertEqual(globeEmptyFriendsHint(1), null, 'friends present hides globe hint');
assertEqual(globeEmptyFriendsHint(-1), EMPTY_GLOBE_FRIENDS_HINT, 'invalid count treated as empty');

console.log('empty-states tests passed');
