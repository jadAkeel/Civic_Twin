// Keep cross-origin access limited to the public demo signal. External Next
// rewrites forward upstream headers, so set the headers on our own response.
export async function GET() {
  const service = "citymind-tripoli-api";
  const headers = {
    "Access-Control-Allow-Origin": "https://citymind-tripoli.onrender.com",
    "Cache-Control": "no-store",
  };
  const api = process.env.API_PROXY_URL;
  if (api) {
    try {
      const response = await fetch(new URL("/ready", api), {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(12_000),
      });
      if (response.status === 200 && response.headers.get("content-type")?.startsWith("application/json")) {
        const data = await response.json();
        if (data.service === service && data.status === "ready") {
          return Response.json({ service, status: "ready" }, { headers });
        }
      }
    } catch {
      // A cold upstream can time out or return a non-JSON loading page.
    }
  }
  return Response.json({ service, status: "not_ready" }, { status: 503, headers });
}
