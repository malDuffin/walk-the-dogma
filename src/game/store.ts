import { create } from "zustand";

export type HealthyStage =
  | "transcription"
  | "splicing"
  | "translation"
  | "cargo"
  | "kinesin"
  | "delivery"
  | "dynein"
  | "recycle";

export type PathologyStage =
  | "hd_cag"
  | "hd_polyq"
  | "hd_aggregate"
  | "spl_fail"
  | "mot_fail"
  | "ns_translate"
  | "sma_splice"
  | "cf_fold";

export type PathologyId = "huntington" | "splice" | "motor" | "nonsense" | "sma" | "cf";
export type Stage = "title" | HealthyStage | PathologyStage | "complete" | "lab";
export type CamMode = "firstPerson" | "chase" | "orbit";
export type MotorBeat = "adp" | "release" | "empty" | "enter" | "atp";
export type RnaKind = "exon" | "intron";
export type LabFocus = "whole" | "lead" | "trail";
export type OpenPanel = "info" | "scale" | "split" | "cycle" | null;
export type ScaleView = "nano" | "cell";

export const STAGE_ORDER: HealthyStage[] = [
  "transcription",
  "splicing",
  "translation",
  "cargo",
  "kinesin",
  "delivery",
  "dynein",
  "recycle",
];

export const PATHOLOGY_ORDER: PathologyId[] = ["huntington", "splice", "motor", "nonsense", "sma", "cf"];

export const PATHOLOGY: Record<
  PathologyId,
  { id: PathologyId; label: string; kicker: string; blurb: string; stages: PathologyStage[] }
> = {
  huntington: {
    id: "huntington",
    label: "Huntington",
    kicker: "CAG",
    blurb: "CAG repeats expand until the protein clumps.",
    stages: ["hd_cag", "hd_polyq", "hd_aggregate"],
  },
  splice: {
    id: "splice",
    label: "Splice failure",
    kicker: "Intron",
    blurb: "A splice-site change keeps the intron in the message.",
    stages: ["spl_fail"],
  },
  motor: {
    id: "motor",
    label: "Motor stall",
    kicker: "Stall",
    blurb: "The kinesin cannot complete a step.",
    stages: ["mot_fail"],
  },
  nonsense: {
    id: "nonsense",
    label: "Nonsense stop",
    kicker: "Stop",
    blurb: "A premature stop shortens the protein.",
    stages: ["ns_translate"],
  },
  sma: {
    id: "sma",
    label: "SMA splice",
    kicker: "SMN2",
    blurb: "Exon 7 is skipped; SMN is unstable.",
    stages: ["sma_splice"],
  },
  cf: {
    id: "cf",
    label: "Cystic fibrosis",
    kicker: "CFTR",
    blurb: "CFTR misfolds and is shredded in the ER.",
    stages: ["cf_fold"],
  },
};

type StageMeta = {
  label: string;
  kicker: string;
  blurb: string;
  eli5: string;
  parts?: string[];
};

