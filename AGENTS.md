<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Auto-Deploy Workflow (Dana Bangun)

Every completed change in this repository (`pencatatkeuanganrumahpetani` / Dana Bangun) must be deployed automatically to production (Vercel via GitHub `origin/main`) without asking for separate commit/push confirmation:

1. **Verify first**: Run `npx tsc --noEmit`, `npx eslint` on all touched/new files, and `npm run build`. Never commit or push if typecheck, lint, or build fails.
2. **Commit & push immediately**: Stage only the intended changed files (never secrets or temporary files), create a Conventional Commit, and run `git push origin main`.
3. **Safety**: Never use `--force`, never alter database/localStorage schemas destructively, and report the final commit hash in the response.
