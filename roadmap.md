# Roadmap

Walk the Dogma is a Tiny Worlds Three.js jam prototype. Mal has said he wants to push the 3D further and make the process as realistic as possible. He has not published a longer feature plan for this repository.

Items below are split into what the code already does, what follows from that stated aim, and later questions that still need Mal's decision.

## Done

- Healthy journey: transcription, splicing, translation, cargo load, kinesin walk, delivery, dynein return, recycle.
- Six pathology paths: Huntington, splice failure, motor stall, nonsense stop, SMA splice, cystic fibrosis.
- Mechanism lab with cycle scrub and slow play.
- Keyboard, mouse, and touch controls, including on-screen pads.
- Orbit camera, plus Heads / Chase / Orbit on motor stages.
- Optional spoken ELI5 lines, mute, labels, scale view, and pathology split view.
- Story-strip PNG download.
- Stylised procedural 3D molecules, microtubules, kinesin, and dynein.
- Unused scaffolds present in the tree: WebXR helper, P2P client, optional sign-in.

## Next

These follow Mal's stated aim of more realistic 3D. They are not a dated plan.

- Increase molecular realism in the existing stages, starting with the structures the player watches most closely: polymerase, spliceosome, ribosome, kinesin, and dynein.
- Keep the healthy path and pathology paths scientifically readable while that visual pass happens.
- Keep the design doc honest about which models are still simplified.

## Later

These need a decision from Mal before anyone treats them as work.

- Whether Walk the Dogma stays a jam prototype or continues as a longer project.
- Whether it should ever be listed with Face For Games titles. It is not on the site now.
- Whether unused XR, multiplayer, or sign-in scaffold should be wired up or removed.
- Whether journey progress should be saved. The login page mentions a local save that the game does not implement.
- Whether the Playwright scripts should be updated to the current HUD labels.
- Hosting. GitHub is the source of truth. Lovable hosting is not set up.

## Proposed ideas (not confirmed by Mal)

- Make the lab Whole / Lead / Trail buttons change the camera.
- Add a reduced-motion path for scene animation, not only CSS transitions.
- Repair or replace the stale Playwright helpers so agents can smoke-test stages again.
