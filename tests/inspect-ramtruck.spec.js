import { test, expect } from '@playwright/test';
import { AccessPage } from './pages/AccessPage.js';

test('Inspect ramtruck page for spacing and disclaimers', async ({ page }) => {
  const accessPage = new AccessPage(page);

  // Login
  await accessPage.login(
    'https://uat.ramtrucks.com/universal/protect/access.html',
    'Ironman88$'
  );

  // Navigate to target URL
  await page.goto('https://www-preview.ramtrucks.com/news/2027-ram-promaster-city.html', {
    waitUntil: 'networkidle'
  });

  // Wait for content to load
  await page.waitForTimeout(2000);

  // Take screenshots to inspect
  await page.screenshot({ path: 'ramtruck-page-full.png', fullPage: true });
  
  // Pause for inspection
  await page.pause();
});
