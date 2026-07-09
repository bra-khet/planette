# Manual QA checklist — planette alpha

**Purpose:** Short smoke path for “it just works” core loop after a build or meaningful change.  
**Environment:** Windows preferred (`npm run tauri dev` or packaged build).  
**Date / build / tester:** 09-Jul-26, alpha v0.0.1, bra-khet

Mark each item **Pass / Fail / N/A** and note failures.

---

## 0. Launch - PASS

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 0.1 | `npm run tauri dev` (or installer) opens a small frameless window | Pass | |
| 0.2 | Globe is visible with a clear day/night terminator | Pass | |
| 0.3 | Idle auto-rotate is smooth; drag rotates the globe | Pass | |
| 0.4 | First run: if `settings.json` is missing, app starts without error and creates defaults | Pass | |
| 0.5 | Minimize / switch away: render pauses (widget not burning CPU when hidden) | Pass | |

---

## 1. Profile + empty states - PASS

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 1.1 | With no places: empty-state copy explains adding a place | Pass | |
| 1.2 | With no friends: panel empty copy + globe empty hint appear | Pass | |
| 1.3 | Set display name → **Save profile** succeeds | Pass | |
| 1.4 | Add a place (name + lat/lon) → list updates; QR can be previewed | Pass | |
| 1.5 | Restart app: name + place still present (`profiles.json`) | Pass | |

---

## 2. Share QR - PASS

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 2.1 | **Preview QR** shows a scannable code | Pass | |
| 2.2 | Download **SVG** and **PNG** produce files | Pass | |
| 2.3 | Phone camera / external QR reader can decode the payload (spot check) | Pass | |
| 2.4 | **Copy** puts a QR PNG on the clipboard (or right-click the QR preview) | Pass | Covered with 3.4 retest; OS right-click on globe is suppressed |

---

## 3. Import friends (core loop) - PASS

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 3.1 | **Manual friend** adds a named lat/lon → colored dot on globe | Pass | |
| 3.2 | **Import JSON** accepts a valid export payload → friend appears | Pass | |
| 3.3 | **Import file** works for JSON and for a QR image file | Pass | |
| 3.4 | **Import clipboard image** works when a QR image is on the clipboard | Pass | Preview → **Copy** → Import clipboard image. Future: richer panel right-click / native-feeling mouse interactions. |
| 3.5 | **Scan camera QR** opens preview, settles, imports or allows cancel | Pass | OBS holding the camera blocked detection; best-effort only. Future: clearer “camera in use / unavailable” hint. |
| 3.6 | Re-importing the same profile upserts (no duplicate dots for same content id) | Pass | |
| 3.7 | After friends exist, globe empty hint is hidden | Pass | |
| 3.8 | Restart: imported friends still on globe | Pass | |

---

## 4. Friend-dot tooltips + pin

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 4.1 | Hover dot: name, status, rough local time | Pass | |
| 4.2 | Click unselected pin: sticky tooltip + auto-rotate pauses | Pass | |
| 4.3 | Click same pin again: closes tooltip + auto-rotate resumes | Pass | |
| 4.4 | While pinned, hover other dots does **not** steal tooltip | Pass | |
| 4.5 | Click another pin: switches selection; stays paused | Pass | |
| 4.6 | Click empty globe: unpins + resumes | Pass | |
| 4.7 | Drag while pinned does not drop the sticky tooltip | | Spot-check if not already done with 4.2–4.6 |

---

## 5. Settings persistence

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 5.1 | Toggle **Auto-rotate** off → globe stops idle spin; drag still works | Pass | |
| 5.2 | Change **Rotation speed** → noticeable when auto-rotate on | Pass | |
| 5.3 | Toggle **Always on top** → window stays above others (desktop) | **Retest** | Was Fail: pref saved but shell never stayed on top. Fix: add `core:window:allow-set-always-on-top` (default window set only allows *reading* always-on-top). Restart app after pull; toggle on; open another app over it — planette should stay visible. Status should say “Always on top on” (errors now surface if apply fails). |
| 5.4 | Restart app: settings match last choices | Pass | |
| 5.5 | Delete `settings.json` only → next launch recreates defaults without error | Pass | |

---

## 6. Privacy / safety smoke

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 6.1 | No unexpected network calls for core loop (local-first) | Pass | |
| 6.2 | Settings privacy note is visible in the panel | Pass | |
| 6.3 | Camera/clipboard prompts only after explicit user action | Pass | |

---

## 7. Optional / later (not blocking alpha)

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 7.1 | Atmosphere limb glow looks acceptable (night side may be flat blue) | Pass | |
| 7.2 | Packaged Windows installer installs and launches | Pass | |
| 7.3 | Tray / minimize-on-close (when implemented) | N/A | I don't believe this is implemented yet. |

---

## Sign-off

- **Core loop pass?** Yes / No  **Yes**  
- **Blockers:**  Just fix the always-on-top issue.
- **Nice-to-fix:**  adding the ability to appropriately capture right clicking in submenus or to ensure that the behavior operates appropriately.
- **Tester:**  bra-khet
- **Date:**  09-Jul-26
