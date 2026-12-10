# Render free preview

The current hosting decision is Render only, free plans, and no Neon. There is
no verified public CityMind deployment yet. Do not treat this blueprint or a
successful validation as evidence that the application is live.

## Provisioning status — 10 December 2026

Verified the dedicated, owner-controlled CityMind workspace, separate from
the HR Recruiter Assistant workspace. Created only the following resource:

| Resource | Verified state |
| --- | --- |
| `citymind-tripoli-db` | Free PostgreSQL 16 in Frankfurt; `available` |
| Expiry | 9 January 2027 at 15:13 UTC; not automatically renewed |
| External access | Restricted to loopback CIDR `127.0.0.1/32`; application connections will use Render's internal network |

The CLI creation path uses the restrictive loopback allow-list in place of the
blueprint's empty external allow-list. No external database access is needed by
the planned API. No credentials are stored in this document.

The API and web services have not been created. PostGIS extension activation,
migrations, seed loading and all live application checks remain pending. A
working SMTP relay and verified sender must be configured before production
account flows can be tested. The database being available does not prove that
the application schema or public demo is ready.

## Resources and limits

`render.yaml` defines one project in Frankfurt with two Free web services
(Next.js and FastAPI) and one Free PostgreSQL 16 database. PostGIS is enabled by
the existing migration. No paid service, add-on or upgrade is authorized.

Use a verified owner-controlled workspace with an unused Free Postgres slot.
The original HR Recruiter Assistant workspace's slot belongs to that project.
Do not replace, reset or share its database to deploy CityMind.

- Free web services sleep after 15 minutes idle and can take about a minute to
  wake. Both services share the workspace's 750 monthly instance hours.
- Free PostgreSQL expires 30 days after creation and does not renew. A Render-only
  free preview therefore needs an explicitly managed replacement/reset or data
  transfer before expiry. No permanent availability guarantee is possible.
- Local files disappear on restart or sleep. Keep PostgreSQL persistence enabled;
  do not substitute a local SQLite file or in-memory mode for deployed data.
- The frontend proxies to the API's public HTTPS URL. Free services can send
  private-network requests to their database but cannot receive them.
- SMTP ports 25, 465 and 587 are blocked. A working free SMTP relay on port 2525
  is required for verification and password-reset emails.
- Do not add scheduled keep-alive traffic. The health workflow is manual.

Sources: [Render free services](https://render.com/docs/free),
[PostgreSQL extensions](https://render.com/docs/postgresql-extensions),
[Blueprint reference](https://render.com/docs/blueprint-spec).

## Configuration

The blueprint wires the database connection to the API and uses the installed
psycopg 3 driver. Its startup command runs migrations and the guarded
`--if-empty` seed before accepting traffic. Automatic service deployment is off.
The browser uses `/api-proxy`, keeping HttpOnly session cookies first-party.

Supply these values in Render, never in Git or chat:

| Service | Variable | Purpose |
| --- | --- | --- |
| Web | `NEXT_PUBLIC_DATA_CONTROLLER_NAME` | Actual operator identity |
| Web | `NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL` | Public privacy contact |
| API | `BOOTSTRAP_OWNER_EMAIL` | Owner address |
| API | `PUBLIC_WEB_URL` | Assigned HTTPS frontend URL |
| API | `CORS_ORIGINS` | JSON list containing that exact frontend origin |
| API | `TRUSTED_HOSTS` | JSON list of the assigned API hostname |
| API | `EMAIL_FROM` | Verified sender address |
| API | `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD` | Working SMTP relay credentials |

Render generates the session secret and bootstrap password. Retrieve the latter
securely, sign in, then rotate it. Later starts do not reset existing passwords.
Production rejects public demo accounts, memory persistence, missing verification
and console-only email. Preserve those safeguards when configuring a preview.

## Release checks

1. Verify the target account and workspace, free plans and unused database slot.
2. Run `render blueprints validate render.yaml --output json` and the application
   checks. Review the exact candidate before merging or creating live resources.
3. Create the approved blueprint with automatic sync disabled. Record the actual
   resource URLs and database expiry; configure the values above.
4. Verify migrations and PostGIS readiness, owner login, CSRF, session continuity,
   logout, role isolation, map assets and a synthetic report that survives restart.
5. Verify actual verification/password-reset emails with an authorized test
   recipient. Mocked tests do not prove provider delivery.

This release is incomplete until the required database and mail configuration
exist and the live checks pass. Keep official-data and integration limitations
visible in the demo.
