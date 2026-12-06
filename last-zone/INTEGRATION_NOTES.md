# LAST ZONE integration inside GALAXY FIRE 1

This is an isolated integration of the upstream LAST ZONE gameplay source into the existing GALAXY FIRE 1 static PWA.

- Upstream: https://github.com/ankitmahato98/LAST-ZONE
- Audited source mirror/fork: https://github.com/stateloop-connected/source-last-zone
- Imported source ref: stateloop-import
- Upstream gameplay commit: 870cc862c6ee5080a9817863cc9bfe171bded74d
- Upstream license: MIT (see LICENSE in this folder)
- Runtime: browser ES modules + import map, Three.js 0.180.0
- Entry: /last-zone/index.html

The original GALAXY FIRE 1 lobby, auth, Supabase integration, existing practice mode, assets, and service worker are preserved. The LAST ZONE engine is kept in its own directory and uses its own Three.js version; it is not merged into the existing Three.js 0.161 lobby renderer.

This first integration is a separate playable engine route from the GALAXY FIRE 1 lobby. It does NOT add online multiplayer, bots, a shrinking zone, parachute drop, match flow, voice chat, or realistic human character assets; those remain upstream gaps. No upstream Android Gradle project was copied because this repository is currently a static PWA deployment. The existing service worker caches same-origin requests on first successful fetch, but Three.js is still loaded from jsDelivr and therefore needs a network connection on first load.

No Supabase schema, credentials, or production data were changed.
