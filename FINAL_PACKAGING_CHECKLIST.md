# GALAXY FIRE 1 — Final Packaging Checklist

Date: 2026-12-06
Repository: `Imran1617/GALAXY-FIRE-1`
Branch: `main`

## Step 3 — Backup and packaging preparation

<badge>Preparation record</badge>

### Backup records created
- Current production source copies saved under `backups/2026-12-06/` with original Git blob SHAs in each backup header:
  - `auth.js.step3-backup`
  - `practice.html.step3-backup`
  - `practice.js.step3-backup`
  - `manifest.webmanifest.step3-backup`
  - `sw.js.step3-backup`
  - `icons__gf1.svg.step3-backup`
  - `supabase__migrations__20261206160000_gf1_match_state_snapshot.sql.step3-backup`
- Previous audit backups already retained:
  - `index.html.pre-final-audit.html`
  - `world-scene.js.pre-final-audit.js`
  - `practice.js`
  - `gf1-matchmaking-gateway.index.ts`
- Live Supabase migration ledger and schema/security metadata query output saved to `backups/2026-12-06/supabase-production-metadata.md`.
- Supabase metadata snapshot is NOT a full database backup. It intentionally excludes user data, auth identities, secrets, and storage object bytes. No production data was modified.

### Intended deploy ZIP contents
Include only the current app/runtime files:
- `index.html`
- `practice.html`
- `auth.js`
- `practice.js`
- `world-scene.js`
- `manifest.webmanifest`
- `sw.js`
- `icons/gf1.svg`
- `assets/galaxy_fire_operative_rigged_001.glb`

### Exclude from deploy ZIP
- Entire `backups/` directory
- `PROJECT_REMAINING_WORK.md`
- `FINAL_PACKAGING_CHECKLIST.md`
- `supabase/migrations/` and any Supabase administrative/source-only files (the live project is already provisioned; do not run migrations during static deployment)
- Git metadata and repository administration files, if any

### Configuration and deployment cautions
- Existing frontend uses Supabase project URL and publishable/anon key; never include service-role keys, access tokens, passwords, or secrets.
- Three.js and Supabase client modules still depend on external CDN delivery. Offline full-game operation is not promised; verify online and offline behavior in Step 4.
- Keep the original single GLB at its existing path. Do not duplicate, rename, compress, or substitute it during packaging.
- Cloudflare upload remains deferred until Step 5, after Step 4 verification.
- ZIP must contain the app files at archive root (not nested one directory deep).

### Step 4 verification gates (not run in this step)
- ZIP integrity and exact file inventory
- HTML/JS/JSON parse and local asset path checks
- GLB integrity and animation names
- PWA manifest/service worker registration and installability
- Lobby, account signup/login, guest offline practice
- 3D character rendering and animations
- Bots, combat, sound/voice, maps, BR and CS
- Authenticated matchmaking, movement/combat sync, reconnect and CS respawn
- Wallet/top-up flows and admin/security boundaries
- Mobile browser behavior and CDN/offline limitations

**Status:** backup and packaging plan recorded. Final ZIP not created. Runtime tests not claimed. Cloudflare not deployed.