export const STAGE_META: Record<Stage, StageMeta> = {
  title: {
    label: "Central Dogma",
    kicker: "Start",
    blurb: "Gene to protein.",
    eli5: "DNA is a cookbook. The cell copies a recipe, cuts junk, builds a protein, then trucks it where it is needed.",
  },
  transcription: {
    label: "Transcription",
    kicker: "DNA → pre-mRNA",
    blurb: "Add a DNA letter — or a whole codon.",
    eli5: "RNA polymerase reads DNA and writes a matching RNA copy, letter by letter.",
  },
  splicing: {
    label: "Splicing",
    kicker: "pre-mRNA → mRNA",
    blurb: "Tap Splice intron. Cut each junk page — there are a few — then the recipe pages join.",
    eli5: "The first RNA copy is messy. Leftover junk (introns) is mixed with the real recipe (exons). Cut each junk stretch, then tape the good pages together.",
  },
  translation: {
    label: "Translation",
    kicker: "mRNA → protein",
    blurb: "Tap to add an amino acid to the growing chain.",
    eli5: "The ribosome reads the RNA three letters at a time and strings amino acids into a protein necklace.",
  },
  cargo: {
    label: "Cargo load",
    kicker: "Motor + vesicle",
    blurb: "Tap Latch cargo. The vesicle drops onto the kinesin and adaptors lock on.",
    eli5: "The new protein is packed in a bubble and hooked to a walking motor.",
  },
  kinesin: {
    label: "Kinesin walk",
    kicker: "Plus-end run",
    blurb: "ADP out, ATP in, then step toward the plus end.",
    eli5: "Kinesin walks toward the plus end of the microtubule, carrying the package outward.",
  },
  delivery: {
    label: "Delivery",
    kicker: "Unload",
    blurb: "Dock and hand the vesicle to the organelle.",
    eli5: "The package is dropped off at the right kitchen.",
  },
  dynein: {
    label: "Dynein return",
    kicker: "Minus-end run",
    blurb: "Walk the empty motor home toward the minus end.",
    eli5: "Dynein walks the other way — back toward the nucleus.",
  },
  recycle: {
    label: "Recycle",
    kicker: "Hand off",
    blurb: "Hand cargo back at the minus end.",
    eli5: "At home base the empty motor is reset for another trip.",
  },
  lab: {
    label: "Mechanism lab",
    kicker: "ATPase",
    blurb: "Scrub the ATPase cycle. Orbit a head.",
    eli5: "Freeze one step of the walk and look at a single head.",
  },
  complete: {
    label: "Complete",
    kicker: "Done",
    blurb: "The story is finished.",
    eli5: "You walked the path from gene to delivery.",
  },
  hd_cag: {
    label: "CAG expansion",
    kicker: "Repeats",
    blurb: "Tap Copy CAG. Extra CAG letters pile up.",
    eli5: "The copy machine stutters on CAG and writes the word too many times.",
    parts: ["CAG codon — the stuttering word", "Repeat tract — a growing run of CAGs"],
  },
  hd_polyq: {
    label: "polyQ stretch",
    kicker: "Glutamine",
    blurb: "Tap Add Q. Extra glutamines make a sticky tail.",
    eli5: "Those extra letters become extra sticky beads on the protein.",
  },
  hd_aggregate: {
    label: "Aggregates",
    kicker: "Clumps",
    blurb: "Tap Seed clump. Expanded polyQ misfolds and inclusions grow.",
    eli5: "Sticky proteins pile into toxic clumps the cell cannot clear.",
  },
  spl_fail: {
    label: "Failed splice",
    kicker: "Intron kept",
    blurb: "Tap Try splice. The machine assembles — but the intron is not cut out.",
    eli5: "The cut mark is missing, so junk stays in the recipe.",
    parts: ["Intron — junk that should be cut", "Bad splice site — missing cut mark", "Wrong isoform — a garbled recipe"],
  },
  mot_fail: {
    label: "Motor stall",
    kicker: "No step",
    blurb: "ATP binds, but the head cannot throw.",
    eli5: "The walker is stuck. The package never arrives.",
  },
  ns_translate: {
    label: "Premature stop",
    kicker: "Nonsense",
    blurb: "Tap to add beads. A red stop appears too soon.",
    eli5: "A stop sign shows up in the middle of the recipe. The necklace is short.",
  },
  sma_splice: {
    label: "Exon 7 skip",
    kicker: "SMN2",
    blurb: "Tap Skip exon 7. A needed page is left out.",
    eli5: "One important page is skipped, so the survival protein is weak.",
  },
  cf_fold: {
    label: "CFTR fold",
    kicker: "ER misfold",
    blurb: "Tap Fold CFTR. The channel is made, misfolds in the ER, and is shredded.",
    eli5: "The channel is built wrong, so quality control throws it away.",
  },
};

