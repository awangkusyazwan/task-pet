# AI usage notes

I used one OpenCode session for this assessment. It contains the interrupted
first attempt, which was done to refine the initial prompt to use the `/goal`
skill (recommended by the AI), the continued implementation, the PRD audit, the
independent review, and the follow-up fixes. The readable conversation is in
`CONVERSATION.md`.

## Decisions kept, changed, and rejected

### Kept: one Redux slice with reducer-level guards

**Kept:** keep the coin, food, and to-do data together in one Redux slice and put
every affordability/consumption guard in the reducers, rather than guarding only
in the click handler.

**Why:** Buy and Feed change two values, so one atomic reducer decision makes
rapid taps safe by construction. The click handler also reads the live Redux
state before dispatching, so it cannot act on a stale render value.

**How I checked it:** reducer unit tests dispatch impossible, repeated, and
boundary actions, and integration tests fire five or ten rapid clicks for
completion, purchase, and feeding. Results: one coin per task, one food for a
2-coin purchase, and one food consumed per feeding.

### Changed: emoji glyphs replaced with inline SVG icons

**Changed:** the first UI pass used emoji for the task and action icons. Headless
Chrome showed missing emoji glyphs in this environment, so I replaced them with
the app's own inline SVG icon set.

**Why:** relying on platform emoji fonts made the interface render differently
(or not at all) across machines. Local SVGs render consistently and inherit the
CSS colors used for states and focus.

**How I checked it:** a fresh Headless Chrome screenshot after the change showed
every icon rendered, with no missing-glyph boxes.

### Rejected: disabling Buy and Feed when the action is unavailable

**Rejected:** disabling the Buy/Feed buttons and showing a persistent inline
reason, instead of leaving them enabled and opening a modal.

**Why:** the PRD requires the user to be told why an action is unavailable. A
disabled control cannot be focused or activated, so keyboard and screen-reader
users may never reach the explanation. Keeping the buttons enabled lets any user
trigger the modal and hear/read the current balance and the shortfall. The modal
also matches the PRD's explicit "pop-up modal" requirement for an unaffordable
purchase.

**Trade-off:** an extra interaction is required to learn the reason, but the
information is always available on demand and nothing is hidden behind a
non-focusable control.

## Verification summary

- `pnpm test`: all tests pass (2 files).
- `pnpm lint`: ESLint passes with no warnings.
- `pnpm format:check`: Prettier reports no unformatted files.
- `pnpm build`: production build succeeded.
- `pnpm why vite`: one Vite copy (6.4.6) shared by Vite and Vitest 3.
- `pnpm install --frozen-lockfile` with pnpm 10 and pnpm 12: both ran the
  `esbuild` postinstall using the matching build-approval format.
- `pnpm deploy:dry-run`: Wrangler read the built `dist/` assets and validated
  `wrangler.jsonc` without uploading or authenticating.
- Headless Chrome: main earn–buy–feed flow, success modal, empty-bowl modal,
  Escape-to-close, focus return, no console errors, and no horizontal overflow
  at 320–1440 px.

The test suite asserts behavior rather than snapshots: reducer tests check
state, and component tests check rendered roles, accessible names, exact
balances, focus, and live-region markup.

## Transcript notes

`CONVERSATION.md` contains every visible user prompt and assistant response
through the independent review and follow-up fixes, in order. All earlier
conversational turns were available; none were reconstructed or summarized. The
only redactions are the local home directory/username and the session ID.

I also scanned `CONVERSATION.md` for credentials, access tokens, API keys,
passwords, email addresses, and absolute home-directory paths. None were found.
The model name and the user-provided Google Docs link are the only environment
references left in the transcript, and neither is a secret.

There were no other AI sessions for this assessment. Nothing else was unavailable
to export.
