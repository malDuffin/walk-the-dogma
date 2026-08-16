import { Billboard, Html, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import {
  AXIAL_STEP,
  DIMER_RADIUS,
  TUBE_RADIUS,
  sampleTrack,
  sampleTrackTangent,
  trackPoints,
} from "./path";
import { useGame } from "./store";

const BASE_COLORS: Record<string, string> = {
  A: "#c45c5c",
  T: "#4d7ec8",
  U: "#5b8fd4",
  G: "#4fa37a",
  C: "#d4b04a",
};

const _glyphTex = new Map<string, THREE.CanvasTexture>();

function glyphTexture(letter: string) {
  const key = letter.toUpperCase();
  const hit = _glyphTex.get(key);
  if (hit) return hit;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  ctx.font = "800 170px ui-sans-serif, system-ui, 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 18;
  ctx.strokeStyle = "rgba(10,12,16,0.55)";
  ctx.strokeText(key, size / 2, size / 2 + 8);
  ctx.fillStyle = "#f7f4ee";
  ctx.fillText(key, size / 2, size / 2 + 8);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  _glyphTex.set(key, tex);
  return tex;
}

function OnSphereLetter({ letter, radius = 0.085 }: { letter: string; radius?: number }) {
  const map = useMemo(() => glyphTexture(letter), [letter]);
  const s = radius * 1.62;
  return (
    <Billboard follow>
      <mesh position={[0, 0, radius * 0.12]} renderOrder={3}>
        <planeGeometry args={[s, s]} />
        <meshBasicMaterial map={map} transparent depthTest depthWrite={false} toneMapped={false} />
      </mesh>
    </Billboard>
  );
}

function FresnelOutline({
  color = "#f2f6ff",
  power = 7.2,
  gain = 1.65,
}: {
  color?: string;
  power?: number;
  gain?: number;
}) {
  const mat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uPower: { value: power },
        uGain: { value: gain },
      },
      vertexShader: /* glsl */ `
        varying vec3 vViewN;
        void main() {
          vViewN = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uPower;
        uniform float uGain;
        varying vec3 vViewN;
        void main() {
          float ndv = abs(dot(normalize(vViewN), vec3(0.0, 0.0, 1.0)));
          float f = pow(clamp(1.0 - ndv, 0.0, 1.0), uPower);
          float rim = smoothstep(0.42, 0.95, f);
          gl_FragColor = vec4(uColor * (0.35 + rim * uGain), rim);
        }
      `,
    });
  }, [color, power, gain]);
  return <primitive object={mat} attach="material" />;
}

function rimColor(hex: string) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color("#f4f7ff"), 0.55);
  return `#${c.getHexString()}`;
}

export function MolLabel({
  text,
  position,
  tone = "mute",
  essential = false,
}: {
  text: string;
  position: [number, number, number];
  tone?: "mute" | "fg" | "rna" | "dna" | "enz";
  essential?: boolean;
}) {
  const showLabels = useGame((s) => s.showLabels);
  if (!essential && !showLabels) return null;
  const color =
    tone === "rna"
      ? "#f4a0c0"
      : tone === "dna"
        ? "#e0b07a"
        : tone === "enz"
          ? "#8ee0a8"
          : tone === "fg"
            ? "#eceef1"
            : "#9aa1ab";
  return (
    <Html
      position={position}
      center
      distanceFactor={9}
      zIndexRange={[20, 0]}
      style={{ pointerEvents: "none", userSelect: "none", WebkitUserSelect: "none" }}
    >
      <div
        style={{
          fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
          fontSize: "11px",
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color,
          background: "rgba(12,14,18,0.82)",
          border: "1px solid rgba(42,46,54,0.95)",
          borderRadius: "8px",
          padding: "3px 8px",
          whiteSpace: "nowrap",
          lineHeight: 1.2,
          WebkitUserSelect: "none",
          userSelect: "none",
        }}
      >
        {text}
      </div>
    </Html>
  );
}

export function BioMaterial({
  color,
  roughness = 0.34,
  clearcoat = 0.62,
  metalness = 0.04,
  emissive,
  emissiveIntensity = 0,
  transparent = false,
  opacity = 1,
  transmission = 0,
  thickness = 0.4,
  sheen = 0.38,
  depthWrite,
}: {
  color: string;
  roughness?: number;
  clearcoat?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  transmission?: number;
  thickness?: number;
  sheen?: number;
  depthWrite?: boolean;
}) {
  const glass = transparent || opacity < 1 || transmission > 0;
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      clearcoat={clearcoat}
      clearcoatRoughness={0.22}
      sheen={sheen}
      sheenColor="#f2e8dc"
      sheenRoughness={0.52}
      emissive={emissive ?? "#000000"}
      emissiveIntensity={emissiveIntensity}
      transparent={glass}
      opacity={opacity}
      transmission={transmission}
      thickness={thickness}
      depthWrite={depthWrite ?? !glass}
      envMapIntensity={glass ? 1.15 : 0.85}
    />
  );
}

export function DNAHelix({
  length = 36,
  radius = 0.52,
  rise = 0.26,
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  openAt,
  palette = "amber",
  motif,
  showLetters = false,
}: {
  length?: number;
  radius?: number;
  rise?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  openAt?: number;
  palette?: "amber" | "cool";
  motif?: "CAG";
  showLetters?: boolean;
}) {
  const { ptsA, ptsB, bases } = useMemo(() => {
    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    const bases: {
      p: THREE.Vector3;
      q: THREE.Vector3;
      lp: [number, number, number];
      lq: [number, number, number];
      c: string;
      c2: string;
      letter: string;
      letter2: string;
    }[] = [];
    const seq = motif === "CAG" ? "CAGCAGCAGCAGCAGCAGCAGCAGCAGCAGCAG" : "ATGCGTACCGATGCTTAGGCATGCGTAC";
    const pair: Record<string, string> = { A: "T", T: "A", G: "C", C: "G" };
    for (let i = 0; i < length; i++) {
      const t = i * rise;
      const ang = i * 0.62;
      let r = radius;
      let split = 0;
      if (openAt !== undefined) {
        const d = Math.abs(i - openAt);
        if (d < 5) {
          const w = (5 - d) / 5;
          r = radius + w * 0.22;
          split = w * 0.16;
        }
      }
      const a = new THREE.Vector3(Math.cos(ang) * r + split, t, Math.sin(ang) * r);
      const b = new THREE.Vector3(Math.cos(ang + Math.PI) * r - split, t, Math.sin(ang + Math.PI) * r);
      ptsA.push(a);
      ptsB.push(b);
      const letter = seq[i % seq.length]!;
      const letter2 = pair[letter] ?? "T";
      const p = a.clone().lerp(b, 0.18);
      const q = a.clone().lerp(b, 0.82);
      bases.push({
        p,
        q,
        lp: [p.x, p.y + 0.13, p.z],
        lq: [q.x, q.y + 0.13, q.z],
        c: BASE_COLORS[letter] ?? "#888",
        c2: BASE_COLORS[letter2] ?? "#bbb",
        letter,
        letter2,
      });
    }
    return { ptsA, ptsB, bases };
  }, [length, radius, rise, openAt, motif]);

  const tubeA = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), length * 4, 0.068, 10, false),
    [ptsA, length],
  );
  const tubeB = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), length * 4, 0.068, 10, false),
    [ptsB, length],
  );
  const strandA = palette === "amber" ? "#d4a06a" : "#4a82c4";
  const strandB = palette === "amber" ? "#c4844a" : "#8a93a0";

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={tubeA} castShadow>
        <BioMaterial color={strandA} roughness={0.28} clearcoat={0.72} />
      </mesh>
      <mesh geometry={tubeB} castShadow>
        <BioMaterial color={strandB} roughness={0.32} clearcoat={0.65} />
      </mesh>
      {bases.map((b, i) => (
        <group key={i}>
          <group position={b.p.toArray()}>
            <mesh>
              <sphereGeometry args={[0.092, 16, 14]} />
              <BioMaterial color={b.c} roughness={0.28} clearcoat={0.7} />
            </mesh>
            {showLetters ? <OnSphereLetter letter={b.letter} radius={0.092} /> : null}
          </group>
          <group position={b.q.toArray()}>
            <mesh>
              <sphereGeometry args={[0.092, 16, 14]} />
              <BioMaterial color={b.c2} roughness={0.3} clearcoat={0.65} />
            </mesh>
            {showLetters ? <OnSphereLetter letter={b.letter2} radius={0.092} /> : null}
          </group>
        </group>
      ))}
    </group>
  );
}

