import { Billboard, OrbitControls, Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import {
  AggregateClump,
  AtpOrb,
  CagTract,
  CargoVesicle,
  CftrChannel,
  DNAHelix,
  DyneinModel,
  ErMembrane,
  FoldedMotor,
  KinesinModel,
  Microtubule,
  MolLabel,
  NucleusBlob,
  Organelle,
  PathMicrotubule,
  Peptide,
  PlasmaPatch,
  Polymerase,
  PolyQChain,
  Proteasome,
  ProteinBlob,
  RNAStrand,
  Ribosome,
  Spliceosome,
  StopCodon,
  TRNA,
} from "./molecules";
import {
  ATP_SPAWNS,
  STEP_ALONG,
  TUBE_RADIUS,
  sampleTrack,
  sampleTrackSurface,
  sampleTrackTangent,
  sampleTrackUp,
} from "./path";
import {
  DEFAULT_PRE_MRNA,
  DNA_TEMPLATE,
  isHeld,
  isMotorStage,
  isPathologyStage,
  labToPose,
  useGame,
  type RnaKind,
} from "./store";

const RNA_OF: Record<string, string> = { A: "U", T: "A", G: "C", C: "G" };

const _surf = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _surfUp = new THREE.Vector3();
const _face = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _tmp = new THREE.Vector3();
const _look = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _orb = new THREE.Vector3();
const _wantQ = new THREE.Quaternion();
const _lookMtx = new THREE.Matrix4();

function ease(p: number, a: number, b: number) {
  if (p <= a) return 0;
  if (p >= b) return 1;
  const t = (p - a) / (b - a);
  return t * t * (3 - 2 * t);
}

function useCue(apply: () => void) {
  const acc = useRef(0);
  const primed = useRef(false);
  useFrame((_, dt) => {
    const s = useGame.getState();
    if (s.paused || s.stageComplete || s.processLeft <= 0) {
      primed.current = false;
      acc.current = 0;
      return;
    }
    if (!primed.current) {
      primed.current = true;
      apply();
      s.consumeProcess();
      acc.current = 0;
      return;
    }
    acc.current += Math.min(dt, 0.08);
    if (acc.current >= s.processGap) {
      acc.current = 0;
      apply();
      s.consumeProcess();
    }
  });
}

export function Lights() {
  return (
    <>
      <ambientLight intensity={0.48} color="#dce3ee" />
      <hemisphereLight args={["#f6ecdc", "#1c2834", 0.95]} />
      <directionalLight position={[6, 10, 5]} intensity={1.7} color="#fff4e6" />
      <directionalLight position={[-5, 4, -3]} intensity={0.5} color="#8aa8c8" />
    </>
  );
}

export function StudioEnv() {
  return (
    <>
      <color attach="background" args={["#07080c"]} />
      <fog attach="fog" args={["#07080c", 32, 96]} />
    </>
  );
}

export function CellShell() {
  return (
    <mesh>
      <sphereGeometry args={[42, 32, 24]} />
      <meshPhysicalMaterial color="#142028" transparent opacity={0.12} side={THREE.BackSide} roughness={0.8} />
    </mesh>
  );
}

export function StageDirector() {
  useFrame((_, dt) => {
    const s = useGame.getState();
    if (s.stage === "lab" && s.labPlaying) {
      s.setLabPhase((s.labPhase + dt * 0.07) % 1);
    }
  });
  return null;
}

function NanoRuler({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.56, 0.018, 0.018]} />
        <meshBasicMaterial color="#7ec8c0" />
      </mesh>
      <MolLabel text="~8 nm" position={[0, 0.16, 0]} tone="enz" />
    </group>
  );
}

function SplitPair({ left, right }: { left: ReactNode; right: ReactNode }) {
  const on = useGame((s) => s.splitView);
  if (!on) return <>{right}</>;
  return (
    <group>
      <group position={[-3.6, 0, 0]}>{left}</group>
      <group position={[3.6, 0, 0]}>{right}</group>
    </group>
  );
}

export function TitleScene() {
  return (
    <group>
      <spotLight position={[3, 5, 4]} intensity={24} angle={0.75} penumbra={0.75} color="#fff2dc" />
      <group position={[0, -2.05, 0]} rotation={[0.06, 0.28, 0.03]}>
        <DNAHelix length={20} showLetters />
      </group>
    </group>
  );
}

const DNA_RISE = 0.26;
const DNA_GATE = 8;

export function TranscriptionScene() {
  const nucleotides = useGame((s) => s.nucleotides);
  const rnaKinds = useGame((s) => s.rnaKinds);
  useCue(() => useGame.getState().addNucleotide());
  const letters = useMemo(
    () =>
      Array.from({ length: nucleotides }, (_, i) => RNA_OF[DNA_TEMPLATE[i % DNA_TEMPLATE.length]!] ?? "N").join(""),
    [nucleotides],
  );
  const openAt = DNA_GATE + nucleotides;
  const length = openAt + 18;
  const targetY = -openAt * DNA_RISE;
  const yRef = useRef(targetY);
  const [dnaY, setDnaY] = useState(targetY);
  useFrame((_, dt) => {
    yRef.current = THREE.MathUtils.damp(yRef.current, targetY, 7, dt);
    if (Math.abs(yRef.current - dnaY) > 0.002) setDnaY(yRef.current);
  });
  const tipY = dnaY + (length - 1) * DNA_RISE;
  return (
    <group>
      <spotLight position={[2.2, 3.2, 3]} intensity={20} angle={0.8} penumbra={0.7} color="#fff4e8" />
      <pointLight position={[0.9, 1.1, 1.5]} intensity={8} distance={8} color="#e8d0a8" />
      <group position={[0, dnaY, 0]}>
        <DNAHelix length={length} rise={DNA_RISE} radius={0.38} openAt={openAt} showLetters />
      </group>
      <group position={[0, 0, 0]}>
        <Polymerase seeThrough />
      </group>
      <MolLabel text="RNA polymerase" position={[1.15, 0.85, 0.35]} tone="enz" />
      <MolLabel text="DNA  3′" position={[0.7, dnaY + 0.12, 0.15]} tone="dna" />
      <MolLabel text="DNA  5′" position={[0.7, tipY, 0.15]} tone="dna" />
      <RNAStrand
        count={nucleotides}
        origin={[0.42, -0.28, 0.72]}
        dir={[0.05, -1, 0.04]}
        kinds={rnaKinds}
        letters={letters}
        newestAtOrigin
      />
      {nucleotides > 0 ? <MolLabel text="RNA  3′" position={[0.85, -0.15, 0.85]} tone="rna" /> : null}
      {nucleotides > 2 ? (
        <MolLabel text="RNA  5′" position={[0.55, -0.28 - (nucleotides - 1) * 0.22, 0.55]} tone="rna" />
      ) : null}
    </group>
  );
}

