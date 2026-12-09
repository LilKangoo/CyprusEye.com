import assert from 'node:assert/strict';
import { mkdirSync, existsSync, openSync, closeSync, readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

const [profile, cli] = process.argv.slice(2);
assert.equal(process.env.GITHUB_ACTIONS, 'true', 'CI only');
assert.ok(['mobile', 'desktop'].includes(profile), 'Expected mobile or desktop');
assert.ok(cli && existsSync(cli), 'Missing pinned Lighthouse CLI');
const version = spawnSync(process.execPath, [cli, '--version'], {encoding: 'utf8'});
assert.equal(version.status, 0, 'Unable to identify Lighthouse');
assert.equal(version.stdout.trim(), '13.6.0', 'Unexpected Lighthouse version');
const { collect } = JSON.parse(readFileSync('lighthouserc.json', 'utf8')).ci;
assert.ok(Array.isArray(collect.url) && collect.url.length > 0);
assert.ok(Number.isInteger(collect.numberOfRuns) && collect.numberOfRuns > 0);
assert.equal(collect.startServerCommand, 'npm run serve');
assert.equal(collect.settings.chromeFlags, '--no-sandbox');
for (const value of collect.url) {
  const url = new URL(value);
  assert.equal(url.origin, 'http://127.0.0.1:3001', 'Only loopback audit URLs are allowed');
  assert.equal(url.username + url.password, '');
}
assert.ok(!existsSync('.lighthouseci'), 'Refuse stale reports');
mkdirSync('.lighthouseci');
const log = openSync('.lighthouseci/server.log', 'w');
const server = spawn('npm', ['run', 'serve'], {detached: true, stdio: ['ignore', log, log]});
closeSync(log);
let serverError;
server.on('error', error => { serverError = error; });
try {
  const deadline = Date.now() + collect.startServerReadyTimeout;
  let ready = false;
  while (Date.now() < deadline) {
    if (serverError) throw serverError;
    assert.equal(server.exitCode, null, 'Server exited before audit');
    if (new RegExp(collect.startServerReadyPattern, 'i').test(readFileSync('.lighthouseci/server.log', 'utf8'))) {
      try {
        const response = await fetch(collect.url[0], {signal: AbortSignal.timeout(2000)});
        if (response.ok) { await response.arrayBuffer(); ready = true; break; }
      } catch (_) { /* wait for loopback readiness */ }
    }
    await delay(500);
  }
  assert.ok(ready, 'Loopback server failed to start');
  const flags = profile === 'desktop' ? ['--preset=desktop'] : [];
  for (const [pageIndex, url] of collect.url.entries()) {
    for (let run = 1; run <= collect.numberOfRuns; run += 1) {
      const output = '.lighthouseci/lhr-' + pageIndex + '-' + run + '.json';
      const result = spawnSync(process.execPath, [
        cli, url, ...flags,
        '--chrome-flags=--headless ' + collect.settings.chromeFlags,
        '--output=json', '--output-path=' + output, '--quiet',
      ], {stdio: 'inherit', timeout: 120000});
      if (result.error) throw result.error;
      assert.equal(result.status, 0, 'Lighthouse collection failed: ' + url);
      assert.ok(existsSync(output), 'Missing raw report: ' + output);
      console.log('LIGHTHOUSE_COLLECTED=' + profile + ':' + url + ':' + run);
    }
  }
} finally {
  if (server.pid) {
    try { process.kill(-server.pid, 'SIGTERM'); } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
  }
}
