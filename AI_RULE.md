# AI Rules & Engineering Directives â€” SaharaTyre Admin Dashboard & API

> **Repository:** `saharatyre-admin-dashboard`  
> **Brand:** SaharaTyre (Local Tyre Catalog & Inquiry Platform â€” Vapi: Chala, GIDC, Gunjan, NH-48)  
> **Stack:** Next.js 16.5.3 (App Router), React 19.3.1, Tailwind CSS v4 (`@tailwindcss/turbopack`), Biome 2.4.2, npm  
> **Companion Directives:** [`AGENTS.md`](./AGENTS.md), [`gemini.md`](./gemini.md), [`CLAUDE.md`](./CLAUDE.md), [`docs/saharatyre_admin_dashboard_api_prd.md`](./docs/saharatyre_admin_dashboard_api_prd.md), [`docs/DESIGN.md`](./docs/DESIGN.md), [`AVOID.md`](./AVOID.md)

---

## 1. Mandatory Context & Skills Protocol

### 1.1 Mandatory Context Reading (Before Skills)

> [!CAUTION]
> ### STRICT ENFORCEMENT: ZERO IMPLEMENTATION WITHOUT READING THE PROJECT CONTEXT DOCUMENTS
> Before proposing any changes, writing a single line of code, creating new files, or editing existing files, the AI **MUST ALWAYS read all three documents below in full**. No exceptions, no partial reads, no relying on memory from an earlier session.

| # | Document | Why it is mandatory |
| :--- | :--- | :--- |
| 1 | [`docs/saharatyre_admin_dashboard_api_prd.md`](./docs/saharatyre_admin_dashboard_api_prd.md) | The authoritative product specification: MVP goals & non-goals, Vapi shop owner/staff user context, technical architecture, `tyres` schema, `/login` & `/admin` workflows, public/admin API contracts, security, performance (`< 300ms`), and acceptance criteria. |
| 2 | [`docs/DESIGN.md`](./docs/DESIGN.md) | The Sahara Tyre v2.0 design system ("Tactile Clarity"): Light & Dark mode semantic color tokens, typography scale & `tabular-nums`, 4pt spacing & radii, `1:1`/`4:3` image aspect rules, WCAG AA+ contrast, and counter-friendly Next.js `/admin` UI rules. Mandatory before any color, spacing, or component-styling change. |
| 3 | [`AVOID.md`](./AVOID.md) | UI/UX design anti-patterns: generic AI aesthetics, excessive cards, typography mistakes, decorative gradients, unnecessary glassmorphism, and visual clutter. Every visual decision must serve a clear functional purpose. |

**Conflict rule:** If these documents disagree with each other or with the code (e.g., the starter scaffold currently uses `jsconfig.json` / `.js` files while PRD Â§4 specifies TypeScript), surface the conflict explicitly and resolve it deliberately â€” never silently pick one.

### 1.2 Mandatory Skills Protocol

> [!CAUTION]
> ### STRICT ENFORCEMENT: ZERO IMPLEMENTATION WITHOUT READING SKILLS
> Before proposing any changes, writing a single line of code, creating new files, or editing existing files, the AI **MUST ALWAYS load and read the applicable skill file(s) from `.agents/skills/`**.

### Skill & Agent Locations
- **Skills:** `.agents/skills/<skill-id>/SKILL.md`
- **Role agents:** `.opencode/agents/<agent-id>.md`, `.github/agents/<agent-id>.agent.md`, and `.agents/agents/<agent-id>.md` (keep all three in sync).

