import { defineConfig, devices } from '@playwright/test';

/**
 * Smoke tests against a deployed instance, run by .github/workflows/deploy.yml
 * after each deploy to dev:  APP_URL=https://… pnpm --filter @recipe-manager/e2e smoke
 *
 * No traces, videos or screenshots: they would capture the test Member's
 * password, and workflow artifacts of a public repository are public.
 */
const appUrl = process.env['APP_URL'];
if (!appUrl)
  throw new Error('APP_URL must point at the deployed app, e.g. https://d1234.cloudfront.net');

export default defineConfig({
  testDir: 'tests',
  forbidOnly: !!process.env['CI'],
  // CloudFront may still be spreading a fresh deploy.
  retries: process.env['CI'] ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: appUrl,
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
