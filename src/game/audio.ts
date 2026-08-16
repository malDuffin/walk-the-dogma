type Sfx = "bind" | "zipper" | "swing" | "plant" | "hydro" | "collect" | "ui";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let unlocked = false;
let muted = false;

function getCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC({ latencyHint: "interactive" });
    master = ctx.createGain();
    master.gain.value = 0.42;
    master.connect(ctx.destination);
  }
  return ctx;
}

export function unlockAudio() {
  const c = getCtx();
  if (!c || !master) return;
  if (c.state === "suspended") void c.resume();
  unlocked = true;
}

export function setMuted(next: boolean) {
  muted = next;
  if (master && ctx) {
    master.gain.setTargetAtTime(next ? 0 : 0.42, ctx.currentTime, 0.04);
  }
}

export function isAudioUnlocked() {
  return unlocked;
}

function env(c: AudioContext, g: GainNode, peak: number, a: number, r: number) {
  const t = c.currentTime;
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + r);
}

function tone(freq: number, dur: number, type: OscillatorType, peak = 0.18, slide?: number) {
  const c = getCtx();
  if (!c || !master || muted) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), c.currentTime + dur);
  o.connect(g);
  g.connect(master);
  env(c, g, peak, 0.012, dur);
  o.start();
  o.stop(c.currentTime + dur + 0.04);
  o.onended = () => {
    o.disconnect();
    g.disconnect();
  };
}

function noiseBurst(dur: number, peak = 0.08, hp = 800) {
  const c = getCtx();
  if (!c || !master || muted) return;
  const n = c.createBufferSource();
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  n.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = hp;
  const g = c.createGain();
  n.connect(filter);
  filter.connect(g);
  g.connect(master);
  env(c, g, peak, 0.004, dur * 0.85);
  n.start();
  n.stop(c.currentTime + dur);
}

export function playSfx(kind: Sfx) {
  if (muted) return;
  unlockAudio();
  const jitter = 1 + (Math.random() * 2 - 1) * 0.06;
  switch (kind) {
    case "bind":
      tone(920 * jitter, 0.16, "sine", 0.16, 1400);
      tone(1380 * jitter, 0.1, "triangle", 0.07);
      noiseBurst(0.05, 0.03, 1800);
      break;
    case "zipper":
      tone(420 * jitter, 0.28, "sawtooth", 0.05, 1680);
      tone(840 * jitter, 0.22, "triangle", 0.06, 1900);
      break;
    case "swing":
      tone(280 * jitter, 0.22, "sine", 0.08, 220);
      break;
    case "plant":
      tone(92 * jitter, 0.18, "sine", 0.2);
      tone(180 * jitter, 0.1, "triangle", 0.06);
      noiseBurst(0.06, 0.05, 200);
      break;
    case "hydro":
      tone(620 * jitter, 0.26, "sine", 0.12, 180);
      tone(240 * jitter, 0.18, "triangle", 0.05);
      break;
    case "collect":
      tone(1100 * jitter, 0.09, "sine", 0.1, 1600);
      break;
    case "ui":
      tone(640, 0.06, "triangle", 0.05);
      break;
  }
}

export function speakEli5(text: string, enabled: boolean) {
  if (!enabled || typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.02;
  u.pitch = 1;
  u.volume = muted ? 0 : 0.85;
  u.lang = "en-US";
  window.speechSynthesis.speak(u);
}

export function stopVoice() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
}
