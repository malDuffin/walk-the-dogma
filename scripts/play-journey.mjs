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
await page.waitForTimeout(800);
await page.screenshot({ path: "/workspace/screenshots/01-title.png" });

await page.getByRole("button", { name: "Healthy journey" }).click();
await page.waitForTimeout(1400);
await page.screenshot({ path: "/workspace/screenshots/02-transcription.png" });

// skip through cinematic stages via Skip stage
for (const name of ["splicing", "translation", "cargo"]) {
  const skip = page.getByRole("button", { name: "Skip stage" });
  if (await skip.count()) await skip.click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `/workspace/screenshots/03-${name}.png` });
}

// should now be kinesin or still cargo — keep skipping until kinesin HUD
for (let i = 0; i < 4; i++) {
  const atp = await page.locator("text=ATP").count();
  if (atp) break;
  const skip = page.getByRole("button", { name: "Skip stage" });
  if (await skip.count()) await skip.click();
  await page.waitForTimeout(700);
}
await page.screenshot({ path: "/workspace/screenshots/04-kinesin.png" });

const probe = await page.evaluate(() => {
  const t = window.__controlsTest;
  return {
    hasProbe: !!t,
    yaw: t?.getYaw?.() ?? null,
    speed: t?.getSpeed?.() ?? null,
    stage: document.body.innerText.slice(0, 200),
  };
});

// A/D self-test
const yaw0 = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.evaluate(() => window.__controlsTest?.setKeys?.(["KeyW", "KeyA"]));
await page.waitForTimeout(600);
const yawA = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));
await page.waitForTimeout(80);
await page.evaluate(() => window.__controlsTest?.setSteer?.(0));
await page.evaluate(() => window.__controlsTest?.setKeys?.(["KeyW", "KeyD"]));
await page.waitForTimeout(600);
const yawD = await page.evaluate(() => window.__controlsTest?.getYaw?.() ?? 0);
await page.evaluate(() => window.__controlsTest?.setKeys?.([]));

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const dA = wrap(yawA - yaw0);
const dD = wrap(yawD - yawA);

await page.screenshot({ path: "/workspace/screenshots/05-kinesin-steered.png" });

// mobile
const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
mobile.on("pageerror", (err) => errors.push("mobile: " + String(err.message || err)));
await mobile.goto(url, { waitUntil: "networkidle", timeout: 45000 });
await mobile.waitForTimeout(700);
const overflow = await mobile.evaluate(() => {
  const el = document.documentElement;
  return { scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
});
await mobile.screenshot({ path: "/workspace/screenshots/06-mobile.png" });
await mobile.getByRole("button", { name: "Begin journey" }).click();
await mobile.waitForTimeout(800);
await mobile.screenshot({ path: "/workspace/screenshots/07-mobile-play.png" });

console.log(
  JSON.stringify(
    {
      probe,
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
