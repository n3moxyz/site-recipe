---
name: verify
description: Verify a Site Recipe change end to end in a real browser, from a blank recipe to a copied prompt and share link, at desktop and phone widths. Use before you commit, push or publish any change to `app/`, `components/` or `lib/`. Also use when asked to verify, test or QA the site.
---

# Verify a Site Recipe change

Site Recipe is a one-page tool that turns six choices into a build prompt for ChatGPT Sites. It has
no sign-in, no dark mode and no server data. The script starts the dev server and drives it in Google
Chrome. No request leaves this machine.

## Run it

```bash
npm ci   # only in a fresh worktree
node .claude/skills/verify/verify.mjs
npm run lint && npm test && npm run build
```

The script takes about a minute on an idle machine. It uses port 4230, or `--port <n>`.
The last line is the basic check, because this repo has no PR checks.

## What it checks

| Part | Checks |
| --- | --- |
| Screens | All six steps and the prompt at 1280px and 375px, and the phone preview sheet |
| Journey | Blank recipe, six choices, copied prompt, ChatGPT link, share link in a new page |
| Edits | Empty and very long prompt, regenerate, start over (cancel and accept), reload |
| Breaking | Markup and long names, broken share links, the same choice twice, reload halfway |

A check fails on a page crash, a console error, a failed local request, content wider than the
screen, an error message or a step that does not finish in time.
Exit code 0 means no problems, 1 means problems, 2 means the check could not run.

## Then check the change itself

1. List what changed: `git diff --name-only origin/main...HEAD`.
2. Open the screenshots of each changed step in `.local/verify/<time>/` and look at them.
3. Run `npm run dev` and use the changed feature as a beginner would.
4. Try to break it: empty choices, bad input, the same action twice, a reload halfway.
5. Add a step to `pages.mjs` when the change adds a control or a step.

## Report

- The commands you ran and their results.
- A screenshot of each changed step, desktop and phone.
- Each problem, and whether `origin/main` has it too.
- The "Not checked" list from `report.md`.

## Setup

- Node 22.13 or newer and Google Chrome.
- No environment variable is needed.
- The repo has no Playwright. The script borrows it from a project next to the main checkout.
  Set `VERIFY_PLAYWRIGHT_ROOT=<folder with node_modules/playwright>` if it finds none.

## Limits

- The script checks the dev server, not the built Worker.
- It does not publish. Deploys happen in ChatGPT Sites. See `AGENTS.md`.
