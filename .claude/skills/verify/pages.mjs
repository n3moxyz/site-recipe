/** Every step at both widths, the full journey, then try to break it. */

const STEPS = ["idea", "style", "layout", "patterns", "motion", "access", "prompt"];
const CHOICES = [
  ["Style", /^Select Editorial visual direction$/],
  ["Layout", /^Event/],
  ["Patterns", /Accordion$/],
  ["Motion", /^Use Subtle motion$/],
  ["Access", /^Public/],
];
const nav = (page, name) => page.getByRole("navigation", { name: "Recipe steps" }).getByRole("button", { name });
const choice = (page, name) => page.locator("#workspace").getByRole("button", { name });
const editor = (page) => page.locator("#prompt-editor");
const hashHas = (page, part) => page.waitForFunction((text) => location.hash.includes(text), part);

function screens({ check, visit, capture }, width) {
  return check(`every step ${width}`, width, async (page, where) => {
    await visit(page, "/");
    for (const [index, step] of STEPS.entries()) {
      if (index === 6) await page.locator(".site-header .review").click();
      else await nav(page, new RegExp(step, "i")).click();
      await page.locator("#workspace h1, #workspace h2").first().waitFor();
      await capture(page, `${index + 1}-${step}-${width}`, where);
    }
    if (width < 981) {
      await page.locator(".brief-bar__summary").click();
      await page.locator(".brief-sheet[open]").waitFor();
      await capture(page, `preview-sheet-${width}`, where);
      await page.keyboard.press("Escape");
      await page.locator(".brief-sheet[open]").waitFor({ state: "hidden" });
    }
  });
}

/** Chrome contexts share one system clipboard, so only one check may copy and read at a time. */
let clipboardFree = Promise.resolve();
function withClipboard(run) {
  const turn = clipboardFree.then(run);
  clipboardFree = turn.catch(() => {});
  return turn;
}

/** Blank start to copied prompt, then the share link in a new page. */
function journey({ check, visit, capture, problem }, width) {
  return check(`blank to copied prompt ${width}`, width, async (page, where) => {
    await visit(page, "/#blank=1");
    await page.getByRole("button", { name: "Review prompt" }).or(page.locator(".site-header .review")).first().click();
    const copy = page.locator(".copy-button");
    if ((await copy.getAttribute("aria-disabled")) !== "true") problem(where, "copy is enabled with no choices");
    await copy.click({ force: true });
    await page.getByText("Finish the six steps").waitFor();
    await capture(page, `empty-prompt-${width}`, where);
    await page.getByRole("button", { name: /^Complete step 1/ }).click();
    await page.locator("#project-name").fill("Verify Supper Club");
    await page.locator("#project-idea").fill("See the menu and reserve a seat.");
    for (const [step, name] of CHOICES) {
      await nav(page, new RegExp(step)).click();
      const button = choice(page, name).first();
      // A layout choice already selects some patterns: a click would remove one.
      if ((await button.getAttribute("aria-pressed")) !== "true") await button.click();
    }
    await page.locator(".site-header .review").click();
    await page.locator(".ready-badge", { hasText: "Complete" }).waitFor();
    const prompt = await editor(page).inputValue();
    for (const wanted of ["Verify Supper Club", "reserve a seat"])
      if (!prompt.includes(wanted)) problem(where, `the prompt does not include "${wanted}"`);
    const copied = await withClipboard(async () => {
      await copy.dblclick();
      await page.getByText("Your build prompt is ready to paste.").waitFor();
      return page.evaluate(() => navigator.clipboard.readText());
    });
    if (copied !== prompt)
      problem(where, "the clipboard does not hold the prompt");
    const send = await page.locator(".open-sites-link").getAttribute("href");
    if (!send.startsWith("https://chatgpt.com/")) problem(where, `Send to ChatGPT points at ${send.slice(0, 60)}`);
    await capture(page, `complete-prompt-${width}`, where);
    const shared = await withClipboard(async () => {
      await page.getByRole("button", { name: "Copy share link" }).click();
      await page.getByText("Share link copied.").waitFor();
      return page.evaluate(() => navigator.clipboard.readText());
    });
    const other = await page.context().newPage();
    await other.goto(shared);
    await other.locator(".site-header .review").click();
    await other.waitForFunction((text) => document.querySelector("#prompt-editor").value === text, prompt)
      .catch(() => problem(where, "the share link does not restore the same prompt"));
  });
}

