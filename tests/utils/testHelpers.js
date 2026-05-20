// Utility functions for tests
export async function waitForNavigation(page, timeout = 5000) {
  return page.waitForLoadState('networkidle');
}

export async function takeScreenshot(page, fileName) {
  await page.screenshot({ path: `playwright-report/screenshots/${fileName}.png` });
}

export async function checkElementExists(page, selector) {
  try {
    await page.locator(selector).first().isVisible({ timeout: 2000 });
    return true;
  } catch {
    return false;
  }
}
