# CLAUDE.md — Claude Code Operating Guide

> Companion to [`AGENTS.md`](./AGENTS.md) and [`AI_RULE.md`](./AI_RULE.md). Read both before any task.

## Mandatory Protocol: Read Project Context First

> [!CAUTION]
> ### STRICT ENFORCEMENT: ZERO IMPLEMENTATION WITHOUT READING PROJECT CONTEXT
> Before proposing any changes, writing a single line of code, creating new files, or editing existing files, the AI **MUST ALWAYS read all three project context documents below in full**. No exceptions, no partial reads, no relying on memory from an earlier session.

1. [`docs/saharatyre_admin_dashboard_api_prd.md`](./docs/saharatyre_admin_dashboard_api_prd.md) — product scope, goals & non-goals, Vapi shop owner/staff user context, technical architecture, `tyres` data model, `/login` & `/admin` requirements, API endpoints, security, performance, and MVP acceptance criteria.
2. [`docs/DESIGN.md`](./docs/DESIGN.md) — the Sahara Tyre v2.0 design contract ("Tactile Clarity"): Light & Dark mode semantic color tokens, typography & `tabular-nums` rules, 4pt spacing scale, `1:1`/`4:3` image aspect rules, WCAG AA+ contrast, and Next.js `/admin` counter-friendly UI rules. Read before any visual, color, spacing, or component change.
3. [`AVOID.md`](./AVOID.md) — UI/UX design anti-patterns: generic AI aesthetics, excessive cards, typography mistakes, decorative gradients, unnecessary glassmorphism, and visual clutter. Every visual decision must serve a clear functional purpose.

If these documents disagree with each other or with the code (for example, `jsconfig.json` vs. TypeScript in the PRD), surface the conflict and resolve it deliberately — never silently pick one.

## Project

**saharatyre-admin-dashboard** — SaharaTyre Admin Dashboard & Backend API (Vapi).

- **Stack:** Next.js 16.5.3 (App Router, `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`), React 19.3.1, Tailwind CSS v4 (`@tailwindcss/turbopack`), Biome 2.4.2
- **Scripts:** `npm run dev`, `npm run build`, `npm run start`, `npm run lint` (`biome check`), `npm run format` (`biome format --write`)

## Mandatory Protocol: Skills First

> [!CAUTION]
> ### STRICT ENFORCEMENT: ZERO IMPLEMENTATION WITHOUT READING SKILLS
> Before proposing any changes, writing a single line of code, creating new files, or editing existing files, the AI **MUST ALWAYS load and read the applicable skill file(s) from `.agents/skills/`**.

Read relevant skill files in `.agents/skills/<skill-id>/SKILL.md` before making changes. Core discipline skills: `accessibility-engineer`, `accessible-animation`, `ai-engineer`, `ai-output-judgement`, `animate`, `application-security`, `api-security`, `backend-engineer`, `backend-security`, `compact-card-design`, `conversion-psychology-win-feel`, `database-engineer`, `dependency-security`, `devops-engineer`, `frontend-engineer`, `frontend-security`, `infrastructure-security`, `performance-engineer`, `security-audit`, `security-engineer`, `seo-engineer`, `ui-ux-engineer`, `ux-pattern-researcher`, `code-review-graph`.

Shared role agents live in `.opencode/agents/<agent-id>.md`, `.github/agents/<agent-id>.agent.md`, and `.agents/agents/<agent-id>.md` — keep them in sync. Agents (8): `website-coordinator`, `frontend-engineer`, `ui-ux-engineer`, `accessibility-engineer`, `seo-engineer`, `ai-engineer`, `performance-engineer`, `security-engineer`. Cite which skill guided the change.

## Rules

1. Read `docs/saharatyre_admin_dashboard_api_prd.md`, `docs/DESIGN.md`, and `AVOID.md` in full before any change.
2. Use the package manager in `package.json` (`npm`). Validate formatting/linting with `npm run lint` and builds with `npm run build`.
3. Never expose or commit `.env` secrets, database credentials, storage service keys, or admin tokens.
4. Authenticate `/login` against server-only `.env` admin credentials (never `NEXT_PUBLIC_*`) and issue a signed `HttpOnly` session cookie. Keep `/admin/*` (redirect to `/login`) and all write API endpoints (`POST`/`PATCH`/`DELETE`, returning `401 Unauthorized` when logged out) verified server-side and Zod-validated with consistent `{ error: string }` JSON errors.
5. Store tyre photos in Cloudinary via server-side `POST /api/upload` and save only `imageUrl` (`secure_url`) in Neon PostgreSQL via Drizzle ORM — never base64.
6. Follow `docs/DESIGN.md` tokens in `src/app/globals.css`, solid high-contrast admin tables (no glassmorphism), `tabular-nums` for INR prices and tyre sizes, and `1:1`/`4:3` image aspect ratios.
7. Never run destructive commands without explicit user authorization.
8. Explain what changed and why, citing the context documents and skills applied.
