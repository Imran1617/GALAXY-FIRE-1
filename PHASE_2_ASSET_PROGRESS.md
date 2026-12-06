# GALAXY FIRE 1 — Phase 2 Asset Progress
Date: 2026-12-06
Branch: `experiment/rifle-axis-fit`

## Verified soldier asset integration
- Reused the existing generated open-face soldier candidate from GitHub Actions artifact `15985937679`; no second character generator or duplicate character model was created.
- Candidate source: MakeHuman-derived character assets under CC0 1.0. The included motion clips include retargeted CMU Graphics Lab Motion Capture Database animations; the source license permits commercial and non-commercial use but the motion data itself may not be resold on its own.
- Original model: 16,430,132 bytes, 153,802 triangles, 20 embedded textures, 69-bone game rig and 40 animations.
- Applied glTF-Transform Meshopt geometry/animation compression and automatic texture handling. Optimized GLB: 5,858,980 bytes (about 64.3% smaller than original).
- The separate rifle prop is attached to the existing `WeaponR` bone using the authored grip origin.
- Imported files are now in `assets/`:
  - `gf1_open_face_soldier.glb`
  - `gf1_open_face_soldier_rifle.glb`
  - `GF1_Open_Face_Soldier_LICENSE.txt`
  - `GF1_Open_Face_Soldier_SOURCE_README.txt`
- Three.js GLTFLoader verification passed with MeshoptDecoder, the weapon socket, skin, textures, and rifle idle/aim/run/reload clips.

## Existing lobby integration
- Replaced the old lobby operative source with the optimized open-face soldier and rifle prop in the existing `world-scene.js`; no duplicate lobby loader or separate character scene was added.
- Added MeshoptDecoder to the existing Three.js loader.
- Lobby idle uses `Rifle idle (low ready)`; prior animation event names are mapped to the new clip names for compatibility.
- Updated `index.html` cache-busting query and service-worker cache version. The PWA shell now includes the new soldier and rifle assets.
- Updated the lobby browser test to assert the new model name, skeleton, rifle socket, rifle prop and idle animation.

## Test evidence
- GitHub Actions run #47684118833 on commit `29d43825e24cb362c2c2b21aa31983a9ae7a8652`: **4 Playwright tests passed (37.7s)**.
- Artifact `16002605612` contains genuine browser screenshots of the lobby and guest practice page.
- Opening-lobby screenshot: `galaxy-fire-1-opening-lobby.png`.
- This is a real browser screenshot from the project, not a generated mockup.

## What is still not complete
- The island/environment is still largely primitive low-poly geometry. The soldier improvement does not make the world realistic.
- Rifle pose and hand support still need a dedicated visual fit check in the actual lobby; do not call weapon handling final.
- The lobby still has substantial HTML panel UI and is not yet a fully immersive cinematic game lobby.
- No physical Android handset performance test has been completed.
- No final ZIP or deployment has been produced.

## Phase 2 status
**IN PROGRESS — soldier asset integration checkpoint passed; environment and full visual quality gate remain open.**

Next: replace the primitive island with an original, detailed, mobile-optimized 3D environment; then verify the soldier's weapon pose in the actual lobby screenshot. Preserve the existing project and branch safeguards.


## Lobby visual checkpoint — 2026-12-06
- Reworked the existing opening lobby into a full-screen 3D stage with compact game-HUD panels, keeping Play as Guest, Login and Create Account on the opening screen.
- Reframed the camera so the full operative is visible beside the mode/map panel; removed the overlapping statistics panel from the interaction area.
- Improved tropical palm silhouettes with curved tapered fronds and central ribs.
- Switched the lobby's default pose to the available Rifle aim idle animation.
- Browser run #47690003615 on commit `4cd9c6c7d1c7bc8230c93734f74c4bbf6a475e06`: **4/4 Playwright tests passed**.
- Genuine opening-lobby screenshot artifact: `16005180024`, file `galaxy-fire-1-opening-lobby.png`.
- This is a lobby layout/camera checkpoint, not a realism gate pass. The island, rocks, vegetation and outpost still need substantial art-quality improvement; no Android handset performance test has been done.
