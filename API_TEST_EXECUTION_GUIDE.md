# Playwright API Test Execution Guide

> Standalone Change Password API Automation Framework  
> Stack: Playwright · TypeScript · Express Mock Server · ExcelJS · Winston

This guide covers every way to run the test suite — from a full run to a single test case — along with environment management, reporting, debugging, CI/CD integration, and troubleshooting.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Running the Whole Suite](#1-running-the-whole-suite)
3. [Running a Specific Test File](#2-running-a-specific-test-file)
4. [Running an Individual Test Case](#3-running-an-individual-test-case)
5. [Runner Options & Debugging](#4-runner-options--debugging)
6. [Environment Profiles](#5-environment-profiles)
7. [Reusing the Mock Backend](#6-reusing-the-mock-backend)
8. [Reading Test Reports](#7-reading-test-reports)
9. [Controlling Retries](#8-controlling-retries)
10. [Parallel vs. Sequential Execution](#9-parallel-vs-sequential-execution)
11. [Verbose & Debug Output](#10-verbose--debug-output)
12. [Tagging & Filtering Tests](#11-tagging--filtering-tests)
13. [Generating an Allure Report](#12-generating-an-allure-report-optional)
14. [Adding a New Test Case](#13-adding-a-new-test-case)
15. [Configuration Reference](#14-configuration-reference)
16. [Troubleshooting Reference](#15-troubleshooting-reference)
17. [Complete Command Cheat Sheet](#16-complete-command-cheat-sheet)

---

## Prerequisites

Make sure the following are in place before running any tests:

```bash
# Install all dependencies
npm install

# Verify TypeScript compiles cleanly
npx tsc

# Ensure users.xlsx exists (regenerate if missing)
npx ts-node src/utils/generateExcel.ts

# Verify Playwright version (must be 1.45.1 on Node 22)
npx playwright --version
```

Ensure your `.env` file is correctly configured:

```env
BASE_URL=http://localhost:3000
LOG_LEVEL=debug
```

---

## 1. Running the Whole Suite

Execute all tests in headless mode. Playwright will automatically:
- Start the Express mock server
- Parse `src/data/users.xlsx`
- Run all tests sequentially
- Generate HTML and Excel reports
- Shut down the mock server

```bash
npx playwright test
```

**Expected output:**
```
8 passed (7.8s)
```

---

## 2. Running a Specific Test File

Target a single spec file directly by its path:

```bash
npx playwright test src/tests/ChangePassword.spec.ts
```

Useful when you have multiple spec files under `src/tests/` and want to run only one.

---

## 3. Running an Individual Test Case

### Option A — By Test Name (`--grep` / `-g`)

Filter by partial or full match of the test title string:

```bash
# Run the full E2E positive rotation flow
npx playwright test -g "E2E Password Rotation Flow"

# Run one specific negative case
npx playwright test -g "Negative Case - Expired Token"
npx playwright test -g "Negative Case - Invalid Old Password"
npx playwright test -g "Negative Case - Unauthorized Token"
npx playwright test -g "Negative Case - Empty Password Fields"
npx playwright test -g "Negative Case - Password Policy Violation"
npx playwright test -g "Negative Case - Invalid User Login"
npx playwright test -g "Negative Case - Missing Required Fields"

# Run the entire negative test describe block
npx playwright test -g "Negative Validation Scenarios"
```

### Option B — By Line Number

Target the exact line where a `test(...)` block is defined:

```bash
# Syntax: npx playwright test <file>:<line>
npx playwright test src/tests/ChangePassword.spec.ts:31   # E2E Positive Flow
npx playwright test src/tests/ChangePassword.spec.ts:172  # Invalid Old Password
npx playwright test src/tests/ChangePassword.spec.ts:195  # Empty Password Fields
npx playwright test src/tests/ChangePassword.spec.ts:218  # Password Policy Violation
npx playwright test src/tests/ChangePassword.spec.ts:242  # Unauthorized Token
npx playwright test src/tests/ChangePassword.spec.ts:266  # Expired Token
npx playwright test src/tests/ChangePassword.spec.ts:290  # Invalid User Login
npx playwright test src/tests/ChangePassword.spec.ts:312  # Missing Required Fields
```

### Option C — By File + Name (Combined)

Target a specific spec file AND filter by test name simultaneously:

```bash
npx playwright test src/tests/ChangePassword.spec.ts -g "Expired Token"
```

---

## 4. Runner Options & Debugging

### Playwright UI Mode *(Most Powerful for Debugging)*

Opens a rich graphical interface with a timeline, step-by-step execution, live request/response viewer, and one-click re-runs:

```bash
npx playwright test --ui
```

### Headed Mode

Run tests with the browser window visible (useful for non-API visual flows):

```bash
npx playwright test --headed
```

### List Available Tests Without Running

Preview all test names and file paths that would be executed:

```bash
npx playwright test --list
```

### Viewing Traces After a Failure

If a test fails, Playwright saves a trace zip. Inspect it visually:

```bash
npx playwright show-trace test-results/<failed-test-folder>/trace.zip
```

Example:
```bash
npx playwright show-trace test-results/ChangePassword-spec-Expired-Token-retry1/trace.zip
```

---

## 5. Environment Profiles

The framework supports `local`, `test`, and `prod` configurations defined in [`src/config/environments.ts`](./src/config/environments.ts). Switch environments using the `ENV` variable.

### PowerShell *(Windows — Default Shell)*

```powershell
# Run against local mock server (default)
$env:ENV="local"; npx playwright test

# Run against staging/test environment
$env:ENV="test"; npx playwright test

# Override Base URL directly
$env:BASE_URL="https://staging-api.example.com"; npx playwright test
```

### Windows CMD

```cmd
set ENV=test
npx playwright test
```

### Linux / macOS / Git Bash

```bash
ENV=test npx playwright test
BASE_URL=https://staging-api.example.com npx playwright test
```

---

## 6. Reusing the Mock Backend

Every `npx playwright test` call starts and stops the mock server automatically. If you are running the same test case many times during debugging, this overhead adds up.

> **Tip:** Run the mock server once in a separate terminal and leave it running. Playwright will detect it and skip the startup step automatically (`reuseExistingServer: true` in `playwright.config.ts`).

**Terminal 1** — Start the mock server:
```bash
npm run mock-server
# Output: Mock auth server listening on port 3000
```

**Terminal 2** — Run any test instantly without waiting for server boot:
```bash
npx playwright test -g "Negative Case - Expired Token"
npx playwright test -g "E2E Password Rotation Flow"
```

---

## 7. Reading Test Reports

### Playwright HTML Report

Opens an interactive browser-based report with pass/fail indicators, timings, and trace links:

```bash
npx playwright show-report
```

Report is saved to: `playwright-report/index.html`

### Winston Application Log

Full debug-level logs (request URL, method, headers, body, response body, timing) are written to:

```
logs/api-test.log
```

> All sensitive fields (`password`, `token`, `Authorization` header values) are automatically masked as `*****` in this file.

### Custom Excel Execution Report

A colour-coded spreadsheet containing per-step status, response time, HTTP status code, and timestamps is written to:

```
reports/execution_report_<timestamp>.xlsx
```

**Columns:**
| Username | Test Case Name | Execution Status | Response Time (ms) | Status Code | Error Message | Timestamp |
|---|---|---|---|---|---|---|

---

## 8. Controlling Retries

Retries are pre-configured in `playwright.config.ts` (`retries: 1` locally, `retries: 2` on CI). Override at the CLI for any run:

```bash
# Disable retries (fast feedback during development)
npx playwright test --retries=0

# Allow 2 retries
npx playwright test --retries=2

# Retry 3 times on a specific test only
npx playwright test -g "Negative Case - Expired Token" --retries=3
```

---

## 9. Parallel vs. Sequential Execution

The default configuration runs **sequentially** (`workers: 1`) because the mock server uses a shared in-memory database. If you connect to a real, stateless backend, you can safely enable parallel workers.

### Default (Sequential)
```bash
npx playwright test --workers=1
```

### Parallel Execution *(Real API / Stateless Backend Only)*
```bash
# 4 parallel workers
npx playwright test --workers=4

# Scale to 50% of available CPU cores automatically
npx playwright test --workers=50%
```

---

## 10. Verbose & Debug Output

### Enable Playwright Internal API Diagnostics
```bash
# PowerShell
$env:DEBUG="pw:api"; npx playwright test

# Linux / macOS
DEBUG=pw:api npx playwright test
```

### Step-by-Step Console Output
```bash
npx playwright test --reporter=list
```

### Compact Single-Line Output *(great for CI logs)*
```bash
npx playwright test --reporter=line
```

### Export Full Results as JSON
```bash
npx playwright test --reporter=json > test-results/results.json
```

### Use Multiple Reporters Simultaneously
```bash
npx playwright test --reporter=list,html
```

---

## 11. Tagging & Filtering Tests

You can annotate individual tests with `@tags` inside the test title string and use `--grep` to filter by them at runtime.

### Add a Tag to a Test
```typescript
// In ChangePassword.spec.ts
test('Negative Case - Expired Token @security @regression', async () => {
  // ...
});
```

### Run by Tag
```bash
# Only security-tagged tests
npx playwright test --grep @security

# Only smoke tests
npx playwright test --grep @smoke

# Only regression tests
npx playwright test --grep @regression

# Exclude slow tests
npx playwright test --grep-invert @slow

# Combine: smoke tests only in the ChangePassword file
npx playwright test src/tests/ChangePassword.spec.ts --grep @smoke
```

---

## 12. Generating an Allure Report *(Optional)*

Allure generates rich HTML reports with graphs, history, and trend analysis.

### Install Dependencies
```bash
npm install -D allure-playwright allure-commandline
```

### Run Tests with Allure Reporter
```bash
npx playwright test --reporter=allure-playwright
```

### Generate & Open the Allure Report
```bash
npx allure generate allure-results --clean -o allure-report
npx allure open allure-report
```

---

## 13. Adding a New Test Case

### Step 1 — Write the test in the spec file

Open [`src/tests/ChangePassword.spec.ts`](./src/tests/ChangePassword.spec.ts) and add inside the relevant `test.describe` block:

```typescript
test('Negative Case - Confirm Password Mismatch @regression', async () => {
  const startTime = Date.now();

  const response = await changePasswordApi.changePassword({
    oldPassword: testUser.currentPassword,
    newPassword:     'Valid@99',
    confirmPassword: 'Mismatch@88'  // Deliberate mismatch
  });

  const elapsed = Date.now() - startTime;
  expect(response.status()).toBe(400);

  const data = await response.json();
  expect(data.error).toContain('do not match');

  ReportManager.addResult({
    username:       testUser.username,
    testCaseName:   'Negative - Confirm Password Mismatch',
    status:         'PASSED',
    statusCode:     response.status(),
    responseTimeMs: elapsed,
    timestamp:      new Date().toISOString()
  });
});
```

### Step 2 — Add mock server support (if testing a new endpoint)

Open [`src/mock/server.ts`](./src/mock/server.ts) and add the Express route handler.

### Step 3 — Add new test users (if needed)

Add rows to `src/data/users.xlsx`:

| Username | CurrentPassword | NewPassword |
|----------|-----------------|-------------|
| user3    | Old@789         | New@789     |

Or re-run the generator script:
```bash
npx ts-node src/utils/generateExcel.ts
```

### Step 4 — Run the new test to verify
```bash
npx playwright test -g "Confirm Password Mismatch"
```

---

## 14. Configuration Reference

| Key | File | Default | Purpose |
|---|---|---|---|
| `BASE_URL` | `.env` | `http://localhost:3000` | Root API URL used by `ApiClient` |
| `LOG_LEVEL` | `.env` | `debug` | Winston verbosity (`debug` / `info` / `warn` / `error`) |
| `ENV` | Shell env | `local` | Selects profile from `src/config/environments.ts` |
| `testDir` | `playwright.config.ts` | `./src/tests` | Directory scanned for `*.spec.ts` files |
| `workers` | `playwright.config.ts` | `1` | Number of parallel test worker processes |
| `retries` | `playwright.config.ts` | `1` local / `2` CI | Automatic retry count on any test failure |
| `fullyParallel` | `playwright.config.ts` | `false` | Run tests within a file in parallel |
| `trace` | `playwright.config.ts` | `on-first-retry` | When to capture Playwright trace zips |
| `webServer.command` | `playwright.config.ts` | `npx ts-node src/mock/server.ts` | Command to launch the mock backend |
| `webServer.url` | `playwright.config.ts` | `http://localhost:3000/api/health` | Health URL polled before tests start |
| `webServer.reuseExistingServer` | `playwright.config.ts` | `true` (local) | Skip re-launch if server already running |

---

## 15. Troubleshooting Reference

| Symptom | Root Cause | Fix |
|---|---|---|
| `Error: No tests found` | Wrong path or grep pattern | Run `npx playwright test --list` to check available test names |
| `webServer failed to start (exit code: 1)` | TypeScript error in `server.ts` | Run `npx tsc` and fix reported compile errors |
| `401 Unauthorized` on positive test | Parallel workers sharing mock DB state | Keep `workers: 1` and `fullyParallel: false` in config |
| `TypeError: context.conditions?.includes is not a function` | Playwright v1.61.x + Node 22 incompatibility | Use `npm install -D @playwright/test@1.45.1` |
| `Excel file not found` | `users.xlsx` was deleted or never generated | Run `npx ts-node src/utils/generateExcel.ts` |
| Log file shows no debug output | `LOG_LEVEL=info` in `.env` | Set `LOG_LEVEL=debug` in `.env` |
| Reports folder is empty | `test.afterAll` hook did not execute | Confirm `afterAll` is at the correct `describe` scope level |
| Port 3000 already in use | A previous mock server instance is still running | Kill the process using: `netstat -ano | findstr :3000` then `taskkill /PID <PID> /F` |

---

## 16. Complete Command Cheat Sheet

```bash
# ═══════════════════════════════════════════════
#  SETUP
# ═══════════════════════════════════════════════
npm install                                          # Install dependencies
npx tsc                                              # Compile TypeScript
npx ts-node src/utils/generateExcel.ts              # Regenerate users.xlsx
npm run mock-server                                  # Start mock server standalone

# ═══════════════════════════════════════════════
#  RUN — FULL SUITE
# ═══════════════════════════════════════════════
npx playwright test                                  # All tests, headless, sequential

# ═══════════════════════════════════════════════
#  RUN — BY FILE
# ═══════════════════════════════════════════════
npx playwright test src/tests/ChangePassword.spec.ts

# ═══════════════════════════════════════════════
#  RUN — BY TEST NAME (GREP)
# ═══════════════════════════════════════════════
npx playwright test -g "E2E Password Rotation Flow"
npx playwright test -g "Negative Validation Scenarios"
npx playwright test -g "Negative Case - Expired Token"
npx playwright test -g "Negative Case - Invalid Old Password"
npx playwright test -g "Negative Case - Unauthorized Token"
npx playwright test -g "Negative Case - Empty Password Fields"
npx playwright test -g "Negative Case - Password Policy Violation"
npx playwright test -g "Negative Case - Invalid User Login"
npx playwright test -g "Negative Case - Missing Required Fields"

# ═══════════════════════════════════════════════
#  RUN — BY LINE NUMBER
# ═══════════════════════════════════════════════
npx playwright test src/tests/ChangePassword.spec.ts:31   # E2E Positive Flow
npx playwright test src/tests/ChangePassword.spec.ts:172  # Invalid Old Password
npx playwright test src/tests/ChangePassword.spec.ts:195  # Empty Password
npx playwright test src/tests/ChangePassword.spec.ts:218  # Policy Violation
npx playwright test src/tests/ChangePassword.spec.ts:242  # Unauthorized Token
npx playwright test src/tests/ChangePassword.spec.ts:266  # Expired Token
npx playwright test src/tests/ChangePassword.spec.ts:290  # Invalid User
npx playwright test src/tests/ChangePassword.spec.ts:312  # Missing Fields

# ═══════════════════════════════════════════════
#  DEBUGGING
# ═══════════════════════════════════════════════
npx playwright test --ui                             # Graphical UI mode
npx playwright test --list                           # Preview available tests
npx playwright test --retries=0                      # Disable retries
npx playwright show-report                           # Open HTML report in browser
npx playwright show-trace <trace.zip>                # Inspect trace file

# ═══════════════════════════════════════════════
#  PARALLELISM & RETRIES
# ═══════════════════════════════════════════════
npx playwright test --workers=1                      # Sequential (default)
npx playwright test --workers=4                      # Parallel (real API only)
npx playwright test --retries=2                      # Override retry count

# ═══════════════════════════════════════════════
#  REPORTERS
# ═══════════════════════════════════════════════
npx playwright test --reporter=list                  # Step-by-step console output
npx playwright test --reporter=line                  # Compact CI-friendly output
npx playwright test --reporter=json                  # JSON output for pipelines
npx playwright test --reporter=list,html             # Multiple reporters at once

# ═══════════════════════════════════════════════
#  ENVIRONMENT SWITCHING (PowerShell)
# ═══════════════════════════════════════════════
$env:ENV="local";  npx playwright test               # Local mock server
$env:ENV="test";   npx playwright test               # Staging environment
$env:ENV="prod";   npx playwright test               # Production environment
$env:BASE_URL="https://api.example.com"; npx playwright test  # Direct URL override

# ═══════════════════════════════════════════════
#  TAGGING
# ═══════════════════════════════════════════════
npx playwright test --grep @smoke                    # Smoke tests only
npx playwright test --grep @regression               # Regression tests only
npx playwright test --grep @security                 # Security tests only
npx playwright test --grep-invert @slow              # Exclude slow tests
```
