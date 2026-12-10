# Civic Twin recruiter review — 10 December 2026

## Scope

Reviewed the public `jadAkeel/Civic_Twin` repository, local source, test results,
deployment configuration and connected Render inventory. Main starts at
`cdf9629`; the candidate branch `codex/civic-quality` includes the two existing
Render-preparation commits through `4b71185`. No CityMind service was found in
the connected Render workspace. No public demo is claimed.

The original checkout and its two untracked personal preparation documents were
preserved. This work uses a separate attached Git worktree.

## Findings and changes

- Replaced the long phase-by-phase README and planned architecture with concise
  English descriptions of the implemented system and its actual boundaries.
  Future microservices, vision, dispatch and simulation integrations are not
  presented as deployed features. The Arabic resident interface is preserved.
- Source inspection found no byte-identical nontrivial source files. The large
  account/report modules remain candidates for future focused extraction; they
  were not mechanically split into more files to satisfy a line-count target.
- Baseline dependency audit reported 36 advisory entries: 2 critical, 20 high,
  13 moderate and 1 low; production-only audit reported 9. Updated Next.js and
  related dependencies within their current major versions, refreshed the
  lockfile and migrated the existing Next lint rules to ESLint 9 flat config.
  Full frontend audit and the Python requirements audit now report no known
  vulnerabilities. This is a dated dependency check, not a security guarantee.
- Reproduced two failing response-body timeout tests. The API client now keeps
  its deadline active while reading JSON, preserves structured HTTP errors and
  removes its external abort listener after completion.
- Corrected the agency redirect effect so signed-in staff can reach public
  privacy and account-recovery pages. Added browser regression coverage.
- Removed the development script's behavior of terminating arbitrary processes
  on occupied ports. It checks both ports before starting either service.
- Replaced the external-database plan with a Render-only Free Postgres resource,
  preserving database persistence, production account safeguards and SMTP
  verification. Removed scheduled wake-up probes; the health workflow is manual.
- Updated web runtime/CI to Node 24 and added explicit CI test-container cleanup.

## Verification at candidate preparation

| Check | Observed result |
| --- | --- |
| API baseline on Python 3.12 | 196 passed, 6 PostGIS-dependent tests skipped, 67.25 seconds |
| New API-client regressions | 3 passed; stalled 200/503 bodies failed before the fix |
| Frontend lint | Passed with the retained Next core-web-vitals rules |
| TypeScript and production build | Passed with Next.js 15.5.29 |
| Full pnpm dependency audit | No known vulnerabilities |
| Python requirements audit | No known vulnerabilities |
| Source structure smoke check | Passed; this is not a functional browser test |
| Documentation relative links | No missing targets in the rewritten guides |
| Render blueprint validation | Valid: two Free web services and one Free Postgres database |
| Occupied-port regression | Startup refused; the pre-existing test listener remained bound |
| Git whitespace check | Passed |

Candidate `17d7977` passed all five GitHub Actions jobs:
[run 48570919026](https://github.com/jadAkeel/Civic_Twin/actions/runs/48570919026).
The run passed 196 API tests, all six dedicated PostGIS tests, three API-client
regressions and 31 browser tests. It applied migrations and verified their
rollback/reapply path, built both container images, and passed the full dependency
audit. Both the database-service cleanup and explicit web-container cleanup
steps succeeded. Browser tests use mocked APIs, not a public deployment.

The first candidate run passed the API, PostGIS, audit and image jobs but could
not install Playwright 1.55.1 on GitHub's Ubuntu 26.04 runner. Updated to verified
current Playwright 1.65.2 and current pinned GitHub actions; the complete rerun
above passed. No test was disabled or weakened. This later documentation-only
update records the already verified application revision.

The in-app browser became unavailable before the local interactive walkthrough.
Local API/web processes started for that check were stopped immediately after
the unavailability was confirmed. No interactive browser success is claimed.

## Hosting decisions and remaining prerequisites

The user requires free plans and explicitly declines Neon. The currently
connected Render identity is Jad Akil / `jadakeel05@gmail.com`; its Free Postgres
slot is occupied by HR Recruiter Assistant. Do not alter that database.

The user identified a second owned Render account as `jadakil03`, but its active
session and workspace have not been verified. The user has no ready SMTP relay.
Production verification and password reset therefore cannot yet be validated.
No new account, paid resource, database or live service was created in this pass.

Next steps: review the verified candidate diff, obtain the Civic Twin merge and
deployment approval, verify the intended second Render account, and configure
an authorized Free SMTP relay before live testing. Free Postgres expires after
30 days and does not renew; this remains an operational constraint.

## Cleanup

Owned API process tree started under shell 17320 (Python launcher 11700 and API
7492); web tree started under shell 26500. Each tree was identified by command
line and parentage and stopped after checking process creation identity. A final
scan reported zero listeners on 8100/3139. The temporary occupied-port listener
was closed in `finally`. Historical PIDs must not be used to stop later processes.
No WSL distribution, Docker engine, delegate relay, startup hook, account switch
or persistent helper was started. No task browser tab was created successfully.