export function SplicingScene() {
  const intronRemoved = useGame((s) => s.intronRemoved);
  const stored = useGame((s) => s.rnaKinds);
  const kinds = stored.length >= 4 ? stored : DEFAULT_PRE_MRNA;
  const t = useRef(0);
  const [phase, setPhase] = useState(0);

  useFrame((_, dt) => {
    const s = useGame.getState();
    if (s.paused) return;
    if (s.stageComplete || intronRemoved) {
      t.current = 1;
      setPhase(1);
      return;
    }
    if (!s.acting && s.processLeft <= 0) {
      if (t.current > 0 && t.current < 1) {
        t.current = 0;
        setPhase(0);
      }
      return;
    }
    if (s.processLeft > 0) {
      s.consumeProcess();
      s.startAct();
    }
    t.current = Math.min(1, t.current + Math.min(dt, 0.08) * 0.55);
    setPhase(t.current);
    if (t.current > 0.15 && t.current < 0.5) s.setMessage("Intron looping out — this junk page is leaving.");
    else if (t.current >= 0.5 && t.current < 0.9) s.setMessage("Exons sliding together around the cut.");
    if (t.current >= 1) {
      s.splice();
      t.current = 0;
      setPhase(0);
    }
  });

  const loop = ease(phase, 0.04, 0.48);
  const fade = ease(phase, 0.42, 0.88);
  const join = ease(phase, 0.55, 1);
  const intronCount = kinds.filter((k) => k === "intron").length;

  return (
    <group>
      <spotLight position={[0, 5.5, 4]} intensity={26} angle={0.7} penumbra={0.65} color="#fff4e8" distance={22} />
      <SpliceChain kinds={kinds} loop={loop} fade={fade} join={join} />
      <MolLabel
        text={
          intronCount === 0
            ? "Mature mRNA · exons only"
            : `${intronCount} intron${intronCount === 1 ? "" : "s"} still in the message`
        }
        position={[0, -1.35, 0.2]}
        tone={intronCount === 0 ? "enz" : "rna"}
      />
    </group>
  );
}

function SpliceChain({
  kinds,
  loop,
  fade,
  join,
}: {
  kinds: RnaKind[];
  loop: number;
  fade: number;
  join: number;
}) {
  const letters = useMemo(
    () => kinds.map((_, i) => RNA_OF[DNA_TEMPLATE[i % DNA_TEMPLATE.length]!] ?? "N"),
    [kinds],
  );
  const spacing = 0.32;
  const n = kinds.length;
  const runs = useMemo(() => {
    const out: { kind: RnaKind; start: number; end: number; index: number }[] = [];
    let i = 0;
    let ei = 0;
    let ii = 0;
    while (i < kinds.length) {
      const k = kinds[i]!;
      let j = i + 1;
      while (j < kinds.length && kinds[j] === k) j++;
      out.push({ kind: k, start: i, end: j, index: k === "exon" ? ++ei : ++ii });
      i = j;
    }
    return out;
  }, [kinds]);
  const active = runs.find((r) => r.kind === "intron") ?? null;
  const exonIdx = useMemo(() => kinds.map((k, i) => (k === "exon" ? i : -1)).filter((i) => i >= 0), [kinds]);
  const remainingAfter = useMemo(() => {
    if (!active) return kinds.map((_, i) => i);
    return kinds.map((k, i) => (k === "intron" && i >= active.start && i < active.end ? -1 : i)).filter((i) => i >= 0);
  }, [kinds, active]);

  const activeMid = active ? ((active.start + active.end - 1) / 2 - (n - 1) / 2) * spacing : 0;

  return (
    <group position={[0, 0.05, 0.2]}>
      <group position={[activeMid, 1.35, -0.35]} scale={0.42}>
        <Spliceosome assemble={1} seeThrough />
      </group>
      <MolLabel text="Spliceosome" position={[activeMid, 2.05, -0.2]} tone="enz" />
      {kinds.map((kind, i) => {
        const restX = (i - (n - 1) / 2) * spacing;
        const intron = kind === "intron";
        const inActive = !!active && i >= active.start && i < active.end;
        let x = restX;
        let y = 0;
        let opacity = 1;
        if (inActive) {
          const span = Math.max(1, active.end - active.start);
          const u = (i - active.start) / span;
          y = Math.sin(u * Math.PI) * 1.55 * loop;
          x = restX + (0.5 - u) * 0.18 * loop;
          opacity = 1 - fade;
        } else if (!intron) {
          const compact = remainingAfter.indexOf(i);
          const compactX = (compact - (remainingAfter.length - 1) / 2) * spacing;
          x = THREE.MathUtils.lerp(restX, compactX, join);
        }
        if (opacity < 0.05) return null;
        const color = intron ? "#8a9a4a" : "#ee6b9a";
        return (
          <group key={`${kind}-${i}`} position={[x, y, 0]} scale={inActive ? 1 - fade * 0.2 : 1}>
            <mesh>
              <sphereGeometry args={[0.12, 14, 12]} />
              <meshPhysicalMaterial
                color={color}
                roughness={0.28}
                clearcoat={0.7}
                emissive={color}
                emissiveIntensity={inActive ? 0.35 + loop * 0.4 : intron ? 0.16 : 0.22}
                transparent={inActive}
                opacity={opacity}
                depthWrite={!inActive}
              />
            </mesh>
            <Billboard position={[0, 0, 0.02]}>
              <Text
                fontSize={0.09}
                color={intron ? "#f2f4dc" : "#fff0f4"}
                anchorX="center"
                anchorY="middle"
                outlineWidth={0.01}
                outlineColor="#14161a"
                fillOpacity={opacity}
              >
                {letters[i]}
              </Text>
            </Billboard>
          </group>
        );
      })}
      {runs.map((r) => {
        const mid = (r.start + r.end - 1) / 2;
        const restX = (mid - (n - 1) / 2) * spacing;
        const isActive = active && r.start === active.start && r.kind === "intron";
        if (r.kind === "intron") {
          if (isActive && fade > 0.9) return null;
          return (
            <MolLabel
              key={`r${r.kind}${r.index}`}
              text={isActive ? `Intron ${r.index} · cutting` : `Intron ${r.index}`}
              position={[restX, isActive ? 1.15 * loop + 0.55 : -0.48, 0.1]}
              tone={isActive ? "mute" : "mute"}
            />
          );
        }
        const ei0 = exonIdx.indexOf(r.start);
        return (
          <MolLabel
            key={`r${r.kind}${r.index}`}
            text={`Exon ${r.index}`}
            position={[restX, -0.48, 0.1]}
            tone="rna"
          />
        );
      })}
    </group>
  );
}