export function RNAStrand({
  count,
  origin = [0, 0, 0] as [number, number, number],
  dir = [0, -1, 0.15] as [number, number, number],
  color = "#ee6b9a",
  letters,
  kinds,
  newestAtOrigin = false,
}: {
  count: number;
  origin?: [number, number, number];
  dir?: [number, number, number];
  color?: string;
  letters?: string;
  kinds?: ("exon" | "intron")[];
  newestAtOrigin?: boolean;
}) {
  const pts = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let i = 0; i < Math.max(2, count); i++) {
      const k = newestAtOrigin ? Math.max(0, count - 1) - i : i;
      out.push(
        new THREE.Vector3(
          origin[0] + dir[0] * k * 0.22 + Math.sin(i * 0.7) * 0.06,
          origin[1] + dir[1] * k * 0.22,
          origin[2] + dir[2] * k * 0.22 + Math.cos(i * 0.55) * 0.05,
        ),
      );
    }
    return out;
  }, [count, origin, dir, newestAtOrigin]);
  const geo = useMemo(() => {
    if (pts.length < 2) return new THREE.BufferGeometry();
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, count * 3), 0.055, 8, false);
  }, [pts, count]);
  const segs = useMemo(() => {
    if (!kinds?.length) return [];
    const out: { kind: "exon" | "intron"; mid: number }[] = [];
    let i = 0;
    while (i < kinds.length) {
      const k = kinds[i]!;
      let j = i + 1;
      while (j < kinds.length && kinds[j] === k) j++;
      if (j - i >= 3) out.push({ kind: k, mid: (i + j - 1) / 2 });
      i = j;
    }
    return out;
  }, [kinds]);
  if (count < 1) return null;
  return (
    <group>
      {count >= 2 ? (
        <mesh geometry={geo} castShadow>
          <BioMaterial color={color} roughness={0.3} clearcoat={0.6} emissive={color} emissiveIntensity={0.12} />
        </mesh>
      ) : null}
      {pts.slice(0, count).map((p, i) => {
        const intron = kinds?.[i] === "intron";
        const bead = intron ? "#8a9a4a" : color;
        return (
          <group key={i} position={[p.x, p.y, p.z]}>
            <mesh>
              <sphereGeometry args={[0.095, 14, 12]} />
              <BioMaterial color={bead} roughness={0.26} clearcoat={0.7} emissive={bead} emissiveIntensity={0.22} />
            </mesh>
            {letters?.[i] ? <OnSphereLetter letter={letters[i]!} radius={0.095} /> : null}
          </group>
        );
      })}
      {segs.map((s) => {
        const p = pts[Math.round(s.mid)] ?? pts[0]!;
        return (
          <MolLabel
            key={`${s.kind}-${s.mid}`}
            text={s.kind === "intron" ? "Intron · junk" : "Exon · recipe"}
            position={[p.x + 0.55, p.y, p.z]}
            tone={s.kind === "intron" ? "mute" : "rna"}
          />
        );
      })}
    </group>
  );
}

export function ProteinBlob({
  color,
  radius = 1,
  seed = 1,
  children,
  seeThrough = false,
}: {
  color: string;
  radius?: number;
  seed?: number;
  children?: ReactNode;
  seeThrough?: boolean;
}) {
  const offsets = useMemo(() => {
    const r = (n: number) => {
      const x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    const n = seeThrough ? 3 : 8;
    return Array.from({ length: n }, (_, i) => {
      const a = r(i + 1) * Math.PI * 2;
      const b = r(i + 7) * Math.PI;
      const d = radius * (0.32 + r(i + 13) * 0.48);
      return [
        Math.cos(a) * Math.sin(b) * d,
        Math.cos(b) * d * 0.72,
        Math.sin(a) * Math.sin(b) * d,
        radius * (0.36 + r(i + 21) * 0.3),
      ] as const;
    });
  }, [radius, seed, seeThrough]);
  const glass = seeThrough
    ? { transparent: true, opacity: 0.62, transmission: 0.28, thickness: 0.9, roughness: 0.22, clearcoat: 0.85 }
    : { roughness: 0.38, clearcoat: 0.48, sheen: 0.5 };
  const rim = rimColor(color);
  return (
    <group>
      <mesh castShadow={!seeThrough}>
        <icosahedronGeometry args={[radius, 2]} />
        <BioMaterial color={color} sheen={0.5} {...glass} />
      </mesh>
      {seeThrough ? (
        <mesh scale={1.04}>
          <icosahedronGeometry args={[radius, 2]} />
          <FresnelOutline color={rim} />
        </mesh>
      ) : null}
      {offsets.map((o, i) => (
        <group key={i} position={[o[0], o[1], o[2]]}>
          <mesh castShadow={!seeThrough}>
            <icosahedronGeometry args={[o[3], 2]} />
            <BioMaterial color={color} {...glass} roughness={seeThrough ? 0.18 : 0.42} />
          </mesh>
          {seeThrough ? (
            <mesh scale={1.055}>
              <icosahedronGeometry args={[o[3], 1]} />
              <FresnelOutline color={rim} power={6.6} gain={1.45} />
            </mesh>
          ) : null}
        </group>
      ))}
      {children}
    </group>
  );
}

export function Polymerase({ open = 0, seeThrough = false }: { open?: number; seeThrough?: boolean }) {
  return (
    <group>
      <ProteinBlob color="#e8d7a4" radius={1.22} seed={3} seeThrough={seeThrough} />
      <group position={[0.72, 0.22, 0.28]}>
        <ProteinBlob color="#4ade80" radius={0.68} seed={8} seeThrough={seeThrough} />
      </group>
      <group position={[-0.55, 0.08, 0.42]}>
        <ProteinBlob color="#60a5fa" radius={0.62} seed={12} seeThrough={seeThrough} />
      </group>
      <group position={[0.15, -0.55, 0.55]}>
        <ProteinBlob color="#3b82f6" radius={0.42} seed={16} seeThrough={seeThrough} />
      </group>
      <mesh position={[0.2, -0.15, 0.9]} rotation={[0.2, 0, 0.1]}>
        <torusGeometry args={[0.42, 0.11, 12, 28]} />
        <BioMaterial
          color="#5a9ad4"
          roughness={seeThrough ? 0.16 : 0.4}
          transparent={seeThrough}
          opacity={seeThrough ? 0.5 : 1}
          transmission={seeThrough ? 0.45 : 0}
        />
      </mesh>
      {seeThrough ? (
        <>
          <mesh position={[0.2, -0.15, 0.9]} rotation={[0.2, 0, 0.1]} scale={1.08}>
            <torusGeometry args={[0.42, 0.11, 10, 24]} />
            <FresnelOutline color="#cfe8ff" power={5.8} gain={1.5} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.48, 0.48, 2.8, 20, 1, true]} />
            <meshPhysicalMaterial color="#1c1814" transparent opacity={0.14} side={THREE.BackSide} depthWrite={false} />
          </mesh>
        </>
      ) : null}
      <mesh position={[0, 0, 0]} scale={[1 + open * 0.04, 1, 1]}>
        <boxGeometry args={[0.01, 0.01, 0.01]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
    </group>
  );
}

export function Spliceosome({ assemble = 1, seeThrough = false }: { assemble?: number; seeThrough?: boolean }) {
  const lobes = [
    { c: "#8aa4b4", p: [-1.4, 0.3, 0.2] as const, r: 0.95, s: 1 },
    { c: "#6a9a78", p: [1.3, 0.15, 0.1] as const, r: 0.9, s: 2 },
    { c: "#b08a78", p: [0.1, 1.1, -0.3] as const, r: 0.75, s: 3 },
    { c: "#8a82a8", p: [0.2, -1.05, 0.25] as const, r: 0.8, s: 4 },
    { c: "#9aa46e", p: [-0.2, 0.1, 1.15] as const, r: 0.62, s: 5 },
  ];
  return (
    <group>
      {lobes.map((l, i) => (
        <group key={i} position={l.p.map((v) => v * (0.4 + assemble * 0.6)) as [number, number, number]}>
          <ProteinBlob color={l.c} radius={l.r} seed={l.s} seeThrough={seeThrough} />
        </group>
      ))}
    </group>
  );
}