### Primary Discipline Routing
- **UI & Visual Design:** [`.agents/skills/ui-ux-engineer/SKILL.md`](./.agents/skills/ui-ux-engineer/SKILL.md) â€” Layout, semantic tokens, typography, high-density admin tables, responsive counter-friendly UI.
- **Frontend & Components:** [`.agents/skills/frontend-engineer/SKILL.md`](./.agents/skills/frontend-engineer/SKILL.md) â€” Next.js 16 App Router, React 19, Server vs. Client boundaries, forms, inline toggles, zero CLS.
- **Backend & API Routes:** [`.agents/skills/backend-engineer/SKILL.md`](./.agents/skills/backend-engineer/SKILL.md) â€” Route Handlers (`/api/tyres`, `/api/upload`), Zod validation, auth guards, consistent error responses, HTTP caching.
- **Database & Data Modeling:** [`.agents/skills/database-engineer/SKILL.md`](./.agents/skills/database-engineer/SKILL.md) â€” Neon PostgreSQL schema (`tyres` table), Drizzle ORM queries, indexes, migrations.
- **Security:** [`.agents/skills/security-engineer/SKILL.md`](./.agents/skills/security-engineer/SKILL.md), [`.agents/skills/api-security/SKILL.md`](./.agents/skills/api-security/SKILL.md), [`.agents/skills/backend-security/SKILL.md`](./.agents/skills/backend-security/SKILL.md) â€” Session auth, upload MIME/size validation, secret isolation, OWASP hygiene.
- **Accessibility & Motion:** [`.agents/skills/accessibility-engineer/SKILL.md`](./.agents/skills/accessibility-engineer/SKILL.md) & [`.agents/skills/accessible-animation/SKILL.md`](./.agents/skills/accessible-animation/SKILL.md) â€” WCAG 2.2 AA+, keyboard operability, focus visibility, `prefers-reduced-motion`.
- **AI Output Review:** [`.agents/skills/ai-output-judgement/SKILL.md`](./.agents/skills/ai-output-judgement/SKILL.md) â€” Anti-slop rubric (tokens over hardcoded hex, native semantics, loading/empty/error states).
- **Performance:** [`.agents/skills/performance-engineer/SKILL.md`](./.agents/skills/performance-engineer/SKILL.md) â€” `< 300ms` API response budget for `GET /api/tyres`, image optimization, lean client bundles.

---

## 2. Non-Negotiable Architectural & Product Rules

### 2.1 MVP Scope & Non-Goals (Strict Enforcement)
The application serves two focused purposes for **SaharaTyre (Vapi)**:
1. A secure, fast `/admin` web interface so non-technical shop staff can add, edit, price, toggle stock, upload photos for, and delete tyre listings in under 30 seconds (from desktop or mobile browsers at the shop counter).
2. Fast, read-only public JSON API endpoints consumed by the SaharaTyre React Native (Expo) mobile app.

**Out of Scope for v1 (Do NOT implement unless explicitly requested):**
- Online checkout, payment gateways, or GST invoicing.
- Customer authentication or order management inside `/admin` (customer inquiries go directly to WhatsApp via `wa.me` from the Expo app).
- Multi-branch or multi-city zone management (Vapi shop only).
- Automated WhatsApp Business Cloud API messaging or webhooks.

### 2.2 Backend, Database & Storage Architecture
- **Database:** PostgreSQL (**Neon**) accessed via **Drizzle ORM** (`@neondatabase/serverless` + `drizzle-orm` + `drizzle-kit`), implementing the `tyres` table defined in PRD Â§5 (`id`, `name`, `vehicleType` enum `bike | car | suv | commercial`, `size`, `condition` enum `new | used`, `price` integer INR, `offerText` nullable string, `imageUrl` public URL, `inStock` boolean default `true`, `createdAt`, `updatedAt`).
- **Cloudinary Only (No Base64 in DB):** Upload tyre images via `POST /api/upload` to **Cloudinary** (server-side SDK) and store only the returned public `secure_url` as `imageUrl` in Neon PostgreSQL. Never store base64 image blobs in the database.
- **Server-Side Upload Validation:** Validate file MIME type (JPEG, PNG, WebP) and file size (max 5 MB) on the server in `POST /api/upload` â€” never rely on client-side checks alone.
- **API Contract:**
  - `GET /api/tyres` (Public) â€” Fetch tyre list for the Expo app. Supports `?vehicleType=`, `?q=`, and `?inStockOnly=true`. Target `< 300ms` latency with brief HTTP caching headers while keeping price/stock updates visible quickly.
  - `GET /api/tyres/[id]` (Public) â€” Fetch a single tyre detail.
  - `POST /api/tyres` (Admin) â€” Create a tyre listing (Zod validated).
  - `PATCH /api/tyres/[id]` (Admin) â€” Update price, stock, image URL, offer, or details (Zod validated).
  - `DELETE /api/tyres/[id]` (Admin) â€” Delete a tyre listing.
  - `POST /api/upload` (Admin) â€” Upload tyre image to Cloudinary and return `{ imageUrl }`.
- **Consistent Error Shape:** Return consistent JSON errors (`{ error: string }`) with appropriate HTTP status codes (`400`, `401`, `404`, `413`, `415`, `500`).
- **Validation & Security:**
  - Validate every write request with **Zod**.
  - Protect all `/admin/*` pages and all `POST`/`PATCH`/`DELETE` API routes with server-side session verification. Admin login (`/login`) validates single-owner credentials from server-only `.env` variables (never `NEXT_PUBLIC_*`) and issues a signed `HttpOnly` (`SameSite=Lax`, `Secure` in production) session cookie. Unauthenticated `/admin/*` requests redirect to `/login`; unauthenticated write API requests return `401 Unauthorized`.
  - Never expose database credentials, storage service keys, or admin secrets in client components, `NEXT_PUBLIC_*` env vars, or public API payloads.