export function TranslationScene() {
  const aminoAcids = useGame((s) => s.aminoAcids);
  useCue(() => useGame.getState().addAmino());
  return (
    <group>
      <spotLight position={[0, 6.2, 3]} intensity={28} angle={0.6} penumbra={0.6} color="#fff4e8" />
      <Ribosome seeThrough />
      <MolLabel text="Ribosome" position={[0, 1.55, 0.3]} tone="enz" />
      <RNAStrand count={18} origin={[-2.8, -0.15, 0.1]} dir={[1, 0.02, 0]} />
      <group position={[0.85, 0.55, 0.35]}>
        <TRNA />
      </group>
      <group position={[0.05, -0.85, 0.1]}>
        <Peptide count={aminoAcids} />
      </group>
      <MolLabel text="Growing protein" position={[0.4, -1.35, 0.2]} tone="rna" />
    </group>
  );
}

export function CargoScene() {
  const cargoAttached = useGame((s) => s.cargoAttached);
  const t = useRef(cargoAttached ? 1 : 0);
  const [u, setU] = useState(cargoAttached ? 1 : 0);

  useFrame((_, dt) => {
    const s = useGame.getState();
    if (s.paused) return;
    if (s.stageComplete || cargoAttached) {
      t.current = 1;
      if (u < 1) setU(1);
      return;
    }
    if (!s.acting && s.processLeft <= 0) return;
    if (s.processLeft > 0) {
      s.consumeProcess();
      s.startAct();
    }
    t.current = Math.min(1, t.current + Math.min(dt, 0.08) * 0.9);
    setU(t.current);
    if (t.current > 0.2 && t.current < 0.65) s.setMessage("Adaptors reaching up — the vesicle is docking.");
    if (t.current >= 1) s.attachCargo();
  });

  const drop = u * u * (3 - 2 * u);
  const vesY = THREE.MathUtils.lerp(2.85, 2.02, drop);
  const vesZ = THREE.MathUtils.lerp(0.05, -0.42, drop);
  const hitch = Math.max(0, (u - 0.18) / 0.55);

  return (
    <group>
      <spotLight position={[2, 5, 4]} intensity={24} angle={0.6} penumbra={0.65} color="#fff2dc" />
      <pointLight position={[0.4, 2.4, 1.2]} intensity={8} distance={8} color="#7ec8c0" />
      <KinesinModel cargo={false} labeled={false} motorBeat="empty" stride={0} followRoot />
      <group position={[0.04, vesY, vesZ]}>
        <CargoVesicle radius={0.92} seed={3} />
      </group>
      {hitch > 0.02 ? (
        <group>
          <mesh position={[0.02, 0.95 + hitch * 0.35, -0.12 - hitch * 0.12]} rotation={[0.55, 0, 0]}>
            <capsuleGeometry args={[0.045, 0.55 * hitch + 0.12, 6, 8]} />
            <meshPhysicalMaterial color="#3d9a82" roughness={0.35} clearcoat={0.5} />
          </mesh>
          <mesh position={[0.03, 1.15 + hitch * 0.42, -0.22 - hitch * 0.14]}>
            <sphereGeometry args={[0.07, 12, 10]} />
            <meshPhysicalMaterial color="#2a7a66" roughness={0.3} />
          </mesh>
        </group>
      ) : null}
      <MolLabel text="Kinesin" position={[0.95, 0.55, 0.25]} tone="enz" />
      <MolLabel text="Cargo vesicle" position={[0.85, vesY + 0.85, vesZ]} tone="mute" />
      <MolLabel
        text={u > 0.85 ? "Latched" : u > 0.2 ? "Docking…" : "Tap Latch cargo"}
        position={[0.15, -0.55, 0.4]}
        tone={u > 0.85 ? "enz" : "fg"}
        essential
      />
    </group>
  );
}

