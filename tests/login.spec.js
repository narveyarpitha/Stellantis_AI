import { test, expect } from '@playwright/test';
import { loginTestData } from './data/loginTestData.js';
import { AccessPage } from './pages/AccessPage.js';

// Run tests for each data set
loginTestData.forEach((testCase) => {
  test(`Login ${testCase.name}`, async ({ page }) => {
    const accessPage = new AccessPage(page);

    // Perform login
    await accessPage.login(testCase.url, testCase.password);
    await page.goto(testCase.targetUrl);
    await page.setViewportSize({ width: 1920, height: 900 });  
    // Add your assertions here
    // Example: Wait for navigation or check for success indicator
  await page.pause()
    // await expect(page).toHaveURL(/.*dashboard/);
  });
});