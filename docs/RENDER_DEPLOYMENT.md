# Render free preview

Share the [CityMind Tripoli demo](https://citymind-tripoli.onrender.com/).
The welcome page is a Render Static Site. Next.js and FastAPI run as separate
Free web services in Frankfurt and use the existing Render Postgres database.

## Provisioning status — 10 December 2026

Verified the dedicated, owner-controlled CityMind workspace, separate from
the HR Recruiter Assistant workspace. Created only the following resource:

| Resource | Verified state |
| --- | --- |
| `citymind-tripoli-db` | Free PostgreSQL 16 in Frankfurt; `available` |
| Expiry | 9 January 2027 at 15:13 UTC; not automatically renewed |
| External access | Restricted to loopback CIDR `127.0.0.1/32`; application connections will use Render's internal network |

The CLI creation path uses the restrictive loopback allow-list in place of the
blueprint's empty external allow-list. The API uses the internal network.

## Email setup — 13 December 2026

Brevo authenticated `jadakeel.dev` after the verification TXT, two DKIM CNAMEs
and DMARC TXT were published at Name.com and checked against its authoritative
DNS. The existing website records were preserved. Brevo lists
`CityMind Tripoli <no-reply@jadakeel.dev>` as a verified sender.

Use `smtp-relay.brevo.com` on port `2525` with STARTTLS. SMTP credentials are
configured privately in Render. On 13 December, live registration verification
and password reset messages arrived from the verified sender and both token
flows succeeded. See [Brevo SMTP setup](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP).

## Deployment verification — 13 December 2026

Both services use the Free plan in Frankfurt with auto-deploy off. The API
uses the existing database's internal URL. The database expires on
9 January 2027 at 15:13 UTC.

- The web page, CSS, JavaScript, MapLibre worker and proxied readiness endpoint
  returned HTTP 200. The Arabic RTL privacy page displayed the configured
  contact and emergency disclaimer.
- Direct and proxied `/ready` checks confirmed configuration, seed data,
  database, PostGIS, migrations and operational data on API revision `59df337`.
- A synthetic citizen account completed verification, login and password reset.
  Reset invalidated the prior session and password. Admin access and logout
  without a CSRF token were denied. Authenticated logout ended the session.
- Synthetic report `TRP-1001` remained in the citizen's report list after
  restarting the API.

## Demo entry point

The static site publishes only `apps/demo`. It serves local CSS, JavaScript
and SVG assets without waiting for either web service. A visit sends one
anonymous request to wake the API and asks Next.js for `/demo-ready`.
The wake request alone can never trigger navigation.

Next.js checks the configured API's public `/ready` endpoint with a 12-second
timeout. The browser requires a fresh HTTP 200 JSON response identifying
`citymind-tripoli-api` as ready. The only navigation target is the web
service's fixed `/login` URL. A timeout, HTML response or unexpected redirect
keeps the visitor on the welcome page. Checks stop after 20 attempts or two
minutes. The visitor can then retry. The page makes no further background requests.

If the static hostname changes, update the allowed origin in
`apps/web/app/demo-ready/route.ts`. If a service URL changes, update both
`apps/demo/demo.js` and the content security policy in `apps/demo/index.html`.
Direct links to the web service, including account email links, bypass the
welcome page and can still show the hosting provider's startup screen.

### Cold start observed on 13 December 2026

The static site ran `3d96509` and Next.js ran `c61aa9a`. After more than
17 minutes without test traffic, a fresh browser tab opened the demo URL at
15:28:28 UTC. Render recorded API shutdown at 15:25:27, Next.js startup at
15:28:54, web readiness at 15:29:11 and API startup completion at 15:29:52.
The first browser observation showed the welcome page at 1.47 seconds.
Sign-in appeared at 86.82 seconds. All 98 observations showed either CityMind's
welcome page or sign-in. No Render loading screen was observed. This was one
live cold start. A separate check at 390 × 844 verified the warm mobile flow.
[CI run 49125894839](https://github.com/jadAkeel/Civic_Twin/actions/runs/49125894839)
passed all five jobs, including the readiness and retry tests.

## Resources and limits

`render.yaml` defines a static site, two Free web services
(Next.js and FastAPI) and one Free PostgreSQL 16 database. PostGIS is enabled by
the existing migration. No paid service, add-on or upgrade is authorized.

Use the dedicated CityMind workspace and reuse its existing Free Postgres
instance. The HR Recruiter Assistant database is in a separate workspace.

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
- During this preview the GitHub Actions `uptime` workflow checks
  `/api-proxy/health` every six minutes from 06:03 to 23:57 Riyadh time
  (03:03–20:57 UTC). One request reaches Next.js and FastAPI without a
  database query. GitHub can delay or drop scheduled runs. Once a visitor
  or GitHub wakes the API, its single worker also checks the same web proxy
  after one minute and then every six minutes during the Riyadh window.
  The first request of the day can still require the welcome page.
- The in-process check runs only for this Render API hostname paired with
  the deployed CityMind web URL. It stops on API shutdown or database expiry.
  An overnight visitor can still wake the services normally.
- This window fits the partial December preview, not a full month. With
  3.92 hours used at setup on 13 December, the remaining scheduled runtime
  including idle tails leaves about 80 hours for other traffic. Recalculate
  before extending. Running both for 18 hours every day for 31 days would
  require 1,116 hours even before idle tails.
- The schedule covers 13–31 December and 1–9 January. The job stops sending
  scheduled requests at 15:13 UTC on 9 January 2027, before database expiry.
  Remove the cron entries after the preview. Cron dates recur annually, but
  the UTC cutoff prevents future requests. To pause both checks earlier,
  disable the `uptime` workflow and set `CITYMIND_PREVIEW_PROBES=off` on
  the API in Render, then redeploy the API.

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
| API | `BOOTSTRAP_OWNER_PASSWORD` | Private initial password meeting the application policy |
| API | `PUBLIC_WEB_URL` | Assigned HTTPS frontend URL |
| API | `CORS_ORIGINS` | JSON list containing that exact frontend origin |
| API | `TRUSTED_HOSTS` | JSON list of the assigned API hostname |
| API | `EMAIL_FROM` | Verified sender address |
| API | `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD` | Working SMTP relay credentials |

Render generates the session secret. Supply a unique owner password in Render.
The default policy requires 10–128 characters and at least three character
classes. Render's generator can produce a value that fails this check. Use a
password manager to include uppercase and lowercase letters, digits and symbols.
The seed only sets this password on first initialization.
Production rejects public demo accounts, memory persistence, missing verification
and console-only email. Preserve those safeguards when configuring a preview.

## Release checks

1. Verify the target account, the existing database ID and the Free plans.
2. Run `render blueprints validate render.yaml --output json` and the application
   checks. Review the exact candidate before creating live resources.
3. Review the provisioning plan before applying it. Proceed only if it reuses
   the existing database and avoids duplicating the site or web services. If the
   Blueprint flow proposes a duplicate database, use its web-service settings
   to configure the services and supply the existing internal database URL
   securely in Render. Keep auto-deploy and Blueprint auto-sync disabled.
   Record the assigned HTTPS URLs and configure the values above.
4. Verify migrations and PostGIS readiness, owner login, CSRF, session continuity,
   logout, role isolation, map assets and a synthetic report that survives restart.
5. Verify actual verification/password-reset emails with an authorized test
   recipient. Mocked tests do not prove provider delivery.
6. After more than 15 minutes without application traffic, open the static demo
   URL in a fresh tab. Confirm the Arabic welcome page remains visible until
   sign-in and correlate the visit with startup logs from both services.
