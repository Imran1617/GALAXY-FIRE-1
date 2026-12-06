# GALAXY FIRE 1 — Fixed Master Roadmap

This is the project's controlling roadmap. Work must follow these six phases in order. Do not silently replace, skip, or expand the plan. Any proposed change must be explained to the user first.

## Non-negotiable project safeguards
- Work incrementally in the isolated branch `experiment/rifle-axis-fit`.
- Keep `main` unchanged unless the user explicitly approves a later merge.
- Do not modify the Supabase project as part of these phases unless a specific task requires it and the user approves.
- Do not rebuild or duplicate the project unnecessarily; inspect and improve the existing project first.
- Do not claim a phase is complete without evidence.
- For each meaningful visual/gameplay milestone, provide a genuine screenshot captured from this project, not a web reference, mockup, or generated substitute.
- If a test fails, report it honestly and fix it before marking the relevant checkpoint passed.
- Final ZIP/deployment package is produced only after the planned final tests.

## Phase 1 — Technical foundation audit
- Audit the existing engine, rendering pipeline, 3D assets, character model, environment, animations, and mobile compatibility.
- Determine with evidence whether the current technology and assets can reach the requested visual quality.
- Identify the largest blockers and recommend continue/upgrade versus technology change.
- Preserve main branch and Supabase.

## Phase 2 — Realistic 3D world
- Build or integrate an original realistic human soldier with visible face, body, clothing, and suitable animations.
- Build a detailed original 3D island with terrain, buildings, vegetation, sky, lighting, and shadows.
- Establish a cinematic third-person camera.
- Optimize for mobile performance.
- Validate with genuine in-project screenshots and performance checks.

## Phase 3 — Game-style opening lobby
- Opening the app shows an animated 3D battle lobby immediately.
- Soldier and battlefield belong to the same convincing 3D scene.
- Login, Create Account, and Play as Guest are available on the lobby screen.
- Avoid a website/dashboard-style opening screen or an unnecessary separate guest page.
- Validate all lobby actions and provide a genuine screenshot.

## Phase 4 — Core gameplay
- Character movement: walk/run, jump, crouch, and controls.
- Weapon handling: hold, aim, shoot, reload, ammo, and damage.
- Enterable buildings, loot, and weapons.
- Battle Royale and Clash Squad modes.
- Complete guest/offline bot practice match.
- Test the full match loop, not just isolated buttons.

## Phase 5 — Online multiplayer
- Online rooms and matchmaking.
- Squad/player synchronization and authoritative match runtime.
- Voice chat and other multiplayer features.
- Security review and carefully scoped Supabase integration.
- Do not claim multiplayer is complete until real multi-client tests pass.

## Phase 6 — Final testing and delivery
- Android/mobile browser testing.
- End-to-end testing from app launch through match completion.
- Fix blocking bugs and verify performance and security.
- Produce the final ZIP and deployment instructions/package.
- Only call the project complete when the final acceptance tests pass.

## Phase gates
A phase is not complete merely because code was written. It requires working behavior, passing relevant tests, and evidence. The user may review the genuine screenshots at each visual checkpoint. Do not proceed past a failed critical gate without explaining the failure and proposed correction.


## Progress register — 2026-12-06
- Phase 1 — Technical foundation audit: **COMPLETE (code/architecture audit)**.
- Evidence: `PHASE_1_TECHNICAL_AUDIT.md`.
- Decision: keep the existing Three.js project; improve the actual character and environment assets instead of migrating engines now.
- Physical Android performance verification remains an explicit validation task for Phase 2; the Linux Chromium tests are not represented as an Android device test.
- Phase 2 is the next active phase. No work on Phase 2 is marked complete yet.


## Progress register — Phase 2
- Status: **IN PROGRESS**.
- Passed checkpoint: existing open-face soldier candidate optimized and integrated into the existing lobby scene; Meshopt GLB is 5,858,980 bytes versus 16,430,132 bytes original.
- Evidence: `PHASE_2_ASSET_PROGRESS.md`; browser test run #47684118833 passed 4/4.
- Still open: detailed original environment/island, final rifle pose/hand support, cinematic lobby composition, and physical Android performance validation.
- Do not mark Phase 2 complete until the environment and character visual gate both pass.


## Progress register — immersive lobby checkpoint (2026-12-06)
- Existing opening lobby now uses a full-screen 3D stage and game-HUD layout; Play as Guest, Login and Create Account remain available on the opening screen.
- Full operative framing, rifle aim idle, and tropical palm silhouette pass recorded.
- Browser evidence: run #47690003615, **4/4 tests passed**, screenshot artifact `16005180024`.
- Phase 2 remains **IN PROGRESS**: current island/outpost art is still stylized/low-poly and needs a substantial realism pass; Android performance remains unverified.
- Phase 3 remains **IN PROGRESS / NOT COMPLETE** until the opening lobby's final visual quality and all lobby actions are accepted.