function edits({ check, visit, problem, capture }) {
  return check("edit, regenerate, start over", 1280, async (page, where) => {
    await visit(page, "/");
    await page.locator(".site-header .review").click();
    const original = await editor(page).inputValue();
    await editor(page).fill("");
    await page.locator(".copy-button").click({ force: true });
    await page.getByText("Enter a prompt or regenerate").waitFor();
    await editor(page).fill("x".repeat(20_000));
    await page.getByText("too long to send").waitFor();
    await capture(page, "very-long-prompt-1280", where);
    await page.getByRole("button", { name: "Regenerate from choices" }).click();
    if ((await editor(page).inputValue()) !== original) problem(where, "regenerate did not restore the prompt");
    await editor(page).fill("mine");
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByRole("button", { name: "Start over" }).click();
    if ((await editor(page).inputValue()) !== "mine") problem(where, "cancelling Start over lost the edit");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Start over" }).click();
    await page.locator("#project-name").waitFor();
    await hashHas(page, "blank=1");
    await page.reload();
    await page.waitForFunction(() => document.querySelector("#project-name")?.value === "")
      .catch(() => problem(where, "a reload after Start over brought the example back"));
  });
}

function badInput({ check, visit, problem, capture }) {
  const text = check("bad input and reload halfway", 375, async (page, where) => {
    page.on("dialog", (dialog) => {
      problem(where, `a dialog opened: ${dialog.message().slice(0, 60)}`);
      dialog.dismiss();
    });
    await visit(page, "/");
    const name = page.locator("#project-name");
    const markup = "<img src=x onerror=alert(1)> ' \" & # % 두부 ";
    await name.fill(markup + "long".repeat(100));
    const typed = await name.inputValue();
    if (typed.length > 200) problem(where, `the site name holds ${typed.length} characters`);
    await capture(page, "long-markup-name-375", where);
    await hashHas(page, "name=%3Cimg");
    await page.reload();
    await page.waitForFunction((value) => document.querySelector("#project-name").value === value, typed.trim())
      .catch(() => problem(where, "the name changed on reload"));
    await name.fill("");
    await capture(page, "empty-name-375", where);
  });
  const links = check("broken share links", 1280, async (page, where) => {
    const hashes = [
      "#direction=nope&shape=%3Cscript%3E&sections=a,,b&patterns=plain,tabs&motion=&access=1",
      "#name=%E0%A4%A&idea=%",
      `#name=${"n".repeat(5000)}&sections=${"hero,".repeat(500)}`,
      "#motion",
    ];
    for (const [index, hash] of hashes.entries()) {
      await visit(page, `/${hash}`);
      await page.locator(".site-header .review").click();
      await editor(page).waitFor();
      await capture(page, `broken-link-${index}-1280`, where);
    }
  });
  const toggles = check("same choice twice", 375, async (page, where) => {
    await visit(page, "/");
    await nav(page, /Patterns/).click();
    const pressed = () => page.locator('.pattern-card[aria-pressed="true"] strong').allTextContents();
    const before = (await pressed()).join();
    await choice(page, /Carousel$/).dblclick();
    if ((await pressed()).join() !== before) problem(where, "a double click did not undo the toggle");
    await choice(page, /Keep it plain$/).click();
    if ((await pressed()).join() !== "Keep it plain") problem(where, "Keep it plain did not clear other patterns");
    await choice(page, /Tabs$/).click();
    if ((await pressed()).join() !== "Tabs") problem(where, "choosing a pattern kept Keep it plain");
  });
  return [text, links, toggles];
}

export function allChecks(tools) {
  return [
    screens(tools, 1280),
    screens(tools, 375),
    journey(tools, 1280),
    journey(tools, 375),
    edits(tools),
    ...badInput(tools),
  ];
}
