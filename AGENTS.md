# Agent instructions

These notes are for any coding agent working on this repository, regardless of vendor or editor.

## Project purpose

Walk the Dogma is a browser 3D prototype of the central dogma of molecular biology. The player copies DNA to RNA, splices the transcript, builds a protein, loads cargo onto kinesin, walks that cargo to the plus end, then sends dynein home. Pathology modes show the same machinery failing.

The in-app title is Central Dogma. The repository title is Walk the Dogma.

This prototype is **not** listed on FaceForGames.com. Do not describe it as a Face For Games site title, and do not invent an accessibility mission for it. Face For Games studio context is useful only as background: the studio makes browser games, and this repo was documented so an agent can keep developing the prototype.

Read [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) before changing gameplay, copy, scenes, or controls. Keep that file and [roadmap.md](roadmap.md) in step with the code.

GitHub is the source of truth. Lovable hosting and Lovable Cloud storage are a possible later step. They are not set up now. Keep the app easy to host elsewhere.

## Setup and verification

```bash
npm install
npm run dev
```

The dev server listens on `http://127.0.0.1:8080`.

Useful checks:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

`npm test` runs Node tests in `scripts/**/*.test.mjs`. Those tests cover scaffold helpers, not the molecular journey.

Playwright scripts such as `scripts/play-journey.mjs`, `scripts/play-pathology.mjs`, `scripts/shot-stages.mjs`, and `scripts/test-orbit.mjs` exist, but several still expect older button labels and debug globals (`window.__gameGoto`, `window.__controlsTest`) that the current `src/` tree does not define. Do not treat a failure of those scripts as proof that the live HUD is broken until you have checked the labels in `src/game/hud.tsx`.

After a gameplay or UI change, run the app and walk the affected stages. Confirm title, healthy journey, kinesin chemistry, at least one pathology path, pause, and the mechanism lab if you touched those areas.

## Architecture map

| Path | Role |
| --- | --- |
| `src/routes/index.tsx` | Full-screen game page. Mounts `World` and `Hud`. Client only (`ssr: false`). |
| `src/routes/__root.tsx` | Document shell, metadata, auth provider. Browser title: Central Dogma. |
| `src/routes/login.tsx` | Optional sign-in page. Gameplay does not require it. |
| `src/game/store.ts` | Zustand game state, stage lists, pathology copy, transcription and motor actions. |
| `src/game/World.tsx` | Canvas, keyboard bridge, audio and speech bridge, stage switch. |
| `src/game/scenes.tsx` | One scene per stage, motor rig, cameras, background NPC walkers. |
| `src/game/molecules.tsx` | Procedural molecule meshes, labels, kinesin and dynein models. |
| `src/game/path.ts` | Microtubule path sampling, stride constants, ATP pickup layout. |
| `src/game/hud.tsx` | Title, pause, pads, cycle card, lab controls, story-strip actions. |
| `src/game/audio.ts` | Web Audio tones and optional `speechSynthesis` ELI5 lines. |
| `src/game/story.ts` | Completion cards and PNG story-strip download. |
| `src/game/xr-store.ts` | Unused WebXR helper. Not imported by the running app. |
| `src/styles.css` | Tailwind theme tokens and selection / reduced-motion rules. |
| `src/lib/auth/*` | Optional Better Auth scaffold. |
| `src/lib/db.ts` | Postgres or PGLite helper used by the scaffold, not by journey state. |
| `src/lib/multiplayer/*` | Unused P2P client. No `/api/rtc` route is present. |
| `scripts/` | Migrate, smoke, brand, PWA, and Playwright helpers. |
| `migrations/0001_auth.sql` | Auth tables for the scaffold. |

Path alias: `@/` maps to `src/`.

## Key conventions

- Keep journey rules in `store.ts`. Scenes should read state and call store actions rather than inventing a second game model.
- Stage ids are the source of truth. Healthy order lives in `STAGE_ORDER`. Pathology order lives in `PATHOLOGY` and `PATHOLOGY_ORDER`.
- Cinematic stages wait for the player. Do not auto-advance transcription, splicing, translation, or the hold animations.
- Motor stages use the ADP / ATP / step cycle. Space is chemistry on those stages, not "add a base".
- Hold stages are listed in `HOLD_STAGES`. Primary input starts `acting` rather than queueing a counter tick.
- HUD button labels are part of the playable interface. If you rename one, update `docs/GAME_DESIGN.md` and any scripts that click that label.
- Procedural geometry belongs in `molecules.tsx` or `path.ts`. Avoid adding binary art unless Mal asks for it.
- Do not commit secrets, `.env` files, or generated screenshots.
- This documentation set is written in British English.

## Accessibility and privacy

The current game is played with keyboard, mouse, and touch. It does not capture camera or microphone media.

- Keep keyboard and on-screen fallbacks for every action.
- Spoken ELI5 lines are optional output through the browser speech synthesiser. The voice toggle must not start recording.
- If camera, microphone, face tracking, or hand tracking is added later, processing stays on the device. Video and audio must not leave the browser.
- Labels, mute, pause, and skip already exist. Do not remove those fallbacks to make room for a new input.
- `src/game/xr-store.ts` mentions hand tracking, but that path is not in the playable UI.

## Design doc and roadmap

When you change what the player can do, update:

1. `docs/GAME_DESIGN.md` for current behaviour, controls, and open questions.
2. `roadmap.md` for done / next / later.
3. `README.md` if run steps, controls, or the short feature list changed.

Do not write unconfirmed ideas into the design doc as if Mal had approved them. Put suggestions under "Proposed ideas (not confirmed by Mal)".

## Out of scope unless asked

- Do not add Face For Games site branding or claim a catalogue listing.
- Do not wire Lovable hosting as a requirement.
- Do not treat unused scaffold (XR, multiplayer, sign-in) as live features.
- Do not change science copy into unsourced claims. The current scenes are simplified teaching models.
