import {defineConfig,devices} from "@playwright/test";
export default defineConfig({testDir:"./tests/e2e",testMatch:"hotels-v2-paid-booking-v1.spec.ts",retries:0,workers:1,use:{offline:true,serviceWorkers:"block",trace:"off"},projects:[{name:"chromium",use:{...devices["Desktop Chrome"]}}]});
