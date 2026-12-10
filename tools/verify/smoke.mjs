#!/usr/bin/env node
/**
 * Browser smoke test against the built app + mock API (see tools/verify/run.mjs).
 * It guards the interactions that broke in the past (see docs/decisions.md):
 *   - dragging from an output handle must create a connection (nothing may overlap handles)
 *   - the node toolbar must stay visible while the mouse travels from the node up to it
 * Chrome: set CHROME_PATH, or the optional dependency @sparticuz/chromium is used.
 */
import puppeteer from "puppeteer-core";

const WEB = process.env.WEB_URL ?? "http://localhost:3111";
const API = process.env.API_URL ?? "http://localhost:5000";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function chrome() {
  // Hover media must be emulated: Tailwind v4 only applies `hover:` when the device reports hover support.
  const hover = "--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4";
  if (process.env.CHROME_PATH) return { executablePath: process.env.CHROME_PATH, args: [hover], headless: true };
  try {
    const c = (await import("@sparticuz/chromium")).default;
    return { executablePath: await c.executablePath(), args: [...c.args, hover], headless: "shell" };
  } catch {
    throw new Error("No browser: set CHROME_PATH to a Chrome/Chromium binary (or install @sparticuz/chromium).");
  }
}

const results = [];
const check = (name, ok, extra = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? `  (${extra})` : ""}`);
};

const browser = await puppeteer.launch({ ...(await chrome()), defaultViewport: { width: 1440, height: 900 } });
const pageErrors = [];
const consoleErrors = [];
const newPage = async (url, opts = {}) => {
  const page = await browser.newPage();
  if (opts.locale) await page.setExtraHTTPHeaders({ "Accept-Language": opts.locale });
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  await page.goto(url, { waitUntil: "networkidle2" });
  return page;
};
const box = async (p, sel) => (await (await p.$(sel)).boundingBox());
const count = (p, sel) => p.$$eval(sel, (e) => e.length);
const runHistory = async (p) => {
  await p.click('button[aria-label="Execution history"]');
  await sleep(900);
  const runs = await p.$$eval("ul li .text-sm.font-medium", (e) => e.map((x) => x.textContent));
  await p.keyboard.press("Escape");
  await sleep(300);
  return runs;
};

try {
  // --- i18n routing -------------------------------------------------------------
  const root = await newPage(`${WEB}/`, { locale: "pt-BR,pt;q=0.9" });
  check("root redirects to the browser locale (pt-BR)", root.url().includes("/pt-BR"), root.url());
  check("html lang matches", (await root.$eval("html", (h) => h.lang)) === "pt-BR");
  await root.close();

  // --- landing + workflows + locale switching -----------------------------------
  const landing = await newPage(`${WEB}/en`);
  check("landing page renders the product hero and playground", (await landing.evaluate(() => document.body.innerText)).includes("fire only when the data is ready") && !!(await landing.$("#playground")));
  check("landing page links to /en/get-started", !!(await landing.$('a[href="/en/get-started"]')));
  check("landing page does not link straight into the app", !(await landing.$('a[href="/en/workflows"]')));
  await landing.close();

  const started = await newPage(`${WEB}/en/get-started`);
  check("get-started page lists the install steps", (await started.evaluate(() => document.body.innerText)).includes("dotnet run --project C7N.Api"));
  await started.close();

  const home = await newPage(`${WEB}/en/workflows`);
  check("home lists workflows from the API", (await home.evaluate(() => document.body.innerText)).includes("Demo flow"));
  const consoleBeforeSwitch = consoleErrors.length;
  await home.click('button[aria-label="Language"]');
  await home.waitForSelector('[role="menuitemradio"]');
  await home.evaluate(() => {
    const item = [...document.querySelectorAll('[role="menuitemradio"]')].find((el) => el.textContent?.includes("Português"));
    item?.click();
  });
  await home.waitForFunction(() => location.pathname.startsWith("/pt-BR/workflows") && document.documentElement.lang === "pt-BR");
  await sleep(200);
  check("locale switcher navigates to /pt-BR/workflows without console errors", consoleErrors.length === consoleBeforeSwitch, consoleErrors[consoleBeforeSwitch] ?? "");
  await home.close();

  // --- editor -------------------------------------------------------------------
  const p = await newPage(`${WEB}/en/workflows/wf1`);
  await p.waitForSelector(".react-flow__node");
  await sleep(800);
  check("editor renders nodes from the API", (await count(p, ".react-flow__node")) === 4);

  // handle drag creates a connection (regression: the "+" button once covered the handle)
  const edgesBefore = await count(p, ".react-flow__edge");
  const src = await box(p, '.react-flow__node[data-id="i1"] .react-flow__handle.source[data-handleid="true"]');
  const dst = await box(p, '.react-flow__node[data-id="s1"] .react-flow__handle.target');
  const topAtHandle = await p.evaluate((x, y) => document.elementFromPoint(x, y)?.className ?? "", src.x + src.width / 2, src.y + src.height / 2);
  check("output handle is the topmost element at its center", String(topAtHandle).includes("react-flow__handle"), String(topAtHandle).slice(0, 40));
  await p.mouse.move(src.x + src.width / 2, src.y + src.height / 2);
  await p.mouse.down();
  await p.mouse.move(dst.x + dst.width / 2 - 40, dst.y + dst.height / 2, { steps: 15 });
  await p.mouse.move(dst.x + dst.width / 2, dst.y + dst.height / 2, { steps: 6 });
  await p.mouse.up();
  await sleep(300);
  check("dragging handle -> handle creates a connection", (await count(p, ".react-flow__edge")) === edgesBefore + 1);

  // dropping a connection on empty canvas opens the spotlight, already linked to the source
  const s2 = await box(p, '.react-flow__node[data-id="s1"] .react-flow__handle.source');
  await p.mouse.move(s2.x + s2.width / 2 + 5, s2.y + s2.height / 2 + 4);
  await p.mouse.down();
  await p.mouse.move(s2.x + 220, s2.y + 140, { steps: 8 });
  await p.mouse.up();
  await sleep(300);
  check("dropping a connection on empty space opens the node picker", !!(await p.$('input[placeholder="Search nodes…"]')));
  await p.keyboard.press("Escape");
  await sleep(250);

  // node toolbar must survive the mouse travelling to it (regression: 10px gap)
  const n = await box(p, '.react-flow__node[data-id="h1"]');
  await p.mouse.move(n.x + n.width / 2, n.y + n.height / 2);
  await sleep(250);
  const tb = await box(p, '.react-flow__node[data-id="h1"] [data-toolbar]');
  await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 12 });
  await sleep(300);
  const opacity = await p.$eval('.react-flow__node[data-id="h1"] [data-toolbar]', (e) => getComputedStyle(e).opacity);
  check("node toolbar stays visible while hovering it", opacity === "1", `opacity ${opacity}`);
  const nodesBefore = await count(p, ".react-flow__node");
  await p.click('.react-flow__node[data-id="h1"] [data-toolbar] button[aria-label="Duplicate"]');
  await sleep(300);
  check("toolbar Duplicate works", (await count(p, ".react-flow__node")) === nodesBefore + 1);

  // --- HttpRequestNode inspector params (before execute so save/dirty stays clean) ---
  await p.mouse.move(n.x + n.width / 2, n.y + n.height / 2);
  await sleep(250);
  await p.click('.react-flow__node[data-id="h1"] [data-toolbar] button[aria-label="Edit"]');
  await p.waitForSelector("#param-timeout");
  const errorsBeforeAutofill = pageErrors.length;
  await p.$eval("#param-url", (el) => el.dispatchEvent(new Event("keydown", { bubbles: true })));
  await sleep(50);
  check("synthetic autofill keydown without e.key causes no error", pageErrors.length === errorsBeforeAutofill);
  check("HttpRequestNode inspector omits removed retries param", !(await p.$("#param-retries")));
  const inspectorText = await p.$eval('[role="dialog"]', (el) => el.textContent ?? "");
  check("HttpRequestNode GET shows body-ignored hint", inspectorText.includes("Ignored for GET requests."));
  await p.$eval("#param-timeout", (el) => el.scrollIntoView({ block: "center" }));
  await p.click("#param-timeout");
  await p.keyboard.down("Control");
  await p.keyboard.press("KeyA");
  await p.keyboard.up("Control");
  await p.keyboard.type("0");
  await sleep(100);
  const hasMinErr = await p.$eval('[role="dialog"]', (el) => (el.textContent ?? "").includes("Must be at least 1."));
  check("timeout <= 0 shows validation error", hasMinErr);
  await p.keyboard.press("Tab");
  await sleep(100);
  check("timeout clamps < 1 to 1 on blur", (await p.$eval("#param-timeout", (el) => el.value)) === "1");
  await p.click("#param-timeout");
  await p.keyboard.down("Control");
  await p.keyboard.press("KeyA");
  await p.keyboard.up("Control");
  await p.keyboard.type("30");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Escape");
  await sleep(250);

  // --- execution + history ------------------------------------------------------
  await p.click('.react-flow__node[data-id="t1"] button[title="Execute"]');
  await sleep(3200);
  const done = await p.$$eval(".react-flow__node .bg-success", (e) => e.length);
  check("execution marks nodes as completed (SSE + snapshot)", done >= 4, `${done} badges`);

  // --- HttpRequestNode output headers format -----------------------------------
  const h1 = await box(p, '.react-flow__node[data-id="h1"]');
  await p.mouse.move(h1.x + h1.width / 2, h1.y + h1.height / 2);
  await sleep(250);
  await p.click('.react-flow__node[data-id="h1"] [data-toolbar] button[aria-label="Edit"]');
  await p.waitForSelector('button[title="<< headers.etag[0] >>"]');
  check("HttpRequestNode output headers copy << headers.etag[0] >>", !!(await p.$('button[title="<< headers.etag[0] >>"]')));
  await p.keyboard.press("Escape");
  await sleep(250);

  check("history lists the run", (await runHistory(p)).length >= 1);

  // history must also come from the server when the local copy is gone
  await p.evaluate(() => new Promise((r) => { const q = indexedDB.deleteDatabase("c7n-web"); q.onsuccess = q.onerror = q.onblocked = () => r(); }));
  await p.reload({ waitUntil: "networkidle2" });
  await p.waitForSelector(".react-flow__node");
  await sleep(600);
  check("history is restored from the server without local data", (await runHistory(p)).length >= 1);

  const serverIds = await p.evaluate((api) => fetch(`${api}/executions`).then((r) => r.json()), API);
  check("server reports the executions", serverIds.length >= 1, `${serverIds.length}`);

  // --- cooperative cancellation + active delete protection ---------------------
  await p.click('header button[aria-label="Execute"]');
  await p.waitForSelector('header button[aria-label="Cancel"]');
  await sleep(100);

  // while running, DELETE /executions/{id} must return 409 and History delete button must be disabled
  const idsDuringRun = await fetch(`${API}/executions`).then((r) => r.json());
  const activeRunId = idsDuringRun[idsDuringRun.length - 1];
  const deleteActiveStatus = await fetch(`${API}/executions/${activeRunId}`, { method: "DELETE" }).then((r) => r.status);
  check("DELETE active execution returns 409 Conflict", deleteActiveStatus === 409, `status ${deleteActiveStatus}`);

  await p.click('button[aria-label="Execution history"]');
  await sleep(250);
  const activeDeleteDisabled = await p.$eval('[role="dialog"] ul li:first-child button[aria-label="Delete"]', (el) => el.disabled);
  check("history disables delete for active execution", activeDeleteDisabled);
  await p.keyboard.press("Escape");
  await sleep(250); // node 1 completed, node 2 is now in-flight (Running)

  await p.click('header button[aria-label="Cancel"]');
  await p.waitForSelector('header button[aria-label="Execute"]');
  await sleep(300);

  const completedAfterCancel = await p.$$eval(".react-flow__node .bg-success", (e) => e.length);
  const failedAfterCancel = await p.$$eval(".react-flow__node .bg-destructive", (e) => e.length);
  const cancelledBadges = await p.$$eval('.react-flow__node [title="Cancelled"]', (e) => e.length);
  check("cancellation preserves completed nodes without marking failed", completedAfterCancel >= 1 && failedAfterCancel === 0 && cancelledBadges >= 1, `${completedAfterCancel} completed, ${cancelledBadges} cancelled`);

  await p.click('button[aria-label="Execution history"]');
  await sleep(500);
  const cancelledHistoryBadge = await p.$eval('[role="dialog"] ul li:first-child', (el) => el.textContent?.includes("Cancelled") ?? false);
  const cancelledHistoryErrorBox = await p.$('[role="dialog"] ul li:first-child .bg-destructive\\/10');
  check("history shows Cancelled badge without error alert", cancelledHistoryBadge && !cancelledHistoryErrorBox);
  await p.click('[role="dialog"] ul li:first-child button[aria-label="Delete"]');
  await sleep(500);
  const remainingAfterDelete = await fetch(`${API}/executions`).then((r) => r.json());
  check("deleting finished cancelled execution succeeds", !remainingAfterDelete.includes(activeRunId));
  await p.keyboard.press("Escape");
  await sleep(200);

  // --- edge inspector (BufferMode removed, delete remains) --------------------
  const edgePt = await p.evaluate(() => {
    const path = document.querySelector(".react-flow__edge-interaction");
    if (!(path instanceof SVGPathElement)) return null;
    const pt = path.getPointAtLength(path.getTotalLength() / 2);
    const ctm = path.getScreenCTM();
    if (!ctm) return null;
    const screenPt = new DOMPoint(pt.x, pt.y).matrixTransform(ctm);
    return { x: screenPt.x, y: screenPt.y };
  });
  if (edgePt) {
    await p.mouse.click(edgePt.x, edgePt.y);
    await sleep(250);
  }
  const hasDeleteConn = await p.evaluate(() => [...document.querySelectorAll("button")].some((b) => b.textContent?.includes("Delete connection")));
  check("edge inspector opens without BufferMode select", hasDeleteConn && !(await p.$("#buffer-mode")));
  const edgesBeforeDelete = await count(p, ".react-flow__edge");
  await p.evaluate(() => {
    const btn = [...document.querySelectorAll("button")].find((b) => b.textContent?.includes("Delete connection"));
    btn?.click();
  });
  await sleep(250);
  check("edge inspector deletes selected connection", (await count(p, ".react-flow__edge")) === edgesBeforeDelete - 1);

  check("no uncaught page errors", pageErrors.length === 0, pageErrors[0] ?? "");
  check("no console errors", consoleErrors.length === 0, consoleErrors[0] ?? "");
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
