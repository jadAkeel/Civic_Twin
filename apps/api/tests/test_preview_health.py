import asyncio
from datetime import UTC, datetime
from unittest.mock import AsyncMock, Mock, patch

from app.modules.health import preview


def test_probes_are_limited_to_the_deployed_pair(monkeypatch):
    url = "https://citymind-tripoli-web.onrender.com"
    monkeypatch.delenv("RENDER_EXTERNAL_HOSTNAME", raising=False)
    assert not preview.enabled(url)
    monkeypatch.setenv("RENDER_EXTERNAL_HOSTNAME", "citymind-tripoli-api.onrender.com")
    assert not preview.enabled("https://example.com")
    assert preview.enabled(url + "/")
    monkeypatch.setenv("CITYMIND_PREVIEW_PROBES", "off")
    assert not preview.enabled(url)


def test_runs_all_day_until_expiry():
    assert preview.in_window(datetime(2026, 12, 31, 1, tzinfo=UTC))
    assert preview.in_window(datetime(2026, 12, 31, 12, tzinfo=UTC))
    assert preview.in_window(datetime(2026, 12, 31, 23, 59, tzinfo=UTC))
    assert preview.in_window(datetime(2027, 1, 9, 15, 12, tzinfo=UTC))
    assert not preview.in_window(preview.EXPIRES)
    assert not preview.in_window(datetime(2027, 12, 31, 12, tzinfo=UTC))


def test_monitor_runs_overnight_and_recovers_from_timeout(monkeypatch):
    times = [
        datetime(2026, 12, 31, hour, tzinfo=UTC) for hour in (1, 4, 23)
    ] + [preview.EXPIRES]
    clock = Mock()
    clock.now.side_effect = times
    monkeypatch.setattr(preview, "datetime", clock)
    with patch.object(asyncio, "sleep", AsyncMock()), patch.object(
        asyncio, "to_thread", AsyncMock(side_effect=[TimeoutError, None, None])
    ) as requests:
        asyncio.run(preview.monitor())
        assert requests.await_count == 3
        requests.assert_awaited_with(preview.check_proxy)


def test_check_uses_public_web_proxy_and_closes_connection():
    with patch.object(preview, "HTTPSConnection") as connect:
        connection = connect.return_value
        response = connection.getresponse.return_value
        response.status = 200
        response.read.return_value = b'{"service":"citymind-tripoli-api","status":"ok"}'
        preview.check_proxy()
        connect.assert_called_once_with(preview.WEB_HOST, timeout=30)
        assert connection.request.call_args.args == ("GET", "/api-proxy/health?probe=preview")
        connection.close.assert_called_once()
