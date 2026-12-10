# CityMind Tripoli architecture

## Current system

CityMind is a modular monolith with a Next.js frontend, a synchronous FastAPI
backend and PostgreSQL/PostGIS. The modules share a request-scoped SQLAlchemy
session and explicit service functions. Future service contracts describe
possible extraction boundaries; they do not deploy separate services.

```mermaid
flowchart LR
    Browser[Arabic resident and staff UI] --> Web[Next.js]
    Web -->|same-origin API proxy in Render| API[FastAPI modules]
    API --> DB[(PostgreSQL and PostGIS)]
    API --> Seed[Labeled Tripoli baseline]
    API -->|account messages when configured| SMTP[SMTP relay]
    API -->|optional evidence rephrasing| Model[Hosted language model]
```

Local development can address the API directly. The Render preview uses
`/api-proxy` so the browser's session cookie stays on the frontend origin.
Redis and MinIO appear in the local infrastructure profile but are not required
by the current request workflows. There is no background task queue or event bus.

## Code ownership

| Location | Responsibility |
| --- | --- |
| `apps/web/app` | Route entry points, layouts and error boundaries |
| `apps/web/components` | Shared UI, shell, reporting and map workspaces |
| `apps/web/features` | Account, administration, planning and assistant screens |
| `apps/web/lib/api-client.ts` | Browser API contracts, cookie/CSRF requests and bounded response handling |
| `apps/api/app/core` | Settings, passwords, tokens, rate limits, audit, email and request middleware |
| `apps/api/app/modules` | Feature routes and their domain operations |
| `apps/api/app/services/city_data.py` | Shared current-city snapshot for analytical consumers |
| `apps/api/app/models` | SQLAlchemy models, relationships and PostGIS geometry |
| `apps/api/alembic` | Ordered migrations |
| `packages/shared` | Frontend data contracts, route labels and constants |

Account and report routers still contain their local storage adapters alongside
routes. They are cohesive but substantial modules. Extract them only when a
specific change requires that boundary; line count alone does not justify a
parallel service hierarchy.

## Request and account boundaries

The API validates settings at startup. Production rejects local secrets,
publicly documented demo users, memory persistence, missing database readiness,
console email and disabled email verification. Bootstrap credentials create the
initial owner during guarded seed loading; they do not reset existing accounts.

Passwords use PBKDF2-SHA256 with normalized Unicode input. Sessions are signed,
expiring and revocable through a stored token version. The browser receives an
HttpOnly cookie and submits a CSRF token on writes. Its local session record is
UI state, not the session credential. Role checks are enforced by API routes;
hiding a frontend navigation item does not grant or enforce server permissions.

Citizen views, agency queues and municipal planning views have different access
rules. Sensitive categories are excluded from the public report feed. This is a
single-city prototype; full organizational tenancy is not implemented.

Request middleware bounds declared body sizes, assigns request IDs and applies
security headers. The frontend uses a fresh CSP nonce. Its API deadline includes
reading the response body, not only receiving headers. Network failures remain
visible errors rather than invented success data.

## Persistence

Deployed operation requires PostgreSQL/PostGIS for reports, users, city assets,
audit events, assistant history, rate-limit buckets and scenario results. Local
and most unit tests explicitly opt into bounded memory adapters. Restarting a
memory demo discards its changes; it is not a production storage option.

Models currently cover `users`, `neighborhoods`, `city_assets`, `issue_reports`,
`green_metrics`, `walkability_metrics`, `mobility_edges`, `scenarios`,
`scenario_actions`, `scenario_results`, `predictions`, `ai_queries`,
`audit_events` and `rate_limit_buckets`. Spatial columns use SRID 4326.
The migration files and models are authoritative for fields and constraints.

A request-scoped database session rolls back uncommitted work on failure.
Rate-limit bookkeeping uses a separate small connection pool so a request does
not wait for a second connection from its own saturated pool. Database settings
bound connection, statement and pool waits. The free preview uses one API worker;
these bounds are not evidence of city-scale capacity.

## Implemented flows

### Resident report

1. The resident supplies a category, description and Tripoli location. GPS is
   requested only after an explicit user action; manual location is available.
2. The API authenticates the user, checks CSRF/rate limits and validates fields.
3. Keyword suggestions and nearby open-report comparisons provide limited hints.
4. The report and audit event are saved. Role-filtered staff views can update its
   status. Analytical consumers read current open reports.

Photos have browser-local previews and validated metadata only. No image is
stored remotely, classified by a vision model or dispatched to an agency.

### Scenario comparison

`POST /scenarios/simulate` validates the chosen neighborhood and actions, loads
its current baseline, and runs the deterministic scenario engine. The response
includes projected scores, explicit action interactions, budget/delivery
assumptions and uncertainty. The repository persists the result in database mode.
SUMO and MATSim adapters report `not_configured`; no external simulation runs.

### Ask Your City

`POST /assistant/query` retrieves evidence from the city snapshot and refuses
unsupported questions. Local lexical retrieval works without an API key.
Optional Gemini/OpenAI providers rephrase bounded evidence; they cannot create a
new source of city facts. Contact details are redacted before hosted requests and
stored history. A provider failure falls back locally when allowed. Staff access
to saved history is role restricted.

### Account email

Registration verification and password recovery use signed, expiring action
links and a configured SMTP relay. They are separate from municipal notifications
or emergency dispatch, neither of which is configured.

## Verification and release boundaries

API tests cover validation, roles, persistence adapters and calculations.
Dedicated CI integration tests apply migrations and exercise real PostGIS.
Playwright tests run the production web build with mocked APIs, so they verify
UI contracts and navigation rather than live database or mail delivery.

`/health` is liveness. `/ready` checks configured storage, PostGIS, migration
revision and baseline availability. `/ready/details` exposes additional runtime
configuration to authorized staff. A green build is not proof of a functioning
public deployment.

See [known limitations](docs/KNOWN_LIMITATIONS.md) and the
[free Render release checklist](docs/RENDER_DEPLOYMENT.md). Future extraction and
external engines are described in [microservices](docs/MICROSERVICES_EXTRACTION.md)
and [simulation readiness](docs/SIMULATION_READINESS.md).
