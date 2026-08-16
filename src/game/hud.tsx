import { Link } from "@tanstack/react-router";
import { Info, Mic, MicOff, Pause, Play, RotateCcw, Ruler, Tags, Volume2, VolumeX, X } from "lucide-react";
import { type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from "react";
import { playSfx, unlockAudio } from "./audio";
import { buildStoryCards, downloadStoryStrip } from "./story";
import { SignedIn, SignedOut, UserButton } from "@/lib/auth/gates";
import {
  COMPLETE_COPY,
  type CamMode,
  PATHOLOGY,
  PATHOLOGY_ORDER,
  type PathologyId,
  type LabFocus,
  CYCLE_STEPS,
  kinesinCycle,
  labToPose,
  isPathologyStage,
  STAGE_META,
  STAGE_ORDER,
  type Stage,
  isMotorStage,
  useGame,
} from "./store";

const CAM_LABEL: Record<CamMode, string> = {
  firstPerson: "Heads",
  chase: "Chase",
  orbit: "Orbit",
};

/** Text lives in ::after so iOS Safari cannot long-press-select it. */
function Btn({
  label,
  className = "",
  children,
  type = "button",
  onContextMenu,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children?: ReactNode }) {
  return (
    <button
      type={type}
      data-label={label}
      className={`select-none [-webkit-touch-callout:none] after:pointer-events-none after:content-[attr(data-label)] ${className}`}
      aria-label={props["aria-label"] ?? label}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu?.(e);
      }}
      {...props}
    >
      {children}
    </button>
  );
}

export function Hud() {
  const stage = useGame((s) => s.stage);
  const started = useGame((s) => s.started);
  const paused = useGame((s) => s.paused);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 select-none text-fg [-webkit-touch-callout:none]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <TopBar />
      {!started || stage === "title" ? <TitleCard /> : null}
      {stage === "complete" ? <CompleteCard /> : null}
      {started && stage !== "title" && stage !== "complete" ? <PlayChrome /> : null}
      {started && stage !== "title" && stage !== "complete" ? <UtilityRail /> : null}
      {paused && started && stage !== "title" && stage !== "complete" ? <PauseCard /> : null}
    </div>
  );
}

