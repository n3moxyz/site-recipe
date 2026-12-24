#!/usr/bin/env node
/**
 * Starts Site Recipe's dev server and drives it in Google Chrome.
 *   node .claude/skills/verify/verify.mjs [--port 4230]
 * Writes report.md and screenshots to .local/verify/<time>/.
 * Exit code: 0 no problems, 1 problems found, 2 could not run.
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { allChecks } from "./pages.mjs";

const RUN_CAP_MS = 240_000;
const WAIT_MS = 12_000;
const LOAD_MS = 45_000; // A first load can be slow on a busy machine.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const { values: args } = parseArgs({ options: { port: { type: "string" } } });
const PORT = Number(args.port ?? 4230);
const BASE = `http://localhost:${PORT}`;
const OUT = path.join(ROOT, ".local", "verify", new Date().toISOString().replace(/[:.]/g, "-"));

const problems = new Set();
const passed = [];
const outsideHosts = new Set();
const problem = (where, what) => problems.add(`**${where}**: ${what}`);
const firstLine = (error) => String(error?.message ?? error).split("\n")[0].slice(0, 300);

/** This repo has no Playwright: borrow one from a project next to the main checkout. */
function loadPlaywright() {
  const git = execFileSync("git", ["rev-parse", "--git-common-dir"], { cwd: ROOT, encoding: "utf8" });
  const projects = path.dirname(path.dirname(path.resolve(ROOT, git.trim())));
  const roots = [process.env.VERIFY_PLAYWRIGHT_ROOT, ...readdirSync(projects).sort((a, b) => a.localeCompare(b)).map((n) => path.join(projects, n))];
  for (const dir of roots.filter(Boolean))
    if (existsSync(path.join(dir, "node_modules/playwright/package.json")))
      return createRequire(path.join(dir, "package.json"))("playwright");
  throw new Error("No Playwright found. Set VERIFY_PLAYWRIGHT_ROOT to a project that has it.");
}

function watch(page, where) {
  page.on("pageerror", (error) => problem(where, `page crashed: ${firstLine(error)}`));
  page.on("console", (message) => {
    if (message.type() === "error" && !/Failed to load resource/.test(message.text()))
      problem(where, `console error: ${firstLine(message.text())}`);
  });
  page.on("requestfailed", (request) => {
    const url = new URL(request.url());
    const reason = request.failure()?.errorText ?? "";
    if (url.origin === BASE && !/ERR_ABORTED/.test(reason))
      problem(where, `${url.pathname} failed: ${reason}`);
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.origin === BASE && response.status() >= 400)
      problem(where, `HTTP ${response.status()} from ${url.pathname}`);
  });
}

const portFree = () =>
  new Promise((resolve) => {
    const probe = createServer().once("error", () => resolve(false));
    probe.listen(PORT, "localhost", () => probe.close(() => resolve(true)));
  });

let server;
const stopServer = () => {
  // The dev server has child processes: stop its whole process group.
  if (server?.exitCode === null) process.kill(-server.pid, "SIGTERM");
};

async function startServer() {
  const vinext = path.join(ROOT, "node_modules/vinext/dist/cli.js");
  if (!existsSync(vinext)) throw new Error("No node_modules. Run `npm ci` first.");
  server = spawn(process.execPath, [vinext, "dev", "--port", String(PORT)], { cwd: ROOT, detached: true });
  server.log = "";
  for (const stream of [server.stdout, server.stderr]) stream.on("data", (chunk) => (server.log += chunk));
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline && server.exitCode === null) {
    const status = await fetch(BASE, { signal: AbortSignal.timeout(60_000) }).then((r) => r.status, () => 0);
    if (status === 200) return;
    if (status >= 500) break;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  writeFileSync(path.join(OUT, "server.log"), server.log);
  throw new Error(`The dev server did not serve ${BASE}. See ${OUT}/server.log`);
}

/** A new page load: a changed #hash alone would keep the old page. */
async function visit(page, route) {
  if (page.url().startsWith(BASE)) await page.goto("about:blank");
  await page.goto(BASE + route);
  await hydrated(page);
}

/** Waits for React to attach, so a click or a typed value is not lost. */
async function hydrated(page) {
  await page.waitForFunction(() => {
    const button = document.querySelector(".site-header button");
    return button && Object.keys(button).some((key) => key.startsWith("__reactProps"));
  }, null, { timeout: LOAD_MS });
  await page.evaluate(() => document.fonts.ready.then(() => null));
}

