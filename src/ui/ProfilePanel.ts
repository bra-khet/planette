// CHANGED: Add a minimal profile editor, manual friend panel, QR export preview, multi-channel import, and settings.
// WHY: Users need profile persistence, Phase 3 share/import paths, and Phase 4 empty-state/settings polish.

import { importProfileCameraScan } from '../import-export/camera-scan.js';
import { importProfileClipboardImage } from '../import-export/clipboard.js';
import { importProfileFile } from '../import-export/file-import.js';
import { importProfileText } from '../import-export/import-actions.js';
import {
  copyProfileQrImageToClipboard,
  downloadProfileQrCode,
  renderProfileQrCode,
  type ProfileQrCode,
  type ProfileQrDownloadFormat,
} from '../import-export/qr-preview.js';
import type { AppSettings } from '../settings/settings-store.js';
import type { SettingsStateController } from '../state/settings-controller.js';
import type { ProfilesStateController, ProfilesStateSnapshot } from '../state/store.js';
import {
  friendsEmptyMessage,
  placesEmptyMessage,
  qrEmptyMessage,
} from './empty-states.js';

export interface ProfilePanelOptions {
  settingsController?: SettingsStateController;
  /** Apply shell always-on-top after the pref is saved (Tauri window bridge). */
  applyWindowAlwaysOnTop?: (alwaysOnTop: boolean) => Promise<void>;
}

