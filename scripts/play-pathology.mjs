#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:8080/";
mkdirSync("/workspace/screenshots", { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const errors = [];
const shots = [];

async function shot(page, name) {
  const path = `/workspace/screenshots/${name}.png`;
  await page.screenshot({ path, fullPage: false });
  shots.push(path);
}

async function gotoStage(page, stage) {
  await page.evaluate((st) => window.__gameGoto?.(st), stage);
  await page.waitForTimeout(700);
}

const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (err) => errors.push(String(err.message || err)));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});

await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
await page.waitForTimeout(900);
await shot(page, "50-title-desk");

const titleText = await page.locator("body").innerText();
const hasPathology = [
  "Huntington",
  "Splice failure",
  "Motor stall",
  "Nonsense stop",
  "SMA splicing",
  "Cystic fibrosis",
  "When the system goes wrong",
  "Healthy journey",
].every((t) => titleText.includes(t));

// Healthy kinesin + A/D
await page.getByRole("button", { name: "Skip to kinesin" }).click();
await page.waitForTimeout(1200);
await shot(page, "51-kinesin");

const yaw0 = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.evaluate(() => window.__controlsTest?.setKeys?.(["KeyA"]));
await page.waitForTimeout(550);
const yawA = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
await page.waitForTimeout(80);
await page.evaluate(() => window.__controlsTest?.setKeys?.(["KeyD"]));
await page.waitForTimeout(550);
const yawD = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dA = wrap(yawA - yaw0);
const dD = wrap(yawD - yawA);
await shot(page, "51-kinesin-steer");

// Dynein
await gotoStage(page, "dynein");
await page.waitForTimeout(500);
await shot(page, "52-dynein");
const dyneinText = await page.locator("body").innerText();

// Recycle
await gotoStage(page, "recycle");
await shot(page, "52-recycle");

// Pathology stages
const pathStages = [
  ["hd_cag", "53-hd-cag"],
  ["hd_polyq", "53-hd-polyq"],
  ["hd_aggregate", "53-hd-agg"],
  ["spl_fail", "54-spl-fail"],
  ["mot_fail", "54-mot-fail"],
  ["ns_translate", "54-nonsense"],
  ["sma_splice", "55-sma"],
  ["cf_fold", "55-cf"],
];
for (const [st, name] of pathStages) {
  await gotoStage(page, st);
  await shot(page, name);
}

// Hold accelerate on SMA and CF to show action
await gotoStage(page, "sma_splice");
await page.evaluate(() => window.__controlsTest?.setKeys?.(["Space"]));
await page.waitForTimeout(1600);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
await shot(page, "55-sma-held");

await gotoStage(page, "cf_fold");
await page.evaluate(() => window.__controlsTest?.setKeys?.(["Space"]));
await page.waitForTimeout(2400);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
await shot(page, "55-cf-held");

await gotoStage(page, "hd_cag");
await page.evaluate(() => window.__controlsTest?.setKeys?.(["Space"]));
await page.waitForTimeout(1800);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
await shot(page, "53-hd-cag-held");

// Mobile title
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on("pageerror", (err) => errors.push("mobile: " + String(err.message || err)));
await mobile.goto(url, { waitUntil: "networkidle", timeout: 45000 });
await mobile.waitForTimeout(800);
const overflow = await mobile.evaluate(() => {
  const el = document.documentElement;
  return { scrollW: el.scrollWidth, clientW: el.clientWidth, overflow: el.scrollWidth > el.clientWidth + 2 };
});
await mobile.screenshot({ path: "/workspace/screenshots/56-mobile-title.png" });
await mobile.getByRole("button", { name: "Cystic fibrosis" }).click();
await mobile.waitForTimeout(900);
await mobile.screenshot({ path: "/workspace/screenshots/56-mobile-cf.png" });

const report = {
  hasPathology,
  dyneinKicker: dyneinText.includes("Minus-end") || dyneinText.includes("retrograde") || dyneinText.includes("Dynein"),
  ad: { yaw0, yawA, yawD, dA, dD, aLeft: dA > 0.04, dRight: dD < -0.04 },
  overflow,
  errors,
  shots,
};
console.log(JSON.stringify(report, null, 2));
writeFileSync("/workspace/screenshots/pathology-qa.json", JSON.stringify(report, null, 2));

await browser.close();
if (errors.length) process.exit(2);
if (!hasPathology) process.exit(3);
if (!(dA > 0.04) || !(dD < -0.04)) {
  console.error("A/D self-test failed");
  process.exit(4);
}
if (overflow.overflow) {
  console.error("Mobile horizontal overflow");
  process.exit(5);
}
process.exit(0);
