# Walk the Dogma

A 3D interactive journey through the central dogma of molecular biology.

First prototype video (19 August 2026): [watch on X](https://x.com/FaceForGames/status/2089996639343628431)

Copy DNA into RNA, splice out junk, build a protein, latch cargo onto kinesin, and walk it to the plus end, then send dynein home. Pathology modes show how the same machinery fails (Huntington CAG expansion, splice-site errors, motor stall, nonsense stops, SMA, CFTR).

The in-app title is **Central Dogma**. This prototype is not listed on FaceForGames.com.

## Play

```bash
npm install
npm run dev
```

Then open the app at `http://127.0.0.1:8080` and choose **Healthy journey** or a disease path.

## What you can do

- **Transcription**: add bases, codons, exons, and introns. DNA threads through RNA polymerase.
- **Splicing**: cut each intron; remaining exons join into mature mRNA.
- **Translation**: grow the protein necklace.
- **Cargo load**: latch the vesicle onto kinesin.
- **Kinesin walk**: ADP out, ATP in, then step. Sticky planted feet. Nearby motors keep walking.
- **Delivery / dynein / recycle**: unload, walk home, hand off.
- **Mechanism lab**: freeze and scrub the ATPase cycle.
- **Pathology**: side-by-side healthy vs broken versions.

Nothing in a stage runs until you act. Drag to orbit and scroll or pinch to zoom.

## Controls

| Input | Action |
| --- | --- |
| Space or W | Primary action on cinematic stages |
| X | Burst action, where the stage has one |
| Space on kinesin, dynein, or motor stall | ADP out, then ATP in |
| W or Up on those motor stages | Step, once ATP is seated |
| A / D or Left / Right | Steer the microtubule fork |
| C | Cycle camera on motor stages: Heads, Chase, Orbit |
| P or Escape | Pause |
| Enter, or Space after a cinematic stage completes | Continue |

On-screen buttons cover the same actions. The utility rail toggles info, scale, labels, mute, spoken ELI5 lines, and pathology split view.

The game uses keyboard, mouse, and touch. It does not use the camera or the microphone. Spoken lines are optional browser speech output.

## Stack

React 19, TypeScript, Vite, TanStack Start, Three.js / React Three Fiber, Tailwind, Zustand.

## Scripts

```bash
npm run dev
npm run build
npm run typecheck
npm run lint
npm test
```

`npm test` runs Node tests for scaffold scripts. It does not play the molecular journey.

## Documentation

- [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md): concept, controls, mechanics, current state, and open questions
- [AGENTS.md](AGENTS.md): instructions for coding agents
- [roadmap.md](roadmap.md): done, next, and later