### 2.3 Visual & Design System Standards (`docs/DESIGN.md` v2.0)
- **Aesthetic:** Warm High-Contrast Utility ("Tactile Clarity") â€” designed for instant visual comprehension, bright sunlight/counter legibility, and zero visual clutter.
- **Semantic Tokens Only:** Mirror the exact Light and Dark mode tokens from `docs/DESIGN.md` Â§2 as CSS custom properties in `src/app/globals.css`. Never hardcode hex values inside components.
  - **Light Mode Key Tokens:** `background` (`#FAF7F2`), `backgroundSubtle` (`#F1EAE0`), `surface` (`#FFFDF9`), `border` (`rgba(42, 33, 27, 0.12)`), `text` (`#1C1714`), `textMuted` (`#5E534B`), `primary` (`#C86D3B`), `primaryPressed` (`#A95426`), `onPrimary` (`#FFFDF9`), `accentSoft` (`rgba(200, 109, 59, 0.14)`), `whatsapp` (`#1F8A4C`), `success` (`#227049`), `warning` (`#B8731E`), `danger` (`#B83B3B`), `outOfStock` (`#8C8279`).
  - **Dark Mode Key Tokens:** `background` (`#12100E`), `backgroundSubtle` (`#1A1714`), `surface` (`#211D19`), `border` (`rgba(255, 245, 235, 0.12)`), `text` (`#F5EFE8`), `textMuted` (`#B0A49A`), `primary` (`#E08652`), `primaryPressed` (`#CC7442`), `onPrimary` (`#1A1410`), `whatsapp` (`#25A35A`), `success` (`#4CA97A`), `warning` (`#E0A44B`), `danger` (`#E56B6B`), `outOfStock` (`#7A7068`).
- **Counter-Friendly Admin Dashboard Rules (`docs/DESIGN.md` Â§8):**
  - **High-density solid layout:** Never use glassmorphism on admin tables or dense lists; use solid `surface` rows with crisp `border` hairlines and clear keyboard focus rings (`primary`).
  - **Inline Stock Toggle:** Provide a prominent green (`success`) / gray (`outOfStock`) switch per row so sold-out tyres can be updated in one tap.
  - **Thumbnail Crop Preview:** Admin image uploader must preview the `1:1` / `4:3` (`object-cover`) crop before saving so photos render cleanly in the Expo app.
  - **Tabular Numerals:** Apply `tabular-nums` to all INR (`â‚¹`) price inputs, price columns, and tyre sizes (`175/65 R14`) for fast scanning.
  - **Touch & Responsive Ergonomics:** Maintain generous touch targets (`48Ã—48` for icon controls; `56px` height for primary CTAs where appropriate) so the shop owner can edit prices comfortably from a phone browser at the counter.
  - **Delete Safety:** Always require a confirmation modal before deleting a tyre record.
- **Accessibility:** Meet WCAG 2.2 AA+ contrast (`>= 4.5:1` for text, `>= 3:1` for icons/badges) in both Light and Dark modes, provide explicit `aria-label`s on icon-only controls, preserve visible focus rings, and respect `prefers-reduced-motion`.

### 2.4 Next.js 16 & React 19 Engineering Rules
- **Configured Next.js Flags (`next.config.mjs`):** `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true`, and Tailwind CSS v4 via `@tailwindcss/turbopack`.
- **Prerender Determinism:** With `cacheComponents: true`, never call `new Date()` or `Math.random()` during render of prerendered Server or Client Components; keep runtime timestamps in event handlers, Route Handlers, or server mutations.
- **Clean Module Structure:** Keep one primary component per file, zero duplicate or conflicting exports, and clean drop-in replacements when refactoring.

---

## 3. Tool & CLI Execution Guidelines

