# Project UAES Compliance Record

**Application:** TeamPoints — the big-screen classroom scoreboard
**Repository:** https://github.com/rayjoshuaa/teampoints
**Owner:** Ray Joshua (Project Owner)
**UAES version adopted:** UAES-001 v1.0 (with UAES-UI-001 v1.0)
**Compliance level:** 1
**Status:** Approved — UAES adopted for all applications by the Project Owner, 2026-11-01

## Applicable standards

- [x] UAES-001
- [x] UAES-UI-001
- [x] UAES-DEP-001 — Cloudflare Pages Git integration: every push to `main` deploys automatically
- [x] UAES-SEC-001 — baseline: no accounts, no data collection, no secrets; team names are rendered as React text (never injected as HTML) and all storage reads are guarded
- [x] UAES-TST-001 — Level 1: type-check + production build verification plus manual testing of success, invalid-input, and failure flows
- [x] UAES-AI-001 — verification discipline: no change is claimed verified without a check
- [ ] UAES-DB-001 — not applicable: no database. The game (team names, scores and the winning target) lives in the teacher's own browser localStorage (key `teampoints_state`); the Sound switch is session-only and is never stored

## Project-specific stack

- Frontend: React 19 + Vite + TypeScript, Tailwind CSS v4, shadcn/ui (radix-nova, neutral) — the UAES-UI-001 recommended foundation, adopted for the whole Teacher Tools family. The project was copied from the CalmMeter shadcn project (the family's current one-screen template) at v1.0.0.
- Backend: None
- Database: None (browser localStorage only)
- Hosting/deployment: Cloudflare Pages, Git-connected to this repository (production branch `main`), build command `npm run build`, output `dist`, `NODE_VERSION=22`. The live URL is recorded here once the Pages project is connected.
- Testing: `npm run build` (tsc type-check + Vite production build); manual flow tests (score up and down incl. the floor at zero, crown on sole and tied leaders, rename save/cancel/empty, add team to six and remove down to two, winning target banner and fanfare, Play again, two-step reset, scores and target surviving a reload, fullscreen, keyboard F); accessibility review against WCAG 2.2 AA (contrast, focus visibility, touch targets, screen-reader announcements on state changes only)

## Exceptions

| Standard/rule | Reason | Impact | Alternative/control | Approval |
|---|---|---|---|---|
| UAES-001 §5, §20 — project guidance file location | Project guidance is kept with the project documentation in `docs/` rather than at the repository root | Keeps the repository root focused on the app itself | The same guidance content is maintained in the project documentation; the standards repository itself is never modified | Project Owner, 2026-11-01 |

## Authoritative project documents

- Requirements: `README.md` (this repository)
- Architecture: This record — static React application, no backend
- Decisions: The Exceptions table above
- Security: This record — no personal data is collected, stored, or transmitted; the build makes no network requests at runtime (the Geist font is self-hosted by the build)
- Deployment: Cloudflare Pages, Git-connected — pushes to `main` deploy automatically once the Pages project is connected with the build settings above; the Deployments tab in Cloudflare is the release record, and rollback is available there per deployment