function MotorRig({ kind }: { kind: "kinesin" | "dynein" | "fail" }) {
  const paused = useGame((s) => s.paused);
  const keys = useGame((s) => s.keys);
  const atpBound = useGame((s) => s.atpBound);
  const stepping = useGame((s) => s.stepping);
  const stepPhase = useGame((s) => s.stepPhase);
  const branchBias = useGame((s) => s.branchBias);
  const camMode = useGame((s) => s.camMode);
  const collected = useGame((s) => s.collected);
  const delivered = useGame((s) => s.delivered);
  const stageComplete = useGame((s) => s.stageComplete);
  const kinesinT = useGame((s) => s.kinesinT);
  const motorBeat = useGame((s) => s.motorBeat);
  const nucPhase = useGame((s) => s.nucPhase);

  const kin = useRef<THREE.Group>(null);
  const phase = useRef(0);
  const cooldown = useRef(0);
  const spaceLatch = useRef(false);
  const stepLatch = useRef(false);
  const stepFrom = useRef(0);
  const strideRef = useRef(Math.round(useGame.getState().kinesinT / STEP_ALONG));
  const { camera } = useThree();

  const isDynein = kind === "dynein";
  const dirSign = isDynein ? -1 : 1;

  useFrame((_, rawDt) => {
    if (paused) return;
    const dt = Math.min(rawDt, 0.1);
    cooldown.current = Math.max(0, cooldown.current - dt);

    const s = useGame.getState();
    let steer = 0;
    if (isHeld(s.keys, "KeyA", "ArrowLeft")) steer += 1;
    if (isHeld(s.keys, "KeyD", "ArrowRight")) steer -= 1;
    const nextBias = THREE.MathUtils.clamp(s.branchBias + steer * dt * 1.8, -1, 1);
    if (nextBias !== s.branchBias) s.setBranchBias(nextBias);

    const spaceDown = isHeld(keys, "Space");
    if (spaceDown && !spaceLatch.current && !s.stepping && cooldown.current <= 0) {
      if (s.chemAction()) cooldown.current = 0.12;
    }
    spaceLatch.current = spaceDown;

    if (s.motorBeat === "release" || s.motorBeat === "enter") {
      const next = Math.min(1, s.nucPhase + dt * 0.72);
      s.setNucPhase(next);
      if (next >= 1) {
        if (s.motorBeat === "release") s.finishRelease();
        else s.finishEnter();
      }
    }

    if (s.autoPlay && !s.paused && !s.stageComplete && cooldown.current <= 0) {
      const now = useGame.getState();
      if (now.motorBeat === "adp") {
        now.releaseAdp();
        cooldown.current = 0.2;
      } else if (now.motorBeat === "empty" && now.atp > 0) {
        now.bindAtp();
        cooldown.current = 0.2;
      } else if (now.motorBeat === "atp" && !now.stepping) {
        if (now.beginStep()) {
          phase.current = 0;
          stepFrom.current = useGame.getState().kinesinT;
          cooldown.current = 0.1;
        }
      }
    }

    const stepDown = isHeld(keys, "KeyW", "ArrowUp");
    if (stepDown && !stepLatch.current && !s.stepping && cooldown.current <= 0) {
      if (s.beginStep()) {
        phase.current = 0;
        stepFrom.current = useGame.getState().kinesinT;
        cooldown.current = 0.1;
      }
    }
    stepLatch.current = stepDown;

    if (useGame.getState().stepping) {
      phase.current += dt * 1.35;
      const p = Math.min(1, phase.current);
      const dest = stepFrom.current + dirSign * STEP_ALONG;
      const swing = p <= 0.32 ? 0 : Math.min(1, (p - 0.32) / 0.5);
      const move = swing * swing * (3 - 2 * swing);
      useGame.setState({
        stepPhase: p,
        kinesinT: THREE.MathUtils.lerp(stepFrom.current, dest, move),
      });
      if (p >= 1) {
        useGame.setState({ kinesinT: dest });
        s.finishStep(0);
        strideRef.current += 1;
        phase.current = 0;
      }
    }

    const t = useGame.getState().kinesinT;
    sampleTrackSurface(t, nextBias, _surf);
    sampleTrackTangent(t, nextBias, _tan);
    sampleTrackUp(t, nextBias, _surfUp);

    const lean = nextBias * 0.62;
    const c = Math.cos(lean);
    const si = Math.sin(lean);
    _face
      .set((_tan.x * c + _tan.z * si) * dirSign, _tan.y * dirSign, (-_tan.x * si + _tan.z * c) * dirSign)
      .normalize();
    s.setKinesinYaw(Math.atan2(-_face.x, -_face.z));
    if (kind !== "fail") s.setProgress(isDynein ? 1 - t : t);

    if (kin.current) {
      kin.current.position.copy(_surf);
      _tmp.copy(_surf).sub(_face);
      _lookMtx.lookAt(kin.current.position, _tmp, _up);
      _wantQ.setFromRotationMatrix(_lookMtx);
      kin.current.quaternion.slerp(_wantQ, 1 - Math.exp(-16 * dt));
    }

    _fwd.copy(_face);
    _right.crossVectors(_fwd, _up);
    if (_right.lengthSq() < 1e-8) _right.set(1, 0, 0);
    else _right.normalize();

    const persp = camera as THREE.PerspectiveCamera;
    if (camMode === "firstPerson") {
      persp.fov = 52;
      persp.updateProjectionMatrix();
      _camPos.copy(_surf).addScaledVector(_surfUp, 1.85).addScaledVector(_fwd, -2.35);
      _look.copy(_surf).addScaledVector(_fwd, 2.6).addScaledVector(_surfUp, 0.22);
      camera.position.lerp(_camPos, 1 - Math.exp(-10 * dt));
      camera.lookAt(_look);
    } else if (camMode === "chase") {
      persp.fov = 46;
      persp.updateProjectionMatrix();
      _camPos.copy(_surf).addScaledVector(_surfUp, 2.25).addScaledVector(_fwd, -2.55).addScaledVector(_right, 2.15);
      _look.copy(_surf).addScaledVector(_surfUp, 1.5).addScaledVector(_fwd, 0.2);
      camera.position.lerp(_camPos, 1 - Math.exp(-6 * dt));
      camera.lookAt(_look);
    } else {
      persp.fov = 50;
      persp.updateProjectionMatrix();
    }

    for (const orb of ATP_SPAWNS) {
      if (useGame.getState().collected[orb.id]) continue;
      sampleTrackSurface(orb.t, nextBias, _orb);
      _orb.addScaledVector(_right, orb.side * 0.55);
      _orb.addScaledVector(_surfUp, 0.35);
      if (_surf.distanceTo(_orb) < 1.05) s.collectAtp(orb.id, 2);
    }

    if (kind === "kinesin" && t > 0.96 && !delivered) s.deliver();
    if (kind === "dynein" && t < 0.06 && !stageComplete) {
      s.setProgress(1);
      if (!useGame.getState().stageComplete) {
        useGame.setState({ stageComplete: true, lastMessage: "Minus end reached. Continue to recycle cargo." });
      }
    }
  });

  const destPlus = useMemo(() => sampleTrack(1, 0), []);
  const destMinus = useMemo(() => sampleTrack(0, 0), []);
  const orbs = kind === "fail" ? ATP_SPAWNS.slice(0, 4) : ATP_SPAWNS;

  return (
    <group>
      <PathMicrotubule />
      <group ref={kin}>
        <spotLight position={[0.2, 4.2, 1.2]} intensity={22} angle={0.7} penumbra={0.7} color="#fff6ea" />
        <pointLight position={[0.4, 3.2, -0.4]} intensity={12} distance={10} color="#7ec8c0" decay={2} />
        {isDynein ? (
          <DyneinModel
            stepPhase={stepPhase}
            atpBound={atpBound || stepping}
            cargo
            stride={strideRef.current}
            followRoot
            motorBeat={motorBeat}
            nucPhase={nucPhase}
          />
        ) : (
          <KinesinModel
            stepPhase={stepPhase}
            atpBound={atpBound || stepping}
            cargo
            stride={strideRef.current}
            followRoot
            motorBeat={motorBeat}
            nucPhase={nucPhase}
          />
        )}
        <MolLabel text={isDynein ? "Dynein" : "Kinesin"} position={isDynein ? [1.05, 1.15, 0.15] : [0.85, 0.75, 0.2]} tone="enz" />
        <MolLabel text="Cargo vesicle" position={[0.55, 2.35, 0.35]} tone="mute" />
        <MolLabel text={isDynein ? "← minus end" : "plus end →"} position={[0.2, 0.06, 1.85]} tone="dna" essential />
        <NanoRuler position={[0.85, 0.02, -0.4]} />
      </group>
      {orbs.map((orb) => {
        const p = sampleTrackSurface(orb.t, branchBias);
        const pos: [number, number, number] = [p.x + orb.side * 0.55, p.y + 0.38, p.z];
        const kinP = sampleTrackSurface(kinesinT, branchBias);
        const dist = Math.hypot(pos[0] - kinP.x, pos[1] - kinP.y, pos[2] - kinP.z);
        const hot = !collected[orb.id] && dist < 1.7;
        return (
          <group key={orb.id} position={pos}>
            <AtpOrb collected={!!collected[orb.id]} hot={hot} labeled={!collected[orb.id] && (hot || orb.id === "a2")} />
          </group>
        );
      })}
      {isDynein ? (
        <group position={[destMinus.x - 1.5, destMinus.y + 0.8, destMinus.z + 3]}>
          <NucleusBlob radius={2.1} />
        </group>
      ) : (
        <group position={[destPlus.x + 2.6, destPlus.y + 0.6, destPlus.z - 2.2]}>
          <Organelle />
        </group>
      )}
    </group>
  );
}

