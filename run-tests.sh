#!/bin/bash

# Script to run tests in different modes

if [ -z "$1" ]; then
  echo "Usage: ./run-tests.sh [local|browserstack] [test-name-optional]"
  echo ""
  echo "Examples:"
  echo "  ./run-tests.sh local                    # Run all tests locally"
  echo "  ./run-tests.sh local Dodge              # Run Dodge test locally"
  echo "  ./run-tests.sh browserstack             # Run all tests on BrowserStack"
  echo "  ./run-tests.sh browserstack Jeep        # Run Jeep test on BrowserStack"
  exit 1
fi

MODE=$1
TEST_NAME=$2

if [ "$MODE" = "local" ]; then
  echo "🚀 Running tests in LOCAL mode..."
  export USE_BROWSERSTACK=false
  export HEADLESS=false
  
  if [ -z "$TEST_NAME" ]; then
    npx playwright test tests/login-test.spec.js
  else
    npx playwright test tests/login-test.spec.js -g "$TEST_NAME"
  fi

elif [ "$MODE" = "browserstack" ]; then
  echo "🌐 Running tests on BROWSERSTACK..."
  export USE_BROWSERSTACK=true
  
  if [ -z "$TEST_NAME" ]; then
    npx playwright test tests/login-test.spec.js
  else
    npx playwright test tests/login-test.spec.js -g "$TEST_NAME"
  fi

else
  echo "❌ Invalid mode: $MODE"
  echo "Choose 'local' or 'browserstack'"
  exit 1
fi
