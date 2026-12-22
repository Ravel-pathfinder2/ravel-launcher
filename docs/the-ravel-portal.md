# The Ravel Portal — Phase 3

The launcher is the entry point to Ravel. The Codex remains the authoritative source for accounts, characters, quests, economy and permissions.

## Design

- Codex palette: obsidian `#0e0f0f`, anthracite `#181a1b`, crimson `#900b13` / `#f3545d`, warm ivory `#c6c2b9` and gold `#d9b685`.
- Original panorama in `public/ravel-portal.webp`, bundled locally and optimized for desktop; the existing customized wallpaper and minimalist theme still work.
- Sidebar navigation, editorial home page, a permanent bottom launch dock in the local launcher and a Play action in the integrated Codex header.
- Responsive layout preserves a separate scrollable content area and launch controls (including at the 900 × 620 minimum). Semantic buttons, named controls, focus styling and system reduced-motion preferences are retained.
- Source: `src/Portal.tsx`, `src/portalModel.ts`, `src/portal.css`.

## Functionality

- Characters, Adventures, Codex and Community offer links to the existing platform, including quests/calendar, personal Codex profile, factions, a consolidated Market and Artisans shortcut, and Nexus. The obsolete Resources and Crafting shortcuts in the Codex economy section are removed; the launcher's general Resources page is unchanged. Community's FAQ shortcut opens [#aide-et-support on Discord](https://discord.com/channels/565198931693404160/1221864787416449144) in the system browser.
- Official Codex routes are a fixed local allowlist. For a personalized Codex URL, links open that installation's configured entry point.
- The Codex is opened through its existing native view; external resources use the system browser. The native security policy, origin validation, isolation and storage are unchanged. No character data, Discord token or credentials are fetched by the launcher.
- Selecting a server in the dock saves the selection locally; the previous favorite still works as fallback. The character-only hub remains separate and can never be selected as a game server.
- Community news and adventures lead to the official website or the Codex. The home page does not claim to fetch live news, schedules or personalized data. A remote catalogue, authenticated feeds and Discord association are future work requiring explicitly authorized integration.
- The existing resource favorites, diagnostic centre, session controls, secure storage, custom servers, wallpaper and in-game tools are preserved.

## Validation checklist before merge / distribution

Run `npm test` and `npm run tauri:ui`. No additional packages, services or CI artifacts are needed.

Manually verify in an actual desktop build:
- 900 × 620, 1280 × 800 and 1920 × 1080; Windows scaling 125% / 150%; compact and normal navigation.
- Default illustration, custom wallpaper, minimalist appearance, reduced motion and keyboard-only navigation.
- First launch without favorite; choose server, favorite and personal server; remove selected server; return from game.
- Codex authentication as normally permitted; ensure all deep links work on the deployed official instance. Switch from Codex to Foundry via the toolbar.
- Online/offline/unknown service states and unprobed personal server, without displaying claims of confirmed playable sessions.
- No alteration to CODEXV1, permission checks or native webview policies.

A local compilation and automated tests do not replace these manual native visual checks.

## Ravel Connected — service destinations

The home page provides direct links to personal characters, quests, calendar and account settings. The public Worlds catalogue is opened at `/mondes` (the separate management area is not linked). Fixed root paths are allowed only when explicitly bundled and only for the exact official Codex entry. Personalized instances retain their configured entry point. Pages display the chosen opening mode and a browser login action for the official Codex. The integrated Codex toolbar can open its original destination in the system browser to recover from blocked external navigation, without changing its isolated session. No API data is retrieved and no authentication status is inferred from opening a link.
