# Task Pet

[![CI](https://github.com/awangkusyazwan/task-pet/actions/workflows/ci.yml/badge.svg)](https://github.com/awangkusyazwan/task-pet/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> [!NOTE]
> This app is live at https://task-pet.awangkusyazwan.my

A tiny single-page game: finish to-dos, earn coins, buy food, and feed your cat. No login, no persistence, no extra game loops — everything resets when the tab closes or refreshes.

## Stack

- React 18 + Vite (SPA, no backend)
- Redux Toolkit for the coin/food/to-do economy
- Context API for the cat's name and the notification modal
- pnpm, Vitest, React Testing Library
- Wrangler for Cloudflare Workers static-assets deployment

## Run it

Requires Node.js 22.12+ (CI uses the version in `.nvmrc`, currently Node 24.22.1) and pnpm 12 (pinned through `packageManager`).

```bash
pnpm install
pnpm dev
```

Other scripts:

```bash
pnpm test          # Vitest + Testing Library
pnpm lint          # ESLint
pnpm format:check  # Prettier check (pnpm format writes fixes)
pnpm build         # production build into dist/
pnpm preview       # serve the production build
pnpm deploy        # deploy dist/ to Cloudflare Workers
pnpm deploy:dry-run # validate wrangler.jsonc without uploading
```

## Deploying to Cloudflare Workers

This is a static SPA. `wrangler.jsonc` deploys `dist/` as Workers static
assets and falls back to `index.html` for client-side routes.

Workers Builds settings:

- **Build command:** `pnpm build`
- **Deploy command:** `npx wrangler deploy` (or `pnpm run deploy`)
- **Root directory:** repository root

This repo intentionally uses Wrangler's static-assets mode. If the Workers Builds
project currently uses `cf deploy`, change the deploy command to
`npx wrangler deploy`; `cf` expects `cloudflare.config.ts`.

The committed `wrangler.jsonc` also stops Cloudflare's automatic configuration
from adding the Cloudflare Vite plugin v2. That plugin now requires
`cloudflare.config.ts` and ignores `wrangler.jsonc`, so auto-configuring a Vite
project into v1-style config fails with:

```text
Found `wrangler.jsonc` but no `cloudflare.config.ts`
```

If the Worker already exists under another name, update `name` in
`wrangler.jsonc` before deploying.

Workers Builds can also fail during install with:

```text
ERR_PNPM_IGNORED_BUILDS  Ignored build scripts: esbuild, workerd, sharp
```

pnpm blocks native postinstall scripts unless they are approved.
`pnpm-workspace.yaml` approves them in both formats:

- `allowBuilds` for pnpm 11.23+ and pnpm 12;
- `onlyBuiltDependencies` for pnpm 10 through 11.22.

If the build image still picks an older pnpm, set `PNPM_VERSION=12.21.0` in
**Settings → Build → Build variables and secrets**. The `packageManager` field
should already pin that version, but the build variable makes it explicit.

## How the loop works

- A fresh session starts with three unfinished to-dos, **0 coins**, and **0 food**.
- Completing a to-do marks it done and pays **1 coin** the first time only. The
  finished row stays visible; tapping it again is a no-op.
- **Buy food** costs **2 coins** and adds **1 food**. If the balance is below 2,
  a modal explains the cost and shows the current balance; neither amount moves.
- **Feed cat** consumes **1 food**, leaves coins untouched, and shows the
  “Your pet ate the food!” confirmation. With no food, a modal explains why and
  nothing moves.
- The shop stays usable after all three tasks are complete; coins are not reset
  or locked.

## Where the rules are enforced

- `completeTodo` in `src/store.js`: ignores unknown IDs and already-done tasks;
  otherwise it sets `done` and adds exactly 1 coin.
- `buyFood` in `src/store.js`: returns early unless `coins >= 2`; otherwise
  subtracts 2 coins and adds 1 food.
- `feedPet` in `src/store.js`: returns early unless `food >= 1`; otherwise
  subtracts 1 food.
- `src/App.jsx` also reads `store.getState()` immediately before Buy/Feed and
  shows the explanatory modal instead of dispatching when the action is
  unavailable. The reducer remains the final guard, so rapid browser events
  cannot spend or consume twice.
- The click handlers never use a stale render value for affordability checks.

## What I tested

### Automated result

All tests pass (`pnpm test`). The same suite runs in CI together with ESLint,
Prettier, and a production build on every push and pull request; the badge at
the top of this file links to the latest run.

Coverage includes:

- initial three tasks / 0 coins / 0 food and naming the cat;
- unknown to-do IDs are ignored;
- one coin on first completion and none on repeat taps;
- one coin under rapid repeated completion taps;
- purchase affordability, the exact 2-coin/1-food exchange, and spending after
  all tasks are complete;
- rapid Buy taps with 5 coins (2 food, 1 coin left) and with exactly 2 coins
  (exactly 1 food bought);
- feeding uses 1 food and keeps coins, no-food warning changes nothing, rapid
  feeds with 2 food and with exactly 1 food never go negative;
- an unavailable action can be dismissed and valid actions still work;
- the modal exposes `role="dialog"` and `aria-modal`, traps Tab focus, closes on
  Escape, and returns focus to its trigger when closed;
- the supply balance is a polite live region.

### Main flow observed

Fresh start → complete “Make the bed” twice → balance is **1 coin**, task remains
visible as done. Complete a second task → **2 coins**. Buy food → **0 coins,
1 food**. Feed → **0 coins, 0 food**, with the confirmation “Your pet ate the
food!”.

### Edge cases observed

- Rapid completion taps paid once and left the task visible.
- Rapid Buy taps with exactly 2 coins produced exactly **1 food**; no overspend.
- Rapid Feed taps with exactly 1 food used it once and left food at **0**.
- Buy/Feed unavailable actions left both amounts unchanged and did not report success.
- After all tasks were done, the remaining coins could still be spent.
- Headless Chrome at 320, 375, 768, 1024, and 1440 px showed no horizontal overflow or console errors.

Not verified: physical iOS/Android devices. No backend was built, which is
explicitly optional.

## Clarifying question

**Question for Jane Doe (Design):** should Buy and Feed be disabled controls
with a persistent inline reason when unavailable, or enabled controls that open
a modal explaining the shortfall?

**Why it matters:** the PRD requires users to understand why an action is
unavailable, but leaves placement/timing open. A disabled-button pattern changes
first-time discoverability; a tappable-button + modal pattern guarantees the
reason is available on demand.

**Build now / assumption:** I kept both buttons enabled, always show the cost,
and open a modal on an unavailable action. If Jane chose the inline-disabled
pattern, I would add a persistent insufficient-funds/empty-bowl state and keep
the modal only for feed confirmation.

## AI use

This build used one OpenCode session, including an interrupted first attempt and
the continuing implementation, PRD audit, independent review, and follow-up
fixes. See `AI-NOTES.md` for the kept/changed/rejected decision record and
verification notes, and `CONVERSATION.md` for the exported prompt/response
transcript.

## Project map

```text
src/
  App.jsx                     game UI
  store.js                    Redux slice, seed data, store factory
  context/AppContext.jsx      pet name + notification context
  components/Icons.jsx        inline SVG icon set
  components/NotificationDialog.jsx
  assets/cat.svg              static pet illustration
  styles.css                  responsive visual design
  test/App.test.jsx           user-story integration tests
  test/store.test.js          reducer guard tests
.github/workflows/ci.yml      CI: format, lint, test, build, deploy dry-run
eslint.config.js              ESLint flat config
.prettierrc.json              Prettier config
.nvmrc                        Node version for local tooling
pnpm-workspace.yaml           pnpm build-script approvals
wrangler.jsonc                Cloudflare Workers static-assets config
LICENSE                       MIT license
AI-NOTES.md                   AI decision/verification notes
CONVERSATION.md               full prompt/response transcript
```
