# Render deployment

`render.yaml` defines a separate CityMind project in Frankfurt: Next.js on a free
web service, the existing API Docker image on Starter, and managed Postgres 16
with PostGIS on Basic 256 MB and 1 GB storage. No existing Render services are
adopted. Automatic deploys are off until the first deployment has been verified.

At the prices checked on 2026-11-27, this costs approximately **$13.30/month**
($7 API + $6 database compute + $0.30 storage), before taxes, usage overages or an
email provider. The free frontend sleeps after 15 minutes without traffic and
uses the workspace's shared free hours. Changing it to Starter adds $7/month.
These are small initial compute plans, not a capacity guarantee.

References: [pricing](https://render.com/pricing),
[free service limits](https://render.com/docs/free), and
[PostGIS support](https://render.com/docs/postgresql-extensions).

## Configuration before the first deploy

The operator can supply these values through the Render Environment settings;
never put credentials in Git, an issue, or this document.

| Service | Variable | Required value |
| --- | --- | --- |
| Web | `NEXT_PUBLIC_DATA_CONTROLLER_NAME` | Actual person or organisation responsible for resident data |
| Web | `NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL` | Contact shown on the public privacy notice |
| API | `BOOTSTRAP_OWNER_EMAIL` | Email of the first real owner |
| API | `PUBLIC_WEB_URL` | Actual HTTPS URL assigned to the web service |
| API | `CORS_ORIGINS` | JSON list containing that exact web origin |
| API | `TRUSTED_HOSTS` | JSON list containing the API's actual external hostname and internal hostname (without port) |
| API | `EMAIL_FROM` | Verified sender address for the mail provider |
| API | `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD` | Credentials for the account-email relay |

The default SMTP connection uses STARTTLS on port 587. Adjust `SMTP_PORT` and
`SMTP_SECURITY` if the selected provider requires another supported connection.
The API must use paid compute for outbound SMTP on 587 or 465; Render blocks
these ports on free web services. Do not disable email verification or production
validation to bypass missing credentials.

Render generates the authentication secret and bootstrap owner password. Store
the password securely through Render's Environment page, sign in with the owner
account, then rotate it. Do not display these secrets in deployment logs. The
bootstrap password does not reset an existing account on later deploys.

`API_INTERNAL_HOSTPORT` is supplied from the API service. The browser uses
`/api-proxy`, and Next.js rewrites requests over Render's private network. Login,
CSRF and logout therefore use first-party HttpOnly cookies on the web origin.
Local development keeps the existing direct API URL when the proxy is not set.
The API normalizes managed PostgreSQL URLs to the installed psycopg 3 driver.

## Release and verification

1. Run `render blueprints validate render.yaml --output json`.
2. Run API tests, web lint, types, build and the login/cookie proxy check.
3. Commit and push only deployment changes to the chosen deployment branch.
4. Create a Blueprint from that branch with automatic sync disabled; review its
   resource and cost plan before applying it.
5. Supply configuration using the actual assigned hostnames and selected email
   provider. Rebuild the frontend if a build-time value changes.
6. The API pre-deploy command runs migrations, enables PostGIS through the
   existing migration, and loads the baseline with `--if-empty`. It does not
   overwrite an existing populated database or create published demo accounts.
7. Verify the specific deploys reach `live`, then check `/login`, `/privacy`,
   `/api-proxy/health`, `/api-proxy/ready`, owner login, session refresh, logout,
   map assets, and the verified registration/password-reset journey.

The deployment is not complete until these live checks pass. Official datasets,
image storage, routing, dispatch, and other limitations listed in
`PRODUCTION_READINESS.md` remain separate integrations.

## Preparation verification (2026-11-27)

- API suite: 196 passed, 6 database-integration tests skipped because the dedicated
  PostGIS test environment was not running. The affected configuration tests were
  rerun after the final validator adjustment: 29 passed.
- Web lint, TypeScript checks, production build and frontend smoke check passed.
- A local Chrome check against the production web build and isolated test API
  passed proxy health, anonymous rejection, login, first-party HttpOnly cookies,
  session continuity after reload, CSRF rejection, logout, privacy page and logo.
  This used disposable in-memory test accounts; it is not a live Postgres check.
- The Blueprint passed Render's official draft-2020-12 JSON Schema. Platform
  validation returned `need_payment_info` for the paid API and database; full
  validation must be repeated after a payment method is configured.
- No Render resources have been created and no deployment has started. SMTP
  credentials and the owner/privacy identity must be configured before release.
