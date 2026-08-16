#!/usr/bin/env node
/**
 * Serve the Nitro/Vercel production output for agent QA.
 * Static assets come from .vercel/output/static (correct MIME).
 * HTML/SSR routes go through the generated server fetch handler.
 */
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import handler from "../.vercel/output/functions/__server.func/index.mjs";

const staticRoot = "/workspace/.vercel/output/static";
const port = Number(process.env.PORT || 4173);

const mime = {
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
};

const server = createServer(async (req, res) => {
  try {
    const url = decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/");
    if (url !== "/" && !url.includes("..")) {
      const file = normalize(join(staticRoot, url));
      if (file.startsWith(staticRoot) && existsSync(file) && statSync(file).isFile()) {
        res.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" });
        res.end(readFileSync(file));
        return;
      }
    }

    const requestHeaders = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value === undefined) continue;
      if (Array.isArray(value)) {
        for (const v of value) requestHeaders.append(key, v);
      } else {
        requestHeaders.set(key, value);
      }
    }
    const request = new Request(`http://127.0.0.1:${port}${req.url ?? "/"}`, {
      method: req.method ?? "GET",
      headers: requestHeaders,
    });
    const response = await handler.fetch(request, {});
    res.statusCode = response.status;
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") return;
      res.setHeader(key, value);
    });
    const body = Buffer.from(await response.arrayBuffer());
    res.end(body);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end("prod serve failed");
    }
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`prod-ssr http://127.0.0.1:${port}/`);
});
