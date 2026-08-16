#!/usr/bin/env node
import { chromium } from "playwright";

const url = process.argv[2] || "http://127.0.0.1:8080/";
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
await page.waitForFunction(() => window.__gameGoto, { timeout: 10000 });
await page.evaluate(() => window.__gameGoto("splicing"));
await page.waitForTimeout(800);

const before = await page.evaluate(() => ({ ...window.__camPose }));
const box = await page.locator("canvas").boundingBox();
const cx = box.x + box.width * 0.65;
const cy = box.y + box.height * 0.4;
console.log("drag from", cx, cy, "before", before);
await page.mouse.move(cx, cy);
await page.mouse.down();
await page.mouse.move(cx + 180, cy + 16, { steps: 8 });
await page.mouse.up();
await page.waitForTimeout(350);
const afterDrag = await page.evaluate(() => ({ ...window.__camPose }));
await page.mouse.move(cx, cy);
await page.mouse.wheel(0, -420);
await page.waitForTimeout(350);
const afterZoom = await page.evaluate(() => ({ ...window.__camPose }));
await page.screenshot({ path: "/workspace/screenshots/61-orbit-drag.png" });

const moved = Math.hypot(afterDrag.x - before.x, afterDrag.z - before.z);
const zoomed = afterZoom.dist < afterDrag.dist - 0.1;
console.log(JSON.stringify({ afterDrag, afterZoom, moved, zoomed, errors }));

await page.evaluate(() => window.__gameGoto("kinesin"));
await page.waitForTimeout(600);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
await page.evaluate(() => window.__controlsTest.setSteer(0));
const yaw0 = await page.evaluate(() => window.__controlsTest.getYaw());
await page.evaluate(() => window.__controlsTest.setKeys(["KeyA"]));
await page.waitForTimeout(400);
const yawA = await page.evaluate(() => window.__controlsTest.getYaw());
await page.evaluate(() => window.__controlsTest.setKeys([]));
await page.waitForTimeout(40);
await page.evaluate(() => window.__controlsTest.setSteer(0));
await page.waitForTimeout(40);
const yawMid = await page.evaluate(() => window.__controlsTest.getYaw());
await page.evaluate(() => window.__controlsTest.setKeys(["KeyD"]));
await page.waitForTimeout(400);
const yawD = await page.evaluate(() => window.__controlsTest.getYaw());
await page.evaluate(() => window.__controlsTest.setKeys([]));
const dA = wrap(yawA - yaw0);
const dD = wrap(yawD - yawMid);
console.log(JSON.stringify({ dA, dD, aLeft: dA > 0.04, dRight: dD < -0.04 }));

await browser.close();
if (errors.length) process.exit(2);
if (!(moved > 0.25) || !zoomed) process.exit(3);
if (!(dA > 0.04) || !(dD < -0.04)) process.exit(4);
process.exit(0);
