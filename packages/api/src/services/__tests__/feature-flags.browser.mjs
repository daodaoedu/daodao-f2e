// Local-only real React/SWR regression. Run from repo: node packages/api/src/services/__tests__/feature-flags.browser.mjs
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const repo = path.resolve(import.meta.dirname, "../../../../..");
const rootRequire = createRequire(path.join(repo, "package.json"));
const vitestRequire = createRequire(rootRequire.resolve("vitest/package.json"));
const { createServer } = await import(pathToFileURL(vitestRequire.resolve("vite")));
const appRequire = createRequire(path.join(repo, "apps/product/package.json"));
const { chromium } = appRequire("@playwright/test");
const fixture = await mkdtemp(path.join(tmpdir(), "feature-flags-browser-"));
const hook = path.join(repo, "packages/api/src/services/feature-flags-hooks.ts");
await writeFile(
  path.join(fixture, "index.html"),
  '<div id="root"></div><script type="module" src="/fixture.js"></script>'
);
await writeFile(
  path.join(fixture, "fixture.js"),
  `
import React from 'react';
import {createRoot} from 'react-dom/client';
import {SWRConfig} from 'swr';
import {useFeatureFlags, FeatureFlagSessionContext} from '${hook}';
window.calls = []; window.answer = {tool:true}; window.fail = false; window.pending = false; window.replies = [];
window.__featureFetch = (org) => {window.calls.push(org ?? null); if(window.pending) return new Promise(resolve=>window.replies.push(resolve)); return Promise.resolve(window.fail ? {error:{code:'unavailable'}} : {data:{data:window.answer}});};
function Consumer({org}) { const flags = useFeatureFlags(org); return React.createElement('output', null, String(flags.tool === true)); }
function App() {const [context,set] = React.useState({session:'A',org:9}); window.context=set; return React.createElement(SWRConfig,{value:{shouldRetryOnError:false, provider:()=>new Map()}},React.createElement(FeatureFlagSessionContext.Provider,{value:context.session},React.createElement(Consumer,{org:context.org})));}
const root = createRoot(document.getElementById('root')); window.unmount=()=>root.unmount();root.render(React.createElement(App));
`
);
const server = await createServer({
  root: fixture,
  configFile: false,
  resolve: {
    alias: [
      { find: /^react$/, replacement: appRequire.resolve("react") },
      { find: "react-dom/client", replacement: appRequire.resolve("react-dom/client") },
      {
        find: /^swr$/,
        replacement: createRequire(path.join(repo, "packages/api/package.json")).resolve("swr"),
      },
    ],
  },
  optimizeDeps: { include: ["react", "react-dom/client", "swr"] },
  server: { host: "127.0.0.1", port: 0, fs: { allow: [repo, fixture] } },
  plugins: [
    {
      name: "local-feature-api",
      enforce: "pre",
      load(id) {
        if (id === path.join(repo, "packages/api/src/client.ts"))
          return "export const client = {GET: (_path, options) => window.__featureFetch(options.params.query.organizationId ? Number(options.params.query.organizationId) : undefined)}";
      },
    },
  ],
});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error));
  await page.clock.install();
  await page.clock.pauseAt(new Date());
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => document.querySelector("output")?.textContent === "true");
  const snapshot = () =>
    page.evaluate(() => ({
      calls: window.calls,
      output: document.querySelector("output")?.textContent,
    }));
  console.log("initial", JSON.stringify(await snapshot()));
  const output = async (value) => {
    await page.waitForFunction(
      (expected) => document.querySelector("output")?.textContent === expected,
      value,
      { timeout: 3000 }
    );
  };
  const tick = async (ms) => {
    await page.clock.runFor(ms);
    await new Promise((resolve) => setTimeout(resolve, 10));
  };
  await page.evaluate(() => {
    window.answer = { tool: false };
  });
  await tick(30_100);
  console.log("after30s", JSON.stringify(await snapshot()));
  await output("false");
  assert.equal(
    await page.evaluate(() => window.calls.length),
    2,
    "foreground refresh must request at 30s"
  );
  await page.evaluate(() => {
    window.fail = true;
  });
  await tick(30_100);
  await output("false");
  await page.evaluate(() => {
    window.fail = false;
    window.answer = { tool: true };
  });
  await tick(30_100);
  await output("true");
  // A failed refresh after true must close the entry and later recover without focus.
  await page.evaluate(() => {
    window.fail = true;
  });
  await tick(30_100);
  await output("false");
  await tick(30_100);
  await output("false");
  await page.evaluate(() => {
    window.fail = false;
    window.answer = { tool: true };
  });
  await tick(30_100);
  await output("true");
  const beforeHidden = await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    return window.calls.length;
  });
  await tick(60_100);
  assert.equal(
    await page.evaluate(() => window.calls.length),
    beforeHidden,
    "hidden page must not poll"
  );
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
    window.answer = { tool: false };
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await tick(100);
  await output("false");
  const beforeOffline = await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
    window.dispatchEvent(new Event("offline"));
    return window.calls.length;
  });
  await tick(60_100);
  assert.equal(
    await page.evaluate(() => window.calls.length),
    beforeOffline,
    "offline page must not poll"
  );
  await page.evaluate(() => {
    Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
    window.answer = { tool: true };
    window.dispatchEvent(new Event("online"));
  });
  await tick(100);
  await output("true");
  await tick(2100);
  await page.evaluate(() => {
    window.answer = { tool: false };
    window.dispatchEvent(new Event("focus"));
  });
  await tick(100);
  await output("false");
  await page.evaluate(() => {
    window.answer = {};
  });
  await tick(30_100);
  await output("false");
  await page.evaluate(() => {
    window.answer = { tool: true };
  });
  await tick(30_100);
  await output("true");
  // Late success from old organization cannot enable the new context, including a revisit.
  await page.evaluate(() => {
    window.pending = true;
    window.context({ session: "A", org: 10 });
  });
  await output("false");
  await tick(100);
  const slowCount = await page.evaluate(() => window.calls.length);
  await tick(90_100);
  assert.equal(
    await page.evaluate(() => window.calls.length),
    slowCount,
    "slow request must not overlap polls"
  );
  await page.evaluate(() => window.context({ session: "A", org: 9 }));
  await output("false");
  await tick(100);
  await page.evaluate(() => {
    window.replies[0]({ data: { data: { tool: true } } });
  });
  await tick(100);
  await output("false");
  await page.evaluate(() => {
    window.pending = false;
    window.replies[1]({ data: { data: { tool: true } } });
  });
  await output("true");
  await page.evaluate(() => {
    window.pending = true;
    window.context({ session: "B", org: 9 });
  });
  await output("false");
  await tick(100);
  await page.evaluate(() => window.context({ session: null, org: 9 }));
  await output("false");
  await page.evaluate(() => window.replies[2]({ data: { data: { tool: true } } }));
  await tick(100);
  await output("false");
  const count = await page.evaluate(() => window.calls.length);
  await tick(60_100);
  assert.equal(await page.evaluate(() => window.calls.length), count, "signed out must not poll");
  await page.evaluate(() => {
    window.pending = false;
    window.context({ session: "C", org: 9 });
  });
  await output("true");
  const beforeUnmount = await page.evaluate(() => window.calls.length);
  await page.evaluate(() => window.unmount());
  await tick(60_100);
  assert.equal(
    await page.evaluate(() => window.calls.length),
    beforeUnmount,
    "unmounted hook must not poll"
  );
  const realtime = await browser.newPage();
  await realtime.goto(server.resolvedUrls.local[0]);
  await realtime.waitForFunction(() => document.querySelector("output")?.textContent === "true");
  await realtime.evaluate(() => {
    window.answer = { tool: false };
  });
  const started = Date.now();
  await realtime.waitForFunction(
    () => document.querySelector("output")?.textContent === "false",
    null,
    { timeout: 35_000 }
  );
  const realElapsedMs = Date.now() - started;
  assert.ok(realElapsedMs >= 29_000, "real-time refresh must use the chosen 30s cadence");
  assert.equal(await realtime.evaluate(() => window.calls.length), 2);
  await realtime.close();
  console.log(
    JSON.stringify(
      {
        result: "PASS",
        engine: "Chromium + real React/SWR",
        realElapsedMs,
        cases: [
          "30s refresh",
          "safe false after error",
          "30s recovery after two consecutive errors without focus",
          "hidden pause/visibility recovery",
          "offline pause/reconnect",
          "focus",
          "org revisit + late response",
          "session isolation + late success after logout",
          "unknown key closes entry",
          "slow request has no overlapping poll",
          "active hook unmount stops timer",
          "signed-out pause",
        ],
        calls: await page.evaluate(() => window.calls),
      },
      null,
      2
    )
  );
} finally {
  await browser?.close();
  await server.close();
  await rm(fixture, { recursive: true, force: true });
}
