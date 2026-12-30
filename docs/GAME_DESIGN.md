# Walk the Dogma: game design

Required reading before changing gameplay, scenes, copy, or controls.

This document separates three kinds of claim:

- **In the code today**: checked against the current source.
- **Stated by Mal**: public repo copy, Mal's public captions, or Face For Games site copy about the studio in general.
- **Proposed ideas (not confirmed by Mal)**: suggestions only. Do not treat them as a plan.

Walk the Dogma is **not** listed on [FaceForGames.com](https://FaceForGames.com). It is a 3D molecular biology prototype. Do not recast it as a Face For Games site title, and do not invent an accessibility purpose for it.

---

## Concept

Walk the Dogma is a browser 3D journey through the central dogma of molecular biology: DNA is copied to RNA, junk is spliced out, a protein is built, and motor proteins carry cargo along microtubules.

The in-app title is **Central Dogma**. The repository and README title is **Walk the Dogma**.

From the README:

> A 3D interactive journey through the central dogma of molecular biology.
>
> Copy DNA into RNA, splice out junk, build a protein, latch cargo onto kinesin, and walk it to the plus end, then send dynein home. Pathology modes show how the same machinery fails (Huntington CAG expansion, splice-site errors, motor stall, nonsense stops, SMA, CFTR).

The title-card copy in the HUD describes DNA as a cookbook: the cell copies one recipe, cuts junk pages, builds a protein necklace, then trucks it to the right kitchen. Each stage also has a short ELI5 line in `STAGE_META`.

### Stated by Mal

- The prototype was built for the Tiny Worlds Three.js jam. Mal described it as showing protein creation at the DNA level, and said he wants to push the 3D further and make the whole process as realistic as possible (public captions, 19 to 20 August 2026).
- The GitHub description is: "3D interactive journey through the central dogma: DNA to kinesin walk, plus rare-disease paths."
- The @FaceForGames account posted about the work. That post does not put the prototype on the Face For Games site.

Mal has not published a longer design brief for this repository.

---

## Who it is for

Mal has not named a target audience in the repo or in the public captions used here.

What the current build actually offers:

- A guided, input-gated walk through transcription, splicing, translation, cargo loading, kinesin transport, delivery, dynein return, and recycle.
- Six short pathology walk-throughs that reuse the same molecular scenes.
- A mechanism lab for scrubbing one ATPase cycle.
- Optional spoken ELI5 lines via the browser speech synthesiser.

Treat classroom, museum, or general-audience framing as an open question, not as settled intent.

---

## Core loop

Nothing in a stage advances until the player acts. The title card says: "Nothing runs until you act."

### Healthy journey

1. **Transcription.** Add bases, codons, exons, or introns. RNA polymerase stays on screen while DNA threads through it. DNA letters map to RNA (A to U, T to A, G to C, C to G) using the fixed template `ATGCGTACCGATGCTTAGGCATGCGTAC`.
2. **Splicing.** Cut each intron run. The spliceosome sits over the active intron; remaining exons join into mature mRNA.
3. **Translation.** Add amino-acid beads until the necklace reaches 16 residues.
4. **Cargo load.** Latch the vesicle onto kinesin. Adaptors grow as the vesicle docks.
5. **Kinesin walk.** Release ADP, bind ATP, then step toward the microtubule plus end. Nearby NPC motors keep walking on background tubes. ATP pickups sit beside the track.
6. **Delivery.** Unload the vesicle at the organelle.
7. **Dynein return.** Same ATP cycle, walking toward the minus end.
8. **Recycle.** Hand the motor off at the nucleus side.
9. **Complete.** A story strip of visited stages can be downloaded as a PNG.

The player can skip a stage, jump from the title to kinesin, open the mechanism lab, or pick any healthy stage from the pause menu.

### Pathology paths

Each disease path is a short, separate journey from the title screen.

| Path | What the player does | What the scene shows |
| --- | --- | --- |
| Huntington | Copy CAG, add Q, seed clumps | Repeat expansion, a longer polyQ stretch, then aggregates. Split view can show a healthy tract beside the expanded one. |
| Splice failure | Try splice | The spliceosome assembles, but the intron stays in the message. |
| Motor stall | Run the ATP cycle and try to step | ATP binds, but the head cannot complete a plant. Split view can show a healthy walk beside the stall. |
| Nonsense stop | Add amino acids | A stop appears after 6 residues. The chain is short. |
| SMA splice | Skip exon 7 | A needed exon is left out. |
| Cystic fibrosis | Fold CFTR (two actions) | The channel misfolds, then quality control degrades it. |

Huntington is the only pathology with three stages. The others are one stage each.

---

## Controls and accessibility

The playable build uses keyboard, mouse, and touch. It does not use the camera or the microphone.

### Keyboard

| Input | Effect |
| --- | --- |
| Space or W | Primary action on cinematic stages (add a base, start a hold action, and so on) |
| X | Burst action where the stage has one (codon, three amino acids, three CAG copies, and so on) |
| Space on motor stages | Chemistry action: ADP out, then ATP in |
| W or ArrowUp on motor stages | Step, once ATP is seated |
| A / D or Left / Right | Steer the microtubule fork during kinesin, dynein, and motor-stall stages |
| C | Cycle camera on motor stages: first person (labelled Heads), chase, orbit |
| P or Escape | Pause |
| Enter, or Space after a cinematic stage completes | Continue to the next stage |

### Pointer and touch

- Title buttons start the healthy journey, skip to kinesin, open the lab, or start a pathology.
- On-screen pads mirror the keyboard actions. Hold-style motor buttons capture the pointer so A, D, and Step can be held.
- Drag to orbit. Wheel or pinch to zoom. Orbit is the default camera, and it is the only camera used off the motor stages.
- Utility rail: info, scale (nano or cell), labels on motor and lab stages, mute, spoken ELI5 on or off, and split view on pathology stages.

### What is not in the playable controls

- No face tracking, hand tracking, or single-switch scheme is wired into the HUD or scenes.
- Spoken lines use `speechSynthesis`. The voice toggle does not record audio.
- `src/game/xr-store.ts` can request immersive VR or AR, including a hand-tracking flag, but nothing in the app imports that module, and the canvas is not wrapped in an XR root.
- `prefers-reduced-motion` shortens CSS animation and transition durations. The Three.js scenes still run their own frame loops.

Keep keyboard and on-screen buttons working if new inputs are added later. If camera or microphone capture is ever added, that media must stay on the device.

---

## Mechanics, levels, and content

There are no traditional levels. Progress is a stage list: `STAGE_ORDER` for the healthy path, or the chosen pathology's stage list.

### Transcription

- Cap: 32 nucleotides (`NT_CAP`).
- Exon stretch: 6 bases. Intron stretch: 8 bases.
- The stage completes at 32 bases, or at 20 or more bases once both an exon and an intron are present.
- If the player later jumps to splicing with fewer than two intron runs, the store substitutes `DEFAULT_PRE_MRNA` (three exons and two introns).

### Splicing

- A hold or tap starts one cut. The intron loops out, fades, then exons slide together.
- Each completed cut removes the first remaining intron run. The stage completes when no introns remain.

### Translation

- Healthy translation ends at 16 amino acids.
- Nonsense translation ends at `stopAt`, which starts at 6.

### Motor cycle

The live cycle is:

1. ADP seated (`adp`)
2. ADP leaving (`release`)
3. Empty pocket (`empty`)
4. ATP entering (`enter`)
5. ATP seated (`atp`)
6. Power stroke and step (`stepping`, with `stepPhase` from 0 to 1)

The HUD cycle card names six beats: ADP, Empty, ATP, Zip, Swing, Split.

- The motor starts with 4 ATP. Each pickup adds 2.
- Pickups sit at eight `t` positions along the track (`ATP_SPAWNS`).
- One visual stride is `KINESIN_STRIDE` 0.56 world units, converted to path parameter by `STEP_ALONG`. The scene labels one step as about 8 nm.
- Steering changes `branchBias` between -1 and 1. Positive bias takes the left fork in `sampleTrack`.
- Kinesin completes when `kinesinT` passes 0.96. Dynein completes when `kinesinT` falls below 0.06.
- Watch plays one cycle automatically. The lab can slow-play or scrub the same cycle with `labToPose`.

On the motor-stall path the same chemistry runs, but a finished step does not advance the motor along a path. The head twitches and the HUD reports a stall.

### Hold stages

These stages treat the primary action as a timed animation rather than a single counter tick: splicing, cargo, delivery, recycle, splice failure, SMA splice, and CFTR fold.

CFTR fold is two beats: the first action flags the misfold, the second degrades the channel.

### Mechanism lab

- Opened from the title, the pause card, or the cycle card.
- Slider and phase chips scrub `labPhase` from 0 to 1.
- Slow play advances the phase while `labPlaying` is true.
- Whole / Lead / Trail buttons write `labFocus` in the store. The lab scene does not currently read `labFocus`, so those buttons do not change the 3D framing.

### Story strip

On completion, or from pause, the player can download a PNG strip of visited stages plus the closing copy for that path. The canvas header reads "CENTRAL DOGMA · STORY STRIP".

### Scale and split view

- Nano scale is the default. Cell scale draws a large translucent shell and pulls the camera back.
- The scale panel lists 8 nm (one step), 80 nm (kinesin), 200 nm (vesicle), and 10 µm (a cell).
- Split view is available on pathology stages. The HUD caption is "Left healthy · right disease".

---

## Look and feel

- Background `#07080c`, with fog from 32 to 96 units.
- Surfaces use `#12141a` and `#1a1d24`. Text is `#eceef1`. ATP accents are teal `#7ec8c0`. Pathology accents are warm `#c4a574`.
- Display type is Palatino / Iowan Old Style. UI labels are monospace. Body text is Segoe UI / system sans.
- Molecules use physical materials, clearcoat, and optional see-through enzyme blobs with a fresnel rim.
- DNA bases are colour-coded: A rose, T blue, U lighter blue, G green, C gold.
- Exon beads are rose; intron beads are olive.
- Microtubules are instanced violet and gold tubulin dimers, 13 protofilaments.
- Sound is synthesised in the browser: bind, zipper, swing, plant, hydrolyse, collect, and a short UI tick. There is no music bed.
- Optional ELI5 speech uses `en-US` at rate 1.02.

The models are stylised teaching models, not atomic structures.

---

## What the prototype implements today

| Feature | In the code today |
| --- | --- |
| Healthy eight-stage journey | Yes |
| Six pathology paths | Yes |
| Mechanism lab scrub and slow play | Yes |
| Split healthy / disease view | Yes, on pathology stages |
| Nano / cell scale toggle | Yes |
| Molecule labels, with a toggle on motor and lab stages | Yes |
| Mute and optional spoken ELI5 | Yes |
| Story-strip PNG download | Yes |
| Keyboard, mouse, and touch | Yes |
| Camera or microphone input | No |
| Face For Games site listing | No |
| WebXR session in the running app | No. Helper module and dependency only |
| Multiplayer | No. Unused P2P client module only |
| Saved journey progress | No. Zustand state resets with the page |
| Sign-in | Optional UI exists. Gameplay does not depend on it |

Auth, PGLite / Postgres helpers, and the P2P module come from the app scaffold around the game. The journey itself is client-side React Three Fiber.

---

## Intended design versus current state

**Stated by Mal:** push the 3D further, and make the whole process as realistic as possible.

**In the code today:** readable, stylised 3D scenes for each stage, with a more detailed kinesin and dynein cycle than the earlier cinematic stages. Several scaffold pieces are present but unused: XR helpers, multiplayer client, and sign-in that does not save the journey.

Mal has not stated a target feature list beyond more realistic 3D. Anything else belongs in open questions or in the proposed-ideas section below.

---

## Known differences between versions

Git history on `main` has three commits, all from August 2026:

1. Initial commit: the full journey, pathology modes, HUD, audio, and scaffold.
2. Add WebXR core and `stepFromT` for continuous kinesin steps. The commit adds `src/game/xr-store.ts`. The current tree has no `stepFromT` helper; motor steps use `stepPhase` and `STEP_ALONG`.
3. Add the `@react-three/xr` dependency.

Other naming and tooling differences:

- Repository name: Walk the Dogma. Browser title and HUD: Central Dogma.
- Some Playwright scripts still look for older labels such as "Begin journey", "Skip stage", and "Accelerate", and they call `window.__gameGoto` and `window.__controlsTest`. Those globals are not defined in the current `src/` tree. `npm test` only runs the Node tests under `scripts/`.
- The login page says "Save is local. Sign-in is optional." The game store does not persist progress to local storage.

There is only one public code line in this repository. There is no second maintained game version in-tree.

---

## Where the game is aiming to end up

**Stated by Mal:** more realistic 3D of the same molecular process.

**Not stated:** multiplayer, VR shipping, site listing, classroom packaging, extra diseases, accounts, or a Face For Games control scheme.

Face For Games site copy says studio prototypes will be developed further over time, and that multiplayer will be added where it fits. That sentence is about the studio catalogue. It is not a stated plan for Walk the Dogma.

---

## Proposed ideas (not confirmed by Mal)

These are suggestions for later discussion. They are not a roadmap commitment.

- Replace stylised enzyme blobs with more anatomical polymerase, spliceosome, ribosome, kinesin, and dynein forms, if Mal wants the realism pass to start there.
- Drive the lab camera from the existing Whole / Lead / Trail buttons.
- Expose a small debug bridge so the existing Playwright scripts can jump stages again, or rewrite those scripts against the current HUD labels.
- Decide whether unused scaffold (XR helpers, P2P client, optional sign-in) should stay, be wired up, or be removed.
- Add a reduced-motion path that also slows or simplifies scene animation, not only CSS transitions.

---

## Open questions for Mal

1. Should this stay a Tiny Worlds jam prototype, become a longer personal project, or later join the Face For Games catalogue? It is not on the site today.
2. What does "as realistic as possible" mean for the next pass: shapes, timing, copy, scale, or all of those?
3. Who should the piece address: students, a general audience, or jam visitors?
4. Should the public name be Walk the Dogma or Central Dogma?
5. Are the six pathology paths staying, and should any of them go deeper than a single failure beat?
6. Was WebXR meant to become a playable mode, or only an experiment? Hand tracking is flagged in the unused XR store.
7. Should sign-in or saved progress exist at all? The login page mentions a local save that the game does not implement.
8. Is multiplayer wanted here? The P2P module is unused scaffold.
9. Should spoken ELI5 lines stay, and should they use British English to match the rest of the copy?
10. Where should the prototype be hosted? GitHub is the source of truth. Lovable hosting is not set up.
11. Should the stale Playwright scripts be repaired as part of later work?
12. Any science-review constraints, such as which simplifications must stay labelled as simplified?

---

## Related docs

- [README](../README.md)
- [AGENTS.md](../AGENTS.md)
- [Roadmap](../roadmap.md)