export function Ribosome({ seeThrough = false }: { seeThrough?: boolean }) {
  return (
    <group>
      <group position={[0, 0.55, 0]}>
        <ProteinBlob color="#8d939c" radius={1.55} seed={11} seeThrough={seeThrough} />
      </group>
      <group position={[0.15, -1.05, 0.35]}>
        <ProteinBlob color="#6e7c8c" radius={1.05} seed={19} seeThrough={seeThrough} />
      </group>
      <mesh position={[0.05, -0.2, 0.85]} rotation={[0.4, 0.1, 0]}>
        <torusGeometry args={[0.55, 0.09, 10, 24]} />
        <BioMaterial
          color="#5a6874"
          roughness={seeThrough ? 0.2 : 0.45}
          transparent={seeThrough}
          opacity={seeThrough ? 0.5 : 1}
          transmission={seeThrough ? 0.4 : 0}
        />
      </mesh>
    </group>
  );
}

export function TRNA({ color = "#d4a24c" }: { color?: string }) {
  return (
    <group>
      <mesh>
        <capsuleGeometry args={[0.12, 0.55, 8, 12]} />
        <BioMaterial color={color} roughness={0.32} />
      </mesh>
      <mesh position={[0.22, 0.18, 0]} rotation={[0, 0, 0.9]}>
        <capsuleGeometry args={[0.1, 0.32, 8, 12]} />
        <BioMaterial color={color} roughness={0.32} />
      </mesh>
      <mesh position={[-0.16, 0.22, 0.04]} rotation={[0, 0, -0.7]}>
        <capsuleGeometry args={[0.08, 0.22, 6, 10]} />
        <BioMaterial color={color} roughness={0.34} />
      </mesh>
      <mesh position={[0, -0.42, 0]}>
        <sphereGeometry args={[0.15, 16, 14]} />
        <BioMaterial color="#e8d8b0" roughness={0.28} />
      </mesh>
    </group>
  );
}

export function Peptide({ count }: { count: number }) {
  const colors = ["#c27a7a", "#7aa3c2", "#c2b07a", "#7ab392", "#9a86b8", "#c48a6a"];
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} position={[0.05 * Math.sin(i), -0.22 * i, 0.04 * Math.cos(i)]}>
          <sphereGeometry args={[0.135, 14, 12]} />
          <BioMaterial color={colors[i % colors.length]} roughness={0.32} />
        </mesh>
      ))}
    </group>
  );
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _right = new THREE.Vector3();
const _nrm = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _hitchMid = new THREE.Vector3();
const _hitchDir = new THREE.Vector3();
const _pos = new THREE.Vector3();
const _tan = new THREE.Vector3();

const TUBULIN_VIOLET = ["#5a3d86", "#6b4a94", "#4a3274", "#634088"];
const TUBULIN_GOLD = ["#d4a44a", "#e0b85c", "#c49438", "#ecc870"];

function tubulinColor(i: number, k: number) {
  const pal = (i + k) % 2 === 0 ? TUBULIN_VIOLET : TUBULIN_GOLD;
  return pal[(i * 3 + k) % pal.length]!;
}

function tubulinMaterial() {
  return (
    <meshPhysicalMaterial
      vertexColors
      roughness={0.46}
      metalness={0.04}
      clearcoat={0.32}
      clearcoatRoughness={0.42}
      sheen={0.62}
      sheenColor="#e8c878"
      sheenRoughness={0.62}
      envMapIntensity={0.6}
    />
  );
}

