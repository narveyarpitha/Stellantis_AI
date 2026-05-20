# Login Test Framework

This is a structured test framework for Playwright using Page Object Model pattern.

## Directory Structure

```
tests/
├── login-test.spec.js          # Main test file
├── data/
│   └── loginTestData.js        # Test data (URLs, passwords)
├── pages/
│   └── AccessPage.js           # Page Object Model for Access page
├── utils/
│   └── testHelpers.js          # Utility functions
└── README.md                   # This file
```

## Files Overview

### `login-test.spec.js`
- Main test file that runs all test cases
- Imports test data and page objects
- Executes login tests for each data set

### `data/loginTestData.js`
- Contains test case data (URLs and passwords)
- Easy to add new test cases by adding objects to the `loginTestData` array
- Example:
```javascript
{
  name: 'New Environment Test',
  url: 'https://new-env.ramtrucks.com/universal/protect/access.html',
  password: 'newPassword123',
}
```

### `pages/AccessPage.js`
- Page Object Model for the Access/Login page
- Encapsulates all interactions with the login page
- Methods include:
  - `navigate(url)` - Navigate to the page
  - `enterPassword(password)` - Enter password
  - `clickGo()` - Click the GO button
  - `login(url, password)` - Complete login flow

### `utils/testHelpers.js`
- Reusable utility functions
- Includes helpers for navigation, screenshots, and element checks

## How to Use

### Run All Tests
```bash
npx playwright test tests/login-test.spec.js
```

### Run Tests in UI Mode
```bash
npx playwright test tests/login-test.spec.js --ui
```

### Run Tests in Debug Mode
```bash
npx playwright test tests/login-test.spec.js --debug
```

### Add a New Test Case
1. Open `tests/data/loginTestData.js`
2. Add a new object to the `loginTestData` array with `name`, `url`, and `password`
3. Run tests - the new test will automatically be included

### Add More Test Steps
1. Open `tests/pages/AccessPage.js`
2. Add new methods for additional page interactions
3. Update the test in `login-test.spec.js` to use the new methods

## Example Test with Assertions

```javascript
test(`Login: ${testCase.name}`, async ({ page }) => {
  const accessPage = new AccessPage(page);
  await accessPage.login(testCase.url, testCase.password);
  
  // Add assertions
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveURL(/.*dashboard/);
  await expect(page.locator('text=Welcome')).toBeVisible();
});
```

## Best Practices

- Keep test data in `data/` folder
- Use Page Object Model in `pages/` folder
- Store reusable utilities in `utils/` folder
- Add assertions to verify login success
- Use descriptive test names
