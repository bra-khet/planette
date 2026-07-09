# Manual QA checklist — planette alpha

**Purpose:** Short smoke path for “it just works” core loop after a build or meaningful change.  
**Environment:** Windows preferred (`npm run tauri dev` or packaged build).  
**Date / build / tester:** _fill in_

Mark each item **Pass / Fail / N/A** and note failures.

---

## 0. Launch

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 0.1 | `npm run tauri dev` (or installer) opens a small frameless window | | |
| 0.2 | Globe is visible with a clear day/night terminator | | |
| 0.3 | Idle auto-rotate is smooth; drag rotates the globe | | |
| 0.4 | First run: if `settings.json` is missing, app starts without error and creates defaults | | |
| 0.5 | Minimize / switch away: render pauses (widget not burning CPU when hidden) | | |

---

## 1. Profile + empty states

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 1.1 | With no places: empty-state copy explains adding a place | | |
| 1.2 | With no friends: panel empty copy + globe empty hint appear | | |
| 1.3 | Set display name → **Save profile** succeeds | | |
| 1.4 | Add a place (name + lat/lon) → list updates; QR can be previewed | | |
| 1.5 | Restart app: name + place still present (`profiles.json`) | | |

---

## 2. Share QR

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 2.1 | **Preview QR** shows a scannable code | | |
| 2.2 | Download **SVG** and **PNG** produce files | | |
| 2.3 | Phone camera / external QR reader can decode the payload (spot check) | | |

---

## 3. Import friends (core loop)

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 3.1 | **Manual friend** adds a named lat/lon → colored dot on globe | | |
| 3.2 | **Import JSON** accepts a valid export payload → friend appears | | |
| 3.3 | **Import file** works for JSON and for a QR image file | | |
| 3.4 | **Import clipboard image** works when a QR image is on the clipboard | | |
| 3.5 | **Scan camera QR** opens preview, settles, imports or allows cancel | | |
| 3.6 | Re-importing the same profile upserts (no duplicate dots for same content id) | | |
| 3.7 | After friends exist, globe empty hint is hidden | | |
| 3.8 | Restart: imported friends still on globe | | |

---

## 4. Friend-dot tooltips + pin

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 4.1 | Hover dot: name, status, rough local time | | |
| 4.2 | Click unselected pin: sticky tooltip + auto-rotate pauses | | |
| 4.3 | Click same pin again: closes tooltip + auto-rotate resumes | | |
| 4.4 | While pinned, hover other dots does **not** steal tooltip | | |
| 4.5 | Click another pin: switches selection; stays paused | | |
| 4.6 | Click empty globe: unpins + resumes | | |
| 4.7 | Drag while pinned does not drop the sticky tooltip | | |

---

## 5. Settings persistence

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 5.1 | Toggle **Auto-rotate** off → globe stops idle spin; drag still works | | |
| 5.2 | Change **Rotation speed** → noticeable when auto-rotate on | | |
| 5.3 | Toggle **Always on top** → window stays above others (desktop) | | |
| 5.4 | Restart app: settings match last choices | | |
| 5.5 | Delete `settings.json` only → next launch recreates defaults without error | | |

---

## 6. Privacy / safety smoke

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 6.1 | No unexpected network calls for core loop (local-first) | | |
| 6.2 | Settings privacy note is visible in the panel | | |
| 6.3 | Camera/clipboard prompts only after explicit user action | | |

---

## 7. Optional / later (not blocking alpha)

| # | Check | Result | Notes |
|---|--------|--------|-------|
| 7.1 | Atmosphere limb glow looks acceptable (night side may be flat blue) | | |
| 7.2 | Packaged Windows installer installs and launches | | |
| 7.3 | Tray / minimize-on-close (when implemented) | | |

---

## Sign-off

- **Core loop pass?** Yes / No  
- **Blockers:**  
- **Nice-to-fix:**  
- **Tester:**  
- **Date:**  
