import { defineConfig, devices } from '@playwright/test';
import { SHOP_URL } from './setup.ts';

export default defineConfig({
  globalSetup: './setup.ts',
  reporter: 'list',
  // A committed test.only would hide other tests, so CI rejects it.
  forbidOnly: Boolean(process.env.CI),
  use: { ...devices['Desktop Chrome'], baseURL: SHOP_URL },
});
