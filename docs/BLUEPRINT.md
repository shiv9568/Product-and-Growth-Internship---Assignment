# HireFlow | Phase 0
Deadline 23 Dec 2026, 22:18 IST

## Product and journey
Small staffing teams lose deadlines and handoffs when a JD becomes a chat answer and a separate spreadsheet. Success means a recruiter can reopen the same editable plan after closing Claude and share only what they approved.

1. In Claude, request a Frontend Engineer plan for Noida, React, JavaScript, REST APIs, 0–1 year, 3–4 LPA, closing in two weeks. Request posting, review, scheduling and offer coordination tasks.
2. Claude resolves dates and supplies structured fields including INR 300000–400000 annually. Ask for missing required facts. Leave unknown experience, salary and work mode null.
3. create_hiring_plan commits a private draft and ordered tasks together and returns its UUID, saved summary and private dashboard URL.
4. Log in, find the plan, edit role and checklist, save, check progress and activity. Close Claude and reload the same URL.
5. Review public fields, explicitly approve and publish. Show the read-only link in a logged-out browser.

MVP includes Overview, Hiring Plans, Activity, Connect Claude, filters, real counts, accessible responsive detail and publication. Defer invitations, integrations, analytics and billing. Fictional records only. Exclude scoring, decisions, outreach, embedded chat and model calls.

## Architecture
```mermaid
flowchart LR
  C[Customer Claude] -->|HTTPS bearer| M[Streamable HTTP /mcp]
  B[Recruiter] --> V[React SPA]
  V -->|Session cookie| R[REST /api]
  M --> S[Zod and shared services]
  R --> S
  R -->|Human approval only| P[Publish]
  P --> D[(PostgreSQL)]
  S --> D
  G[Guest] --> A[Public GET]
  A -->|Approved fields only| D
  subgraph Express
    V
    R
    M
    S
    P
    A
  end
```

Use [Node 24 LTS](https://nodejs.org/en/about/previous-releases), [Express 5](https://expressjs.com/en/starter/installing.html), [React 19](https://react.dev/versions), [Vite react-ts](https://vite.dev/guide/), plain CSS and strict TypeScript. One origin simplifies session cookies. Share [Zod 4](https://zod.dev/) schemas between REST and tools. Use [pg](https://node-postgres.com/) with numbered SQL migrations and a separate local PostgreSQL test database. Pin compatible stable releases via npm lockfile after registry access.

Use the requested [@modelcontextprotocol/sdk 1.x](https://github.com/modelcontextprotocol/typescript-sdk/tree/v1.x) with stateless Streamable HTTP. [Upstream](https://github.com/modelcontextprotocol/typescript-sdk) lists v2 as stable under separate packages and v1 under maintenance. Verify supported patch at install. Tools are create_hiring_plan, list_hiring_plans, get_hiring_plan, update_hiring_plan and update_hiring_task. Reject unknown fields and disallowed origins. Validate a revocable workspace bearer on every MCP request. No publish tool or publication fields. Browser writes require same-origin checks and a signed expiring HttpOnly SameSite cookie, Secure in production. Derive workspace from credentials.

[Claude setup](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) uses Customize → Connectors → Add custom connector, public HTTPS /mcp, No sign in and Request headers with Authorization Bearer selected. Enter raw token privately. Check organization permissions and avoid sharing a workspace credential outside the demo group.

Prefer an existing approved host. Proposed fallback is one [Render web service](https://render.com/docs/web-services) binding 0.0.0.0 on PORT, serving Vite output, API and MCP, plus same-region [Render Postgres](https://render.com/docs/postgresql-creating-connecting) via internal URL. Require a persistent plan with verified retention. Confirm pricing and get approval before login or spend. Build with npm ci and npm run build, migrate before serving, configure secrets in host settings, probe /health and verify the same UUID after redeploy. Commands are planned.

## Relational contract
CamelCase API names below map to snake_case SQL. Required unless marked ?. IDs are server-generated UUID primary keys. Dates are ISO calendar dates, timestamps UTC timestamptz. Trim text and reject blank required strings.

- plans — id, workspaceId uuid, title varchar(160), department varchar(100)?, location varchar(160), workMode text? in onsite/hybrid/remote, experienceRange varchar(80)?, salaryMin and salaryMax numeric(14,2)?, currency char(3)? uppercase ISO code, description varchar(5000), requiredSkills text[] (1–40 distinct strings up to 80 chars), deadline date, status text draft/active/closed default draft, createdAt and updatedAt timestamps default now, publishedSlug varchar(64)? unique. Annual amounts nonnegative, min ≤ max when both known. Require currency with any amount.
- tasks — id, planId uuid FK plans, title varchar(200), description varchar(2000) default empty, dueDate date?, status text todo/in_progress/done default todo, position integer ≥0 unique per plan. Create with 1–50 checklist items.
- activity — id, planId uuid FK plans, action varchar(200), source text Claude MCP/user, timestamp default now. Store event labels only.

Scope child reads through plans. Each mutation updates parent timestamp and appends activity in one transaction. Proposed safeguard clears publication on any edit. Only human approval activates a draft and assigns a random 256-bit slug. Public GET requires matching slug and active status, otherwise 404. Return only title, department, location, work mode, experience, salary and currency, skills, description and deadline shown in preview. Keep tasks, IDs and activity private.

## Acceptance gates
- [ ] 0 Review blueprint, environment, account capability and deployment path.
- [ ] 1 Authenticated API create with tasks, read, edit title/status and restart persistence. Test invalid input, 404, unauthorized access and publish.
- [ ] 2 Browser search, edit, save, reload, activity, progress, mobile, keyboard, draft privacy and logged-out approved link.
- [ ] 3 SDK initialize, discover five tools, create fresh UUID, list/get/update, verify UI edit persists, reject malformed and unauthorized calls, check no inference.
- [ ] 4 Record lint, types, unit/API/MCP/browser counts and production build. Audit scope, cookies, XSS, limits, logs, secrets and public data.
- [ ] 5 Verify external HTTPS, redeploy persistence, real Claude prompt, matching UUID, edit, reload and anonymous share.
- [ ] 6 Verify links incognito, prepare README and timed pitch with evidence and labeled estimates. Founder records ≤5 minutes, reviews and submits personally.
