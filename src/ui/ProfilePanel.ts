// CHANGED: Add a minimal profile editor, manual friend panel, QR export preview, and multi-channel import path.
// WHY: Users need profile persistence plus Phase 3 share/import UI paths through the existing state store.

import { importProfileCameraImage } from '../import-export/camera-scan.js';
import { importProfileClipboardImage } from '../import-export/clipboard.js';
import { importProfileFile } from '../import-export/file-import.js';
import { importProfileText } from '../import-export/import-actions.js';
import {
  downloadProfileQrCode,
  renderProfileQrCode,
  type ProfileQrCode,
  type ProfileQrDownloadFormat,
} from '../import-export/qr-preview.js';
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
        <h2>Share QR</h2>
        <div id="qr-preview" class="qr-preview" aria-label="My profile QR preview">
          <span class="qr-preview-empty">No QR yet</span>
        </div>
        <div class="qr-actions">
          <button id="qr-preview-button" type="button">Preview QR</button>
          <button id="qr-download-svg" type="button">SVG</button>
          <button id="qr-download-png" type="button">PNG</button>
        </div>
      </div>

      <div class="panel-section">
        <h2>Import JSON</h2>
        <form id="raw-json-import-form" class="panel-form">
          <label>
            Profile JSON
            <textarea id="profile-json-import" name="profileJson" rows="4" spellcheck="false"></textarea>
          </label>
          <button type="submit">Import profile</button>
        </form>
        <form id="file-import-form" class="panel-form">
          <label>
            File
            <input
              id="profile-file-import"
              name="profileFile"
              type="file"
              accept=".json,.txt,image/png,image/jpeg,image/webp,image/svg+xml,.svg"
            />
          </label>
          <button type="submit">Import file</button>
        </form>
        <div class="import-channel-actions">
          <button id="clipboard-image-import" type="button">Import clipboard image</button>
          <button id="camera-scan-import" type="button">Scan camera QR</button>
        </div>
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
  const rawJsonImportForm = getRequiredElement<HTMLFormElement>(root, '#raw-json-import-form');
  const fileImportForm = getRequiredElement<HTMLFormElement>(root, '#file-import-form');
  const manualFriendForm = getRequiredElement<HTMLFormElement>(root, '#manual-friend-form');
  const displayNameInput = getRequiredElement<HTMLInputElement>(root, '#my-display-name');
  const profileJsonInput = getRequiredElement<HTMLTextAreaElement>(root, '#profile-json-import');
  const profileFileInput = getRequiredElement<HTMLInputElement>(root, '#profile-file-import');
  const myLocationsList = getRequiredElement<HTMLUListElement>(root, '#my-locations-list');
  const friendsList = getRequiredElement<HTMLUListElement>(root, '#friends-list');
  const qrPreview = getRequiredElement<HTMLDivElement>(root, '#qr-preview');
  const qrPreviewButton = getRequiredElement<HTMLButtonElement>(root, '#qr-preview-button');
  const qrDownloadSvgButton = getRequiredElement<HTMLButtonElement>(root, '#qr-download-svg');
  const qrDownloadPngButton = getRequiredElement<HTMLButtonElement>(root, '#qr-download-png');
  const clipboardImageImportButton = getRequiredElement<HTMLButtonElement>(
    root,
    '#clipboard-image-import'
  );
  const cameraScanImportButton = getRequiredElement<HTMLButtonElement>(
    root,
    '#camera-scan-import'
  );
  const status = getRequiredElement<HTMLParagraphElement>(root, '#profile-panel-status');
  let currentQrCode: ProfileQrCode | undefined;
  let currentQrProfileSignature = '';

  const unsubscribe = controller.subscribe((snapshot) => {
    renderSnapshot(snapshot, displayNameInput, myLocationsList, friendsList, status);

    const nextSignature = createProfileSignature(snapshot.document.myProfile);
    if (currentQrCode && nextSignature !== currentQrProfileSignature) {
      currentQrCode = undefined;
      currentQrProfileSignature = '';
      renderQrPlaceholder(qrPreview);
    }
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
      await controller.addMyLocation(
        {
          name: readInput(root, '#my-location-name'),
          lat: readCoordinate(root, '#my-location-lat', 'Latitude'),
          lon: readCoordinate(root, '#my-location-lon', 'Longitude'),
        },
        { pendingDisplayName: displayNameInput.value }
      );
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

  // CHANGED: Route profile QR preview/downloads through import-export/qr-preview.
  // WHY: QR UI should consume the existing profile snapshot and stay decoupled from qr-code-styling details.
  qrPreviewButton.addEventListener('click', () => {
    void runPanelAction(status, async () => {
      renderCurrentQrPreview();
      return 'QR ready';
    });
  });

  qrDownloadSvgButton.addEventListener('click', () => {
    void runPanelAction(status, () => downloadCurrentQr('svg'));
  });

  qrDownloadPngButton.addEventListener('click', () => {
    void runPanelAction(status, () => downloadCurrentQr('png'));
  });

  // CHANGED: Route pasted raw JSON imports through importProfileText().
  // WHY: Import UI must reuse importer validation and ProfilesStateController.addImportedProfile() instead of writing storage directly.
  rawJsonImportForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void runPanelAction(status, async () => {
      const imported = await importProfileText(controller, profileJsonInput.value);
      rawJsonImportForm.reset();
      return `Imported ${imported.displayName}`;
    });
  });

  // CHANGED: Route file imports through the file channel adapter.
  // WHY: JSON/text files and QR images should share importer validation and state persistence.
  fileImportForm.addEventListener('submit', (event) => {
    event.preventDefault();
    void runPanelAction(status, async () => {
      const file = profileFileInput.files?.[0];
      if (!file) {
        throw new Error('Choose a profile file');
      }

      const imported = await importProfileFile(controller, file);
      fileImportForm.reset();
      return `Imported ${imported.displayName}`;
    });
  });

  // CHANGED: Route clipboard image imports through the clipboard channel adapter.
  // WHY: Pasted QR images should share QR decoding, importer validation, and state persistence.
  clipboardImageImportButton.addEventListener('click', () => {
    void runPanelAction(status, async () => {
      const imported = await importProfileClipboardImage(controller);
      return `Imported ${imported.displayName}`;
    });
  });

  // CHANGED: Route camera QR imports through the camera scan channel adapter.
  // WHY: Webcam frames should share QR decoding, importer validation, and state persistence.
  cameraScanImportButton.addEventListener('click', () => {
    void runPanelAction(status, async () => {
      status.textContent = 'Opening camera…';
      const imported = await importProfileCameraImage(controller);
      return `Imported ${imported.displayName}`;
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

  function renderCurrentQrPreview(): ProfileQrCode {
    const profile = controller.getSnapshot().document.myProfile;
    const preview = renderProfileQrCode(qrPreview, profile, { size: 176 });
    currentQrCode = preview.qrCode;
    currentQrProfileSignature = createProfileSignature(profile);
    return currentQrCode;
  }

  async function downloadCurrentQr(format: ProfileQrDownloadFormat): Promise<string> {
    const profile = controller.getSnapshot().document.myProfile;
    const qrCode = currentQrCode ?? renderCurrentQrPreview();
    await downloadProfileQrCode(qrCode, profile.displayName, format);
    return `${format.toUpperCase()} export started`;
  }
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

function renderQrPlaceholder(qrPreview: HTMLElement): void {
  const placeholder = document.createElement('span');
  placeholder.className = 'qr-preview-empty';
  placeholder.textContent = 'No QR yet';
  qrPreview.replaceChildren(placeholder);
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

function createProfileSignature(profile: ProfilesStateSnapshot['document']['myProfile']): string {
  return JSON.stringify(profile);
}
