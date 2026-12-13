"""Temporary daytime liveness checks for the single-worker CityMind Render preview."""

import asyncio
import logging
import os
from datetime import UTC, datetime
from http.client import HTTPSConnection
from json import loads

logger = logging.getLogger("citymind.preview")
WEB_HOST = "citymind-tripoli-web.onrender.com"
EXPIRES = datetime(2027, 1, 9, 15, 13, tzinfo=UTC)


def enabled(web_url: str | None) -> bool:
    return (
        os.getenv("RENDER_EXTERNAL_HOSTNAME") == "citymind-tripoli-api.onrender.com"
        and (web_url or "").rstrip("/") == f"https://{WEB_HOST}"
        and os.getenv("CITYMIND_PREVIEW_PROBES", "on") == "on"
    )


def in_window(now: datetime) -> bool:
    return now < EXPIRES and 3 <= now.hour < 21  # UTC, 06:00–00:00 in Riyadh


def check_proxy() -> None:
    # The public web origin forwards this GET to the lightweight API health route.
    connection = HTTPSConnection(WEB_HOST, timeout=30)
    try:
        connection.request("GET", "/api-proxy/health?probe=preview", headers={"Cache-Control": "no-cache"})
        response = connection.getresponse()
        data = loads(response.read(4096)) if response.status == 200 else None
        if not isinstance(data, dict) or data.get("service") != "citymind-tripoli-api" or data.get("status") != "ok":
            logger.warning("preview_probe_unhealthy status=%s", response.status)
    finally:
        connection.close()


async def monitor() -> None:
    # Never block startup or the event loop. A sleeping service still needs an
    # external request (Actions or a visitor) to start in the morning.
    await asyncio.sleep(60)
    while (now := datetime.now(UTC)) < EXPIRES:
        if in_window(now):
            try:
                await asyncio.to_thread(check_proxy)
            except Exception as exc:
                logger.warning("preview_probe_failed error=%s", type(exc).__name__)
        await asyncio.sleep(360)