export function Microtubule({
  length = 48,
  position = [0, 0, 0] as [number, number, number],
  rotation = [0, 0, 0] as [number, number, number],
  dense = true,
}: {
  length?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  dense?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dimers = useMemo(() => {
    const items: { p: [number, number, number]; c: string; s: number }[] = [];
    const proto = 13;
    const step = dense ? AXIAL_STEP : AXIAL_STEP * 1.7;
    const steps = Math.floor(length / step);
    for (let i = 0; i < steps; i += 1) {
      for (let k = 0; k < proto; k++) {
        if (!dense && (i + k) % 2 !== 0) continue;
        const a = (k / proto) * Math.PI * 2 + i * 0.09;
        items.push({
          p: [Math.cos(a) * TUBE_RADIUS, Math.sin(a) * TUBE_RADIUS, -length / 2 + i * step],
          c: tubulinColor(i, k),
          s: 0.94 + ((i * 13 + k * 7) % 11) * 0.011,
        });
      }
    }
    return items;
  }, [length, dense]);
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    dimers.forEach((d, i) => {
      _dummy.position.set(d.p[0], d.p[1], d.p[2]);
      _dummy.scale.setScalar(d.s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      mesh.setColorAt(i, _color.set(d.c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [dimers]);
  return (
    <group position={position} rotation={rotation}>
      <instancedMesh ref={meshRef} args={[undefined, undefined, dimers.length]} castShadow>
        <sphereGeometry args={[DIMER_RADIUS, 10, 8]} />
        {tubulinMaterial()}
      </instancedMesh>
    </group>
  );
}

export function PathMicrotubule({
  bias = 0,
  t0 = 0,
  t1 = 1,
}: {
  bias?: number;
  t0?: number;
  t1?: number;
  samples?: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const { dimers, lumen, count } = useMemo(() => {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    sampleTrack(t0, bias, a);
    let len = 0;
    for (let i = 1; i <= 48; i++) {
      sampleTrack(t0 + ((t1 - t0) * i) / 48, bias, b);
      len += a.distanceTo(b);
      a.copy(b);
    }
    const steps = Math.max(12, Math.round(len / AXIAL_STEP));
    const items: { p: THREE.Vector3; q: THREE.Quaternion; c: string }[] = [];
    const quat = new THREE.Quaternion();
    const look = new THREE.Matrix4();
    const proto = 13;
    for (let i = 0; i < steps; i++) {
      const t = t0 + ((t1 - t0) * i) / Math.max(1, steps - 1);
      sampleTrack(t, bias, _pos);
      sampleTrackTangent(t, bias, _tan);
      _right.crossVectors(_tan, _up);
      if (_right.lengthSq() < 1e-8) _right.set(1, 0, 0);
      else _right.normalize();
      _nrm.crossVectors(_right, _tan).normalize();
      look.makeBasis(_right, _nrm, _tan);
      quat.setFromRotationMatrix(look);
      for (let k = 0; k < proto; k++) {
        const ang = (k / proto) * Math.PI * 2 + i * 0.095;
        const radial = _right
          .clone()
          .multiplyScalar(Math.cos(ang) * TUBE_RADIUS)
          .addScaledVector(_nrm, Math.sin(ang) * TUBE_RADIUS);
        items.push({ p: _pos.clone().add(radial), q: quat.clone(), c: tubulinColor(i, k) });
      }
    }
    const pts = trackPoints(bias, t0, t1, Math.max(20, Math.round(steps / 4)));
    const lumenGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, TUBE_RADIUS - 0.1, 18, false);
    return { dimers: items, lumen: lumenGeo, count: items.length };
  }, [bias, t0, t1]);
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    dimers.forEach((d, i) => {
      _dummy.position.copy(d.p);
      _dummy.quaternion.copy(d.q);
      _dummy.scale.set(0.92, 0.92, 1.22);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
      mesh.setColorAt(i, _color.set(d.c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [dimers]);
  return (
    <group>
      <mesh geometry={lumen}>
        <meshPhysicalMaterial color="#100812" roughness={0.94} side={THREE.BackSide} envMapIntensity={0.06} />
      </mesh>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow>
        <sphereGeometry args={[DIMER_RADIUS * 1.08, 8, 6]} />
        {tubulinMaterial()}
      </instancedMesh>
    </group>
  );
}

export function FoldedMotor({
  color,
  radius,
  seed,
  seeThrough = false,
}: {
  color: string;
  radius: number;
  seed: number;
  seeThrough?: boolean;
}) {
  const lobes = useMemo(() => {
    const r = (n: number) => {
      const x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return Array.from({ length: seeThrough ? 8 : 16 }, (_, i) => {
      const a = r(i + 1) * Math.PI * 2;
      const b = r(i + 9) * Math.PI;
      const d = radius * (0.18 + r(i + 17) * 0.62);
      return {
        p: [Math.cos(a) * Math.sin(b) * d, Math.cos(b) * d * 0.7, Math.sin(a) * Math.sin(b) * d] as [number, number, number],
        s: radius * (0.22 + r(i + 29) * 0.28),
      };
    });
  }, [radius, seed, seeThrough]);
  const glass = seeThrough
    ? { transparent: true, opacity: 0.42, transmission: 0.55, thickness: 0.7, roughness: 0.2, clearcoat: 0.8 }
    : { roughness: 0.42, clearcoat: 0.22, sheen: 0.55 };
  return (
    <group>
      <mesh castShadow={!seeThrough}>
        <icosahedronGeometry args={[radius * 0.55, 1]} />
        <BioMaterial color={color} sheen={0.55} {...glass} />
      </mesh>
      {lobes.map((l, i) => (
        <mesh key={i} position={l.p} castShadow={!seeThrough}>
          <icosahedronGeometry args={[l.s, 1]} />
          <BioMaterial color={color} {...glass} roughness={seeThrough ? 0.24 : 0.46} />
        </mesh>
      ))}
    </group>
  );
}

function fibonacciPoints(n: number, radius: number) {
  const pts: [number, number, number][] = [];
  const phi = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / Math.max(1, n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = phi * i;
    pts.push([Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius]);
  }
  return pts;
}

export function CargoVesicle({
  radius = 1.22,
  seed = 3,
  tone = "slate",
}: {
  radius?: number;
  seed?: number;
  tone?: "slate" | "teal";
}) {
  const bumps = useMemo(() => {
    const r = (n: number) => {
      const x = Math.sin(n * 19.19 + seed * 41.7) * 43758.5453;
      return x - Math.floor(x);
    };
    return fibonacciPoints(40, radius * 0.9).map((p, i) => ({
      p: p.map((v, k) => v * (0.9 + r(i + k + 3) * 0.14)) as [number, number, number],
      s: radius * (0.1 + r(i + 11) * 0.09),
      kind: i % 7,
    }));
  }, [radius, seed]);
  const core = tone === "teal" ? "#2f8a86" : "#4a6c7c";
  const bumpA = tone === "teal" ? "#3a9a94" : "#5c8494";
  const bumpB = tone === "teal" ? "#267870" : "#3a5868";
  return (
    <group>
      <mesh castShadow>
        <sphereGeometry args={[radius * 0.86, 32, 24]} />
        <BioMaterial color={core} roughness={0.5} clearcoat={0.28} sheen={0.55} />
      </mesh>
      {bumps.map((b, i) => (
        <mesh key={i} position={b.p} castShadow>
          <sphereGeometry args={[b.s, 10, 8]} />
          <BioMaterial
            color={b.kind === 0 ? "#c8c060" : b.kind === 1 ? "#6a9a78" : i % 2 === 0 ? bumpA : bumpB}
            roughness={0.52}
          />
        </mesh>
      ))}
    </group>
  );
}

export function FlexibleCargo({
  hip = [0, 0.78, 0] as [number, number, number],
  labeled = false,
  seed = 4,
  tone = "teal",
}: {
  hip?: [number, number, number];
  labeled?: boolean;
  seed?: number;
  tone?: "teal" | "tan";
}) {
  const cargo = useRef<THREE.Group>(null);
  const segs = useRef<THREE.Mesh[]>([]);
  const pos = useRef(new THREE.Vector3(hip[0] + 0.05, hip[1] + 1.4, hip[2] - 0.36));
  const vel = useRef(new THREE.Vector3());
  const tip = useMemo(
    () => new THREE.Vector3(hip[0] + 0.02, hip[1] + 1.12, hip[2] - 0.2),
    [hip],
  );
  const coilA = tone === "teal" ? "#3d9a82" : "#c9b48a";
  const coilB = tone === "teal" ? "#2a7a66" : "#a89070";

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    const tx = hip[0] + 0.06;
    const ty = hip[1] + 1.42;
    const tz = hip[2] - 0.38;
    vel.current.x += (tx - pos.current.x) * 16 * dt;
    vel.current.y += (ty - pos.current.y) * 16 * dt;
    vel.current.z += (tz - pos.current.z) * 16 * dt;
    vel.current.multiplyScalar(Math.exp(-6.5 * dt));
    pos.current.addScaledVector(vel.current, dt);
    if (cargo.current) cargo.current.position.copy(pos.current);

    const slack = _hitchMid.set(
      (tip.x + pos.current.x) * 0.5 + 0.05,
      (tip.y + pos.current.y) * 0.5 - 0.08,
      (tip.z + pos.current.z) * 0.5,
    );
    const pts = [tip, slack, pos.current];
    for (let i = 0; i < 2; i++) {
      const mesh = segs.current[i];
      if (!mesh) continue;
      const a = pts[i]!;
      const b = pts[i + 1]!;
      mesh.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, (a.z + b.z) * 0.5);
      _hitchDir.set(b.x - a.x, b.y - a.y, b.z - a.z);
      const len = _hitchDir.length() || 0.08;
      _hitchDir.multiplyScalar(1 / len);
      mesh.quaternion.setFromUnitVectors(_up, _hitchDir);
      mesh.scale.set(1, len / 0.36, 1);
    }
  });

  return (
    <group>
      <group position={hip} rotation={[0.18, 0.02, 0.03]}>
        <CoiledCoilStalk length={1.16} colorA={coilA} colorB={coilB} />
      </group>
      <mesh position={tip.toArray()}>
        <sphereGeometry args={[0.095, 12, 10]} />
        <BioMaterial color={coilA} roughness={0.34} sheen={0.4} />
      </mesh>
      {[0, 1].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            if (el) segs.current[i] = el;
          }}
        >
          <capsuleGeometry args={[0.042, 0.36, 6, 8]} />
          <BioMaterial color={i === 0 ? coilA : "#4ea878"} roughness={0.3} sheen={0.45} />
        </mesh>
      ))}
      <group ref={cargo}>
        <group position={[0.02, 0.02, -0.04]} scale={0.72}>
          <CargoVesicle radius={0.95} seed={seed} />
        </group>
        {labeled ? <MolLabel text="Cargo vesicle" position={[0.55, 0.35, 0.1]} tone="mute" /> : null}
      </group>
    </group>
  );
}

export function CargoAdaptors({
  from = [0, 1.7, -0.15],
  to = [0.08, 2.55, -0.78],
  chains = 3,
  labeled = false,
}: {
  from?: [number, number, number];
  to?: [number, number, number];
  chains?: number;
  labeled?: boolean;
}) {
  const paths = useMemo(() => {
    return Array.from({ length: chains }, (_, i) => {
      const spread = (i - (chains - 1) / 2) * 0.22;
      const midY = (from[1] + to[1]) * 0.5 + 0.08;
      const pts = [
        new THREE.Vector3(from[0] + spread * 0.35, from[1], from[2] + spread * 0.15),
        new THREE.Vector3(from[0] * 0.45 + to[0] * 0.55 + spread, midY, from[2] * 0.4 + to[2] * 0.6 + spread * 0.2),
        new THREE.Vector3(to[0] + spread * 0.55, to[1] - 0.12, to[2] + spread * 0.25),
      ];
      const curve = new THREE.CatmullRomCurve3(pts);
      const beads = curve.getPoints(7);
      return { geo: new THREE.TubeGeometry(curve, 14, 0.016, 6, false), beads };
    });
  }, [from, to, chains]);
  return (
    <group>
      {paths.map((p, i) => (
        <group key={i}>
          <mesh geometry={p.geo}>
            <BioMaterial color={i % 2 === 0 ? "#3d8a68" : "#4ea878"} roughness={0.32} sheen={0.45} />
          </mesh>
          {p.beads.map((b, k) => (
            <mesh key={k} position={[b.x, b.y, b.z]}>
              <sphereGeometry args={[0.028 + (k % 2) * 0.006, 8, 6]} />
              <BioMaterial color={k % 3 === 0 ? "#6ec898" : "#3a7a5c"} roughness={0.36} />
            </mesh>
          ))}
        </group>
      ))}
      {labeled ? <MolLabel text="Cargo adaptor" position={[to[0] + 0.35, (from[1] + to[1]) * 0.5, to[2]]} tone="enz" /> : null}
    </group>
  );
}

export function Mitochondrion({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh rotation={[0.2, 0.4, 0.1]} scale={[1.7, 0.7, 0.72]}>
        <sphereGeometry args={[0.42, 16, 12]} />
        <BioMaterial color="#6a8a78" roughness={0.48} sheen={0.35} />
      </mesh>
      <mesh rotation={[0.2, 0.4, 0.1]} scale={[1.35, 0.42, 0.45]}>
        <sphereGeometry args={[0.38, 12, 10]} />
        <BioMaterial color="#3d5a48" roughness={0.55} />
      </mesh>
      {[-0.18, 0, 0.18].map((x) => (
        <mesh key={x} position={[x, 0.02, 0]} rotation={[0.3, 0.2, 0.6]} scale={[0.55, 0.12, 0.28]}>
          <sphereGeometry args={[0.22, 8, 6]} />
          <BioMaterial color="#8ab090" roughness={0.42} />
        </mesh>
      ))}
    </group>
  );
}

export function CytoStar({ hot = false }: { hot?: boolean }) {
  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[0.11, 0]} />
        <BioMaterial color="#e09040" roughness={0.22} emissive="#c07020" emissiveIntensity={hot ? 0.9 : 0.35} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation={[0.4, (i * Math.PI) / 2, 0.2]} position={[Math.cos(i) * 0.12, Math.sin(i * 1.7) * 0.08, Math.sin(i) * 0.12]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <BioMaterial color="#f0b060" roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

function MotorHead({
  color,
  bound = false,
  hot = false,
}: {
  color: string;
  bound?: boolean;
  hot?: boolean;
}) {
  const lobes = [
    { p: [0.14, 0.04, -0.08] as const, s: 0.2, sx: 0.85, sy: 0.7, sz: 1 },
    { p: [-0.12, 0.1, 0.1] as const, s: 0.16, sx: 0.9, sy: 0.75, sz: 0.85 },
    { p: [0.02, 0.16, 0.02] as const, s: 0.15, sx: 1, sy: 0.65, sz: 0.8 },
    { p: [0.1, -0.02, 0.12] as const, s: 0.13, sx: 0.8, sy: 0.7, sz: 0.9 },
    { p: [-0.06, -0.04, -0.1] as const, s: 0.12, sx: 0.85, sy: 0.7, sz: 0.8 },
    { p: [0.18, 0.12, 0.06] as const, s: 0.11, sx: 0.9, sy: 0.7, sz: 0.75 },
  ];
  return (
    <group>
      <mesh castShadow scale={[1.2, 0.88, 1.38]} position={[0, 0.06, 0]}>
        <sphereGeometry args={[0.26, 24, 18]} />
        <BioMaterial
          color={color}
          roughness={0.36}
          clearcoat={0.48}
          sheen={0.62}
          emissive={hot ? color : "#000000"}
          emissiveIntensity={hot ? 0.28 : 0}
        />
      </mesh>
      {lobes.map((l, i) => (
        <mesh key={i} position={[...l.p]} scale={[l.sx, l.sy, l.sz]} castShadow>
          <sphereGeometry args={[l.s, 14, 12]} />
          <BioMaterial color={color} roughness={0.4} sheen={0.5} />
        </mesh>
      ))}
      <mesh position={[0.16, 0.08, 0.18]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <BioMaterial color="#164e4a" roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.16, 0.04]} rotation={[0.4, 0, 0]} scale={[1.1, 0.35, 0.85]}>
        <sphereGeometry args={[0.1, 12, 10]} />
        <BioMaterial color="#1d6b66" roughness={0.45} />
      </mesh>
    </group>
  );
}

function CoiledCoilStalk({
  length = 1.25,
  colorA = "#e0c4a0",
  colorB = "#c9a67c",
}: {
  length?: number;
  colorA?: string;
  colorB?: string;
}) {
  const { geoA, geoB } = useMemo(() => {
    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const y = t * length;
      const ang = t * Math.PI * 6.2;
      ptsA.push(new THREE.Vector3(Math.cos(ang) * 0.046, y, Math.sin(ang) * 0.046));
      ptsB.push(new THREE.Vector3(Math.cos(ang + Math.PI) * 0.046, y, Math.sin(ang + Math.PI) * 0.046));
    }
    return {
      geoA: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsA), 44, 0.03, 8, false),
      geoB: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsB), 44, 0.03, 8, false),
    };
  }, [length]);
  return (
    <group>
      <mesh geometry={geoA} castShadow>
        <BioMaterial color={colorA} roughness={0.32} clearcoat={0.45} sheen={0.4} />
      </mesh>
      <mesh geometry={geoB} castShadow>
        <BioMaterial color={colorB} roughness={0.34} clearcoat={0.4} sheen={0.4} />
      </mesh>
    </group>
  );
}

