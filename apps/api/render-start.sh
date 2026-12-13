#!/bin/sh
set -eu

alembic upgrade head
python -m app.seed.load_seed --if-empty
exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1 \
    --proxy-headers --forwarded-allow-ips 127.0.0.1 \
    --no-access-log --timeout-graceful-shutdown 20
