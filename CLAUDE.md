# CLAUDE.md

All project rules live in `AGENTS.md` so every AI tool follows the same ones. Claude Code loads it here:

@AGENTS.md

## Extra notes for Claude Code

- Start each phase in a fresh session (`/clear` between phases) and read `PROGRESS.md` and `DECISIONS.md` first.
- Use plan mode for every 🔴 red-zone task (payments, webhooks, order states, PDFs, auth, roles, secrets). Don't leave plan mode until the human approves the plan.
- Use the task list for multi-step work, one step per commit.
- Don't run `git push`, change Vercel/Supabase/Razorpay/PayPal settings, or send real emails. The human does those.
- If a check fails twice for the same reason, stop and explain instead of trying random fixes.