export function KinesinScene() {
  return <MotorRig kind="kinesin" />;
}

export function DyneinScene() {
  return <MotorRig kind="dynein" />;
}

export function MotFailScene() {
  const split = useGame((s) => s.splitView);
  const stepping = useGame((s) => s.stepping);
  const stepPhase = useGame((s) => s.stepPhase);
  const atpBound = useGame((s) => s.atpBound);
  const motorBeat = useGame((s) => s.motorBeat);
  const nucPhase = useGame((s) => s.nucPhase);
  const twitch = stepping ? Math.sin(stepPhase * Math.PI * 4) * 0.08 : 0;

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = useGame.getState();
    if (s.paused) return;
    if (isHeld(s.keys, "Space") && !s.stepping) s.chemAction();
    if (isHeld(s.keys, "KeyW", "ArrowUp") && s.motorBeat === "atp" && !s.stepping) s.beginStep();
    if (s.motorBeat === "release" || s.motorBeat === "enter") {
      const next = Math.min(1, s.nucPhase + dt * 0.72);
      s.setNucPhase(next);
      if (next >= 1) {
        if (s.motorBeat === "release") s.finishRelease();
        else s.finishEnter();
      }
    }
    if (s.stepping) {
      const p = Math.min(1, s.stepPhase + dt * 1.1);
      useGame.setState({ stepPhase: p });
      if (p >= 1) s.finishStep(0);
    }
  });

  const fail = (
    <group>
      <Microtubule length={12} rotation={[0, Math.PI / 2, 0]} />
      <group position={[twitch, TUBE_RADIUS + 0.14, 0.05]} rotation={[0, Math.PI / 2, 0]}>
        <KinesinModel
          stepPhase={stepping ? stepPhase * 0.22 : 0}
          atpBound={atpBound || stepping}
          cargo
          motorBeat={motorBeat}
          nucPhase={nucPhase}
        />
      </group>
      <MolLabel text="Stalled" position={[0.35, 1.7, 0]} tone="rna" />
    </group>
  );
  const healthy = (
    <group>
      <Microtubule length={12} rotation={[0, Math.PI / 2, 0]} />
      <group position={[0, TUBE_RADIUS + 0.14, 0.05]} rotation={[0, Math.PI / 2, 0]}>
        <KinesinModel stepPhase={0.55} atpBound cargo motorBeat="atp" nucPhase={1} labeled={false} />
      </group>
      <MolLabel text="Healthy walk" position={[0.35, 1.7, 0]} tone="enz" />
    </group>
  );
  return split ? <SplitPair left={healthy} right={fail} /> : fail;
}

export function DeliveryScene() {
  const delivered = useGame((s) => s.delivered);
  const t = useRef(delivered ? 1 : 0);
  const [u, setU] = useState(delivered ? 1 : 0);
  useFrame((_, dt) => {
    const s = useGame.getState();
    if (s.paused) return;
    if (s.stageComplete || delivered) {
      t.current = 1;
      if (u < 1) setU(1);
      return;
    }
    if (!s.acting && s.processLeft <= 0) return;
    if (s.processLeft > 0) {
      s.consumeProcess();
      s.startAct();
    }
    t.current = Math.min(1, t.current + Math.min(dt, 0.08) * 0.85);
    setU(t.current);
    if (t.current >= 1) s.deliver();
  });
  const e = u * u * (3 - 2 * u);
  return (
    <group>
      <spotLight position={[2, 6, 3]} intensity={24} angle={0.55} penumbra={0.6} color="#fff2dc" />
      <Organelle />
      <group
        position={[
          THREE.MathUtils.lerp(0.2, 1.6, e),
          THREE.MathUtils.lerp(1.8, 0.8, e),
          THREE.MathUtils.lerp(-0.4, 0.4, e),
        ]}
      >
        <CargoVesicle radius={0.85} seed={5} />
      </group>
      <MolLabel text={u > 0.85 ? "Unloaded" : "Tap Unload"} position={[0.4, 2.2, 0.2]} tone="enz" essential />
    </group>
  );
}

