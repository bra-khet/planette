// CHANGED: Add a minimal Phase 2 profile editor and manual friend panel.
// WHY: Users need a first UI path to persist My Profile and manual friends through ProfilesStore.

import type { ProfilesStateController, ProfilesStateSnapshot } from '../state/store.js';

export function mountProfilePanel(
  root: HTMLElement,
  controller: ProfilesStateController
): () => void {
  root.innerHTML = `
    <div class="profile-panel-shell" aria-label="Profiles">
      <div class="panel-section">
        <h2>My profile</h2>
        <form id="my-profile-form" class="panel-form">
          <label>
            Display name
            <input id="my-display-name" name="displayName" autocomplete="name" />
          </label>
          <button type="submit">Save profile</button>
        </form>
        <form id="my-location-form" class="panel-form compact-grid">
          <label>
            Place
            <input id="my-location-name" name="locationName" placeholder="Home-ish" />
          </label>
          <label>
            Lat
            <input id="my-location-lat" name="lat" inputmode="decimal" placeholder="41.88" />
          </label>
          <label>
            Lon
            <input id="my-location-lon" name="lon" inputmode="decimal" placeholder="-87.63" />
          </label>
          <button type="submit">Add place</button>
        </form>
        <ul id="my-locations-list" class="mini-list"></ul>
      </div>

      <div class="panel-section">
        <h2>Manual friend</h2>
        <form id="manual-friend-form" class="panel-form compact-grid">
          <label class="full-row">
            Name
            <input id="friend-name" name="displayName" autocomplete="off" />
          </label>
          <label>
            Lat
            <input id="friend-lat" name="lat" inputmode="decimal" placeholder="45.46" />
          </label>
          <label>
            Lon
            <input id="friend-lon" name="lon" inputmode="decimal" placeholder="9.19" />
          </label>
          <label class="full-row">
            Place
            <input id="friend-location-name" name="locationName" placeholder="City-ish" />
          </label>
          <button type="submit" class="full-row">Add friend</button>
        </form>
        <ul id="friends-list" class="mini-list"></ul>
      </div>

      <p id="profile-panel-status" class="panel-status" role="status"></p>
    </div>
  `;

  const myProfileForm = getRequiredElement<HTMLFormElement>(root, '#my-profile-form');
  const myLocationForm = getRequiredElement<HTMLFormElement>(root, '#my-location-form');
  const manualFriendForm = getRequiredElement<HTMLFormElement>(root, '#manual-friend-form');
  const displayNameInput = getRequiredElement<HTMLInputElement>(root, '#my-display-name');
  const myLocationsList = getRequiredElement<HTMLUListElement>(root, '#my-locations-list');
  const friendsList = getRequiredElement<HTMLUListElement>(root, '#friends-list');
  const status = getRequiredElement<HTMLParagraphElement>(root, '#profile-panel-status');

  const unsubscribe = controller.subscribe((snapshot) => {
    renderSnapshot(snapshot, displayNameInput, myLocationsList, friendsList, status);
  });

  myProfileForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void runPanelAction(status, async () => {
      const current = controller.getSnapshot().document.myProfile;
      await controller.saveMyProfile({
        ...current,
        displayName: displayNameInput.value,
      });
      return 'Profile saved';
    });
  });

  myLocationForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void runPanelAction(status, async () => {
      await controller.addMyLocation({
        name: readInput(root, '#my-location-name'),
        lat: readCoordinate(root, '#my-location-lat', 'Latitude'),
        lon: readCoordinate(root, '#my-location-lon', 'Longitude'),
      });
      myLocationForm.reset();
      return 'Place added';
    });
  });

  manualFriendForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void runPanelAction(status, async () => {
      await controller.addManualFriend({
        displayName: readInput(root, '#friend-name'),
        lat: readCoordinate(root, '#friend-lat', 'Latitude'),
        lon: readCoordinate(root, '#friend-lon', 'Longitude'),
        locationName: readInput(root, '#friend-location-name', false),
      });
      manualFriendForm.reset();
      return 'Friend added';
    });
  });

  void runPanelAction(status, async () => {
    await controller.load();
    return 'Profile loaded';
  });

  return () => {
    unsubscribe();
    root.innerHTML = '';
  };
}

function renderSnapshot(
  snapshot: ProfilesStateSnapshot,
  displayNameInput: HTMLInputElement,
  myLocationsList: HTMLUListElement,
  friendsList: HTMLUListElement,
  status: HTMLParagraphElement
): void {
  if (document.activeElement !== displayNameInput) {
    displayNameInput.value = snapshot.document.myProfile.displayName;
  }

  renderList(
    myLocationsList,
    snapshot.document.myProfile.locations.map((location) => {
      return `${location.name} · ${formatCoordinate(location.lat)}, ${formatCoordinate(location.lon)}`;
    }),
    'No places saved yet'
  );
  renderList(
    friendsList,
    snapshot.document.imported.map((friend) => {
      const location = friend.locations[0];
      return location
        ? `${friend.displayName} · ${formatCoordinate(location.lat)}, ${formatCoordinate(location.lon)}`
        : friend.displayName;
    }),
    'No friends yet'
  );

  if (snapshot.status === 'loading') {
    status.textContent = 'Loading profile';
  } else if (snapshot.status === 'saving') {
    status.textContent = 'Saving';
  } else if (snapshot.status === 'error') {
    status.textContent = snapshot.errorMessage ?? 'Something went wrong';
  }
}

function renderList(list: HTMLUListElement, values: string[], emptyText: string): void {
  list.replaceChildren();

  if (values.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-row';
    empty.textContent = emptyText;
    list.append(empty);
    return;
  }

  for (const value of values) {
    const row = document.createElement('li');
    row.textContent = value;
    list.append(row);
  }
}

async function runPanelAction(
  status: HTMLParagraphElement,
  action: () => Promise<string>
): Promise<void> {
  try {
    status.textContent = await action();
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : String(error);
  }
}

function readInput(root: HTMLElement, selector: string, required = true): string {
  const value = getRequiredElement<HTMLInputElement>(root, selector).value.trim();
  if (required && !value) {
    throw new Error('Fill in the required fields');
  }

  return value;
}

function readCoordinate(root: HTMLElement, selector: string, label: string): number {
  const raw = readInput(root, selector);
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a number`);
  }

  return value;
}

function getRequiredElement<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Missing profile panel element: ${selector}`);
  }

  return element;
}

function formatCoordinate(value: number): string {
  return value.toFixed(2);
}