export const COMPLETE_COPY: Record<PathologyId | "healthy", { kicker: string; title: string; body: string }> = {
  healthy: {
    kicker: "Healthy path",
    title: "Journey complete",
    body: "DNA became RNA, junk was cut, a protein was built, and kinesin walked it out. Dynein brought the empty motor home.",
  },
  huntington: {
    kicker: "Huntington",
    title: "Huntington mechanism",
    body: "CAG expansion becomes a polyQ tail that clumps. Downstream transport fails even when the motor itself is intact.",
  },
  splice: {
    kicker: "Isoform",
    title: "Splicing gone wrong",
    body: "A single splice-site change can keep an intron in the message. The isoform is wrong even when every other step is intact.",
  },
  motor: {
    kicker: "Stall",
    title: "Processivity broken",
    body: "Without a completed power stroke the motor lets go. Cargo never reaches the plus end.",
  },
  nonsense: {
    kicker: "Truncation",
    title: "Truncated product",
    body: "A premature stop codon releases a short peptide that is usually destroyed.",
  },
  sma: {
    kicker: "SMA",
    title: "SMN2 skips exon 7",
    body: "A silent change weakens the exon-7 splice enhancer. The truncated SMN protein is unstable — motor neurons lose survival signal.",
  },
  cf: {
    kicker: "CFTR",
    title: "Destroyed in the ER",
    body: "The channel is translated, then quality control flags the fold. The proteasome degrades it. The plasma membrane stays empty of CFTR.",
  },
};

export const NT_CAP = 32;
export const EXON_LEN = 6;
export const INTRON_LEN = 8;
export const DEFAULT_PRE_MRNA: RnaKind[] = [
  "exon", "exon", "exon", "exon", "exon",
  "intron", "intron", "intron", "intron", "intron", "intron",
  "exon", "exon", "exon", "exon", "exon",
  "intron", "intron", "intron", "intron", "intron", "intron",
  "exon", "exon", "exon", "exon", "exon",
];

export const DNA_TEMPLATE = "ATGCGTACCGATGCTTAGGCATGCGTAC";

export const HOLD_STAGES: Stage[] = [
  "splicing",
  "cargo",
  "delivery",
  "recycle",
  "spl_fail",
  "sma_splice",
  "cf_fold",
];

const MOTOR_STAGES: Stage[] = ["kinesin", "dynein", "mot_fail"];
const PATHOLOGY_STAGES: Stage[] = [
  "hd_cag",
  "hd_polyq",
  "hd_aggregate",
  "spl_fail",
  "mot_fail",
  "ns_translate",
  "sma_splice",
  "cf_fold",
];

export function isMotorStage(stage: Stage) {
  return MOTOR_STAGES.includes(stage);
}
export function isPathologyStage(stage: Stage) {
  return PATHOLOGY_STAGES.includes(stage);
}
export function isHoldStage(stage: Stage) {
  return HOLD_STAGES.includes(stage);
}
export function isHeld(keys: Record<string, boolean>, ...codes: string[]) {
  return codes.some((c) => keys[c]);
}

export const CYCLE_STEPS = [
  { id: "adp", label: "ADP", eli5: "Used ADP is sitting in the pocket." },
  { id: "empty", label: "Empty", eli5: "The pocket is empty, ready for the next ATP." },
  { id: "bind", label: "ATP", eli5: "Fresh ATP clicks into the empty pocket." },
  { id: "zipper", label: "Zip", eli5: "The neck linker zips onto the head — that throw is the step." },
  { id: "swing", label: "Swing", eli5: "The free head swings forward and plants." },
  { id: "hydro", label: "Split", eli5: "ATP is split. The planted foot stays stuck." },
] as const;

export type CycleId = (typeof CYCLE_STEPS)[number]["id"];

export function kinesinCycle(motorBeat: MotorBeat, stepping: boolean, stepPhase: number): CycleId {
  if (stepping) {
    if (stepPhase < 0.32) return "zipper";
    if (stepPhase < 0.82) return "swing";
    return "hydro";
  }
  if (motorBeat === "atp" || motorBeat === "enter") return "bind";
  if (motorBeat === "empty" || motorBeat === "release") return "empty";
  return "adp";
}

