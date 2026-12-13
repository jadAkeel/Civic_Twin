const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const ts = require("typescript");

const signal = { service: "citymind-tripoli-api", status: "ready" };
const web = "https://citymind-tripoli-web.onrender.com";
const route = ts.transpileModule(readFileSync(join(__dirname, "../app/demo-ready/route.ts"), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

test("demo gate emits only a fresh, public readiness signal", async () => {
  const exports = {};
  let upstream;
  runInNewContext(route, {
    exports, Response, URL, AbortSignal,
    process: { env: { API_PROXY_URL: "https://api.example.com" } },
    fetch: async (url, options) => {
      assert.equal(url.href, "https://api.example.com/ready");
      assert.equal(options.cache, "no-store");
      assert.equal(options.redirect, "error");
      return upstream();
    },
  });
  for (upstream of [
    () => new Response("<html>Loading</html>"),
    () => Response.json(signal, { status: 503 }),
    () => Response.json({ status: "ready" }),
    () => Response.json({ ...signal, status: "not_ready" }),
    () => { throw new Error("offline"); },
  ]) {
    assert.equal((await exports.GET()).status, 503);
  }
  upstream = () => Response.json({ ...signal, checks: { internal: "ignored" } });
  const result = await exports.GET();
  assert.equal(result.headers.get("access-control-allow-origin"), "https://citymind-tripoli.onrender.com");
  assert.equal(result.headers.get("cache-control"), "no-store");
  assert.deepEqual(await result.json(), signal);
});

test("landing stays put through errors, stops, and rechecks on explicit retry", async () => {
  const nodes = { "#status": {}, "#detail": {}, button: { addEventListener(_, fn) { this.retry = fn; } }, ".track": {} };
  const visits = [];
  let calls = 0;
  let healthy = false;
  const script = readFileSync(join(__dirname, "../../demo/demo.js"), "utf8");
  await runInNewContext(script, {
    document: { querySelector: name => nodes[name] },
    window: { location: { replace: url => visits.push(url) } },
    AbortController, setTimeout: (fn, ms) => { if (ms < 120000) fn(); }, clearTimeout() {},
    fetch: async (url, options) => {
      if (options.mode === "no-cors") return Response.json(signal);
      assert.equal(url, web + "/demo-ready");
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      calls++;
      if (healthy) return Response.json(signal);
      if (calls === 1) throw new Error("timeout");
      if (calls === 2) return Response.json({ status: "ready" });
      if (calls === 3) return Response.json(signal, { status: 503 });
      return new Response("<html>Loading</html>");
    },
  });
  assert.equal(calls, 20);
  assert.deepEqual(visits, []);
  assert.equal(nodes.button.hidden, false);
  healthy = true;
  await nodes.button.retry();
  assert.deepEqual(visits, [web + "/login"]);
  assert.equal(calls, 21);
});
