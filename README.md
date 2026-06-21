# Standalone Change Password API Automation Framework

An enterprise-grade, standalone API automation framework built with **Playwright** and **TypeScript** to automate and validate the Change Password flow. The framework is completely data-driven, independent, secure, and includes a built-in mock server for seamless local execution.

---

## Architecture & Directory Structure

```text
change-password-api-framework/
├── src/
│   ├── api/
│   │   ├── ApiClient.ts             # Base Playwright APIRequestContext wrapper (with logging & tokens)
│   │   ├── LoginAPI.ts              # Service layer for authentication
│   │   └── ChangePasswordAPI.ts     # Service layer for password changes
│   │
│   ├── models/                      # TypeScript Request/Response models
│   │   ├── LoginRequest.ts
│   │   ├── LoginResponse.ts
│   │   └── ChangePasswordRequest.ts
│   │
│   ├── utils/
│   │   ├── ExcelReader.ts           # Utility to parse users from users.xlsx
│   │   ├── Logger.ts                # Winston logger with automated security data masking
│   │   ├── ConfigManager.ts         # Loads environment configs (.env & overrides)
│   │   └── ReportManager.ts         # Aggregates test run results & exports Excel reports
│   │
│   ├── data/
│   │   └── users.xlsx               # Excel test credentials spreadsheet
│   │
│   ├── config/
│   │   └── environments.ts          # Defines local, test, and production configs
│   │
│   ├── mock/
│   │   └── server.ts                # Express-based mock server mimicking auth endpoints
│   │
│   └── tests/
│       └── ChangePassword.spec.ts   # E2E Positive and Negative test suites
│
├── reports/                         # Excel reports folder
├── logs/                            # Console and file output folder (api-test.log)
├── .env                             # Environment variables
├── playwright.config.ts             # Playwright configuration
├── package.json
└── tsconfig.json
```

---

## Features

- **Built-in Mock Server**: Plugs directly into Playwright's `webServer` block. Running tests will automatically spin up the mock Express backend, check its health, execute the requests, and gracefully terminate it afterwards.
- **Data-Driven Excel Integration**: Dynamically reads multiple test accounts from `src/data/users.xlsx` using `exceljs`.
- **Advanced API Client**: Extends Playwright's native `APIRequestContext` with custom headers, Bearer tokens, request/response tracking, elapsed duration logs, and central exception handling.
- **Secure Logging**: Utilizes a customized `Winston` logging system that writes to both console and `logs/api-test.log`. Sensitive details (passwords, JWT tokens, header values) are automatically masked (`*****`).
- **Comprehensive Reporting**: Generates standard Playwright HTML reports alongside a custom Excel Execution Report (`reports/execution_report_<timestamp>.xlsx`) with colorized, bold indicators for success/failures.
- **Self-Cleaning Spec**: In positive cases, after validating login with the rotated password, the spec automatically restores the user's password to its original state so that tests remain repeatable.

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Test Suite
This single command spins up the mock server, parses the Excel sheet, runs all specs (positive & negative), creates reports/logs, and shuts down the server:
```bash
npx playwright test
```

### 3. Run Mock Server Separately (Optional)
If you want to run the mock server independently for manual testing:
```bash
npm run mock-server
```

---

## Test Validation Coverage

### Positive Scenarios
- **Login API Validation**: Verifies code 200 and successful generation of access/refresh tokens.
- **Change Password API Validation**: Verifies code 200 and success message with token-based headers.
- **Login Verification**: Ensures login works only with the new credentials post-rotation.

### Negative Scenarios
- **Invalid Old Password**: Verifies error payload when password rotation is requested with an incorrect current password.
- **Empty Password**: Validates error payloads when password rotation is requested with empty parameters.
- **Password Policy Violation**: Rejects passwords that do not meet policy rules (must be at least 6 characters, contain at least one digit and one special symbol).
- **Unauthorized Token**: Validates error when access token header is invalid or missing.
- **Expired Token**: Validates rejection of expired Bearer tokens.
- **Invalid User Login**: Validates login rejection for nonexistent users.
- **Missing Required Fields**: Validates payload schema constraints.

---

## Configuration & Environment Switching

The framework supports switching configurations by modifying the `.env` file or defining `ENV` in your shell environment:

```env
# Supported environments: local | test | prod (see src/config/environments.ts)
ENV=local
BASE_URL=http://localhost:3000
LOG_LEVEL=debug
```

To run against a staging/test environment directly from the CLI:
```bash
$env:ENV="test"; npx playwright test
```
