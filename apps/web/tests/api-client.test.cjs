const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const { join } = require("node:path");
const { runInNewContext } = require("node:vm");
const ts = require("typescript");

const source = readFileSync(join(__dirname, "../lib/api-client.ts"), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 },
}).outputText;

function clientWith(fetch) {
  const timers = new Map();
  const exports = {};
  runInNewContext(compiled, {
    exports,
    process: { env: {} },
    AbortController,
    fetch,
    setTimeout: (callback) => { const id = Symbol(); timers.set(id, callback); return id; },
    clearTimeout: (id) => timers.delete(id),
  });
  return { api: exports.citymindApi, timers };
}

for (const status of [200, 503]) {
  test(`a ${status} response whose body stalls still times out`, async () => {
    let bodyStarted;
    const started = new Promise((resolve) => { bodyStarted = resolve; });
    const { api, timers } = clientWith(async (_url, { signal }) => ({
      ok: status === 200,
      status,
      json: () => new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        bodyStarted();
      }),
    }));
    const pending = api.health();
    await started;
    assert.equal(timers.size, 1, "the deadline must cover the response body");
    for (const callback of timers.values()) callback();
    await assert.rejects(pending, (error) => error.status === 0 && /مهلة/.test(error.message));
    assert.equal(timers.size, 0);
  });
}

test("successful JSON and structured HTTP errors retain their contracts", async () => {
  const success = clientWith(async () => ({ ok: true, status: 200, json: async () => ({ status: "ok" }) }));
  assert.equal((await success.api.health()).status, "ok");
  assert.equal(success.timers.size, 0);
  const failed = clientWith(async () => ({ ok: false, status: 503, json: async () => ({ detail: "Storage unavailable" }) }));
  await assert.rejects(failed.api.health(), (error) => error.status === 503 && error.message === "Storage unavailable");
  assert.equal(failed.timers.size, 0);
});
