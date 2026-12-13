# CityMind Tripoli

CityMind Tripoli is a civic reporting and municipal planning prototype for
Tripoli, Lebanon. Residents can report local problems; staff can review the
reports on a map, manage their status, and compare planning scenarios.

The resident interface is Arabic and right-to-left. Source code, API contracts
and developer documentation are in English.

## Demo status

[Open CityMind Tripoli](https://citymind-tripoli.onrender.com/). The Arabic
welcome page opens immediately while the app starts. After an idle period,
sign-in can take over a minute to appear. Register with an email you can
verify. Use fictional reports only.

The demo uses approximate, labeled Tripoli data and has no connection to
official agencies. The current free database expires on 9 January 2027.

For a local walkthrough, use the demo accounts below. For the free hosting plan
and its expiry limits, see [Render deployment](docs/RENDER_DEPLOYMENT.md).

## What works

| Area | Implemented behavior | Boundary |
| --- | --- | --- |
| Citizen reports | Validated category, location, description, duplicate hints and status tracking | Photo preview and metadata only; no durable photo storage or image AI |
| Operations | Role-specific queues, report details, filters, summaries and audit events | Demo workflows; no emergency dispatch or external notifications |
| Map | MapLibre layers for reports, assets and neighborhoods | Approximate seed coordinates and OpenStreetMap tiles |
| Planning | Explainable Green Score, walkability and scenario comparisons | Deterministic, uncalibrated estimates; not engineering forecasts |
| Ask Your City | Answers from retrieved platform evidence, with sources and refusal when evidence is missing | Lexical retrieval; optional hosted models rephrase evidence |
| Accounts | Cookie sessions, CSRF, role checks, revocation, verification and password reset | Production email flows require a working SMTP relay |

The scenario engine adjusts action effects to a neighborhood baseline, models
explicit interactions, and reports cost, delivery time, uncertainty and budget
checks. Every result identifies its assumptions and sets
`official_decision_ready=false`.

## Architecture

This is a modular monolith: one Next.js application, one FastAPI application,
and PostgreSQL/PostGIS for deployed data. Development and most unit tests use
bounded in-memory stores. No Redis worker, message broker, routing engine or
simulation binary is required by the implemented application.

```text
apps/web/             Next.js pages, feature workspaces, API client and browser tests
apps/api/app/core/    Configuration, security, rate limits, email and middleware
apps/api/app/modules/ Reporting, accounts, administration, planning and assistant
apps/api/app/models/  SQLAlchemy/PostGIS models
apps/api/alembic/     Database migrations
packages/shared/     TypeScript contracts, labels and route definitions
data/                Labeled Tripoli seed data
infra/               Local and production Docker Compose profiles
```

See [Architecture](ARCHITECTURE.md) for the request and persistence flows.
Future service extraction is documented separately; it is not a claim that the
project currently runs as microservices.

## Local setup

Requires Node.js 24, Corepack/pnpm 9.15.0, and Python 3.12. PostgreSQL with
PostGIS and Docker are needed for the database profile, not the memory demo.
Do not use real resident information in the demo.

From the repository root:

```powershell
corepack pnpm install --frozen-lockfile
python -m venv apps/api/.venv
apps/api/.venv/Scripts/python.exe -m pip install -r apps/api/requirements-dev.txt
```

Start the API in one terminal:

```powershell
cd apps/api
$env:ALLOW_DEMO_USERS="true"
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8100
```

Start the web application in a second terminal:

```powershell
$env:NEXT_PUBLIC_API_URL="http://127.0.0.1:8100"
corepack pnpm --filter @citymind/web dev --hostname 127.0.0.1 --port 3100
```

Open [the local app](http://127.0.0.1:3100). Stop both terminal processes when
finished. `.env.example` documents optional configuration; the production
requirements are stricter and listed in `.env.production.example`.

The Windows convenience command `corepack pnpm dev:local` starts background
processes and prints their log locations. It refuses occupied ports instead of
terminating their owners. Prefer the two foreground terminals above when you
need direct control over process shutdown.

### Local demo accounts

These accounts require `ALLOW_DEMO_USERS=true`. That setting is rejected in
production; the published passwords must never protect deployed accounts.

| Role | Email | Password |
| --- | --- | --- |
| Owner | `owner.demo@citymind.local` | `owner-demo` |
| Municipality admin | `admin.demo@citymind.local` | `admin-demo` |
| Citizen | `citizen.demo@citymind.local` | `citizen-demo` |
| Police | `police.demo@citymind.local` | `agency-demo` |
| Lebanese Red Cross | `redcross.demo@citymind.local` | `agency-demo` |
| Civil Defense | `civildefense.demo@citymind.local` | `agency-demo` |

### Database profile

Use only an isolated development database. From the root, start the local
PostGIS container, then migrate and seed from the API directory:

```powershell
docker compose -f infra/docker-compose.yml up -d db
cd apps/api
.venv/Scripts/python.exe -m alembic upgrade head
.venv/Scripts/python.exe -m app.seed.load_seed --if-empty
```

Set `OPERATIONAL_PERSISTENCE_BACKEND=database`,
`SCENARIO_PERSISTENCE_BACKEND=database`, `RATE_LIMIT_BACKEND=database` and
`DATABASE_READINESS_REQUIRED=true` for the API process to use that database.
Check `DATABASE_URL` first. An unguarded seed load replaces CityMind tables;
`--if-empty` preserves an existing baseline. Stop only your own local containers
when finished.

## Verification

```powershell
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm --filter @citymind/web test
corepack pnpm build
corepack pnpm audit:prod
cd apps/api
.venv/Scripts/python.exe -m pytest -q
```

The existing browser suite exercises account recovery, roles, resident reports,
planning, maps and responsive layouts. Install its browser once and run it from
the root:

```powershell
corepack pnpm --filter @citymind/web exec playwright install chromium
corepack pnpm test:e2e
```

Browser tests mock API responses; they prove UI behavior, not database durability.
CI separately runs migrations, seed loading and database integration tests
against a disposable PostGIS service. The six database tests skip locally unless
`CITYMIND_DATABASE_INTEGRATION=1` and the isolated database is configured.

`/health` checks process liveness. `/ready` checks required dependencies and the
database revision. Authorized staff can inspect `/ready/details`. A successful
build or liveness response alone does not establish deployment readiness.

## Limits and supporting documents

The application is a portfolio prototype, not an official municipal or emergency
system. Official GIS, navigation, notifications, image storage, computer vision,
3D tiles and external simulation engines are not configured. Production use also
requires organizational tenancy, data governance and operational validation.

- [Known limitations](docs/KNOWN_LIMITATIONS.md)
- [Deployment requirements](docs/PRODUCTION_READINESS.md)
- [Render free preview](docs/RENDER_DEPLOYMENT.md)
- [Walkthrough](docs/DEMO_SCRIPT.md)
- [Roadmap](docs/ROADMAP.md)
- [Simulation boundaries](docs/SIMULATION_READINESS.md)
- [3D readiness](docs/3D_DIGITAL_TWIN_READINESS.md)
