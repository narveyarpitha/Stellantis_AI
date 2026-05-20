@echo off
REM Script to run tests in different modes on Windows

if "%1%"=="" (
  echo Usage: run-tests.bat [local^|browserstack] [test-name-optional]
  echo.
  echo Examples:
  echo   run-tests.bat local                    - Run all tests locally
  echo   run-tests.bat local Dodge              - Run Dodge test locally
  echo   run-tests.bat browserstack             - Run all tests on BrowserStack
  echo   run-tests.bat browserstack Jeep        - Run Jeep test on BrowserStack
  exit /b 1
)

set MODE=%1%
set TEST_NAME=%2%

if "%MODE%"=="local" (
  echo 🚀 Running tests in LOCAL mode...
  set USE_BROWSERSTACK=false
  set HEADLESS=false
  
  if "%TEST_NAME%"=="" (
    npx playwright test tests/login-test.spec.js
  ) else (
    npx playwright test tests/login-test.spec.js -g "%TEST_NAME%"
  )

) else if "%MODE%"=="browserstack" (
  echo 🌐 Running tests on BROWSERSTACK...
  set USE_BROWSERSTACK=true
  
  if "%TEST_NAME%"=="" (
    npx playwright test tests/login-test.spec.js
  ) else (
    npx playwright test tests/login-test.spec.js -g "%TEST_NAME%"
  )

) else (
  echo ❌ Invalid mode: %MODE%
  echo Choose 'local' or 'browserstack'
  exit /b 1
)
