import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const expected = process.argv[2];
assert.ok(['mobile', 'desktop'].includes(expected), 'Expected mobile or desktop profile');
const config = JSON.parse(readFileSync('lighthouserc.json', 'utf8'));
const urls = new Map(config.ci.collect.url.map(url => [url, 0]));
const files = readdirSync('.lighthouseci').filter(name => /^lhr-.*\.json$/.test(name));
for (const name of files) {
  const report = JSON.parse(readFileSync('.lighthouseci/' + name, 'utf8'));
  assert.equal(report.lighthouseVersion, '13.6.0', 'Unexpected collector version: ' + name);
  assert.equal(report.configSettings.formFactor, expected, 'Unexpected Lighthouse scoring profile: ' + name);
  assert.equal(report.configSettings.throttlingMethod, 'simulate', 'Unexpected throttling method: ' + name);
  const throttle = report.configSettings.throttling;
  assert.equal(throttle.rttMs, expected === 'mobile' ? 150 : 40, 'Unexpected network RTT: ' + name);
  assert.equal(throttle.throughputKbps, expected === 'mobile' ? 1638.4 : 10240, 'Unexpected throughput: ' + name);
  assert.equal(throttle.cpuSlowdownMultiplier, expected === 'mobile' ? 4 : 1, 'Unexpected CPU simulation: ' + name);
  assert.equal(report.configSettings.screenEmulation.mobile, expected === 'mobile', 'Wrong viewport profile: ' + name);
  assert.equal(report.configSettings.screenEmulation.disabled, false, 'Screen emulation unexpectedly disabled');
  assert.ok(urls.has(report.requestedUrl), 'Unexpected requested URL: ' + report.requestedUrl);
  assert.ok(!report.runtimeError, 'Lighthouse runtime error: ' + name);
  assert.equal(report.finalUrl, report.requestedUrl, 'Unexpected audited document: ' + name);
  for (const category of ['performance', 'accessibility', 'best-practices', 'seo']) {
    assert.ok(Number.isFinite(report.categories[category]?.score), 'Missing category score: ' + category + ': ' + name);
  }
  for (const [id, audit] of Object.entries(report.audits)) {
    assert.notEqual(audit.scoreDisplayMode, 'error', 'Audit error: ' + id + ': ' + name);
  }
  urls.set(report.requestedUrl, urls.get(report.requestedUrl) + 1);
  console.log(JSON.stringify({profile: expected, url: report.requestedUrl, performance: report.categories.performance.score,
    lcp: report.audits['largest-contentful-paint'].numericValue, tbt: report.audits['total-blocking-time'].numericValue,
    cls: report.audits['cumulative-layout-shift'].numericValue}));
}
for (const [url, count] of urls) assert.equal(count, config.ci.collect.numberOfRuns, 'Incomplete reports: ' + url);
console.log('LIGHTHOUSE_PROFILE_AND_REPORT_COMPLETENESS=PASS');