function NucleotideVis({
  kind,
  scale = 1,
}: {
  kind: "atp" | "adp" | "pi";
  scale?: number;
}) {
  const atp = kind === "atp";
  const adp = kind === "adp";
  const base = atp ? "#7ec8c0" : adp ? "#d4a24c" : "#e09050";
  const glow = atp ? "#2f8a82" : adp ? "#b88840" : "#c06020";
  const nP = atp ? 3 : adp ? 2 : 1;
  return (
    <group scale={scale}>
      <mesh position={[0, 0.02, 0]}>
        <sphereGeometry args={[0.055, 12, 10]} />
        <BioMaterial color={base} roughness={0.16} emissive={glow} emissiveIntensity={1.4} />
      </mesh>
      {Array.from({ length: nP }, (_, i) => (
        <mesh key={i} position={[0.045 + i * 0.048, -0.01 + i * 0.012, 0.02]}>
          <sphereGeometry args={[0.032, 10, 8]} />
          <BioMaterial color={atp ? "#d4f08a" : "#f0c878"} roughness={0.2} emissive="#8fbc5a" emissiveIntensity={0.9} />
        </mesh>
      ))}
      <mesh rotation={[0.5, 0.3, Math.PI / 2]} position={[0.02, 0.01, 0]}>
        <torusGeometry args={[0.048, 0.012, 6, 14]} />
        <BioMaterial color={base} roughness={0.22} emissive={glow} emissiveIntensity={0.6} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshBasicMaterial color={base} transparent opacity={0.16} />
      </mesh>
    </group>
  );
}

function EmptyPocket({ visible, labeled = true }: { visible: boolean; labeled?: boolean }) {
  if (!visible) return null;
  return (
    <group position={[0.18, 0.08, 0.2]}>
      <mesh>
        <sphereGeometry args={[0.055, 10, 8]} />
        <meshBasicMaterial color="#0a1214" transparent opacity={0.85} />
      </mesh>
      <mesh>
        <ringGeometry args={[0.06, 0.085, 16]} />
        <meshBasicMaterial color="#7ec8c0" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>
      {labeled ? <MolLabel text="empty pocket" position={[0.12, 0.22, 0]} tone="mute" /> : null}
    </group>
  );
}

function DockedAtp({ progress, labeled = true }: { progress: number; labeled?: boolean }) {
  if (progress <= 0.001) return null;
  const u = progress * progress * (3 - 2 * progress);
  return (
    <group
      position={[
        THREE.MathUtils.lerp(1.05, 0.2, u),
        THREE.MathUtils.lerp(1.25, 0.12, u),
        THREE.MathUtils.lerp(0.62, 0.22, u),
      ]}
      rotation={[0, (1 - u) * 1.2, (1 - u) * 0.4]}
    >
      <NucleotideVis kind="atp" scale={1.05 + (1 - u) * 0.2} />
      {labeled ? (
        <MolLabel text={u > 0.88 ? "ATP seated" : "ATP entering"} position={[0.08, 0.34, 0]} tone="enz" />
      ) : null}
    </group>
  );
}

function LeavingAdp({ leave, labeled = true }: { leave: number; labeled?: boolean }) {
  if (leave >= 0.98) return null;
  const u = leave * leave * (3 - 2 * leave);
  return (
    <group
      position={[0.2 + u * 0.85, 0.12 + u * 1.05, 0.2 + u * 0.35]}
      rotation={[0, u * 1.8, u * 0.7]}
    >
      <NucleotideVis kind="adp" scale={1.05} />
      {labeled && leave < 0.85 ? (
        <MolLabel text={leave < 0.08 ? "ADP seated" : "ADP leaving"} position={[0.16, 0.28, 0]} tone="mute" />
      ) : null}
    </group>
  );
}

function LeavingPi({ leave, labeled = true }: { leave: number; labeled?: boolean }) {
  if (leave <= 0.05) return null;
  const u = Math.min(1, (leave - 0.05) / 0.7);
  return (
    <group position={[-0.12 - u * 0.4, 0.2 + u * 0.7, 0.12]}>
      <NucleotideVis kind="pi" scale={0.85} />
      {labeled && u < 0.75 ? <MolLabel text="Pi" position={[0.1, 0.2, 0]} tone="mute" /> : null}
    </group>
  );
}

