import { defineConfig, devices } from '@playwright/test';

// DOM + RPC contract only. No web server, application origin or saved login.
export default defineConfig({
  testDir:'./tests/e2e',testMatch:'hotels-v2-114497-request-only.spec.ts',
  retries:0,workers:2,use:{offline:true,serviceWorkers:'block',trace:'off'},
  projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}],
});