export function labToPose(phase: number) {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.18) return { id: "adp" as CycleId, stepPhase: 0, atpBound: false, motorBeat: "adp" as MotorBeat, nucPhase: 0 };
  if (p < 0.36) return { id: "empty" as CycleId, stepPhase: 0, atpBound: false, motorBeat: "release" as MotorBeat, nucPhase: (p - 0.18) / 0.18 };
  if (p < 0.48) return { id: "empty" as CycleId, stepPhase: 0, atpBound: false, motorBeat: "empty" as MotorBeat, nucPhase: 1 };
  if (p < 0.64) return { id: "bind" as CycleId, stepPhase: 0, atpBound: true, motorBeat: "enter" as MotorBeat, nucPhase: (p - 0.48) / 0.16 };
  if (p < 0.78) return { id: "zipper" as CycleId, stepPhase: ((p - 0.64) / 0.14) * 0.32, atpBound: true, motorBeat: "atp" as MotorBeat, nucPhase: 1 };
  if (p < 0.92) return { id: "swing" as CycleId, stepPhase: 0.32 + ((p - 0.78) / 0.14) * 0.5, atpBound: true, motorBeat: "atp" as MotorBeat, nucPhase: 1 };
  return { id: "hydro" as CycleId, stepPhase: 0.82 + ((p - 0.92) / 0.08) * 0.18, atpBound: true, motorBeat: "atp" as MotorBeat, nucPhase: 1 };
}

function intronRuns(kinds: RnaKind[]) {
  let n = 0;
  for (let i = 0; i < kinds.length; i++) {
    if (kinds[i] === "intron" && kinds[i - 1] !== "intron") n++;
  }
  return n;
}

type GameState = {
  stage: Stage;
  started: boolean;
  paused: boolean;
  progress: number;
  lastMessage: string;
  stageComplete: boolean;
  stageList: Stage[];
  visited: Stage[];
  pathology: PathologyId | null;
  camMode: CamMode;
  keys: Record<string, boolean>;
  nucleotides: number;
  rnaKinds: RnaKind[];
  pendingKind: RnaKind;
  processLeft: number;
  processGap: number;
  acting: boolean;
  intronRemoved: boolean;
  aminoAcids: number;
  cargoAttached: boolean;
  kinesinT: number;
  kinesinYaw: number;
  branchBias: number;
  atp: number;
  atpBound: boolean;
  motorBeat: MotorBeat;
  nucPhase: number;
  stepping: boolean;
  stepPhase: number;
  autoPlay: boolean;
  collected: Record<string, boolean>;
  delivered: boolean;
  recycled: boolean;
  labPhase: number;
  labPlaying: boolean;
  labFocus: LabFocus;
  labReturn: Stage | null;
  scaleView: ScaleView;
  splitView: boolean;
  muted: boolean;
  voiceOn: boolean;
  showLabels: boolean;
  openPanel: OpenPanel;
  cagCount: number;
  polyQ: number;
  aggregates: number;
  stopAt: number;
  exonSkipped: boolean;
  misfolded: boolean;
  degraded: boolean;
  setKey: (code: string, down: boolean) => void;
  start: () => void;
  startPathology: (id: PathologyId) => void;
  goto: (stage: Stage) => void;
  nextStage: () => void;
  reset: () => void;
  togglePause: () => void;
  setCam: (cam: CamMode) => void;
  watchCycle: () => void;
  openLab: () => void;
  exitLab: () => void;
  setLabPhase: (p: number) => void;
  scrubLabPhase: (p: number) => void;
  toggleLabPlay: () => void;
  setLabFocus: (f: LabFocus) => void;
  setScaleView: (v: ScaleView) => void;
  toggleSplit: () => void;
  toggleMute: () => void;
  toggleVoice: () => void;
  setOpenPanel: (p: OpenPanel) => void;
  toggleLabels: () => void;
  queueProcess: (count: number, gap?: number) => void;
  consumeProcess: () => void;
  startAct: () => void;
  firePrimary: () => void;
  fireBurst: () => void;
  fireExon: () => void;
  fireIntron: () => void;
  addNucleotide: () => void;
  splice: () => void;
  addAmino: () => void;
  attachCargo: () => void;
  setBranchBias: (b: number) => void;
  setKinesinYaw: (y: number) => void;
  setProgress: (p: number) => void;
  setMessage: (msg: string) => void;
  setNucPhase: (p: number) => void;
  chemAction: () => boolean;
  releaseAdp: () => boolean;
  bindAtp: () => boolean;
  beginStep: () => boolean;
  finishStep: (gain: number) => void;
  finishRelease: () => void;
  finishEnter: () => void;
  collectAtp: (id: string, n?: number) => void;
  deliver: () => void;
  recycle: () => void;
  addCag: () => void;
  addPolyQ: () => void;
  addAggregate: () => void;
  failSplice: () => void;
  hitStop: () => void;
  skipExon: () => void;
  misfoldProtein: () => void;
  degradeProtein: () => void;
};