export function RecycleScene() {
  const recycled = useGame((s) => s.recycled);
  const t = useRef(recycled ? 1 : 0);
  const [u, setU] = useState(recycled ? 1 : 0);
  useFrame((_, dt) => {
    const s = useGame.getState();
    if (s.paused) return;
    if (s.stageComplete || recycled) {
      t.current = 1;
      if (u < 1) setU(1);
      return;
    }
    if (!s.acting && s.processLeft <= 0) return;
    if (s.processLeft > 0) {
      s.consumeProcess();
      s.startAct();
    }
    t.current = Math.min(1, t.current + Math.min(dt, 0.08) * 0.8);
    setU(t.current);
    if (t.current >= 1) s.recycle();
  });
  return (
    <group>
      <spotLight position={[0, 6, 3]} intensity={22} angle={0.55} penumbra={0.65} color="#fff2dc" />
      <NucleusBlob radius={2.2} />
      <group position={[0.2, 0.4 + (1 - u) * 0.35, 2.4]}>
        <DyneinModel cargo={false} labeled={false} motorBeat="empty" />
      </group>
      <MolLabel text={u > 0.85 ? "Handed off" : "Tap Hand off"} position={[0, 2.4, 1.2]} tone="enz" essential />
    </group>
  );
}

export function LabScene() {
  const labPhase = useGame((s) => s.labPhase);
  const pose = labToPose(labPhase);
  return (
    <group>
      <spotLight position={[2, 5, 4]} intensity={26} angle={0.6} penumbra={0.65} color="#fff4e8" />
      <Microtubule length={12} rotation={[0, Math.PI / 2, 0]} />
      <group position={[0, TUBE_RADIUS + 0.14, 0]} rotation={[0, Math.PI / 2, 0]}>
        <KinesinModel
          stepPhase={pose.stepPhase}
          atpBound={pose.atpBound}
          cargo
          stride={0}
          followRoot
          motorBeat={pose.motorBeat}
          nucPhase={pose.nucPhase}
        />
      </group>
      <MolLabel text="Mechanism lab" position={[0, 2.15, 0.9]} tone="enz" />
    </group>
  );
}

export function HdCagScene() {
  const cagCount = useGame((s) => s.cagCount);
  useCue(() => useGame.getState().addCag());
  return (
    <group>
      <spotLight position={[0, 6, 3]} intensity={24} angle={0.6} penumbra={0.6} color="#fff2dc" />
      <SplitPair
        left={
          <group>
            <DNAHelix length={18} motif="CAG" showLetters position={[0, -1.6, 0]} />
            <CagTract count={18} origin={[-2.4, 0.8, 0.2]} />
            <MolLabel text="Healthy · ~18 CAG" position={[0, 1.6, 0]} tone="enz" />
          </group>
        }
        right={
          <group>
            <DNAHelix length={22} motif="CAG" showLetters position={[0, -1.6, 0]} />
            <CagTract count={cagCount} origin={[-2.4, 0.8, 0.2]} />
            <MolLabel text={`Expanded · ${cagCount} CAG`} position={[0, 1.6, 0]} tone="rna" />
          </group>
        }
      />
    </group>
  );
}

export function HdPolyQScene() {
  const polyQ = useGame((s) => s.polyQ);
  useCue(() => useGame.getState().addPolyQ());
  return (
    <group>
      <spotLight position={[0, 6, 3]} intensity={24} angle={0.55} penumbra={0.6} color="#fff2dc" />
      <SplitPair
        left={
          <group>
            <Ribosome seeThrough />
            <PolyQChain count={8} />
            <MolLabel text="Normal Q stretch" position={[0.4, 1.5, 0]} tone="enz" />
          </group>
        }
        right={
          <group>
            <Ribosome seeThrough />
            <PolyQChain count={polyQ} />
            <MolLabel text={`polyQ · ${polyQ}`} position={[0.4, 1.5, 0]} tone="rna" />
          </group>
        }
      />
    </group>
  );
}

export function HdAggregateScene() {
  const aggregates = useGame((s) => s.aggregates);
  useCue(() => useGame.getState().addAggregate());
  return (
    <group>
      <spotLight position={[1, 6, 3]} intensity={22} angle={0.55} penumbra={0.65} color="#fff2dc" />
      <SplitPair
        left={
          <group>
            <ProteinBlob color="#8aa090" radius={0.7} seed={2} />
            <MolLabel text="Soluble" position={[0, 1.2, 0]} tone="enz" />
          </group>
        }
        right={
          <group>
            <AggregateClump count={aggregates} />
            <MolLabel text="Toxic clumps" position={[0, 1.4, 0]} tone="rna" />
          </group>
        }
      />
    </group>
  );
}

export function SplFailScene() {
  useCue(() => useGame.getState().failSplice());
  return (
    <group>
      <spotLight position={[0, 6, 3]} intensity={24} angle={0.55} penumbra={0.65} color="#fff2dc" />
      <SplitPair
        left={
          <group>
            <Spliceosome assemble={1} seeThrough />
            <SpliceChain kinds={DEFAULT_PRE_MRNA} loop={1} fade={1} join={1} />
            <MolLabel text="Introns out" position={[0, 1.9, 0]} tone="enz" />
          </group>
        }
        right={
          <group>
            <Spliceosome assemble={0.7} />
            <SpliceChain kinds={DEFAULT_PRE_MRNA} loop={0.35} fade={0} join={0} />
            <MolLabel text="Intron kept" position={[0, 1.9, 0]} tone="rna" />
          </group>
        }
      />
    </group>
  );
}

export function NsTranslateScene() {
  const aminoAcids = useGame((s) => s.aminoAcids);
  useCue(() => useGame.getState().hitStop());
  return (
    <group>
      <spotLight position={[0, 6, 3]} intensity={24} angle={0.55} penumbra={0.6} color="#fff2dc" />
      <Ribosome seeThrough />
      <RNAStrand count={12} origin={[-2.2, -0.1, 0]} dir={[1, 0, 0]} />
      <StopCodon position={[1.1, 0.15, 0.2]} pulse />
      <Peptide count={aminoAcids} />
      <MolLabel text="Premature stop" position={[1.2, 0.7, 0.2]} tone="rna" />
    </group>
  );
}

export function SmaSplicingScene() {
  const exonSkipped = useGame((s) => s.exonSkipped);
  useCue(() => useGame.getState().skipExon());
  const kinds: RnaKind[] = exonSkipped
    ? Array.from({ length: 12 }, (_, i) => (i < 6 ? "exon" : "intron"))
    : DEFAULT_PRE_MRNA;
  return (
    <group>
      <spotLight position={[0, 6, 3]} intensity={24} angle={0.55} penumbra={0.65} color="#fff2dc" />
      <SplitPair
        left={
          <group>
            <Spliceosome assemble={1} seeThrough />
            <SpliceChain kinds={DEFAULT_PRE_MRNA} loop={1} fade={1} join={1} />
            <MolLabel text="Exon 7 kept" position={[0, 1.9, 0]} tone="enz" />
          </group>
        }
        right={
          <group>
            <Spliceosome assemble={1} />
            <SpliceChain kinds={kinds} loop={exonSkipped ? 1 : 0.2} fade={exonSkipped ? 1 : 0} join={exonSkipped ? 1 : 0} />
            <MolLabel text="Exon 7 skipped" position={[0, 1.9, 0]} tone="rna" />
          </group>
        }
      />
    </group>
  );
}

