import { Canvas } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { playSfx, setMuted, speakEli5, stopVoice, unlockAudio } from "./audio";
import { FloatingJunk } from "./molecules";
import {
  CargoScene,
  CellShell,
  CfFoldScene,
  DeliveryScene,
  DyneinScene,
  HdAggregateScene,
  HdCagScene,
  HdPolyQScene,
  KinesinScene,
  LabScene,
  Lights,
  MotFailScene,
  NetworkBackdrop,
  NsTranslateScene,
  RecycleScene,
  SmaSplicingScene,
  SplFailScene,
  SplicingScene,
  StageCamera,
  StageDirector,
  StudioEnv,
  TitleScene,
  TranscriptionScene,
  TranslationScene,
} from "./scenes";
import { type CamMode, CYCLE_STEPS, STAGE_META, isMotorStage, kinesinCycle, labToPose, useGame } from "./store";

const CAM_CYCLE: CamMode[] = ["firstPerson", "chase", "orbit"];

function InputBridge() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") e.preventDefault();
      const s = useGame.getState();
      if (e.repeat) return;
      if (e.code === "KeyP" || e.code === "Escape") {
        if (s.started && s.stage !== "title" && s.stage !== "complete") s.togglePause();
        return;
      }
      if (e.code === "KeyC" && s.started) {
        const i = CAM_CYCLE.indexOf(s.camMode);
        s.setCam(CAM_CYCLE[(i + 1) % CAM_CYCLE.length]!);
        return;
      }
      if (s.stageComplete && (e.code === "Enter" || (e.code === "Space" && !isMotorStage(s.stage)))) {
        s.nextStage();
        return;
      }
      if (!isMotorStage(s.stage) && s.stage !== "lab" && s.stage !== "title" && s.started) {
        if (e.code === "Space" || e.code === "KeyW") {
          s.firePrimary();
          return;
        }
        if (e.code === "KeyX") {
          s.fireBurst();
          return;
        }
      }
      useGame.getState().setKey(e.code, true);
    };
    const up = (e: KeyboardEvent) => {
      useGame.getState().setKey(e.code, false);
    };
    const clear = () => useGame.setState({ keys: {} });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clear();
    });
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);
  return null;
}

function SceneSwitch() {
  const stage = useGame((s) => s.stage);
  switch (stage) {
    case "transcription":
      return <TranscriptionScene />;
    case "splicing":
      return <SplicingScene />;
    case "translation":
      return <TranslationScene />;
    case "cargo":
      return (
        <>
          <NetworkBackdrop />
          <CargoScene />
        </>
      );
    case "kinesin":
      return (
        <>
          <NetworkBackdrop />
          <KinesinScene />
        </>
      );
    case "lab":
      return <LabScene />;
    case "delivery":
      return (
        <>
          <NetworkBackdrop />
          <DeliveryScene />
        </>
      );
    case "dynein":
      return (
        <>
          <NetworkBackdrop />
          <DyneinScene />
        </>
      );
    case "recycle":
      return <RecycleScene />;
    case "hd_cag":
      return <HdCagScene />;
    case "hd_polyq":
      return <HdPolyQScene />;
    case "hd_aggregate":
      return <HdAggregateScene />;
    case "spl_fail":
      return <SplFailScene />;
    case "mot_fail":
      return (
        <>
          <NetworkBackdrop />
          <MotFailScene />
        </>
      );
    case "ns_translate":
      return <NsTranslateScene />;
    case "sma_splice":
      return <SmaSplicingScene />;
    case "cf_fold":
      return <CfFoldScene />;
    default:
      return <TitleScene />;
  }
}

export function World() {
  return (
    <>
      <InputBridge />
      <AudioBridge />
      <Canvas
        camera={{ position: [0, 2.2, 8.5], fov: 52, near: 0.08, far: 180 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        className="absolute inset-0 h-full w-full"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        onCreated={({ gl }) => {
          gl.setClearColor("#07080c");
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.28;
        }}
      >
        <StudioEnv />
        <Lights />
        <StageCamera />
        <StageDirector />
        <FloatingJunk />
        <ScaleWorld />
        <SceneSwitch />
      </Canvas>
    </>
  );
}

function ScaleWorld() {
  const scaleView = useGame((s) => s.scaleView);
  if (scaleView !== "cell") return null;
  return <CellShell />;
}

function AudioBridge() {
  const muted = useGame((s) => s.muted);
  const voiceOn = useGame((s) => s.voiceOn);
  const stage = useGame((s) => s.stage);
  const atpBound = useGame((s) => s.atpBound);
  const motorBeat = useGame((s) => s.motorBeat);
  const stepping = useGame((s) => s.stepping);
  const stepPhase = useGame((s) => s.stepPhase);
  const labPhase = useGame((s) => s.labPhase);
  const collected = useGame((s) => s.collected);
  const prev = useRef<string>("");
  const prevStage = useRef<string>("");
  const prevCollect = useRef(0);

  useEffect(() => {
    setMuted(muted);
    if (muted) stopVoice();
  }, [muted]);

  useEffect(() => {
    const unlock = () => unlockAudio();
    const resume = () => {
      unlockAudio();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", resume);
    };
  }, []);

  useEffect(() => {
    if (prevStage.current === stage) return;
    prevStage.current = stage;
    prev.current = "";
    const line = STAGE_META[stage]?.eli5;
    if (voiceOn && line) speakEli5(line, true);
  }, [stage, voiceOn]);

  useEffect(() => {
    const n = Object.keys(collected).length;
    if (n > prevCollect.current) playSfx("collect");
    prevCollect.current = n;
  }, [collected]);

  useEffect(() => {
    let id: string;
    if (stage === "lab") id = labToPose(labPhase).id;
    else if (isMotorStage(stage)) id = kinesinCycle(motorBeat, stepping, stepPhase);
    else return;
    if (id === prev.current) return;
    const last = prev.current;
    prev.current = id;
    if (!last) return;
    if (id === "adp" && last) playSfx("hydro");
    else if (id === "bind") playSfx("bind");
    else if (id === "zipper") playSfx("zipper");
    else if (id === "swing") playSfx("swing");
    else if (id === "hydro") {
      playSfx("hydro");
      playSfx("plant");
    } else if (id === "empty" && last === "hydro") playSfx("plant");
    const step = CYCLE_STEPS.find((s) => s.id === id);
    if (step && voiceOn) speakEli5(step.eli5, true);
  }, [stage, atpBound, motorBeat, stepping, stepPhase, labPhase, voiceOn]);

  return null;
}