function motorDefaults(stage: Stage) {
  return {
    kinesinT: stage === "dynein" ? 0.92 : 0.08,
    kinesinYaw: 0,
    branchBias: 0,
    atp: 4,
    atpBound: false,
    motorBeat: "adp" as MotorBeat,
    nucPhase: 0,
    stepping: false,
    stepPhase: 0,
    autoPlay: false,
    collected: {} as Record<string, boolean>,
  };
}

const initial = {
  stage: "title" as Stage,
  started: false,
  paused: false,
  progress: 0,
  lastMessage: STAGE_META.title.blurb,
  stageComplete: false,
  stageList: [] as Stage[],
  visited: [] as Stage[],
  pathology: null as PathologyId | null,
  camMode: "orbit" as CamMode,
  keys: {} as Record<string, boolean>,
  nucleotides: 0,
  rnaKinds: [] as RnaKind[],
  pendingKind: "exon" as RnaKind,
  processLeft: 0,
  processGap: 0.22,
  acting: false,
  intronRemoved: false,
  aminoAcids: 0,
  cargoAttached: false,
  delivered: false,
  recycled: false,
  labPhase: 0.2,
  labPlaying: false,
  labFocus: "whole" as LabFocus,
  labReturn: null as Stage | null,
  scaleView: "nano" as ScaleView,
  splitView: false,
  muted: false,
  voiceOn: false,
  showLabels: true,
  openPanel: null as OpenPanel,
  cagCount: 22,
  polyQ: 8,
  aggregates: 1,
  stopAt: 6,
  exonSkipped: false,
  misfolded: false,
  degraded: false,
  ...motorDefaults("kinesin"),
};

