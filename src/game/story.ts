import { COMPLETE_COPY, PATHOLOGY, STAGE_META, type PathologyId, type Stage } from "./store";

export type StoryCard = {
  kicker: string;
  title: string;
  line: string;
};

export function buildStoryCards(pathology: PathologyId | null, visited: Stage[]): StoryCard[] {
  const path = pathology ? PATHOLOGY[pathology].stages : (["transcription", "splicing", "translation", "cargo", "kinesin", "delivery", "dynein", "recycle"] as Stage[]);
  const seen = visited.filter((s): s is Exclude<Stage, "title" | "complete" | "lab"> => s !== "title" && s !== "complete" && s !== "lab");
  const order = (seen.length ? path.filter((s) => (seen as Stage[]).includes(s)) : path) as Stage[];
  const cards = (order.length ? order : path).map((s) => {
    const m = STAGE_META[s];
    return { kicker: m.kicker, title: m.label, line: m.eli5 ?? m.blurb };
  });
  const end = COMPLETE_COPY[pathology ?? "healthy"];
  cards.push({ kicker: end.kicker, title: end.title, line: end.body });
  return cards;
}

export function downloadStoryStrip(pathology: PathologyId | null, visited: Stage[]) {
  const cards = buildStoryCards(pathology, visited);
  const w = 720;
  const pad = 28;
  const cardH = 132;
  const h = pad * 2 + 110 + cards.length * (cardH + 14);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  if (!g) return;

  g.fillStyle = "#07080c";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#9aa1ab";
  g.font = "12px ui-monospace, SFMono-Regular, Menlo, monospace";
  g.fillText("CENTRAL DOGMA  ·  STORY STRIP", pad, 36);
  g.fillStyle = "#eceef1";
  g.font = "600 32px Palatino, Georgia, serif";
  const headline = pathology ? PATHOLOGY[pathology].label : "Healthy journey";
  g.fillText(headline, pad, 74);
  g.fillStyle = "#6b7280";
  g.font = "13px Segoe UI, system-ui, sans-serif";
  g.fillText(pathology ? PATHOLOGY[pathology].blurb : "DNA → RNA → protein → kinesin out → dynein home.", pad, 98);

  cards.forEach((card, i) => {
    const y = 122 + i * (cardH + 14);
    g.fillStyle = "#12141a";
    g.strokeStyle = "#2a2e36";
    g.lineWidth = 1;
    roundRect(g, pad, y, w - pad * 2, cardH, 12);
    g.fill();
    g.stroke();
    g.fillStyle = "#7ec8c0";
    g.fillRect(pad, y, 6, cardH);
    g.fillStyle = "#7ec8c0";
    g.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
    g.fillText(`${String(i + 1).padStart(2, "0")}   ${card.kicker.toUpperCase()}`, pad + 18, y + 28);
    g.fillStyle = "#eceef1";
    g.font = "600 20px Palatino, Georgia, serif";
    g.fillText(card.title, pad + 18, y + 56);
    g.fillStyle = "#9aa1ab";
    g.font = "13px Segoe UI, system-ui, sans-serif";
    wrapText(g, card.line, pad + 18, y + 80, w - pad * 2 - 36, 17);
  });

  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = `central-dogma-${pathology ?? "healthy"}.png`;
  a.click();
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function wrapText(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(" ");
  let line = "";
  let row = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > max) {
      g.fillText(line, x, y + row * lh);
      line = word;
      row += 1;
      if (row > 2) break;
    } else {
      line = test;
    }
  }
  if (row <= 2) g.fillText(line, x, y + row * lh);
}