function NeckLinker({
  from,
  to,
  taut = 0,
  hot = false,
}: {
  from: [number, number, number];
  to: [number, number, number];
  taut?: number;
  hot?: boolean;
}) {
  const mid: [number, number, number] = [
    (from[0] + to[0]) * 0.5,
    (from[1] + to[1]) * 0.5 + (1 - taut) * 0.08,
    (from[2] + to[2]) * 0.5,
  ];
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const len = Math.hypot(dx, dy, dz) || 0.2;
  const color = hot ? "#c090e0" : "#7a5a9a";
  return (
    <group>
      <mesh position={mid} rotation={[Math.atan2(dz, dy), 0, -Math.atan2(dx, dy)]}>
        <capsuleGeometry args={[0.026 + taut * 0.01, Math.max(0.06, len - 0.05), 6, 8]} />
        <BioMaterial
          color={color}
          roughness={0.28}
          sheen={0.6}
          emissive={hot ? "#6a3088" : "#000000"}
          emissiveIntensity={hot ? 0.35 + taut * 0.8 : 0}
        />
      </mesh>
      {hot && taut > 0.35 ? (
        <mesh position={mid}>
          <sphereGeometry args={[0.09 + taut * 0.06, 10, 8]} />
          <meshBasicMaterial color="#e8c8ff" transparent opacity={0.16 + taut * 0.22} />
        </mesh>
      ) : null}
    </group>
  );
}

export function KinesinModel({
  stepPhase = 0,
  atpBound = false,
  cargo = true,
  stride = 0,
  labeled = true,
  followRoot = false,
  motorBeat = "empty",
  nucPhase = 1,
}: {
  stepPhase?: number;
  atpBound?: boolean;
  cargo?: boolean;
  stride?: number;
  labeled?: boolean;
  followRoot?: boolean;
  motorBeat?: "adp" | "release" | "empty" | "enter" | "atp";
  nucPhase?: number;
}) {
  const zipAmt = stepPhase > 0 ? Math.min(1, stepPhase / 0.32) : motorBeat === "atp" ? 0.18 : 0;
  const swingAmt = stepPhase <= 0.32 ? 0 : Math.min(1, (stepPhase - 0.32) / 0.5);
  const hydro = stepPhase > 0.82 ? (stepPhase - 0.82) / 0.18 : 0;
  const e = swingAmt * swingAmt * (3 - 2 * swingAmt);
  const lift = Math.sin(e * Math.PI);
  const plantY = 0.34;
  const plantFront = 0.28;
  const plantRear = -0.28;
  const strideLen = plantFront - plantRear;
  const swingY = plantY + lift * 0.72;
  const plantZ = followRoot ? plantFront - e * strideLen : plantFront;
  const swingZ = followRoot ? plantRear + e * strideLen : plantRear + e * strideLen * 2;
  const hipY = 0.78 + lift * 0.06;
  const hipZ = followRoot ? 0 : THREE.MathUtils.lerp(0, plantFront * 0.35, e);
  const flip = stride % 2 === 1;
  const cargoSway = Math.sin(e * Math.PI) * 0.08;
  const front = { y: plantY, z: plantZ, rot: 0 };
  const rear = { y: swingY, z: swingZ, rot: lift * 0.9 };
  const a = flip ? rear : front;
  const b = flip ? front : rear;
  const hip: [number, number, number] = [0, hipY, hipZ];
  const leadAtp = (motorBeat === "atp" || motorBeat === "enter") && !flip && hydro < 0.35;
  const trailAtp = (motorBeat === "atp" || motorBeat === "enter") && flip && hydro < 0.35;
  const zipHot = motorBeat === "atp" && zipAmt > 0.2 && swingAmt < 0.55;
  const adpLeave = motorBeat === "adp" ? 0 : motorBeat === "release" ? nucPhase : 1;
  const atpEnter = motorBeat === "enter" ? nucPhase : motorBeat === "atp" || (atpBound && stepPhase > 0) ? 1 : 0;
  const showEmpty = motorBeat === "empty";
  return (
    <group>
      <group position={[-0.16, a.y, a.z]} rotation={[a.rot, 0.08, 0.18]}>
        <MotorHead color={leadAtp ? "#3ecfbf" : "#1f9a90"} bound={leadAtp} hot={leadAtp} />
        {!flip ? <EmptyPocket visible={showEmpty} labeled={labeled} /> : null}
        {!flip ? <DockedAtp progress={!flip ? atpEnter : 0} labeled={labeled} /> : null}
        {!flip ? <LeavingAdp leave={!flip ? adpLeave : 1} labeled={labeled} /> : null}
        {!flip ? <LeavingPi leave={hydro} labeled={labeled} /> : null}
        {labeled ? (
          <MolLabel
            text={
              !flip
                ? motorBeat === "adp" || motorBeat === "release"
                  ? "Lead · ADP"
                  : motorBeat === "empty"
                    ? "Lead · empty"
                    : hydro > 0.2
                      ? "Lead · hydrolyzing"
                      : "Lead · ATP"
                : "Trail · ADP"
            }
            position={[0.05, 0.48, 0]}
            tone={!flip && (motorBeat === "atp" || motorBeat === "enter") ? "enz" : "mute"}
          />
        ) : null}
      </group>
      <group position={[0.16, b.y, b.z]} rotation={[b.rot, -0.08, -0.18]}>
        <MotorHead color={trailAtp ? "#3ecfbf" : "#17847c"} bound={trailAtp} hot={trailAtp} />
        {flip ? <EmptyPocket visible={showEmpty} labeled={labeled} /> : null}
        {flip ? <DockedAtp progress={flip ? atpEnter : 0} labeled={labeled} /> : null}
        {flip ? <LeavingAdp leave={flip ? adpLeave : 1} labeled={labeled} /> : null}
        {flip ? <LeavingPi leave={hydro} labeled={labeled} /> : null}
        {!flip ? (
          <group position={[0.16, 0.08, 0.16]}>
            <NucleotideVis kind="adp" scale={0.8} />
          </group>
        ) : null}
        {labeled ? (
          <MolLabel
            text={
              flip
                ? motorBeat === "adp" || motorBeat === "release"
                  ? "Lead · ADP"
                  : motorBeat === "empty"
                    ? "Lead · empty"
                    : hydro > 0.2
                      ? "Lead · hydrolyzing"
                      : "Lead · ATP"
                : "Trail · ADP"
            }
            position={[0.05, 0.48, 0]}
            tone={flip && (motorBeat === "atp" || motorBeat === "enter") ? "enz" : "mute"}
          />
        ) : null}
      </group>
      <NeckLinker
        from={[-0.16, a.y + 0.16, a.z + zipAmt * 0.1]}
        to={hip}
        taut={zipAmt}
        hot={!flip && zipHot}
      />
      <NeckLinker from={[0.16, b.y + 0.16, b.z]} to={hip} taut={flip ? zipAmt : 0.15} hot={flip && zipHot} />
      {labeled && zipHot ? (
        <MolLabel text="Power stroke · zipper throws the rear head" position={[0.05, hipY + 0.22, hipZ + 0.15]} tone="rna" />
      ) : null}
      <mesh position={hip}>
        <sphereGeometry args={[0.085, 14, 12]} />
        <BioMaterial color="#6a4a88" roughness={0.34} />
      </mesh>
      {cargo ? (
        <FlexibleCargo hip={[0, hipY, hipZ]} labeled={labeled} seed={4} />
      ) : (
        <group position={[0, hipY - 0.02, hipZ]} rotation={[0.22 + lift * 0.08, 0, 0.05]}>
          <CoiledCoilStalk length={1.15} colorA="#3d9a82" colorB="#2a7a66" />
        </group>
      )}
    </group>
  );
}