export const useGame = create<GameState>((set, get) => ({
  ...initial,
  setKey: (code, down) => set((s) => ({ keys: { ...s.keys, [code]: down } })),
  start: () =>
    set({
      ...initial,
      started: true,
      stage: "transcription",
      camMode: "orbit",
      pathology: null,
      stageList: STAGE_ORDER as unknown as Stage[],
      lastMessage: "Add a DNA letter — or a whole codon.",
      visited: ["transcription"],
    }),
  startPathology: (id) => {
    const track = PATHOLOGY[id];
    const first = track.stages[0]!;
    set({
      ...initial,
      started: true,
      pathology: id,
      stageList: track.stages as unknown as Stage[],
      stage: first,
      lastMessage: STAGE_META[first].blurb,
      visited: [first],
      ...motorDefaults(first),
    });
  },
  goto: (stage) =>
    set((s) => {
      const jumpingHealthy = (STAGE_ORDER as readonly string[]).includes(stage) && !s.stageList.includes(stage);
      return {
        stage,
        started: stage !== "title",
        paused: false,
        progress: 0,
        lastMessage: STAGE_META[stage].blurb,
        delivered: false,
        recycled: false,
        stageComplete: false,
        acting: false,
        processLeft: 0,
        nucleotides:
          stage === "transcription"
            ? 0
            : stage === "splicing" || stage === "translation"
              ? Math.max(s.nucleotides, s.rnaKinds.length)
              : s.nucleotides,
        rnaKinds:
          stage === "transcription"
            ? s.stage === "transcription"
              ? s.rnaKinds
              : []
            : stage === "splicing"
              ? s.rnaKinds.length && intronRuns(s.rnaKinds) >= 2
                ? s.rnaKinds
                : DEFAULT_PRE_MRNA
              : stage === "translation"
                ? s.rnaKinds.length
                  ? s.rnaKinds
                  : DEFAULT_PRE_MRNA
                : s.rnaKinds,
        pendingKind: "exon" as RnaKind,
        intronRemoved: false,
        aminoAcids: stage === "translation" || stage === "ns_translate" ? 0 : s.aminoAcids,
        cargoAttached: stage === "cargo" ? false : s.cargoAttached,
        camMode: isMotorStage(stage) ? s.camMode : "orbit",
        stageList: jumpingHealthy ? (STAGE_ORDER as unknown as Stage[]) : s.stageList,
        visited: s.visited.includes(stage) || stage === "title" ? s.visited : [...s.visited, stage],
        pathology: jumpingHealthy ? null : s.pathology,
        ...motorDefaults(stage),
      };
    }),
  nextStage: () => {
    const { stage, stageList } = get();
    const list = stageList.length ? stageList : STAGE_ORDER;
    const i = list.indexOf(stage);
    if (i < 0) {
      if (stage === "title" || stage === "complete") {
        get().start();
        return;
      }
      get().goto("complete");
      return;
    }
    if (i >= list.length - 1) {
      const s = get();
      const last = s.stage;
      const visited = s.visited.includes(last) ? s.visited : [...s.visited, last];
      set({
        stage: "complete",
        progress: 1,
        stageComplete: false,
        lastMessage: "Stage complete.",
        visited,
      });
      return;
    }
    get().goto(list[i + 1]!);
  },
  reset: () => set({ ...initial }),
  togglePause: () => set((s) => ({ paused: !s.paused })),
  setCam: (camMode) => set({ camMode }),
  watchCycle: () => {
    const s = get();
    if (!isMotorStage(s.stage) || s.paused || s.stageComplete) return;
    if (s.stepping) return;
    set({ autoPlay: true, lastMessage: "Watching one ATPase cycle…" });
  },
  openLab: () =>
    set((s) => ({
      stage: "lab",
      started: true,
      paused: false,
      labReturn: s.stage === "lab" ? s.labReturn : s.stage,
      labPhase: s.labPhase,
      camMode: "orbit",
      labPlaying: false,
      lastMessage: "Scrub the ATPase cycle. Orbit a head.",
    })),
  exitLab: () =>
    set((s) => ({
      stage: s.labReturn && s.labReturn !== "lab" ? s.labReturn : "kinesin",
      labReturn: null,
      labPlaying: false,
      lastMessage: "Back from the lab.",
    })),
  setLabPhase: (labPhase) => set({ labPhase: Math.max(0, Math.min(1, labPhase)) }),
  scrubLabPhase: (labPhase) => set({ labPhase: Math.max(0, Math.min(1, labPhase)), labPlaying: false }),
  toggleLabPlay: () => set((s) => ({ labPlaying: !s.labPlaying })),
  setLabFocus: (labFocus) => set({ labFocus }),
  setScaleView: (scaleView) => set({ scaleView }),
  toggleSplit: () => set((s) => ({ splitView: !s.splitView })),
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  toggleVoice: () => set((s) => ({ voiceOn: !s.voiceOn })),
  setOpenPanel: (p) => set((s) => ({ openPanel: s.openPanel === p ? null : p })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  queueProcess: (count, gap) =>
    set((s) => {
      if (s.stageComplete || s.paused || s.processLeft > 0 || s.acting) return s;
      return { processLeft: Math.max(1, count), processGap: gap ?? (count >= 3 ? 0.07 : 0.22) };
    }),
  consumeProcess: () =>
    set((s) => ({
      processLeft: s.stageComplete ? 0 : Math.max(0, s.processLeft - 1),
    })),
  startAct: () =>
    set((s) => {
      if (s.stageComplete || s.paused || s.acting) return s;
      return { acting: true };
    }),
  firePrimary: () => {
    const s = get();
    if (s.stageComplete || s.paused || isMotorStage(s.stage) || s.stage === "lab") return;
    if (isHoldStage(s.stage)) s.startAct();
    else {
      set({ pendingKind: "exon" });
      s.queueProcess(1, 0.22);
    }
  },
  fireBurst: () => {
    const s = get();
    if (s.stageComplete || s.paused || isMotorStage(s.stage) || s.stage === "lab") return;
    if (isHoldStage(s.stage)) return;
    set({ pendingKind: "exon" });
    s.queueProcess(3, 0.07);
  },
  fireExon: () => {
    const s = get();
    if (s.stageComplete || s.paused || s.processLeft > 0) return;
    const n = Math.min(EXON_LEN, NT_CAP - s.nucleotides);
    if (n <= 0) return;
    set({ pendingKind: "exon" });
    s.queueProcess(n, 0.08);
  },
  fireIntron: () => {
    const s = get();
    if (s.stageComplete || s.paused || s.processLeft > 0) return;
    const n = Math.min(INTRON_LEN, NT_CAP - s.nucleotides);
    if (n <= 0) return;
    set({ pendingKind: "intron" });
    s.queueProcess(n, 0.08);
  },
  addNucleotide: () =>
    set((s) => {
      if (s.nucleotides >= NT_CAP) return s;
      const nucleotides = s.nucleotides + 1;
      const dna = DNA_TEMPLATE[(nucleotides - 1) % DNA_TEMPLATE.length] ?? "A";
      const rna = { A: "U", T: "A", G: "C", C: "G" }[dna] ?? "N";
      const kind = s.pendingKind;
      const rnaKinds = [...s.rnaKinds, kind];
      const hasExon = rnaKinds.includes("exon");
      const hasIntron = rnaKinds.includes("intron");
      const done = nucleotides >= NT_CAP || (nucleotides >= 20 && hasExon && hasIntron);
      const region = kind === "intron" ? "intron" : "exon";
      return {
        nucleotides,
        rnaKinds,
        progress: Math.min(1, nucleotides / 24),
        lastMessage: done
          ? hasExon && hasIntron
            ? "pre-mRNA ready: recipe pages and junk pages. Continue to splice."
            : "Copy finished. The RNA strip can leave. Continue when ready."
          : `DNA ${dna} → RNA ${rna}   · ${region}`,
        stageComplete: done,
      };
    }),
  splice: () =>
    set((s) => {
      const kinds = [...s.rnaKinds];
      const start = kinds.findIndex((k) => k === "intron");
      if (start < 0) {
        return {
          intronRemoved: true,
          progress: 1,
          stageComplete: true,
          acting: false,
          lastMessage: "All junk is out. Mature mRNA — exons only.",
        };
      }
      let end = start;
      while (end < kinds.length && kinds[end] === "intron") end++;
      kinds.splice(start, end - start);
      const left = kinds.filter((k) => k === "intron").length;
      const done = left === 0;
      return {
        rnaKinds: kinds,
        intronRemoved: done,
        progress: done ? 1 : Math.min(0.92, s.progress + 0.45),
        stageComplete: done,
        acting: false,
        lastMessage: done
          ? "Last intron out. The recipe pages are taped together."
          : "One intron looped out. Tap again to cut the next junk page.",
      };
    }),
  addAmino: () =>
    set((s) => {
      if (s.stage === "ns_translate") {
        const aminoAcids = Math.min(s.stopAt, s.aminoAcids + 1);
        const hit = aminoAcids >= s.stopAt;
        return {
          aminoAcids,
          progress: aminoAcids / s.stopAt,
          lastMessage: hit
            ? "Red light too soon. The necklace is short — usually thrown away."
            : `Bead ${aminoAcids}… a stop sign is coming up.`,
          stageComplete: hit,
        };
      }
      const aminoAcids = Math.min(16, s.aminoAcids + 1);
      return {
        aminoAcids,
        progress: aminoAcids / 16,
        lastMessage:
          aminoAcids >= 16
            ? "Necklace finished and released. Continue when ready."
            : `Adding bead ${aminoAcids} to the protein necklace`,
        stageComplete: aminoAcids >= 16,
      };
    }),
  attachCargo: () =>
    set({
      cargoAttached: true,
      progress: 1,
      stageComplete: true,
      acting: false,
      lastMessage: "Vesicle latched. The motor can walk.",
    }),
  setBranchBias: (branchBias) => set({ branchBias }),
  setKinesinYaw: (kinesinYaw) => set({ kinesinYaw }),
  setProgress: (progress) => set({ progress }),
  setMessage: (lastMessage) => set({ lastMessage }),
  setNucPhase: (nucPhase) => set({ nucPhase }),
  chemAction: () => {
    const s = get();
    if (s.motorBeat === "adp") return s.releaseAdp();
    if (s.motorBeat === "empty") return s.bindAtp();
    return false;
  },
  releaseAdp: () => {
    const s = get();
    if (s.motorBeat !== "adp" || s.stepping) return false;
    set({ motorBeat: "release", nucPhase: 0, lastMessage: "ADP leaving the pocket." });
    return true;
  },
  bindAtp: () => {
    const s = get();
    if (s.motorBeat !== "empty" || s.stepping || s.atp <= 0) return false;
    set({ motorBeat: "enter", nucPhase: 0, atp: s.atp - 1, lastMessage: "ATP entering the pocket." });
    return true;
  },
  beginStep: () => {
    const s = get();
    if (s.motorBeat !== "atp" || s.stepping) return false;
    set({ stepping: true, stepPhase: 0, lastMessage: "Neck linker zipper — the head throws forward." });
    return true;
  },
  finishStep: () =>
    set((s) => ({
      stepping: false,
      stepPhase: 0,
      motorBeat: "adp",
      nucPhase: 0,
      atpBound: false,
      autoPlay: false,
      lastMessage: s.stage === "mot_fail" ? "The head cannot plant. Stall." : "Foot planted. Ready for the next ADP out.",
    })),
  finishRelease: () => set({ motorBeat: "empty", nucPhase: 1, lastMessage: "Pocket empty. Bind ATP to power the step." }),
  finishEnter: () => set({ motorBeat: "atp", nucPhase: 1, atpBound: true, lastMessage: "ATP seated. Step when ready." }),
  collectAtp: (id, n = 2) =>
    set((s) => {
      if (s.collected[id]) return s;
      return { collected: { ...s.collected, [id]: true }, atp: s.atp + n, lastMessage: `Picked up ATP (+${n}).` };
    }),
  deliver: () =>
    set({
      delivered: true,
      progress: 1,
      stageComplete: true,
      acting: false,
      lastMessage: "Cargo unloaded at the organelle.",
    }),
  recycle: () =>
    set({
      recycled: true,
      progress: 1,
      stageComplete: true,
      acting: false,
      lastMessage: "Hand-off done. The motor can start again.",
    }),
  addCag: () =>
    set((s) => {
      const cagCount = Math.min(48, s.cagCount + 1);
      return {
        cagCount,
        progress: Math.min(1, (cagCount - 22) / 14),
        lastMessage: `${cagCount} CAG repeats.`,
        stageComplete: cagCount >= 36,
      };
    }),
  addPolyQ: () =>
    set((s) => {
      const polyQ = Math.min(24, s.polyQ + 1);
      return {
        polyQ,
        progress: Math.min(1, (polyQ - 8) / 12),
        lastMessage: `polyQ stretch · ${polyQ}`,
        stageComplete: polyQ >= 20,
      };
    }),
  addAggregate: () =>
    set((s) => {
      const aggregates = Math.min(8, s.aggregates + 1);
      return {
        aggregates,
        progress: aggregates / 5,
        lastMessage: "Inclusion growing.",
        stageComplete: aggregates >= 5,
      };
    }),
  failSplice: () =>
    set({
      intronRemoved: false,
      progress: 1,
      stageComplete: true,
      acting: false,
      lastMessage: "The intron stayed. Wrong isoform.",
    }),
  hitStop: () =>
    set((s) => {
      const aminoAcids = Math.min(s.stopAt, s.aminoAcids + 1);
      const hit = aminoAcids >= s.stopAt;
      return {
        aminoAcids,
        progress: aminoAcids / s.stopAt,
        lastMessage: hit ? "Premature stop. Chain released short." : `Bead ${aminoAcids}…`,
        stageComplete: hit,
      };
    }),
  skipExon: () =>
    set({
      exonSkipped: true,
      progress: 1,
      stageComplete: true,
      acting: false,
      lastMessage: "Exon 7 skipped. The protein is unstable.",
    }),
  misfoldProtein: () =>
    set({
      misfolded: true,
      lastMessage: "Fold flagged. Quality control is watching.",
      progress: 0.5,
    }),
  degradeProtein: () =>
    set({
      degraded: true,
      progress: 1,
      stageComplete: true,
      acting: false,
      lastMessage: "Shredded. No channel at the membrane.",
    }),
}));