export function mountProfilePanel(
  root: HTMLElement,
  controller: ProfilesStateController,
  options: ProfilePanelOptions = {}
): () => void {
  const { settingsController, applyWindowAlwaysOnTop } = options;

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
          <span class="qr-preview-empty">${escapeHtml(qrEmptyMessage())}</span>
        </div>
        <div class="qr-actions">
          <button id="qr-preview-button" type="button">Preview QR</button>
          <button id="qr-copy-button" type="button" title="Copy QR image to clipboard">Copy</button>
          <button id="qr-download-svg" type="button">SVG</button>
          <button id="qr-download-png" type="button">PNG</button>
        </div>
        <p class="qr-help">
          For clipboard import: Preview → Copy, then Import clipboard image.
          OS right-click copy is unreliable in this window.
        </p>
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
        <div id="camera-scan-shell" class="camera-scan-shell" hidden>
          <video
            id="camera-scan-video"
            class="camera-scan-video"
            playsinline
            muted
            autoplay
          ></video>
          <p id="camera-scan-hint" class="camera-scan-hint">Point at a planette QR</p>
          <button id="camera-scan-cancel" type="button">Cancel scan</button>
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

      ${settingsController ? settingsSectionHtml() : ''}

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
  const qrCopyButton = getRequiredElement<HTMLButtonElement>(root, '#qr-copy-button');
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
  const cameraScanShell = getRequiredElement<HTMLDivElement>(root, '#camera-scan-shell');
  const cameraScanVideo = getRequiredElement<HTMLVideoElement>(root, '#camera-scan-video');
  const cameraScanHint = getRequiredElement<HTMLParagraphElement>(root, '#camera-scan-hint');
  const cameraScanCancelButton = getRequiredElement<HTMLButtonElement>(
    root,
    '#camera-scan-cancel'
  );
  const status = getRequiredElement<HTMLParagraphElement>(root, '#profile-panel-status');
  const autoRotateInput = settingsController
    ? getRequiredElement<HTMLInputElement>(root, '#setting-auto-rotate')
    : null;
  const autoRotateSpeedInput = settingsController
    ? getRequiredElement<HTMLSelectElement>(root, '#setting-auto-rotate-speed')
    : null;
  const alwaysOnTopInput = settingsController
    ? getRequiredElement<HTMLInputElement>(root, '#setting-always-on-top')
    : null;
  let currentQrCode: ProfileQrCode | undefined;
  let currentQrProfileSignature = '';
  let cameraScanAbort: AbortController | undefined;

  const unsubscribe = controller.subscribe((snapshot) => {
    renderSnapshot(snapshot, displayNameInput, myLocationsList, friendsList, status);

    const nextSignature = createProfileSignature(snapshot.document.myProfile);
    if (currentQrCode && nextSignature !== currentQrProfileSignature) {
      currentQrCode = undefined;
      currentQrProfileSignature = '';
      renderQrPlaceholder(qrPreview);
    }
  });

  const unsubscribeSettings = settingsController
    ? settingsController.subscribe((snapshot) => {
        renderSettingsSnapshot(
          snapshot.settings,
          autoRotateInput,
          autoRotateSpeedInput,
          alwaysOnTopInput
        );
      })
    : () => undefined;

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

  // CHANGED: Explicit Copy QR image for clipboard-import round-trips.
  // WHY: WebView right-click "Copy" often grabs the globe canvas or fails over the panel.
  qrCopyButton.addEventListener('click', () => {
    void runPanelAction(status, async () => {
      await copyCurrentQrImage();
      return 'QR image copied — use Import clipboard image';
    });
  });

  qrDownloadSvgButton.addEventListener('click', () => {
    void runPanelAction(status, () => downloadCurrentQr('svg'));
  });

  qrDownloadPngButton.addEventListener('click', () => {
    void runPanelAction(status, () => downloadCurrentQr('png'));
  });

  // Prefer the Copy button over confusing OS context menus on the QR preview.
  qrPreview.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    void runPanelAction(status, async () => {
      await copyCurrentQrImage();
      return 'QR image copied — use Import clipboard image';
    });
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

  // CHANGED: Continuous camera QR scan with settle delay, throttled probes, and compact preview.
  // WHY: One-shot capture was awkward; a light loop + live feed makes phone QR scanning reliable without per-frame cost.
  cameraScanImportButton.addEventListener('click', () => {
    if (cameraScanAbort) {
      return;
    }

    void runPanelAction(status, async () => {
      const abort = new AbortController();
      cameraScanAbort = abort;
      cameraScanShell.hidden = false;
      cameraScanImportButton.disabled = true;
      cameraScanHint.textContent = 'Opening camera…';

      try {
        const imported = await importProfileCameraScan(controller, {
          video: cameraScanVideo,
          signal: abort.signal,
          onStatus: (_scanStatus, detail) => {
            const message = detail ?? 'Scanning…';
            cameraScanHint.textContent = message;
            status.textContent = message;
          },
        });
        return `Imported ${imported.displayName}`;
      } finally {
        cameraScanAbort = undefined;
        cameraScanShell.hidden = true;
        cameraScanImportButton.disabled = false;
        cameraScanVideo.srcObject = null;
        cameraScanHint.textContent = 'Point at a planette QR';
      }
    });
  });

  cameraScanCancelButton.addEventListener('click', () => {
    cameraScanAbort?.abort();
  });

  // CHANGED: Persist widget prefs from the profile panel settings section.
  // WHY: Auto-rotate and always-on-top should survive restart through settings.json.
  if (settingsController && autoRotateInput && autoRotateSpeedInput && alwaysOnTopInput) {
    autoRotateInput.addEventListener('change', () => {
      void runPanelAction(status, async () => {
        await settingsController.update({ autoRotate: autoRotateInput.checked });
        return autoRotateInput.checked ? 'Auto-rotate on' : 'Auto-rotate off';
      });
    });

    autoRotateSpeedInput.addEventListener('change', () => {
      void runPanelAction(status, async () => {
        const speed = Number(autoRotateSpeedInput.value);
        await settingsController.update({ autoRotateSpeed: speed });
        return 'Rotation speed saved';
      });
    });

    alwaysOnTopInput.addEventListener('change', () => {
      void runPanelAction(status, async () => {
        // Persist first; shell apply is verified so failures show in the panel status.
        await settingsController.update({ alwaysOnTop: alwaysOnTopInput.checked });
        if (applyWindowAlwaysOnTop) {
          await applyWindowAlwaysOnTop(alwaysOnTopInput.checked);
        }
        return alwaysOnTopInput.checked ? 'Always on top on' : 'Always on top off';
      });
    });
  }

  void runPanelAction(status, async () => {
    await controller.load();
    if (settingsController) {
      await settingsController.load();
    }
    return 'Profile loaded';
  });

  return () => {
    cameraScanAbort?.abort();
    unsubscribe();
    unsubscribeSettings();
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

  async function copyCurrentQrImage(): Promise<void> {
    const qrCode = currentQrCode ?? renderCurrentQrPreview();
    await copyProfileQrImageToClipboard(qrCode);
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
    placesEmptyMessage()
  );
  renderList(
    friendsList,
    snapshot.document.imported.map((friend) => {
      const location = friend.locations[0];
      return location
        ? `${friend.displayName} · ${formatCoordinate(location.lat)}, ${formatCoordinate(location.lon)}`
        : friend.displayName;
    }),
    friendsEmptyMessage()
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
  placeholder.textContent = qrEmptyMessage();
  qrPreview.replaceChildren(placeholder);
}

function settingsSectionHtml(): string {
  return `
      <div class="panel-section">
        <h2>Settings</h2>
        <form id="settings-form" class="panel-form settings-form" onsubmit="return false;">
          <label class="checkbox-row">
            <input id="setting-auto-rotate" type="checkbox" />
            <span>Auto-rotate globe</span>
          </label>
          <label>
            Rotation speed
            <select id="setting-auto-rotate-speed">
              <option value="0.0009">Slow</option>
              <option value="0.0018">Normal</option>
              <option value="0.0036">Fast</option>
            </select>
          </label>
          <label class="checkbox-row">
            <input id="setting-always-on-top" type="checkbox" />
            <span>Always on top</span>
          </label>
          <p class="privacy-note">
            Privacy: planette stays local-first. Approximate locations only; nothing is shared
            until you export a QR or JSON yourself.
          </p>
        </form>
      </div>
  `;
}

function renderSettingsSnapshot(
  settings: AppSettings,
  autoRotateInput: HTMLInputElement | null,
  autoRotateSpeedInput: HTMLSelectElement | null,
  alwaysOnTopInput: HTMLInputElement | null
): void {
  if (autoRotateInput && document.activeElement !== autoRotateInput) {
    autoRotateInput.checked = settings.autoRotate;
  }

  if (autoRotateSpeedInput && document.activeElement !== autoRotateSpeedInput) {
    const speedValue = String(settings.autoRotateSpeed);
    const hasOption = Array.from(autoRotateSpeedInput.options).some(
      (option) => option.value === speedValue
    );
    if (hasOption) {
      autoRotateSpeedInput.value = speedValue;
    } else {
      // Nearest preset when a custom persisted value is outside the select list.
      autoRotateSpeedInput.value = nearestSpeedOption(settings.autoRotateSpeed);
    }
  }

  if (alwaysOnTopInput && document.activeElement !== alwaysOnTopInput) {
    alwaysOnTopInput.checked = settings.alwaysOnTop;
  }
}

function nearestSpeedOption(speed: number): string {
  const presets = [0.0009, 0.0018, 0.0036];
  let best = presets[0];
  let bestDelta = Math.abs(speed - best);
  for (const preset of presets) {
    const delta = Math.abs(speed - preset);
    if (delta < bestDelta) {
      best = preset;
      bestDelta = delta;
    }
  }
  return String(best);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