export function CfFoldScene() {
  const misfolded = useGame((s) => s.misfolded);
  const degraded = useGame((s) => s.degraded);
  useCue(() => {
    const s = useGame.getState();
    if (!s.misfolded) s.misfoldProtein();
    else s.degradeProtein();
  });
  return (
    <group>
      <spotLight position={[1, 6, 3]} intensity={22} angle={0.55} penumbra={0.65} color="#fff2dc" />
      <ErMembrane />
      <SplitPair
        left={
          <group>
            <CftrChannel />
            <PlasmaPatch />
            <MolLabel text="At the membrane" position={[0, 1.4, 0]} tone="enz" />
          </group>
        }
        right={
          <group>
            {!degraded ? <CftrChannel misfolded={misfolded} /> : null}
            <group position={[1.1, 0.2, 0.3]}>
              <Proteasome engaged={degraded} />
            </group>
            <MolLabel text={degraded ? "Degraded" : "Misfolded"} position={[0, 1.4, 0]} tone="rna" />
          </group>
        }
      />
    </group>
  );
}

const NPC_SCALE = 0.68;
const NPC_STRIDE = { k: 0.56, d: 0.52 };

function NpcWalker({
  kind,
  length,
  seed,
  speed,
}: {
  kind: "k" | "d";
  length: number;
  seed: number;
  speed: number;
}) {
  const dir = kind === "d" ? -1 : 1;
  const strideWorld = NPC_STRIDE[kind] * NPC_SCALE;
  const half = length * 0.4;
  const acc = useRef({
    beat: "adp" as "adp" | "release" | "empty" | "enter" | "atp" | "step",
    nuc: 0,
    phase: 0,
    stride: Math.floor(seed * 8),
    z0: (seed - 0.5) * length * 0.7,
    hold: 0.2 + seed * 0.7,
  });
  const [pose, setPose] = useState(() => ({
    beat: acc.current.beat,
    nuc: 0,
    phase: 0,
    stride: acc.current.stride,
    z: acc.current.z0,
  }));

  useFrame((_, rawDt) => {
    if (useGame.getState().paused) return;
    const dt = Math.min(rawDt, 0.05);
    const st = acc.current;
    const rate = 0.65 + speed * 0.35;

    if (st.beat === "adp") {
      st.hold -= dt;
      if (st.hold <= 0) {
        st.beat = "release";
        st.nuc = 0;
      }
    } else if (st.beat === "release") {
      st.nuc = Math.min(1, st.nuc + dt * 0.85 * rate);
      if (st.nuc >= 1) {
        st.beat = "empty";
        st.hold = 0.12;
      }
    } else if (st.beat === "empty") {
      st.hold -= dt;
      if (st.hold <= 0) {
        st.beat = "enter";
        st.nuc = 0;
      }
    } else if (st.beat === "enter") {
      st.nuc = Math.min(1, st.nuc + dt * 0.85 * rate);
      if (st.nuc >= 1) {
        st.beat = "atp";
        st.hold = 0.1;
        st.nuc = 1;
      }
    } else if (st.beat === "atp") {
      st.hold -= dt;
      if (st.hold <= 0) {
        st.beat = "step";
        st.phase = 0;
      }
    } else {
      st.phase = Math.min(1, st.phase + dt * (0.9 + speed * 0.7));
      if (st.phase >= 1) {
        st.z0 += dir * strideWorld;
        if (st.z0 > half) st.z0 = -half;
        if (st.z0 < -half) st.z0 = half;
        st.phase = 0;
        st.stride += 1;
        st.beat = "adp";
        st.nuc = 0;
        st.hold = 0.16 + (st.stride % 3) * 0.05;
      }
    }

    const swing = st.phase <= 0.32 ? 0 : Math.min(1, (st.phase - 0.32) / 0.5);
    const e = swing * swing * (3 - 2 * swing);
    setPose({
      beat: st.beat,
      nuc: st.nuc,
      phase: st.beat === "step" ? st.phase : 0,
      stride: st.stride,
      z: st.z0 + (st.beat === "step" ? dir * strideWorld * e : 0),
    });
  });

  const motorBeat = pose.beat === "step" ? "atp" : pose.beat;

  return (
    <group position={[0, TUBE_RADIUS + 0.14, pose.z]} rotation={[0, dir < 0 ? Math.PI : 0, 0]} scale={NPC_SCALE}>
      {kind === "d" ? (
        <DyneinModel
          cargo
          stepPhase={pose.phase}
          atpBound={pose.beat === "atp" || pose.beat === "step" || pose.beat === "enter"}
          stride={pose.stride}
          followRoot
          labeled={false}
          motorBeat={motorBeat}
          nucPhase={pose.nuc}
        />
      ) : (
        <KinesinModel
          cargo
          stepPhase={pose.phase}
          atpBound={pose.beat === "atp" || pose.beat === "step" || pose.beat === "enter"}
          stride={pose.stride}
          followRoot
          labeled={false}
          motorBeat={motorBeat}
          nucPhase={pose.nuc}
        />
      )}
    </group>
  );
}

