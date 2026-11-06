# passionscribbles.com

Website and shop for Passion Scribbles, MP Tutoring Academy and Modern Kannamma. Built with Next.js and Payload CMS 3 on Postgres (Supabase, Mumbai).

- Start here: `HANDOFF.md`, then `docs/`.
- Working rules for people and AI tools: `AGENTS.md`.
- Where the build stands: `PROGRESS.md`. Why things are as they are: `DECISIONS.md`.

## Run it locally

1. Node.js 24.22.1 or newer; pnpm via Corepack (`corepack enable pnpm`).
2. `cp .env.example .env.local` and fill in the values.
3. `pnpm install`
4. `pnpm dev`, then open http://localhost:3000 (site) and http://localhost:3000/admin (admin).

Before every commit: `pnpm check`.
