# Free Render deployment

`render.yaml` defines a separate CityMind project in Frankfurt with two **Free**
web services: Next.js and the existing API Docker image. The user requires free
hosting. No paid resources, upgrades, add-ons or payment method are authorized.

Use a separate **Neon Free PostgreSQL/PostGIS** project through `DATABASE_URL`.
The Render workspace already has its only free Postgres slot in use by another
project; leave it intact. Render Free Postgres also expires after 30 days.
Neon Free supports PostGIS and has no trial expiry or credit-card requirement,
within its resource quotas.

References: [Render free limits](https://render.com/docs/free),
[Neon Free](https://neon.com/pricing),
[Neon PostGIS](https://neon.com/docs/extensions/postgis), and
[SMTP port 2525](https://help.brevo.com/hc/en-us/articles/10905415650322-Which-SMTP-port-should-I-use-Port-587-465-or-2525).

## Free plan constraints

- Both Render services sleep after 15 minutes without traffic and share the
  workspace's 750 free hours each month with other free apps. Initial requests
  can take longer. Do not add keep-alive requests.
- Free Render services cannot receive private-network traffic. The frontend
  proxies to the API's public HTTPS URL so browser session cookies remain
  first-party without relying on private-network ingress.
- Free services have no pre-deploy command. The API startup command migrates and
  runs the guarded `--if-empty` baseline seed before starting Uvicorn, including
  when waking from sleep. It does not overwrite a populated database.
- Free compute blocks SMTP ports 25, 465 and 587. Use a free mail relay supporting
  STARTTLS on **2525**, such as Brevo. Email verification and production safety
  validation remain enabled.
- Keep Neon and the mail provider on Free plans within their quotas. Exhausting
  free quotas may interrupt service; no paid fallback is authorized.

## Configuration

Supply credentials through Render Environment settings, never Git or logs.

| Service | Variable | Value |
| --- | --- | --- |
| Web | `NEXT_PUBLIC_DATA_CONTROLLER_NAME` | Actual person or organisation responsible for resident data |
| Web | `NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL` | Public privacy contact |
| API | `DATABASE_URL` | Isolated Neon Free database connection URL with TLS enabled |
| API | `BOOTSTRAP_OWNER_EMAIL` | First owner's email |
| API | `PUBLIC_WEB_URL` | Actual assigned HTTPS frontend address |
| API | `CORS_ORIGINS` | JSON list containing the exact frontend origin |
| API | `TRUSTED_HOSTS` | JSON list containing the API's actual external hostname |
| API | `EMAIL_FROM` | Verified sender address |
| API | `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD` | Mail relay credentials supporting port 2525 |

Render generates the session secret and first owner's password. Retrieve the
password securely in Render, sign in and rotate it. This value does not reset
existing accounts on later starts.

The browser uses `/api-proxy`; `API_PROXY_URL` references the API's actual
`RENDER_EXTERNAL_URL`. Next.js forwards requests, cookies and CSRF headers there.
Local development keeps its direct API URL when the proxy is not configured.
Managed PostgreSQL URLs are normalized to the installed psycopg 3 driver.

## Release

1. Connect Neon and create an isolated **Free** Postgres 16 project near Frankfurt.
2. Run `render blueprints validate render.yaml --output json` and the affected
   web and API checks. Commit and push the deployment branch.
3. Create the Blueprint from that branch with automatic sync disabled. Confirm
   both plans are Free and no paid resources are included. Supply the actual
   assigned hostnames, database URL, owner/privacy identity and mail settings.
4. Verify both deploys reach `live`, then check login, privacy, health, database
   readiness, owner access, session continuity, CSRF, logout, map assets and
   account verification/password-reset emails.

Deployment is incomplete until the live PostGIS and email journeys pass.
Official-data, image-storage, routing and dispatch limitations documented in
`PRODUCTION_READINESS.md` remain separate integrations.

## Verification record

Initial preparation passed 196 API tests (6 dedicated database tests skipped),
web lint/typecheck/build, frontend smoke, and a real Chrome login/cookie/CSRF/
logout check using an isolated local API. Repeat affected checks for the public
API proxy configuration: Render platform validation, lint, production build,
HTTPS rewrite/local-fallback assertions, and the Chrome login/cookie/CSRF/logout
check all passed after the free-plan change. Test helpers were closed and their
processes stopped. Live database and email checks need connected Free services;
local test success does not establish their live availability.
