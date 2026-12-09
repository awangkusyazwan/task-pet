# AI usage notes

I used one OpenCode session for this assessment. It contains the interrupted first attempt which was done so to refine the initial prompt to use the `/goal` skill (recommended by the AI), the continued implementation, the PRD audit, and the fixes made after the audit. The readable conversation is in `CONVERSATION.md`.

## One suggestion kept

**Kept:** keep the coin, food, and to-do data together in one Redux slice and put every affordability/consumption guard in the reducers, rather than guarding only in the click handler.

**Why:** Buy and Feed change two values, so one atomic reducer decision makes rapid taps safe by construction. The click handler also reads the live Redux state before dispatching, so it cannot act on a stale render value.

**How I checked it:** reducer unit tests dispatch impossible/repeated actions, and integration tests fire five or ten rapid clicks for completion, purchase, and feeding. Results: one coin per task, one food for a 2-coin purchase, and one food consumed per feeding.

## Verification summary

- `pnpm test`: 2 files, 19 tests passed.
- `pnpm build`: production build succeeded.
- Headless Chromium: main earn–buy–feed flow, success modal, empty-bowl modal, no console errors, no horizontal overflow at 320–1440 px.

## Transcript notes

`CONVERSATION.md` contains every visible user prompt and assistant response
through the independent review and follow-up fixes, in order. All earlier
conversational turns were available; none were reconstructed or summarized. The
only redactions are the local home directory/username and the session ID. No
credentials or access tokens appear in the session.

There were no other AI sessions for this assessment. Nothing else was unavailable to export.