# Playwright Configuration Guide

This guide explains how to configure and run tests on both local browsers and BrowserStack.

## Quick Start

### Local Browser Testing

```bash
# Run all tests locally
npx playwright test tests/login-test.spec.js

# Run specific test
npx playwright test tests/login-test.spec.js -g "Dodge"

# Run in headed mode (see browser window)
HEADLESS=false npx playwright test tests/login-test.spec.js

# Run in UI mode (interactive)
npx playwright test tests/login-test.spec.js --ui
```

### BrowserStack Testing

```bash
# Run all tests on BrowserStack
USE_BROWSERSTACK=true npx playwright test tests/login-test.spec.js

# Run specific test on BrowserStack
USE_BROWSERSTACK=true npx playwright test tests/login-test.spec.js -g "Dodge"
```

## Configuration Files

### playwright.config.js
Main configuration file that supports both local and BrowserStack execution. The config automatically detects the execution environment based on environment variables.

**Key Features:**
- Automatic browser/platform selection
- Multiple reporters (HTML, JSON, JUnit)
- Parallel test execution
- Automatic retry on failure (in CI)

### .env
Environment variables file for configuration:

```bash
# Browser settings
HEADLESS=false                      # Run in headed mode (show browser)
BASE_URL=http://localhost:3000     # Base URL for tests

# BrowserStack Configuration
USE_BROWSERSTACK=false             # Set to true to use BrowserStack
BROWSERSTACK_USERNAME=***          # Your BrowserStack username
BROWSERSTACK_ACCESS_KEY=***        # Your BrowserStack access key
BROWSERSTACK_LOCAL=false           # Enable BrowserStack Local

# Environment
CI=false                           # Set to true in CI/CD environments
```

## Local Browser Configuration

### Supported Browsers

When using local browser testing, the following projects run by default:

- **chromium** - Google Chrome and Chromium
- **firefox** - Mozilla Firefox
- **webkit** - Apple Safari
- **mobile-chrome** - Android Chrome
- **mobile-safari** - iPhone Safari

### Run Tests on Specific Browser

```bash
# Run on Chrome only
npx playwright test tests/login-test.spec.js --project=chromium

# Run on Firefox only
npx playwright test tests/login-test.spec.js --project=firefox

# Run on Safari only
npx playwright test tests/login-test.spec.js --project=webkit

# Run on mobile Chrome
npx playwright test tests/login-test.spec.js --project=mobile-chrome

# Run on mobile Safari
npx playwright test tests/login-test.spec.js --project=mobile-safari
```

### Headless Mode

```bash
# Run in headless mode (default)
npx playwright test tests/login-test.spec.js

# Run in headed mode (show browser window)
HEADLESS=false npx playwright test tests/login-test.spec.js
```

## BrowserStack Configuration

### Setup BrowserStack Account

1. Sign up at [browserstack.com](https://www.browserstack.com)
2. Get your Username and Access Key from Settings
3. Update `.env` file with credentials:

```bash
USE_BROWSERSTACK=true
BROWSERSTACK_USERNAME=your_username
BROWSERSTACK_ACCESS_KEY=your_access_key
BROWSERSTACK_LOCAL=false
```

### Supported BrowserStack Configurations

When using BrowserStack, the following combinations are tested:

- **Chrome on Windows 11** - Latest Chrome
- **Firefox on Windows 11** - Latest Firefox
- **Edge on Windows 11** - Latest Edge
- **Safari on macOS** - Latest Safari
- **Chrome on Android** - Google Pixel 5

### Run Tests on BrowserStack

```bash
# Run all tests on BrowserStack
USE_BROWSERSTACK=true npx playwright test tests/login-test.spec.js

# Run on specific BrowserStack project
USE_BROWSERSTACK=true npx playwright test tests/login-test.spec.js --project=bs-chrome-windows

# Run specific test on BrowserStack
USE_BROWSERSTACK=true npx playwright test tests/login-test.spec.js -g "Dodge"
```

### BrowserStack Projects Available

- `bs-chrome-windows` - Chrome on Windows 11
- `bs-firefox-windows` - Firefox on Windows 11
- `bs-edge-windows` - Edge on Windows 11
- `bs-safari-mac` - Safari on macOS
- `bs-chrome-mobile` - Chrome on Android (Pixel 5)

## Using Helper Scripts

### macOS/Linux

```bash
# Make script executable (first time only)
chmod +x run-tests.sh

# Run all tests locally
./run-tests.sh local

# Run specific test locally
./run-tests.sh local Dodge

# Run all tests on BrowserStack
./run-tests.sh browserstack

# Run specific test on BrowserStack
./run-tests.sh browserstack Jeep
```

### Windows

```batch
# Run all tests locally
run-tests.bat local

# Run specific test locally
run-tests.bat local Dodge

# Run all tests on BrowserStack
run-tests.bat browserstack

# Run specific test on BrowserStack
run-tests.bat browserstack Jeep
```

## Test Results and Reports

### View HTML Report

```bash
npx playwright show-report
```

### Test Results Location

- **HTML Report:** `playwright-report/index.html`
- **JSON Results:** `test-results/results.json`
- **JUnit XML:** `test-results/junit.xml`

## Advanced Options

### Run with Debug Mode

```bash
npx playwright test tests/login-test.spec.js --debug
```

### Run with Trace

```bash
npx playwright test tests/login-test.spec.js --trace on
```

### Parallel Execution

By default, tests run in parallel. To run sequentially:

```bash
npx playwright test tests/login-test.spec.js --workers=1
```

### Run with Specific Workers

```bash
# Use 4 parallel workers
npx playwright test tests/login-test.spec.js --workers=4
```

## CI/CD Integration

For CI/CD environments, set the CI environment variable:

```bash
export CI=true
USE_BROWSERSTACK=false npx playwright test
```

In CI mode:
- Tests run on a single worker
- Failed tests automatically retry (up to 2 times)
- Reporter outputs to multiple formats

## Troubleshooting

### BrowserStack Connection Issues

1. Verify credentials in `.env` file
2. Check internet connection
3. Enable BrowserStack Local if testing internal apps:
   ```bash
   BROWSERSTACK_LOCAL=true npx playwright test
   ```

### Test Timeout Issues

Increase the timeout in `playwright.config.js`:

```javascript
timeout: 60 * 1000, // 60 seconds
```

### Screenshots/Videos Not Working

Ensure `test-results/` directory exists and has write permissions.

## Best Practices

1. **Use Local Testing First** - Faster feedback during development
2. **Use BrowserStack for CI/CD** - Test on real devices and browsers
3. **Update Credentials Safely** - Don't commit `.env` to version control
4. **Monitor Test Reports** - Check reports after each test run
5. **Parallel Testing** - Use multiple workers for faster execution
6. **Error Screenshots** - BrowserStack captures screenshots on failure

## References

- [Playwright Documentation](https://playwright.dev)
- [BrowserStack Playwright Guide](https://www.browserstack.com/docs/automate/playwright)
- [Environment Variables Guide](https://github.com/motdotla/dotenv)