function TopBar() {
  const stage = useGame((s) => s.stage);
  const started = useGame((s) => s.started);
  const paused = useGame((s) => s.paused);
  const pathology = useGame((s) => s.pathology);
  const togglePause = useGame((s) => s.togglePause);
  const meta = STAGE_META[stage];

  return (
    <header className="pointer-events-auto flex items-start justify-between gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-6">
      <div className="min-w-0">
        <p className="hidden font-mono text-[0.68rem] tracking-[0.2em] text-muted uppercase sm:block">{meta.kicker}</p>
        <h1 className="font-display text-lg leading-tight tracking-tight sm:text-2xl">{meta.label}</h1>
        {pathology && stage !== "title" && stage !== "complete" ? (
          <p className="mt-1 inline-block rounded-sm border border-border bg-elevated px-2 py-0.5 font-mono text-[0.62rem] tracking-[0.14em] text-warn uppercase">
            {PATHOLOGY[pathology].label}
          </p>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {started && stage !== "title" && stage !== "complete" ? (
          <Btn
            label=""
            onClick={togglePause}
            className="grid size-11 place-items-center rounded-md border border-border bg-surface text-fg after:hidden"
            aria-label={paused ? "Resume" : "Pause"}
          >
            {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
          </Btn>
        ) : null}
        <SignedIn>
          <UserButton />
        </SignedIn>
        <SignedOut>
          <Link
            to="/login"
            className="hidden select-none rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted sm:inline"
          >
            Sign in
          </Link>
        </SignedOut>
      </div>
    </header>
  );
}

function TitleCard() {
  const start = useGame((s) => s.start);
  const goto = useGame((s) => s.goto);
  const startPathology = useGame((s) => s.startPathology);
  return (
    <div className="pointer-events-auto absolute inset-x-0 top-16 bottom-0 flex justify-center p-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:top-0 md:items-center md:p-8">
      <div className="flex h-full w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-surface/95 shadow-lg md:h-auto md:max-h-[min(88dvh,44rem)]">
        <div className="shrink-0 px-5 pt-5 sm:px-7 sm:pt-7">
          <p className="font-mono text-[0.68rem] tracking-[0.22em] text-muted uppercase">Gene to protein</p>
          <h2 className="mt-2 font-display text-3xl leading-none tracking-tight sm:text-4xl">Central Dogma</h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            Transcribe, splice, translate — then walk kinesin out and dynein home. Or open a failure path.
          </p>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-subtle">
            Think of DNA as a cookbook. The cell photocopies one recipe, cuts out junk pages, builds a protein
            necklace, then trucks it to the right kitchen.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Btn
              label="Healthy journey"
              onClick={start}
              className="min-h-11 flex-1 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg"
            />
            <Btn
              label="Skip to kinesin"
              onClick={() => goto("kinesin")}
              className="min-h-11 flex-1 rounded-md border border-border bg-elevated px-4 py-2.5 text-sm text-fg"
            />
            <Btn
              label="Mechanism lab"
              onClick={() => {
                unlockAudio();
                useGame.getState().openLab();
              }}
              className="min-h-11 flex-1 rounded-md border border-border bg-elevated px-4 py-2.5 text-sm text-fg"
            />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-5 pb-5 sm:px-7 sm:pb-7 md:flex-none md:overflow-visible">
          <div className="border-t border-border pt-5">
            <p className="font-mono text-[0.68rem] tracking-[0.2em] text-muted uppercase">When the system goes wrong</p>
            <p className="mt-1.5 text-xs leading-relaxed text-subtle">
              Six common failure modes at this scale. Each is a short, input-gated walk-through.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {PATHOLOGY_ORDER.map((id) => (
                <PathologyButton key={id} id={id} onPick={startPathology} />
              ))}
            </div>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-subtle">
            Nothing runs until you act. Drag to orbit, pinch to zoom. On transcription: add a base, codon, exon, or intron.
          </p>
        </div>
      </div>
    </div>
  );
}

function PathologyButton({ id, onPick }: { id: PathologyId; onPick: (id: PathologyId) => void }) {
  const p = PATHOLOGY[id];
  return (
    <button
      type="button"
      onClick={() => onPick(id)}
      onContextMenu={(e) => e.preventDefault()}
      className="min-h-12 select-none rounded-md border border-border bg-elevated px-3 py-2 text-left [-webkit-touch-callout:none]"
    >
      <span className="pointer-events-none block font-mono text-[0.6rem] tracking-[0.14em] text-warn uppercase">
        {p.kicker}
      </span>
      <span className="pointer-events-none mt-0.5 block text-sm text-fg">{p.label}</span>
    </button>
  );
}

function CompleteCard() {
  const reset = useGame((s) => s.reset);
  const start = useGame((s) => s.start);
  const startPathology = useGame((s) => s.startPathology);
  const pathology = useGame((s) => s.pathology);
  const visited = useGame((s) => s.visited);
  const copy = COMPLETE_COPY[pathology ?? "healthy"];
  const cards = buildStoryCards(pathology, visited);
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-end justify-center p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:items-center">
      <div className="max-h-[min(92dvh,46rem)] w-full max-w-md overflow-y-auto rounded-xl border border-border bg-surface/95 p-6 sm:p-8">
        <p className="font-mono text-[0.68rem] tracking-[0.22em] text-muted uppercase">{copy.kicker}</p>
        <h2 className="mt-2 font-display text-3xl leading-none tracking-tight">{copy.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">{copy.body}</p>
        <div className="mt-5 space-y-2">
          <p className="font-mono text-[0.62rem] tracking-[0.16em] text-subtle uppercase">Story strip</p>
          {cards.map((card, i) => (
            <div key={`${card.title}-${i}`} className="rounded-md border border-border bg-elevated px-3 py-2">
              <p className="font-mono text-[0.58rem] tracking-[0.14em] text-atp uppercase">
                {String(i + 1).padStart(2, "0")} · {card.kicker}
              </p>
              <p className="mt-0.5 text-sm text-fg">{card.title}</p>
              <p className="mt-0.5 text-[0.68rem] leading-snug text-subtle">{card.line}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Btn
            label="Save strip"
            onClick={() => downloadStoryStrip(pathology, visited)}
            className="min-h-11 flex-1 rounded-md border border-border bg-elevated px-4 py-2.5 text-sm text-fg"
          />
          <Btn
            label="Replay"
            onClick={() => {
              if (pathology) {
                startPathology(pathology);
              } else {
                reset();
                start();
              }
            }}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-accent-fg"
          >
            <RotateCcw className="size-3.5" />
          </Btn>
        </div>
        <Btn
          label="Title"
          onClick={reset}
          className="mt-2 min-h-11 w-full rounded-md border border-border px-4 py-2.5 text-sm text-muted"
        />
      </div>
    </div>
  );
}

function PauseCard() {
  const togglePause = useGame((s) => s.togglePause);
  const goto = useGame((s) => s.goto);
  const reset = useGame((s) => s.reset);
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-bg/55 p-4">
      <div className="max-h-[min(88dvh,40rem)] w-full max-w-sm overflow-y-auto rounded-xl border border-border bg-surface p-6">
        <p className="font-mono text-[0.68rem] tracking-[0.2em] text-muted uppercase">Paused</p>
        <h2 className="mt-1 font-display text-2xl tracking-tight">Take a breath</h2>
        <div className="mt-5 flex flex-col gap-2">
          <Btn
            label="Resume"
            onClick={togglePause}
            className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-fg"
          />
          <Btn
            label="Jump to kinesin"
            onClick={() => goto("kinesin")}
            className="min-h-11 rounded-md border border-border bg-elevated px-4 text-sm text-fg"
          />
          <Btn
            label="Mechanism lab"
            onClick={() => useGame.getState().openLab()}
            className="min-h-11 rounded-md border border-border bg-elevated px-4 text-sm text-fg"
          />
          <Btn
            label="Save story strip"
            onClick={() => downloadStoryStrip(useGame.getState().pathology, useGame.getState().visited)}
            className="min-h-11 rounded-md border border-border bg-elevated px-4 text-sm text-fg"
          />
          <Btn label="Back to title" onClick={reset} className="min-h-11 rounded-md px-4 text-sm text-muted" />
        </div>
        <StagePicker />
      </div>
    </div>
  );
}

function StagePicker() {
  const goto = useGame((s) => s.goto);
  const startPathology = useGame((s) => s.startPathology);
  const current = useGame((s) => s.stage);
  return (
    <div className="mt-5">
      <div className="grid grid-cols-2 gap-1.5">
        {STAGE_ORDER.map((st) => (
          <Btn
            key={st}
            label={STAGE_META[st].label}
            onClick={() => goto(st)}
            className={`min-h-10 rounded-sm border px-2 text-left text-xs ${
              current === st ? "border-accent bg-elevated text-fg" : "border-border text-muted"
            }`}
          />
        ))}
      </div>
      <p className="mt-4 font-mono text-[0.62rem] tracking-[0.16em] text-subtle uppercase">Pathology</p>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
        {PATHOLOGY_ORDER.map((id) => (
          <Btn
            key={id}
            label={PATHOLOGY[id].label}
            onClick={() => startPathology(id)}
            className="min-h-10 rounded-sm border border-border px-2 text-left text-xs text-muted"
          />
        ))}
      </div>
    </div>
  );
}

function Explainer() {
  const stage = useGame((s) => s.stage);
  const meta = STAGE_META[stage];
  const openPanel = useGame((s) => s.openPanel);
  const setOpenPanel = useGame((s) => s.setOpenPanel);
  if (!meta.eli5 || openPanel !== "info") return null;
  return (
    <div className="pointer-events-auto rounded-md border border-border bg-surface/95 px-3 py-2">
      <div className="flex items-start justify-between gap-2">
        <p className="font-mono text-[0.62rem] tracking-[0.16em] text-muted uppercase">What's happening</p>
        <Btn
          label=""
          aria-label="Close info"
          onClick={() => setOpenPanel(null)}
          className="grid size-8 shrink-0 place-items-center rounded-sm text-muted after:hidden"
        >
          <X className="size-3.5" />
        </Btn>
      </div>
      <p className="mt-1 text-xs leading-snug text-fg">{meta.eli5}</p>
    </div>
  );
}

function PlayChrome() {
  const stage = useGame((s) => s.stage);
  const progress = useGame((s) => s.progress);
  const lastMessage = useGame((s) => s.lastMessage);
  const nextStage = useGame((s) => s.nextStage);
  const camMode = useGame((s) => s.camMode);
  const setCam = useGame((s) => s.setCam);
  const stageComplete = useGame((s) => s.stageComplete);
  const pathology = useGame((s) => s.pathology);
  const motor = isMotorStage(stage);
  const lab = stage === "lab";

  return (
    <>
      <div className="pointer-events-none absolute top-20 right-0 left-0 px-4 sm:top-24 sm:px-6">
        <div className="mx-auto h-0.5 max-w-xl overflow-hidden rounded-full bg-elevated">
          <div
            className={`h-full transition-[width] duration-150 ${pathology ? "bg-warn" : "bg-accent"}`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        {lastMessage && !motor ? (
          <p className="mx-auto mt-2 max-w-xl text-center font-mono text-[0.7rem] text-muted">{lastMessage}</p>
        ) : null}
      </div>

      <div className="pointer-events-auto absolute top-[4.75rem] right-3 flex flex-col items-end gap-1.5 sm:top-24 sm:right-6">
        {motor && !lab ? (
          <Btn
            label={CAM_LABEL[camMode]}
            onClick={() => {
              const i = (["firstPerson", "chase", "orbit"] as CamMode[]).indexOf(camMode);
              setCam((["firstPerson", "chase", "orbit"] as CamMode[])[(i + 1) % 3]!);
            }}
            className="rounded-md border border-border bg-surface/90 px-2.5 py-1.5 text-[0.65rem] tracking-wide text-muted uppercase"
          />
        ) : null}
        {lab ? (
          <Btn
            label="Leave lab"
            onClick={() => useGame.getState().exitLab()}
            className="rounded-md border border-border bg-surface/90 px-2.5 py-1.5 text-[0.65rem] text-muted"
          />
        ) : (
          <Btn
            label="Skip"
            onClick={nextStage}
            className="rounded-md border border-border bg-surface/90 px-2.5 py-1.5 text-[0.65rem] text-muted"
          />
        )}
      </div>

      {motor && !lab ? <CycleCard /> : null}
      {lab ? <LabCard /> : null}

      <StatChip />

      <div className="pointer-events-none absolute bottom-[5.75rem] left-3 z-[1] w-[min(18rem,calc(100%-7.5rem))] sm:bottom-24 sm:left-5">
        <Explainer />
      </div>

      <div className="pointer-events-auto absolute right-0 bottom-0 left-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5">
        {stageComplete && !lab ? (
          <div className="flex justify-end">
            <Btn
              label="Continue"
              onClick={nextStage}
              className="min-h-12 min-w-36 rounded-md bg-accent px-6 text-sm font-medium text-accent-fg"
            />
          </div>
        ) : lab ? (
          <LabPad />
        ) : motor ? (
          <KinesinPad />
        ) : (
          <CinematicPad />
        )}
      </div>
    </>
  );
}

function CycleCard() {
  const atp = useGame((s) => s.atp);
  const motorBeat = useGame((s) => s.motorBeat);
  const stepping = useGame((s) => s.stepping);
  const stepPhase = useGame((s) => s.stepPhase);
  const autoPlay = useGame((s) => s.autoPlay);
  const watchCycle = useGame((s) => s.watchCycle);
  const openPanel = useGame((s) => s.openPanel);
  const setOpenPanel = useGame((s) => s.setOpenPanel);
  const id = kinesinCycle(motorBeat, stepping, stepPhase);
  const current = CYCLE_STEPS.find((s) => s.id === id) ?? CYCLE_STEPS[0]!;
  const open = openPanel === "cycle";
  return (
    <div className="pointer-events-auto absolute top-[4.75rem] left-3 z-[1] w-[min(16rem,calc(100%-6.5rem))] sm:top-24 sm:left-6">
      <div className="rounded-md border border-border bg-surface/95 px-2.5 py-1.5">
        <button
          type="button"
          onClick={() => setOpenPanel("cycle")}
          className="flex w-full items-center gap-2 text-left"
        >
          <p className="font-mono text-[0.58rem] tracking-[0.14em] text-muted uppercase">Cycle</p>
          <div className="flex min-w-0 flex-1 gap-0.5">
            {CYCLE_STEPS.map((step) => (
              <div key={step.id} className={`h-1 flex-1 rounded-full ${step.id === id ? "bg-atp" : "bg-elevated"}`} />
            ))}
          </div>
          <p className="font-mono text-[0.65rem] tabular-nums text-atp">{atp}</p>
        </button>
        {open ? (
          <div className="mt-2 border-t border-border pt-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[0.68rem] leading-snug text-fg">{current.eli5}</p>
              <Btn
                label=""
                aria-label="Close cycle"
                onClick={() => setOpenPanel(null)}
                className="grid size-8 shrink-0 place-items-center rounded-sm text-muted after:hidden"
              >
                <X className="size-3.5" />
              </Btn>
            </div>
            <div className="mt-2 flex gap-1.5">
              <Btn
                label={autoPlay ? "Watching…" : "Watch"}
                disabled={autoPlay || stepping}
                onClick={watchCycle}
                className="min-h-9 flex-1 rounded-md border border-border bg-elevated px-2 text-[0.68rem] text-fg disabled:opacity-40"
              />
              <Btn
                label="Lab"
                onClick={() => useGame.getState().openLab()}
                className="min-h-9 flex-1 rounded-md border border-border px-2 text-[0.68rem] text-muted"
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function LabCard() {
  const labPhase = useGame((s) => s.labPhase);
  const setLabPhase = useGame((s) => s.scrubLabPhase);
  const id = labToPose(labPhase).id;
  const current = CYCLE_STEPS.find((s) => s.id === id) ?? CYCLE_STEPS[0]!;
  return (
    <div className="pointer-events-auto absolute top-28 left-4 z-[1] max-w-[16.5rem] sm:top-24 sm:left-6 sm:max-w-[18rem]">
      <div className="rounded-md border border-border bg-surface/90 px-3 py-2">
        <p className="font-mono text-[0.62rem] tracking-[0.16em] text-muted uppercase">Scrub the cycle</p>
        <div className="mt-2 flex gap-1">
          {CYCLE_STEPS.map((step) => {
            const on = step.id === id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  const marks = { adp: 0.04, empty: 0.16, bind: 0.28, zipper: 0.42, swing: 0.64, hydro: 0.92 };
                  setLabPhase(marks[step.id]);
                  playSfx("ui");
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className={`h-1 rounded-full ${on ? "bg-atp" : "bg-elevated"}`} />
                <p className={`mt-1 truncate font-mono text-[0.55rem] tracking-wide uppercase ${on ? "text-atp" : "text-subtle"}`}>
                  {step.label}
                </p>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[0.68rem] leading-snug text-fg">{current.eli5}</p>
      </div>
    </div>
  );
}

function LabPad() {
  const labPhase = useGame((s) => s.labPhase);
  const scrubLabPhase = useGame((s) => s.scrubLabPhase);
  const labFocus = useGame((s) => s.labFocus);
  const setLabFocus = useGame((s) => s.setLabFocus);
  const labPlaying = useGame((s) => s.labPlaying);
  const toggleLabPlay = useGame((s) => s.toggleLabPlay);
  const focuses: { id: LabFocus; label: string }[] = [
    { id: "whole", label: "Whole" },
    { id: "lead", label: "Lead" },
    { id: "trail", label: "Trail" },
  ];
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex gap-1.5">
        {focuses.map((f) => (
          <Btn
            key={f.id}
            label={f.label}
            onClick={() => setLabFocus(f.id)}
            className={`min-h-11 min-w-16 rounded-md border px-3 text-xs ${
              labFocus === f.id ? "border-accent bg-elevated text-fg" : "border-border bg-surface/90 text-muted"
            }`}
          />
        ))}
        <Btn
          label={labPlaying ? "Pause cycle" : "Slow play"}
          onClick={() => {
            unlockAudio();
            toggleLabPlay();
          }}
          className="min-h-11 rounded-md bg-accent px-3 text-xs font-medium text-accent-fg"
        />
      </div>
      <label className="flex min-h-11 flex-1 items-center gap-3 rounded-md border border-border bg-surface/90 px-3">
        <span className="font-mono text-[0.62rem] tracking-[0.12em] text-muted uppercase">Phase</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.005}
          value={labPhase}
          onChange={(e) => scrubLabPhase(Number(e.target.value))}
          className="h-8 w-full accent-atp"
          aria-label="ATPase cycle phase"
        />
      </label>
    </div>
  );
}

function UtilityRail() {
  const stage = useGame((s) => s.stage);
  const muted = useGame((s) => s.muted);
  const voiceOn = useGame((s) => s.voiceOn);
  const scaleView = useGame((s) => s.scaleView);
  const splitView = useGame((s) => s.splitView);
  const showLabels = useGame((s) => s.showLabels);
  const openPanel = useGame((s) => s.openPanel);
  const toggleMute = useGame((s) => s.toggleMute);
  const toggleVoice = useGame((s) => s.toggleVoice);
  const setScaleView = useGame((s) => s.setScaleView);
  const toggleSplit = useGame((s) => s.toggleSplit);
  const setOpenPanel = useGame((s) => s.setOpenPanel);
  const toggleLabels = useGame((s) => s.toggleLabels);
  const pathology = isPathologyStage(stage);
  const motor = isMotorStage(stage);
  return (
    <div className="pointer-events-auto absolute right-3 bottom-[5.75rem] z-[2] flex flex-col items-end gap-1.5 sm:right-6 sm:bottom-28">
      {openPanel === "scale" ? (
        <div className="w-[11rem] rounded-md border border-border bg-surface/95 px-2.5 py-2">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[0.55rem] tracking-[0.14em] text-muted uppercase">Scale</p>
            <Btn
              label=""
              aria-label="Close scale"
              onClick={() => setOpenPanel(null)}
              className="grid size-7 place-items-center text-muted after:hidden"
            >
              <X className="size-3.5" />
            </Btn>
          </div>
          <div className="mt-1.5 space-y-1">
            <ScaleRow label="8 nm" hint="one step" width="18%" />
            <ScaleRow label="80 nm" hint="kinesin" width="38%" />
            <ScaleRow label="200 nm" hint="vesicle" width="62%" />
            <ScaleRow label="10 µm" hint="a cell" width="100%" faint={scaleView !== "cell"} />
          </div>
          <Btn
            label={scaleView === "cell" ? "Nano scale" : "Cell scale"}
            onClick={() => setScaleView(scaleView === "cell" ? "nano" : "cell")}
            className="mt-2 min-h-9 w-full rounded-md border border-border px-2 text-[0.65rem] text-muted"
          />
        </div>
      ) : null}
      {pathology && splitView ? (
        <p className="rounded-md border border-border bg-surface/90 px-2 py-1 font-mono text-[0.58rem] tracking-[0.12em] text-warn uppercase">
          Left healthy · right disease
        </p>
      ) : null}
      <div className="flex flex-wrap justify-end gap-1.5">
        {STAGE_META[stage].eli5 ? (
          <RailIcon
            label="Info"
            active={openPanel === "info"}
            onClick={() => setOpenPanel("info")}
          >
            <Info className="size-4" />
          </RailIcon>
        ) : null}
        <RailIcon label="Scale" active={openPanel === "scale"} onClick={() => setOpenPanel("scale")}>
          <Ruler className="size-4" />
        </RailIcon>
        {motor || stage === "lab" ? (
          <RailIcon label="Labels" active={showLabels} onClick={toggleLabels}>
            <Tags className="size-4" />
          </RailIcon>
        ) : null}
        <RailIcon
          label={muted ? "Unmute" : "Mute"}
          onClick={() => {
            unlockAudio();
            toggleMute();
          }}
        >
          {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
        </RailIcon>
        <RailIcon
          label={voiceOn ? "Voice off" : "Voice on"}
          onClick={() => {
            unlockAudio();
            toggleVoice();
          }}
        >
          {voiceOn ? <Mic className="size-4" /> : <MicOff className="size-4" />}
        </RailIcon>
      </div>
      {pathology ? (
        <Btn
          label={splitView ? "Single" : "Split"}
          onClick={toggleSplit}
          className="rounded-md border border-border bg-surface/90 px-2.5 py-1.5 text-[0.65rem] text-muted"
        />
      ) : null}
    </div>
  );
}

function RailIcon({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Btn
      label=""
      aria-label={label}
      onClick={onClick}
      className={`grid size-10 place-items-center rounded-md border after:hidden ${
        active ? "border-accent bg-elevated text-fg" : "border-border bg-surface/90 text-fg"
      }`}
    >
      {children}
    </Btn>
  );
}

function ScaleRow({ label, hint, width, faint }: { label: string; hint: string; width: string; faint?: boolean }) {
  return (
    <div className={faint ? "opacity-40" : ""}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-[0.58rem] text-atp">{label}</span>
        <span className="text-[0.55rem] text-subtle">{hint}</span>
      </div>
      <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-elevated">
        <div className="h-full bg-atp" style={{ width }} />
      </div>
    </div>
  );
}

function StatChip() {
  const stage = useGame((s) => s.stage);
  const cagCount = useGame((s) => s.cagCount);
  const polyQ = useGame((s) => s.polyQ);
  const aggregates = useGame((s) => s.aggregates);
  const aminoAcids = useGame((s) => s.aminoAcids);
  const stopAt = useGame((s) => s.stopAt);
  const exonSkipped = useGame((s) => s.exonSkipped);
  const misfolded = useGame((s) => s.misfolded);
  const degraded = useGame((s) => s.degraded);

  let label = "";
  let value: string | number = "";
  if (stage === "hd_cag") {
    label = "CAG repeats";
    value = cagCount;
  } else if (stage === "hd_polyq") {
    label = "PolyQ length";
    value = polyQ;
  } else if (stage === "hd_aggregate") {
    label = "Inclusions";
    value = aggregates;
  } else if (stage === "ns_translate") {
    label = "Residues / stop";
    value = `${aminoAcids} / ${stopAt}`;
  } else if (stage === "sma_splice") {
    label = "Exon 7";
    value = exonSkipped ? "Skipped" : "Present";
  } else if (stage === "cf_fold") {
    label = "CFTR fate";
    value = degraded ? "Degraded" : misfolded ? "Flagged" : "Folding";
  } else {
    return null;
  }

  return (
    <div className="pointer-events-none absolute top-28 left-4 sm:top-24 sm:left-6">
      <div className="rounded-md border border-border bg-surface/90 px-3 py-2">
        <p className="font-mono text-[0.65rem] tracking-[0.16em] text-muted uppercase">{label}</p>
        <p className="font-mono text-2xl leading-none tabular-nums text-warn">{value}</p>
      </div>
    </div>
  );
}

function holdKey(code: string) {
  return {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      useGame.getState().setKey(code, true);
    },
    onPointerUp: () => useGame.getState().setKey(code, false),
    onPointerCancel: () => useGame.getState().setKey(code, false),
  };
}

function CinematicPad() {
  const stage = useGame((s) => s.stage);
  const complete = useGame((s) => s.stageComplete);
  const processLeft = useGame((s) => s.processLeft);
  const acting = useGame((s) => s.acting);
  const busy = complete || processLeft > 0 || acting;
  const pad = EVENT_PAD[stage];
  if (stage === "transcription") {
    return (
      <div className="flex flex-wrap items-end justify-end gap-2">
        <Btn
          label="Add base"
          disabled={busy}
          onClick={() => useGame.getState().firePrimary()}
          className="min-h-11 min-w-[6.4rem] rounded-md border border-border bg-surface/90 px-3 text-sm text-fg disabled:opacity-40"
        />
        <Btn
          label="Add codon"
          disabled={busy}
          onClick={() => useGame.getState().fireBurst()}
          className="min-h-11 min-w-[6.4rem] rounded-md border border-border bg-surface/90 px-3 text-sm text-fg disabled:opacity-40"
        />
        <Btn
          label="Add exon"
          disabled={busy}
          onClick={() => useGame.getState().fireExon()}
          className="min-h-11 min-w-[6.4rem] rounded-md bg-accent px-3 text-sm font-medium text-accent-fg disabled:opacity-40"
        />
        <Btn
          label="Add intron"
          disabled={busy}
          onClick={() => useGame.getState().fireIntron()}
          className="min-h-11 min-w-[6.4rem] rounded-md border border-border bg-elevated px-3 text-sm text-fg disabled:opacity-40"
        />
      </div>
    );
  }
  if (!pad) {
    return (
      <div className="flex items-end justify-end">
        <Btn
          label="Continue"
          disabled={busy}
          onClick={() => useGame.getState().firePrimary()}
          className="min-h-12 min-w-28 rounded-md bg-accent px-5 text-sm font-medium text-accent-fg disabled:opacity-40"
        />
      </div>
    );
  }
  return (
    <div className="flex items-end justify-end gap-2">
      {pad.burst ? (
        <>
          <Btn
            label={pad.primary}
            disabled={busy}
            onClick={() => useGame.getState().firePrimary()}
            className="min-h-12 min-w-[7.25rem] rounded-md border border-border bg-surface/90 px-3 text-sm text-fg disabled:opacity-40 sm:min-h-11"
          />
          <Btn
            label={pad.burst}
            disabled={busy}
            onClick={() => useGame.getState().fireBurst()}
            className="min-h-12 min-w-[7.25rem] rounded-md bg-accent px-3 text-sm font-medium text-accent-fg disabled:opacity-40 sm:min-h-11"
          />
        </>
      ) : (
        <Btn
          label={pad.primary}
          disabled={busy}
          onClick={() => useGame.getState().firePrimary()}
          className="min-h-12 min-w-[8.5rem] rounded-md bg-accent px-4 text-sm font-medium text-accent-fg disabled:opacity-40 sm:min-h-11"
        />
      )}
    </div>
  );
}

const EVENT_PAD: Partial<Record<Stage, { primary: string; burst?: string }>> = {
  transcription: { primary: "Add base", burst: "Add codon" },
  splicing: { primary: "Splice intron" },
  translation: { primary: "Add amino acid", burst: "Read 3 codons" },
  cargo: { primary: "Latch cargo" },
  delivery: { primary: "Unload" },
  recycle: { primary: "Hand off" },
  hd_cag: { primary: "Copy CAG", burst: "Copy 3 CAG" },
  hd_polyq: { primary: "Add Q", burst: "Add 3 Q" },
  hd_aggregate: { primary: "Seed clump", burst: "Seed 3" },
  spl_fail: { primary: "Try splice" },
  ns_translate: { primary: "Add amino acid", burst: "Read 3 codons" },
  sma_splice: { primary: "Skip exon 7" },
  cf_fold: { primary: "Fold CFTR" },
};

function KinesinPad() {
  const atp = useGame((s) => s.atp);
  const motorBeat = useGame((s) => s.motorBeat);
  const stepping = useGame((s) => s.stepping);
  const stage = useGame((s) => s.stage);
  const busy = stepping || motorBeat === "release" || motorBeat === "enter";
  const stepLabel = stage === "mot_fail" ? "Try step" : "Step";
  return (
    <div className="flex items-end justify-between gap-2">
      <div className="flex gap-2">
        <Btn
          label="A"
          className="size-14 rounded-md border border-border bg-surface/90 text-lg text-fg sm:size-12"
          aria-label="Steer left"
          {...holdKey("KeyA")}
        />
        <Btn
          label="D"
          className="size-14 rounded-md border border-border bg-surface/90 text-lg text-fg sm:size-12"
          aria-label="Steer right"
          {...holdKey("KeyD")}
        />
      </div>
      <div className="flex flex-wrap justify-end gap-1.5">
        <Btn
          label="ADP out"
          disabled={motorBeat !== "adp" || busy}
          className="min-h-12 min-w-[4.4rem] rounded-md border border-border bg-surface/90 px-2 text-[0.78rem] text-fg disabled:opacity-40 sm:min-h-11"
          onClick={() => useGame.getState().releaseAdp()}
        />
        <Btn
          label="ATP in"
          disabled={motorBeat !== "empty" || busy || atp <= 0}
          className="min-h-12 min-w-[4.4rem] rounded-md border border-border bg-surface/90 px-2 text-[0.78rem] text-fg disabled:opacity-40 sm:min-h-11"
          onClick={() => useGame.getState().bindAtp()}
        />
        <Btn
          label={stepLabel}
          disabled={motorBeat !== "atp" || busy}
          className="min-h-12 min-w-[4.4rem] rounded-md bg-accent px-2 text-[0.78rem] font-medium text-accent-fg disabled:opacity-40 sm:min-h-11"
          {...holdKey("KeyW")}
        />
      </div>
    </div>
  );
}

export function stageLabel(stage: Stage) {
  return STAGE_META[stage].label;
}
