import { createXRStore } from "@react-three/xr";

export const xrStore = createXRStore({
  handTracking: true,
  hitTest: true,
  domOverlay: true,
  anchors: false,
  layers: false,
  meshDetection: false,
  planeDetection: false,
  depthSensing: false,
  controller: { teleportPointer: false },
  hand: { teleportPointer: false },
});

export async function enterXR(mode: "vr" | "ar") {
  const xr = navigator.xr;
  if (!xr) return { ok: false as const, reason: "no-api" };
  const sessionMode = mode === "vr" ? "immersive-vr" : "immersive-ar";
  const supported = await xr.isSessionSupported(sessionMode).catch(() => false);
  if (!supported) return { ok: false as const, reason: "unsupported" };
  const session = mode === "vr" ? await xrStore.enterVR() : await xrStore.enterAR();
  if (!session) return { ok: false as const, reason: "denied" };
  return { ok: true as const };
}

export function exitXR() {
  return xrStore.getState().session?.end();
}
