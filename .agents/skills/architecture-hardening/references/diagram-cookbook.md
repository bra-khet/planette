# Diagram cookbook — Mermaid recipes for planette

Copy a recipe, then correct it against current code before committing. These are
seeded with the *real* layers, modules, and stores so you start from truth, not a
blank canvas. **Always render-check** — Mermaid syntax errors fail silently in
plain Markdown and a broken diagram is worse than none.

Conventions:
- Use **stable identifiers** (module names, file names, store paths) as labels —
  they survive refactors; line numbers don't.
- One altitude per diagram. If it needs >~15 nodes, split it.
- Keep node text short; put detail in the surrounding prose.

---

## 1. Context map (who talks to whom)

```mermaid
flowchart TD
    subgraph WebView["WebView — src/"]
        Main[main.ts bootstrap]
        Globe[globe/GlobeScene]
        Time[time/sun-position]
        Friends[friends/profiles-store]
        Import[import-export/*]
        UI[ui/*]
        State[state/store]
        Main --> Globe
        Time --> Globe
        Friends --> Globe
        Import --> Friends
        State --> UI
        State --> Globe
    end

    subgraph Rust["Rust shell — src-tauri/"]
        Lib[lib.rs + plugins]
        Cap[capabilities/default.json]
    end

    subgraph OS["OS / peer"]
        FS[(app data / profiles.json)]
        Clip[clipboard]
        Cam[camera]
        QR[QR PNG / JSON files]
    end

    WebView <-->|Tauri IPC| Rust
    Rust --> FS
    Rust --> Clip
    Rust --> Cam
    QR -->|scan / paste / file| Import
    Import -->|export| QR
```

Notes to keep accurate: Phase 0 has only `GlobeScene` + `main.ts` in WebView;
`profiles-store`, `importer`, and fs/clipboard plugins are staged per roadmap.
Confirm plugin list in `src-tauri/src/lib.rs` and permissions in
`capabilities/default.json`.

---

## 2. Data flow (profile → globe dot)

```mermaid
flowchart LR
    Edit[My Profile editor] --> Store[ProfilesStore.write]
    Store --> JSON[(profiles.json)]

    Export[qr-generator] --> QR[Stylized QR PNG]
    Export --> Raw[Minified JSON payload]

    QR --> Imp[importer.importProfile]
    Paste[paste / file / camera] --> Imp
    Imp --> Canon[Canonical ImportedProfile]
    Canon --> Store

    JSON --> Read[ProfilesStore.read]
    Read --> Dots[friend-dots renderer]
    Sun[sun-position.ts] --> Light[DayNightShader]
    Sun --> Status[status.ts]
    Light --> Globe[GlobeScene]
    Status --> Dots
    Dots --> Globe
```

Invariant to preserve in the picture: **sun module feeds both lighting and
status** (roadmap I4), and **importer never touches GlobeScene directly** —
store emit → globe listens (roadmap I3).

---

## 3. State machine (import deduplication)

```mermaid
stateDiagram-v2
    [*] --> ParseInput
    ParseInput --> DecodeQR: image Blob
    ParseInput --> ParseJSON: text / file
    DecodeQR --> ValidateSchema
    ParseJSON --> ValidateSchema
    ValidateSchema --> HashContent: valid MyProfile shape
    ValidateSchema --> RejectInvalid: schema fail
    HashContent --> CheckDuplicate
    CheckDuplicate --> SkipExisting: id already in imported[]
    CheckDuplicate --> AppendProfile: new id
    AppendProfile --> PersistJSON
    PersistJSON --> NotifyGlobe
    NotifyGlobe --> [*]
    SkipExisting --> [*]
    RejectInvalid --> [*]
```

Heuristic: every terminal failure path should surface an explicit error to UI —
no silent skip except intentional dedup of identical content hash (roadmap I5).

Alternative state machine worth maintaining: roadmap **phase progression**
(Phase 0 scaffold → Phase 1 sun globe → … → alpha) for sprint/status docs.

---

## 4. Sequence (clipboard image import)

```mermaid
sequenceDiagram
    participant User
    participant UI as ui/FriendsPanel
    participant Clip as import-export/clipboard
    participant Imp as import-export/importer
    participant Store as friends/profiles-store
    participant Globe as globe/friend-dots

    User->>UI: Paste QR image
    UI->>Clip: readClipboardImage()
    Clip->>Clip: Tauri clipboard API
    Clip-->>UI: Blob
    UI->>Imp: importProfile(blob, source='paste')
    Imp->>Imp: decode QR → parse JSON → hash id
    Imp->>Store: upsertImported(profile)
    Store->>Store: write profiles.json via Tauri fs
    Store-->>Globe: emit profilesChanged
    Globe->>Globe: rebuild dot meshes + status
```

The ordering that matters: **validate schema before persist** — corrupt QR JSON
must not partially write to `profiles.json`. Show explicit error return on the
failure path when you extend this diagram.

---

## Embedding rules

- Put diagrams **inline** in the living doc (GitHub + most viewers render
  Mermaid). Keep the source readable — it's the editable form.
- Above each diagram, one sentence: what it shows + what to verify it against.
- Below each, the **invariant(s)** it encodes, so the picture and the rules
  travel together.