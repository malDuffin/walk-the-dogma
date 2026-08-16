# Walk the Dogma

A 3D interactive journey through the central dogma of molecular biology.

Copy DNA into RNA, splice out junk, build a protein, latch cargo onto kinesin, and walk it to the plus end — then send dynein home. Pathology modes show how the same machinery fails (Huntington CAG expansion, splice-site errors, motor stall, nonsense stops, SMA, CFTR).

## Play

```bash
npm install
npm run dev
```

Then open the app and choose **Healthy journey** or a disease path.

## What you can do

- **Transcription** — add bases, codons, exons, and introns. DNA threads through RNA polymerase.
- **Splicing** — cut each intron; remaining exons join into mature mRNA.
- **Translation** — grow the protein necklace.
- **Cargo load** — latch the vesicle onto kinesin.
- **Kinesin walk** — ADP out → ATP in → step. Sticky planted feet. Nearby motors keep walking.
- **Delivery / dynein / recycle** — unload, walk home, hand off.
- **Mechanism lab** — freeze and scrub the ATPase cycle.
- **Pathology** — side-by-side healthy vs broken versions.

## Stack

React 19, TypeScript, Vite, TanStack Start, Three.js / React Three Fiber, Tailwind, Zustand.

## Scripts

```bash
npm run dev
npm run build
npm run typecheck
```