export function NetworkBackdrop() {
  const tubes = useMemo(
    () => [
      { p: [2.6, 2.15, 6.2] as const, r: [1.12, 0.28, 0.62] as const, len: 14, walker: "k" as const, seed: 0.12, speed: 0.48 },
      { p: [-2.9, 1.85, 5.4] as const, r: [1.28, -0.22, -0.55] as const, len: 13, walker: "d" as const, seed: 0.4, speed: 0.34 },
      { p: [3.4, -1.35, 3.8] as const, r: [1.72, 0.12, 0.38] as const, len: 11, walker: null, seed: 0, speed: 0 },
      { p: [-3.1, 3.2, 1.2] as const, r: [0.95, 0.42, 0.18] as const, len: 12, walker: "k" as const, seed: 0.62, speed: 0.4 },
      { p: [4.6, 0.55, -4.5] as const, r: [Math.PI / 2, 0.04, 0.48] as const, len: 16, walker: "k" as const, seed: 0.28, speed: 0.44 },
      { p: [-4.8, 0.2, -8] as const, r: [Math.PI / 2, -0.06, -0.52] as const, len: 15, walker: "d" as const, seed: 0.75, speed: 0.3 },
      { p: [6.2, 2.4, -16] as const, r: [Math.PI / 2, 0.1, 0.88] as const, len: 18, walker: "k" as const, seed: 0.88, speed: 0.38 },
      { p: [-6.4, 2.1, -20] as const, r: [Math.PI / 2, -0.08, -0.34] as const, len: 16, walker: "d" as const, seed: 0.18, speed: 0.33 },
      { p: [1.4, 3.5, -10] as const, r: [1.05, 0.55, 0.2] as const, len: 12, walker: "k" as const, seed: 0.5, speed: 0.36 },
    ],
    [],
  );
  return (
    <group>
      {tubes.map((tube, i) => (
        <group key={i} position={tube.p} rotation={tube.r}>
          <Microtubule length={tube.len} />
          {tube.walker ? <NpcWalker kind={tube.walker} length={tube.len} seed={tube.seed} speed={tube.speed} /> : null}
        </group>
      ))}
    </group>
  );
}

function stageFraming(stage: string, nucleotides: number) {
  const split = useGame.getState().splitView && isPathologyStage(stage as never);
  const cell = useGame.getState().scaleView === "cell";
  let r =
    stage === "lab"
      ? 3.6
      : stage === "title"
        ? 4.4
        : stage === "transcription"
          ? 3.6 + Math.min(2.4, nucleotides * 0.12)
          : stage === "splicing" || stage === "spl_fail" || stage === "sma_splice"
            ? 7.2
          : stage === "cargo" || stage === "cf_fold"
            ? 6.2
            : isMotorStage(stage as never)
              ? 6.8
              : 5.4;
  if (split) r = Math.max(r, 10.4);
  if (cell) r *= 3.4;
  const y =
    stage === "title" || stage === "transcription"
      ? 0.95
      : stage === "lab"
        ? 1.35
        : 1.55;
  const lookY =
    stage === "transcription" || stage === "title"
      ? 0.2
      : stage === "splicing"
        ? 0.35
        : isMotorStage(stage as never)
          ? 1.45
          : 0.25;
  return { r, y: cell && stage !== "lab" ? y + 4.5 : y, lookY };
}

export function StageCamera() {
  const stage = useGame((s) => s.stage);
  const camMode = useGame((s) => s.camMode);
  const nucleotides = useGame((s) => s.nucleotides);
  const kinesinT = useGame((s) => s.kinesinT);
  const branchBias = useGame((s) => s.branchBias);
  const { camera } = useThree();
  const controls = useRef<{
    target: THREE.Vector3;
    update: () => void;
    object: THREE.Camera;
  } | null>(null);
  const [idle, setIdle] = useState(true);
  const prevFollow = useRef(new THREE.Vector3());
  const followReady = useRef(false);

  useLayoutEffect(() => {
    setIdle(true);
    followReady.current = false;
    const persp = camera as THREE.PerspectiveCamera;
    persp.fov = 48;
    persp.updateProjectionMatrix();
    if (isMotorStage(stage)) {
      const t = useGame.getState().kinesinT;
      const b = useGame.getState().branchBias;
      sampleTrackSurface(t, b, _surf);
      sampleTrackTangent(t, b, _tan);
      sampleTrackUp(t, b, _surfUp);
      _right.crossVectors(_tan, _up);
      if (_right.lengthSq() < 1e-8) _right.set(1, 0, 0);
      else _right.normalize();
      camera.position.copy(_surf).addScaledVector(_surfUp, 2.7).addScaledVector(_tan, -2.55).addScaledVector(_right, 2.6);
      controls.current?.target.copy(_surf).addScaledVector(_surfUp, 1.45);
    } else if (stage === "lab") {
      camera.position.set(0.2, 1.75, 4.35);
      controls.current?.target.set(0, 0.7, 0);
    } else if (stage === "transcription") {
      camera.position.set(2.05, 0.72, 3.15);
      controls.current?.target.set(0, 0.18, 0);
    } else if (stage === "splicing") {
      camera.position.set(0.2, 1.4, 7.1);
      controls.current?.target.set(0, 0.3, 0);
    } else if (stage === "cargo") {
      camera.position.set(2.15, 1.55, 4.1);
      controls.current?.target.set(0, 1.05, 0);
    } else if (stage === "title") {
      camera.position.set(2.15, 0.8, 3.6);
      controls.current?.target.set(0, 0.12, 0);
    } else {
      const frame = stageFraming(stage, useGame.getState().nucleotides);
      camera.position.set(2.4, frame.y, frame.r);
      controls.current?.target.set(0, frame.lookY, 0);
    }
    controls.current?.update();
  }, [stage, camera]);

  useFrame(() => {
    if (!controls.current) return;
    const frame = stageFraming(stage, nucleotides);
    if (isMotorStage(stage) && camMode === "orbit") {
      sampleTrackSurface(kinesinT, branchBias, _surf);
      _look.copy(_surf).addScaledVector(sampleTrackUp(kinesinT, branchBias, _surfUp), 1.45);
      if (!followReady.current) {
        prevFollow.current.copy(_look);
        followReady.current = true;
      } else {
        _tmp.copy(_look).sub(prevFollow.current);
        prevFollow.current.copy(_look);
        if (_tmp.lengthSq() > 0) {
          controls.current.target.add(_tmp);
          camera.position.add(_tmp);
        }
      }
    } else if (!isMotorStage(stage)) {
      controls.current.target.y = THREE.MathUtils.lerp(controls.current.target.y, frame.lookY, 0.06);
    }
  });

  return (
    <OrbitControls
      key={stage}
      ref={controls as never}
      makeDefault
      enabled={camMode === "orbit" || !isMotorStage(stage)}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      autoRotate={false}
      rotateSpeed={0.72}
      minDistance={1.4}
      maxDistance={16}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI * 0.66}
      onStart={() => setIdle(false)}
    />
  );
}
