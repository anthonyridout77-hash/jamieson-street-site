// Playwright is preinstalled globally; ESM imports ignore NODE_PATH, so load it via require.
import { createRequire } from 'node:module';
export const { chromium } = createRequire(import.meta.url)('playwright');
