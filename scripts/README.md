# CityMind scripts

`dev_local.ps1` starts a local API/web pair on ports 8100 and 3100 by default and
prints URLs and log paths. Invoke it through `corepack pnpm dev:local`. It refuses
occupied ports and never terminates an existing process. It launches background
processes; use separate foreground terminals as documented in the root README
when you need direct shutdown control.

`frontend_smoke.mjs` checks expected source routes and feature directories. It is
a structure check, not a browser or end-to-end test.

`backup_db.sh` and `uptime_check.sh` are on-demand operational commands. Review
their environment variables and target resources before running them.
`reset_demo_seed.ps1` is for deliberately resetting disposable demo data; never
point it at a shared or production database.