async function capture(page, name, where) {
  await page.waitForTimeout(400); // Step transitions have no event.
  const found = await page.evaluate(() => {
    const root = document.documentElement;
    return {
      sideways: Math.max(root.scrollWidth, document.body.scrollWidth) - root.clientWidth,
      overlay: Boolean(document.querySelector("vite-error-overlay")),
      text: document.body.innerText,
    };
  });
  if (found.sideways > 1) problem(where, `content is ${found.sideways}px wider than the screen`);
  if (found.overlay) problem(where, "the Vite error overlay is showing");
  if (/something went wrong|couldn.t load|internal server error/i.test(found.text))
    problem(where, "the page shows an error");
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
}

function createTools(browser) {
  const check = (where, width, body) => async () => {
    const context = await browser.newContext({
      viewport: { width, height: width < 768 ? 812 : 800 },
      hasTouch: width < 768,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    context.setDefaultTimeout(WAIT_MS);
    context.setDefaultNavigationTimeout(LOAD_MS);
    // Nothing leaves this machine: the report names what the site asked for.
    await context.route(
      (url) => url.protocol.startsWith("http") && url.origin !== BASE,
      (route) => (outsideHosts.add(new URL(route.request().url()).hostname), route.abort()),
    );
    const page = await context.newPage();
    watch(page, where);
    try {
      await body(page, where);
      passed.push(where);
    } catch (error) {
      // Add only the locator line: the rest of a Playwright error can hold page data.
      const target = String(error?.message).match(/waiting for (.*)/)?.[1];
      problem(where, target ? `${firstLine(error)} waiting for ${target.slice(0, 120)}` : firstLine(error));
      await page.screenshot({ path: path.join(OUT, `FAILED-${where.replace(/\W+/g, "-")}.png`) }).catch(() => {});
    } finally {
      await context.close().catch(() => {});
    }
  };
  return { check, visit, capture, problem };
}

function writeReport(seconds) {
  const list = (items) => (items.length ? items.map((item) => `- ${item}`).join("\n") : "- None");
  const text = [
    `# Site Recipe check: ${problems.size ? `${problems.size} problem(s)` : "no problems found"}`,
    `${passed.length} checks ran to the end in ${seconds}s on ${ROOT}.`,
    `## Problems\n${list([...problems])}`,
    `## Not checked\n${list([
      "Sending the prompt to ChatGPT and the outside reference links: this run never leaves the machine.",
      `Content from outside hosts, blocked here: ${[...outsideHosts].sort((a, b) => a.localeCompare(b)).join(", ") || "none requested"}.`,
      "The production build. Run `npm run build`.",
      "The ChatGPT Sites deployment, Safari and a real phone.",
    ])}`,
    `## Completed\n${list(passed)}`,
  ].join("\n\n");
  writeFileSync(path.join(OUT, "report.md"), `${text}\n`);
  console.log(`${text.split("## Completed")[0]}Report and screenshots: ${OUT}`);
}

async function main() {
  const began = Date.now();
  if (!(await portFree())) throw new Error(`Port ${PORT} is in use. Pass --port.`);
  mkdirSync(OUT, { recursive: true });
  const { chromium } = loadPlaywright();
  let browser;
  try {
    await startServer();
    // The installed Google Chrome: nothing to download.
    browser = await chromium.launch({ channel: "chrome" });
    const queue = allChecks(createTools(browser));
    await Promise.all(
      Array.from({ length: 4 }, async () => {
        while (queue.length) await queue.shift()();
      }),
    );
    writeFileSync(path.join(OUT, "server.log"), server.log);
    writeReport(Math.round((Date.now() - began) / 1000));
  } finally {
    await browser?.close();
    stopServer();
  }
  return problems.size ? 1 : 0;
}

const giveUp = (message) => {
  console.error(message);
  stopServer();
  process.exit(2);
};
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => giveUp(`Stopped by ${signal}.`));
setTimeout(() => giveUp("Could not finish the check in 4 minutes."), RUN_CAP_MS).unref();
main().then(
  (code) => process.exit(code),
  (error) => giveUp(`Could not run the check: ${firstLine(error)}`),
);