export function AtpOrb({
  collected = false,
  hot = false,
  labeled = false,
}: {
  collected?: boolean;
  hot?: boolean;
  labeled?: boolean;
}) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const pulse = 1 + Math.sin(clock.elapsedTime * (hot ? 5.2 : 2.4)) * (hot ? 0.12 : 0.05);
    g.current.scale.setScalar(pulse);
    g.current.rotation.y = clock.elapsedTime * 0.8;
  });
  if (collected) return null;
  return (
    <group>
      <group ref={g}>
        <mesh>
          <octahedronGeometry args={[0.16, 0]} />
          <BioMaterial color="#7ec8c0" roughness={0.14} emissive="#2f8a82" emissiveIntensity={hot ? 1.8 : 1.05} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.11, 0.025, 8, 16]} />
          <BioMaterial color="#c8e8a8" roughness={0.22} emissive="#8fbc5a" emissiveIntensity={hot ? 0.9 : 0.35} />
        </mesh>
      </group>
      <mesh>
        <sphereGeometry args={[hot ? 0.48 : 0.34, 16, 14]} />
        <meshBasicMaterial color={hot ? "#d4f06a" : "#7ec8c0"} transparent opacity={hot ? 0.2 : 0.1} />
      </mesh>
      {hot ? (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.12, 0]}>
          <torusGeometry args={[0.32, 0.018, 8, 28]} />
          <meshBasicMaterial color="#e8f08a" transparent opacity={0.85} />
        </mesh>
      ) : null}
      {labeled ? <MolLabel text={hot ? "ATP · bind" : "ATP"} position={[0, 0.42, 0]} tone="enz" /> : null}
    </group>
  );
}

export function Organelle() {
  return (
    <group>
      <CargoVesicle radius={2.15} seed={11} />
    </group>
  );
}

export function FloatingJunk() {
  const bits = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        p: [Math.sin(i * 3.1) * 16, ((i * 1.7) % 10) - 2.6, Math.cos(i * 2.4) * 18] as [number, number, number],
        s: 0.035 + (i % 6) * 0.022,
        c: i % 5 === 0 ? "#e8c888" : i % 5 === 1 ? "#c4a070" : i % 5 === 2 ? "#6a5560" : "#3a4048",
      })),
    [],
  );
  return (
    <group>
      {bits.map((b, i) => (
        <mesh key={i} position={b.p}>
          <icosahedronGeometry args={[b.s, 0]} />
          <meshBasicMaterial color={b.c} transparent opacity={i % 5 < 2 ? 0.7 : 0.45} />
        </mesh>
      ))}
    </group>
  );
}

function AaaRing({
  color,
  hot = false,
  seeThrough = false,
}: {
  color: string;
  hot?: boolean;
  seeThrough?: boolean;
}) {
  const subunits = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return {
          p: [Math.cos(a) * 0.3, Math.sin(a * 2) * 0.02, Math.sin(a) * 0.3] as [number, number, number],
          s: i === 0 ? 0.15 : 0.128 + (i % 2) * 0.012,
          sx: i === 0 ? 1.15 : 1,
        };
      }),
    [],
  );
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.078, 12, 28]} />
        <BioMaterial
          color={color}
          roughness={0.32}
          clearcoat={0.55}
          sheen={0.5}
          emissive={hot ? color : "#000000"}
          emissiveIntensity={hot ? 0.22 : 0}
          transparent={seeThrough}
          opacity={seeThrough ? 0.42 : 1}
          transmission={seeThrough ? 0.55 : 0}
        />
      </mesh>
      {seeThrough ? (
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={1.06}>
          <torusGeometry args={[0.3, 0.082, 10, 24]} />
          <FresnelOutline color={rimColor(color)} power={6.4} gain={1.5} />
        </mesh>
      ) : null}
      {subunits.map((u, i) => (
        <mesh key={i} position={u.p} scale={[u.sx, 0.72, 1]}>
          <sphereGeometry args={[u.s, 14, 12]} />
          <BioMaterial
            color={i === 0 ? "#8aa8c8" : color}
            roughness={0.36}
            sheen={0.45}
            transparent={seeThrough}
            opacity={seeThrough ? 0.5 : 1}
          />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.155, 0.018, 8, 20]} />
        <BioMaterial color="#1c2838" roughness={0.55} />
      </mesh>
    </group>
  );
}

function DyneinStalk({ length = 0.62 }: { length?: number }) {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const ang = t * Math.PI * 5.4;
      pts.push(new THREE.Vector3(Math.cos(ang) * 0.028, -t * length, Math.sin(ang) * 0.028));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.022, 7, false);
  }, [length]);
  return (
    <mesh geometry={geo}>
      <BioMaterial color="#c9b08a" roughness={0.34} clearcoat={0.4} sheen={0.35} />
    </mesh>
  );
}

function Mtbd({ planted }: { planted: boolean }) {
  return (
    <group>
      <mesh scale={[1.35, 0.38, 1.55]} position={[0, 0.01, 0.02]}>
        <sphereGeometry args={[0.12, 14, 12]} />
        <BioMaterial
          color={planted ? "#c49078" : "#9a7464"}
          roughness={0.38}
          emissive={planted ? "#8a5040" : "#000000"}
          emissiveIntensity={planted ? 0.18 : 0}
        />
      </mesh>
      <mesh position={[0, -0.03, 0.03]} rotation={[0.15, 0, 0]} scale={[1.35, 0.22, 1.15]}>
        <sphereGeometry args={[0.08, 10, 8]} />
        <BioMaterial color="#7a584c" roughness={0.48} />
      </mesh>
    </group>
  );
}

function DyneinLinker({ stroke }: { stroke: number }) {
  const geo = useMemo(() => {
    const pts = [
      new THREE.Vector3(-0.12, 0.02, 0.18),
      new THREE.Vector3(-0.02, 0.16, 0.04),
      new THREE.Vector3(0.08, 0.12, -0.14),
    ];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.032, 7, false);
  }, []);
  return (
    <group rotation={[stroke * -0.7, 0, stroke * 0.15]}>
      <mesh geometry={geo}>
        <BioMaterial color="#e2c8a4" roughness={0.3} clearcoat={0.5} sheen={0.4} />
      </mesh>
    </group>
  );
}

