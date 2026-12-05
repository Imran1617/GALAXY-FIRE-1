# GALAXY FIRE 1 — Remaining Work Register
Last updated: 2026-12-06

This is the agreed five-step completion plan. Do not upload to Cloudflare until the final ZIP is ready. Do not run the full gameplay test suite before the final ZIP; run the tests together after packaging, then fix any failures found.

## 1. Complete authenticated multiplayer integration
- Connect the existing practice gameplay to the existing Supabase matchmaking gateway.
- Use authenticated matchmaking for Battle Royale and Clash Squad.
- Synchronize player movement, positions, health, shooting, eliminations, and match/round state.
- Keep guest play as offline bot practice.
- Preserve existing game systems and assets; no duplicate scene/model/loader.
- Current work: integration pass committed to practice.js and practice.html; added secure gf1_get_match_state(uuid) RPC and migration. Backups saved under backups/2026-12-06/.
- Additional refinements: wait for private Realtime subscription with timeout; retry an already-created match instead of losing it; check queue status before processing to avoid matched-player queue errors; queue-cancel race cleanup; active-channel loss recovery; Clash Squad round respawn/unfreeze handling; continue server snapshot polling after elimination so respawn can arrive; remote facing direction; server-confirmed elimination HUD count.
- Status: **implementation complete** for Step 1. Static code and backend permission/policy review completed for the integration paths. Browser/runtime multiplayer tests remain deliberately deferred until the final ZIP, as agreed. Current Supabase project has zero registered users, so authenticated multiplayer cannot yet be live-tested. Current database marks 3 maps active. Matchmaking retains full lobby requirements (48 BR / 8 CS); do not lower them just to simulate a pass.

## 2. Final GitHub and Supabase audit
- Review all changed files, backend functions, RLS, Realtime authorization, dependencies, asset paths, and configuration.
- Confirm the existing rigged GLB is loaded from its existing assets path.
- No unnecessary schema or asset duplication.

## 3. Final backup and packaging preparation
- Preserve the current working state and all agreed decisions.
- Build one final ZIP from the existing repository only after the implementation and audit are complete.
- Check ZIP contents, paths, assets, and required runtime files.

## 4. Final ZIP verification
- After the final ZIP is created, run the complete agreed test pass together: lobby, login/signup, guest practice, 3D model/animations, bots/combat/audio, maps, BR/CS matchmaking, Realtime synchronization, auth, wallet/top-up, and security.
- Record each pass/fail result. Fix failures found and repeat the affected checks.

## 5. One-time Cloudflare deployment and live mobile check
- Only after the final ZIP passes packaging checks, upload it once to the existing Cloudflare deployment.
- Then perform the live Android/mobile check and fix any deployment-only issues.

## Agreed workflow
- One task at a time; do not move to the next step until the current step is complete.
- Do not ask the user to manually edit project files or re-upload existing assets.
- No premature final ZIP and no Cloudflare upload before the final ZIP.
- Do not claim a test passed unless it was actually run and its result confirmed.
