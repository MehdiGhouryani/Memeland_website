import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";

test("English routes work behind HTTPS termination", {
  skip: process.env.LOCALE_PROXY_INTEGRATION !== "1",
  timeout: 30000,
}, async () => {
  const socket = createServer();
  await new Promise(resolve => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    env: { ...process.env, NO_PROXY: "localhost,127.0.0.1", no_proxy: "localhost,127.0.0.1" },
    stdio: "ignore",
  });
  try {
    let ready = false;
    for (let i = 0; i < 80; i++) {
      try {
        await fetch(`http://127.0.0.1:${port}/api/health`);
        ready = true;
        break;
      } catch { await delay(250); }
    }
    assert.ok(ready, "Next server did not start");
    const headers = { Host: "memelandpro.com", "X-Forwarded-Proto": "https", "X-Forwarded-Host": "memelandpro.com" };
    for (const path of ["/en", "/en/market", "/en/research", "/en/projects"]) {
      const response = await fetch(`http://127.0.0.1:${port}${path}`, { headers });
      assert.equal(response.status, 200, path);
      assert.match(await response.text(), /<html[^>]*lang="en"/);
    }
    const fa = await fetch(`http://127.0.0.1:${port}/`, { headers });
    assert.equal(fa.status, 200);
    assert.match(await fa.text(), /<html[^>]*lang="fa"/);
  } finally {
    server.kill("SIGTERM");
  }
});
