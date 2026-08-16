#!/usr/bin/env node
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:8080/";
mkdirSync("/workspace/screenshots", { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const errors = [];
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (err) => errors.push(String(err.message || err)));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});

await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
await page.waitForTimeout(900);
await page.screenshot({ path: "/workspace/screenshots/10-title.png" });

// Transcription — should NOT auto-elongate
await page.getByRole("button", { name: "Begin journey" }).click();
await page.waitForTimeout(1800);
const txBefore = await page.locator("text=Elongating").count();
await page.screenshot({ path: "/workspace/screenshots/11-transcription.png" });

// Hold accelerate
await page.getByRole("button", { name: "Accelerate" }).hover();
await page.mouse.down();
await page.waitForTimeout(1600);
await page.mouse.up();
await page.screenshot({ path: "/workspace/screenshots/11b-transcription-held.png" });
const txAfter = await page.locator("text=Elongating").count();

const stages = ["splicing", "translation", "cargo", "kinesin", "delivery"];
for (const st of stages) {
  await page.evaluate((s) => window.__gameGoto?.(s), st);
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `/workspace/screenshots/12-${st}.png` });
}

// kinesin: chase is default — also capture heads + steer
await page.evaluate(() => window.__gameGoto?.("kinesin"));
await page.waitForTimeout(800);

const yaw0 = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.evaluate(() => window.__controlsTest?.setKeys?.(["KeyA"]));
await page.waitForTimeout(700);
const yawA = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.screenshot({ path: "/workspace/screenshots/13-kinesin-chase-A.png" });
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
await page.evaluate(() => window.__controlsTest?.setSteer?.(0));
await page.waitForTimeout(80);
await page.evaluate(() => window.__controlsTest?.setKeys?.(["KeyD"]));
await page.waitForTimeout(700);
const yawD = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));

// first person
await page.evaluate(() => {
  const store = window.__gameGoto && document.querySelector("canvas");
  // cycle via exposed goto already on kinesin; set cam through evaluate on game
});
await page.keyboard.press("c");
await page.waitForTimeout(600);
await page.screenshot({ path: "/workspace/screenshots/14-kinesin-heads.png" });

// bind + step
await page.evaluate(() => window.__controlsTest?.setKeys?.(["Space"]));
await page.waitForTimeout(200);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
await page.waitForTimeout(80);
await page.evaluate(() => window.__controlsTest?.setKeys?.(["KeyW"]));
await page.waitForTimeout(500);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
await page.screenshot({ path: "/workspace/screenshots/15-kinesin-step.png" });

// mobile
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on("pageerror", (err) => errors.push("mobile: " + String(err.message || err)));
await mobile.goto(url, { waitUntil: "networkidle", timeout: 45000 });
await mobile.waitForTimeout(800);
const overflow = await mobile.evaluate(() => {
  const el = document.documentElement;
  return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
});
await mobile.screenshot({ path: "/workspace/screenshots/16-mobile-title.png" });
await mobile.getByRole("button", { name: "Skip to kinesin" }).click();
await mobile.waitForTimeout(1100);
await mobile.screenshot({ path: "/workspace/screenshots/17-mobile-kinesin.png" });

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dA = wrap(yawA - yaw0);
const dD = wrap(yawD - yawA);

console.log(
  JSON.stringify(
    {
      txBefore,
      txAfter,
      yaw0,
      yawA,
      yawD,
      dA,
      dD,
      aTurnsLeft: dA > 0.04,
      dTurnsRight: dD < -0.04,
      overflow,
      errors,
    },
    null,
    2,
  ),
);

await browser.close();
if (errors.length) process.exit(2);
if (!(dA > 0.04) || !(dD < -0.04)) process.exit(3);
if (overflow.scrollWidth > overflow.clientWidth + 2) process.exit(4);
process.exit(0);