export function DyneinModel({
  stepPhase = 0,
  atpBound = false,
  cargo = true,
  labeled = true,
  stride = 0,
  followRoot = false,
  motorBeat = "empty",
  nucPhase = 1,
}: {
  stepPhase?: number;
  atpBound?: boolean;
  cargo?: boolean;
  labeled?: boolean;
  stride?: number;
  followRoot?: boolean;
  motorBeat?: "adp" | "release" | "empty" | "enter" | "atp";
  nucPhase?: number;
}) {
  const e = stepPhase * stepPhase * (3 - 2 * stepPhase);
  const lift = Math.sin(e * Math.PI);
  const hydro = stepPhase > 0.82 ? (stepPhase - 0.82) / 0.18 : 0;
  const plantFront = 0.26;
  const plantRear = -0.26;
  const strideLen = plantFront - plantRear;
  const plantZ = followRoot ? plantFront - e * strideLen : plantFront;
  const swingZ = followRoot ? plantRear + e * strideLen : plantRear + e * 0.52;
  const flip = stride % 2 === 1;
  const stalkLen = 0.62;
  const ringY = 0.68;
  const planted = { y: ringY, z: plantZ, tilt: 0.02, down: true };
  const swinging = { y: ringY + lift * 0.36, z: swingZ, tilt: 0.04 + lift * 0.72, down: e > 0.78 };
  const lead = flip ? swinging : planted;
  const trail = flip ? planted : swinging;
  const stroke = atpBound ? 0.25 + e * 0.75 : 0.05;
  const adpLeave = motorBeat === "adp" ? 0 : motorBeat === "release" ? nucPhase : 1;
  const atpEnter = motorBeat === "enter" ? nucPhase : motorBeat === "atp" || atpBound ? 1 : 0;
  return (
    <group>
      <group position={[-0.3, lead.y, lead.z]} rotation={[lead.tilt, 0.32, -0.08]}>
        <AaaRing color={atpBound && !flip ? "#6e92bc" : "#4e739c"} hot={atpBound && !flip} seeThrough={atpBound && !flip} />
        <DyneinLinker stroke={!flip ? stroke : 0.1} />
        {labeled ? <DockedAtp progress={!flip ? atpEnter : 0} /> : null}
        {labeled ? <LeavingAdp leave={!flip ? adpLeave : 1} /> : null}
        {labeled ? <MolLabel text={atpBound && !flip ? "AAA+ · ATP" : "AAA+ ring"} position={[0.05, 0.42, 0]} tone="enz" /> : null}
        <group position={[0.02, -0.02, 0.04]} rotation={[0.08, 0, 0.04]}>
          <DyneinStalk length={stalkLen} />
          <group position={[0, -stalkLen, 0]}>
            <Mtbd planted={lead.down} />
          </group>
        </group>
      </group>

      <group position={[0.3, trail.y, trail.z]} rotation={[trail.tilt, -0.28, 0.08]}>
        <AaaRing color={atpBound && flip ? "#6e92bc" : "#3f658c"} hot={atpBound && flip} />
        <DyneinLinker stroke={flip ? stroke : 0.1} />
        {labeled && flip ? <DockedAtp progress={flip ? atpEnter : 0} /> : null}
        {labeled && flip ? <LeavingAdp leave={flip ? adpLeave : 1} /> : null}
        <group position={[0.02, -0.02, 0.04]} rotation={[0.1, 0, -0.04]}>
          <DyneinStalk length={stalkLen} />
          <group position={[0, -stalkLen, 0]}>
            <Mtbd planted={trail.down} />
          </group>
        </group>
      </group>
      {labeled ? <MolLabel text="Stalk" position={[0.55, 0.42, trail.z]} tone="dna" /> : null}
      {labeled ? <MolLabel text="MTBD" position={[0.42, 0.06, trail.z - 0.05]} tone="mute" /> : null}

      <mesh position={[0, 1.22 + lift * 0.04, 0.04]}>
        <sphereGeometry args={[0.11, 14, 12]} />
        <BioMaterial color="#8a9aaa" roughness={0.36} />
      </mesh>
      <mesh position={[-0.16, 1.08, 0.14]} rotation={[0.4, 0.2, 0.6]}>
        <capsuleGeometry args={[0.028, 0.42, 5, 8]} />
        <BioMaterial color="#b8a890" roughness={0.38} />
      </mesh>
      <mesh position={[0.16, 1.08, -0.02]} rotation={[0.55, -0.15, -0.55]}>
        <capsuleGeometry args={[0.028, 0.42, 5, 8]} />
        <BioMaterial color="#b8a890" roughness={0.38} />
      </mesh>
      <group position={[0, 1.48, -0.08]}>
        <mesh scale={[1.35, 0.7, 0.95]}>
          <sphereGeometry args={[0.16, 16, 12]} />
          <BioMaterial color="#6a7888" roughness={0.4} sheen={0.35} />
        </mesh>
        <mesh position={[-0.12, 0.06, 0.08]} scale={[0.7, 0.55, 0.65]}>
          <sphereGeometry args={[0.12, 12, 10]} />
          <BioMaterial color="#7c8896" roughness={0.42} />
        </mesh>
        {labeled ? <MolLabel text="Tail · IC/LC" position={[0.35, 0.28, 0]} tone="mute" /> : null}
      </group>
      <group position={[0.02, 1.62, -0.1]} rotation={[0.18, 0, 0.04]}>
        <CoiledCoilStalk length={0.72} colorA="#c9b48a" colorB="#a89070" />
      </group>
      {cargo && <FlexibleCargo hip={[0.02, 1.55, -0.08]} labeled={labeled} seed={9} tone="tan" />}
    </group>
  );
}

export function CagTract({
  count,
  position = [0, 0, 0],
  origin,
  dir = [1, 0.02, 0.08],
}: {
  count: number;
  position?: [number, number, number];
  origin?: [number, number, number];
  dir?: [number, number, number];
}) {
  const letters = ["C", "A", "G"] as const;
  const colors = { C: "#e0b84a", A: "#e07080", G: "#4ecf8a" };
  const triplets = Math.max(1, Math.min(count, 14));
  const start = Math.max(0, count - triplets);
  const root = origin ?? [0, 0, 0];
  return (
    <group position={position}>
      {Array.from({ length: triplets }, (_, t) => {
        const newest = t === triplets - 1;
        const baseX = t * 0.92;
        return (
          <group key={t} position={[root[0] + dir[0] * baseX, root[1] + dir[1] * baseX, root[2] + dir[2] * baseX]}>
            {letters.map((L, i) => (
              <group key={L} position={[i * 0.26, newest ? 0.04 : 0, 0]}>
                <mesh>
                  <sphereGeometry args={[newest ? 0.145 : 0.125, 16, 14]} />
                  <BioMaterial
                    color={colors[L]}
                    roughness={0.24}
                    clearcoat={0.78}
                    emissive={colors[L]}
                    emissiveIntensity={newest ? 0.45 : 0.12}
                  />
                </mesh>
                <OnSphereLetter letter={L} radius={newest ? 0.145 : 0.125} />
              </group>
            ))}
            {newest || t === 0 ? (
              <MolLabel
                text={newest ? `CAG  #${start + t + 1}` : "CAG codon"}
                position={[0.26, newest ? 0.55 : -0.38, 0.1]}
                tone={newest ? "rna" : "mute"}
              />
            ) : null}
          </group>
        );
      })}
    </group>
  );
}

export function PolyQChain({ count }: { count: number }) {
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} position={[0.06 * Math.sin(i * 0.7), -0.2 * i, 0.05 * Math.cos(i * 0.6)]}>
          <sphereGeometry args={[0.14, 14, 12]} />
          <BioMaterial color="#c27a9a" roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export function AggregateClump({ count }: { count: number }) {
  const clumps = useMemo(() => {
    return Array.from({ length: Math.max(1, count) }, (_, i) => {
      const a = i * 2.2;
      return {
        p: [Math.cos(a) * (0.4 + i * 0.18), (i % 3) * 0.35 - 0.2, Math.sin(a) * (0.35 + i * 0.14)] as [number, number, number],
        s: 0.55 + (i % 4) * 0.18,
        seed: 40 + i,
      };
    });
  }, [count]);
  return (
    <group>
      {clumps.map((c, i) => (
        <group key={i} position={c.p}>
          <ProteinBlob color={i % 2 ? "#b87868" : "#c49070"} radius={c.s} seed={c.seed} />
        </group>
      ))}
    </group>
  );
}

export function StopCodon({
  position = [0, 0, 0] as [number, number, number],
  pulse = false,
}: {
  position?: [number, number, number];
  pulse?: boolean;
}) {
  return (
    <group position={position}>
      <mesh>
        <octahedronGeometry args={[0.22, 0]} />
        <BioMaterial color="#c45c5c" roughness={0.22} emissive="#c45c5c" emissiveIntensity={pulse ? 1.4 : 0.55} />
      </mesh>
    </group>
  );
}

export function ErMembrane() {
  return (
    <group>
      {[-1.2, 0, 1.2].map((z, i) => (
        <mesh key={i} position={[0, 0, z]} rotation={[0.08 * (i - 1), 0.1, 0.04]}>
          <torusGeometry args={[2.4, 0.09, 10, 48]} />
          <BioMaterial color="#b89078" roughness={0.45} sheen={0.4} />
        </mesh>
      ))}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.2, 32]} />
        <meshPhysicalMaterial color="#3a2820" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function NucleusBlob({ radius = 2.2 }: { radius?: number }) {
  return (
    <group>
      <mesh>
        <sphereGeometry args={[radius, 32, 24]} />
        <BioMaterial color="#c8b8a0" roughness={0.22} transmission={0.35} transparent opacity={0.35} thickness={1.4} />
      </mesh>
      <mesh>
        <sphereGeometry args={[radius * 0.55, 20, 16]} />
        <BioMaterial color="#a89088" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function PlasmaPatch() {
  return (
    <group>
      <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
        <circleGeometry args={[1.6, 28]} />
        <meshPhysicalMaterial color="#4a6a62" transparent opacity={0.45} side={THREE.DoubleSide} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function Proteasome({ engaged = false }: { engaged?: boolean }) {
  return (
    <group>
      <mesh rotation={[0.2, 0.3, 0.1]}>
        <cylinderGeometry args={[0.42, 0.42, 1.15, 10, 1, engaged]} />
        <BioMaterial
          color={engaged ? "#6a5850" : "#7a6e66"}
          roughness={engaged ? 0.16 : 0.48}
          transparent={engaged}
          opacity={engaged ? 0.32 : 1}
          transmission={engaged ? 0.7 : 0}
          thickness={1.1}
        />
      </mesh>
    </group>
  );
}

export function CftrChannel({ misfolded = false, scale = 1 }: { misfolded?: boolean; scale?: number }) {
  return (
    <group scale={scale}>
      <ProteinBlob color={misfolded ? "#8a5840" : "#6a8a78"} radius={misfolded ? 0.85 : 0.72} seed={misfolded ? 61 : 14} />
    </group>
  );
}