1. **Context & Skills First:** Read `docs/saharatyre_admin_dashboard_api_prd.md`, `docs/DESIGN.md`, and `AVOID.md` in full, then read applicable `.agents/skills/<skill-id>/SKILL.md` files before coding.
2. **Package Manager:** Always use **`npm`** (`npm run dev`, `npm run build`, `npm run lint`, `npm run format`). Never mix `pnpm` or `yarn`.
3. **Linting & Formatting:** Use Biome (`npm run lint` for `biome check`, `npm run format` for `biome format --write`) to keep code style and imports consistent.
4. **No Secret Exposure:** Never print, log, or commit `.env` values.
5. **No Destructive Commands:** Never run destructive operations (`rm -rf`, `git reset --hard`, destructive DB drops) without explicit user authorization.
6. **Production Build Validation:** Validate major changes with `npm run lint` and `npm run build`.
7. **Keep Documentation Synchronized:** Whenever routes, data models, or key modules are added, renamed, or removed, update the Repository Map (Â§4) in `AI_RULE.md` in the same task.

---

## 4. Repository Map

| Module / Path | Responsibility |
| :--- | :--- |
| `docs/saharatyre_admin_dashboard_api_prd.md` | Product Requirements Document (v1.0 MVP) for the Admin Dashboard & Backend API. |
| `docs/DESIGN.md` | Sahara Tyre Design System (v2.0) â€” shared semantic tokens, typography, spacing, and admin UI guidelines. |
| `AVOID.md` | UI/UX anti-patterns and AI slop prevention checklist. |
| `AGENTS.md`, `gemini.md`, `CLAUDE.md`, `AI_RULE.md` | AI engineering directives and operating rules for this repository. |
| `.agents/skills/` | Discipline skills read before implementation. |
| `.agents/agents/`, `.opencode/agents/`, `.github/agents/` | Synchronized role agent definitions. |
| `src/app/layout.js` | Root App Router layout with SaharaTyre Admin metadata and `noindex` robots directive. |
| `src/app/globals.css` | Tailwind CSS v4 entry point and mirrored `docs/DESIGN.md` v2.0 Light & Dark CSS custom properties. |
| `src/app/page.js` | Root entry route â€” redirects to `/admin`. |
| `src/app/login/page.jsx` | Admin sign-in route (env-based single-owner login). |
| `src/app/admin/layout.jsx` | Light-mode `/admin` dashboard shell with collapsible `AdminSidebar`. |
| `src/app/admin/page.jsx` | Redirects `/admin` to `/admin/tyres/bike`. |
| `src/app/admin/tyres/[category]/page.jsx` | Dedicated tyre category views (`bike`, `scooty`, `car`, `truck`, `commercial`). |
| `src/app/admin/hubs/page.jsx` | Shop Config editor (`GET`/`PATCH /api/shop/config`) & Vapi Hubs quick reference. |
| `src/app/admin/inquiries/page.jsx` | Bag Order Inquiries (`GET /api/inquiries`, `PATCH /api/inquiries/[id]`) & Quote/Size Help demand logs. |
| `src/app/admin/new/page.jsx` | Add new tyre listing route scaffold. |
| `src/app/admin/[id]/page.jsx` | Edit existing tyre listing route scaffold. |
| `src/app/api/admin/summary/route.js` | `GET /api/admin/summary` (admin) — live category tyre counts, unread inquiries badge, IST shop status, and admin identity. |
| `src/app/api/auth/login/route.js` | `POST /api/auth/login` â€” verifies env admin credentials and sets signed `HttpOnly` cookie. |
| `src/app/api/auth/logout/route.js` | `POST /api/auth/logout` â€” clears admin session cookie. |
| `src/app/api/tyres/route.js` | `GET /api/tyres` (public Expo catalog feed with filtering, pagination, ETag) & `POST /api/tyres` (admin create). |
| `src/app/api/tyres/[id]/route.js` | `GET /api/tyres/[id]` (public detail) & `PATCH`/`DELETE /api/tyres/[id]` (admin). |
| `src/app/api/tyres/validate/route.js` | `POST /api/tyres/validate` (public) â€” batch bag price/stock validation & authoritative totals. |
| `src/app/api/shop/config/route.js` | `GET /api/shop/config` (public, ETag) & `PATCH /api/shop/config` (admin singleton upsert). |
| `src/app/api/shop/status/route.js` | `GET /api/shop/status` (public) â€” server-computed IST Open/Closed status & holiday overrides. |
| `src/app/api/inquiries/route.js` | `POST /api/inquiries` (public bag order inquiry with `Idempotency-Key` & WhatsApp message) & `GET /api/inquiries` (admin). |
| `src/app/api/inquiries/[id]/route.js` | `PATCH /api/inquiries/[id]` (admin) â€” update inquiry status. |
| `src/app/api/inquiries/quote/route.js` | `POST /api/inquiries/quote` (public fire-and-forget demand log) & `GET /api/inquiries/quote` (admin). |
| `src/app/api/search/voice/route.js` | `POST /api/search/voice` (public) â€” multipart audio STT & Gujarati/Hindi/English tyre-size normalization. |
| `src/app/api/upload/route.js` | `POST /api/upload` (admin) â€” magic-byte & size validated upload to Cloudinary. |
| `src/components/auth/login-form.jsx` | Client sign-in form posting to `/api/auth/login`. |
| `src/components/inquiries/inquiries-view.jsx` | Admin table for WhatsApp bag inquiries and quote/size-help demand logs. |
| `src/components/shop/shop-config-editor.jsx` | Admin form for live `ShopConfig` updates. |
| `src/components/layout/admin-sidebar.jsx` | Collapsible light-mode left sidebar (`MENU`, `<<`, active pill underline, Sign Out, mobile drawer). |
| `src/components/tyres/tyre-category-view.jsx` | Live high-contrast tyre table wired to `/api/tyres` with search, inline stock toggle, and CRUD modals. |
| `src/components/tyres/tyre-form-modal.jsx` | Create/Edit tyre modal for the full `Tyre` + `TyreSpecs` model with live Cloudinary upload & `1:1` preview. |
| `src/components/tyres/delete-tyre-modal.jsx` | Accessible delete confirmation modal. |
| `src/components/tyres/tyre-status-badge.jsx` | Colored dot status pill (`In Stock`, `Ask Price`, `Out of Stock`). |
| `src/db/schema.js` | Drizzle ORM PostgreSQL schema for `tyres`, `shop_config`, `inquiries`, `inquiry_items`, and `price_quote_inquiries`. |
| `src/db/index.js` | Server-only Neon + Drizzle database client (`getDb()`). |
| `src/lib/auth/session.js` | Server-only env-credential verification (`timingSafeEqual`) and HMAC-signed `HttpOnly` cookie helpers. |
| `src/lib/cloudinary/client.js` | Server-only Cloudinary v2 SDK client configuration (`getCloudinary()`). |
| `src/lib/api/response.js` | Consistent JSON response envelopes (`jsonOk`, `jsonCreated`, `jsonError`, `zodErrorResponse`, `computeEtag`). |
| `src/lib/api/rate-limit.js` | Sliding-window IP rate limiter for public and auth endpoints. |
| `src/lib/api/cors.js` | Re-export barrel for `cors-config.js` (`withCors`, `handleCorsPreflight`) used by all public API routes. |
| `cors-config.js` | Public API CORS helpers (`getCorsHeaders`, `withCors`, `handleCorsPreflight`). Allows `*` for public non-credentialed routes by default, or restricts to an explicit allowlist when `CORS_ALLOWED_ORIGINS` is configured. |
| `src/lib/shop/config.js` | Default `ShopConfig`, DB loader, serializer, and IST `computeShopOpenStatus()`. |
| `src/lib/inquiries/totals.js` | Authoritative server-side bag total calculation, `inquiryCode` generator, and WhatsApp message formatter. |
| `src/lib/search/voice-normalize.js` | Gujarati/Hindi/English spoken tyre-size and vehicle-type query normalizer. |
| `src/lib/constants/tyres.js` | Shared tyre categories, positions, conditions, statuses, Vapi hubs, `generateTyreSlug()`, and upload limits. |
| `src/lib/utils/format.js` | INR currency formatting (`formatInr`) and class name helper (`cn`). |
| `src/validations/tyre.js` | Zod schemas for tyre create/update, `GET /api/tyres` query filters, and `POST /api/tyres/validate`. |
| `src/validations/inquiry.js` | Zod schemas for `POST /api/inquiries`, `PATCH /api/inquiries/[id]`, and `POST /api/inquiries/quote`. |
| `src/validations/shop.js` | Zod schema for `PATCH /api/shop/config`. |
| `drizzle.config.mjs` | Drizzle Kit configuration pointing to `src/db/schema.js` and Neon `DATABASE_URL`. |
| `next.config.mjs` | Next.js 16 configuration (`cacheComponents`, `partialPrefetching`, `reactCompiler`, Cloudinary remote image pattern). |
| `biome.json` | Biome linter and formatter configuration. |
| `.env.example` | Server-only environment variable template for admin login, Neon PostgreSQL, and Cloudinary. |

*(Update this table as `/login`, `/admin`, `/admin/new`, `/admin/[id]`, `/api/tyres`, `/api/tyres/[id]`, `/api/upload`, database schema, and storage modules are implemented.)*
