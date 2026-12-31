# Agent Guide - Chart Component

This document provides instructions for agentic coding agents operating in this repository. Follow these guidelines to maintain code quality and consistency.

## Commands

Use pnpm for all dependency management and scripts.

### Build & Typecheck

- **Install:** `pnpm install --frozen-lockfile`
- **Typecheck:** `pnpm run typecheck` (runs `tsc --noEmit` and `tsc -p tsconfig.test.json`)
- **Build:** `pnpm run build` (Vite bundle and TypeScript declarations)
- **Preview build:** `pnpm run preview`

### Lint, Knip & Format

- **Lint:** `pnpm run lint` (runs `oxlint` with type-aware linting)
- **Knip:** `pnpm run knip` (unused files, exports, and dependencies)
- **Format:** `pnpm run format` (runs `oxfmt --write`)
- **Format check:** `pnpm run format:check` (runs `oxfmt --check`)

### Test

This project uses **Vitest 5** with browser mode in headless Chromium via Playwright.

- **Install test browser:** `pnpm exec playwright install chromium` (CI uses `--with-deps`)
- **Run all tests:** `pnpm run test`
- **Run a single test file:** `pnpm exec vitest run path/to/file.test.ts`
- **Watch mode:** `pnpm exec vitest path/to/file.test.ts`
- **Coverage:** `pnpm run test:coverage`
- **UI Mode:** `pnpm run test:ui`

Coverage thresholds are 90% statements, 90% lines, 90% functions, and 75% branches.

### Verification

- **Full check:** `pnpm run verify` runs typecheck, lint, knip, format check, build, and tests with coverage. Ensure this passes before submitting.

---

## Code Style Guidelines

### Types & Naming

- **Use `type` instead of `interface`:** Enforced by Oxlint (`typescript/consistent-type-definitions`).
- **Naming conventions:**
  - Files: `kebab-case.ts` for logic, `PascalCase.ts` for components/classes (e.g., `NTChart.ts`).
  - Classes: `PascalCase`.
  - Variables and functions: `camelCase`.
  - Constants: `camelCase` for local values, `UPPER_SNAKE_CASE` for module constants.
  - Private members: use TypeScript `private`; do not prefix identifiers with `_`.
- **Strict typing:** Avoid `any` and unsafe type operations.
- **Explicit accessibility:** Mark class members explicitly (`public`, `private`).
- **Unused variables:** Prefix intentionally unused parameters with `_`.

### Imports

- **ES modules:** The project uses `"type": "module"` in `package.json`.
- **Inline type specifiers:** Use `import {type Foo, bar} from './module'`; avoid separate `import type` statements.
- **Named exports only:** Do not use default exports.

### Formatting

Oxfmt is the sole formatter (`.oxfmt` configuration in `oxfmt.config.ts` inherits `oxc.config.ts`):

- `printWidth`: 160
- `useTabs`: true
- `singleQuote`: true
- `bracketSpacing`: false
- CSS files use double quotes

### TypeScript Strictness

The project enforces strict TypeScript settings (`tsconfig.json`), including:

- `strict: true`
- `noUnusedLocals: true`
- `noUnusedParameters: true`
- `noImplicitReturns: true`
- `noFallthroughCasesInSwitch: true`
- `noUncheckedIndexedAccess: true`
- `noImplicitOverride: true`
- `noPropertyAccessFromIndexSignature: true`
- `exactOptionalPropertyTypes: true`
- `allowUnreachableCode: false`
- `allowUnusedLabels: false`
- `forceConsistentCasingInFileNames: true`

`tsconfig.json` covers browser source; `tsconfig.test.json` covers tests and configuration files; `tsconfig.build.json` emits declarations into `dist/`.

### Error Handling

- Throw descriptive `Error` objects for unexpected states (e.g., `throw new Error('Failed to get 2D context')`).
- Use `try...catch` for potentially failing parsing or DOM operations.
- Handle promise rejections properly (`promise/*` rules are enforced).

### JSDoc

- Use JSDoc for classes, public methods, and exported functions.
- Omit types in JSDoc (`jsdoc/require-param-type` and `jsdoc/require-returns-type` are disabled) because TypeScript supplies them.
- Focus on describing *why* and *what* the parameters do.
- Keep descriptions concise and meaningful.

---

## Architecture

### Component Structure

- **Public API:** `src/lib/NTChart.ts` exports the `NTChart` class; the package entry builds to `dist/chart.js` and `dist/NTChart.d.ts`.
- **Sub-components:** `src/lib/RealTimeGauge.ts` and `src/lib/HistoryChart.ts` provide specialized rendering.
- **Logger adapter:** `src/lib/logger.ts` is the single console boundary for debug and warning output.
- **Browser harness:** `src/test-harness/` wires the chart components into the demo page (`index.html`).

### Canvas Rendering

- Uses the HTML5 Canvas API for rendering.
- **High-DPI support:** Scale the context with `devicePixelRatio` for sharp rendering on retina displays.
- **Device pixel ratio formula:** `width * devicePixelRatio` for canvas dimensions and context scaling.

### DOM Integration

- `NTChart` takes an existing `HTMLCanvasElement` (not a container div).
- The class manages the canvas element but does not create it.

---

## Testing Patterns

### Test Files

- Location: `tests/` directory mirroring `src/` with the `.test.ts` suffix.
- Naming: `ComponentName.test.ts` (e.g., `NTChart.test.ts`).

### Test Setup

- Use Vitest 5 with browser mode (headless Chromium via `@vitest/browser-playwright`).
- Assertions and mocks use explicit Vitest imports.

### DOM Tests

- Clean up after each test: `document.body.innerHTML = ''` and `localStorage.clear()` where applicable.
- Reset mocks and timers between tests when using time-dependent code.

### Testing Private Members

- Access private class members via a typed cast when behavior is only observable internally:
  `(chart as unknown as {resize: () => void}).resize()`

### Mocking

- Use `vi.spyOn` for method spying.
- Use `vi.mock` for module mocking and typed `vi.fn<Signature>()` for mock functions.

---

## Tooling Configuration

- **`oxc.config.ts`:** Shared strict Oxlint and Oxfmt baseline (correctness, nursery, pedantic, perf, restriction, style, suspicious categories; type-aware linting and type checking enabled; complexity limits).
- **`oxlint.config.ts`:** Project-specific overrides. Approved exceptions:
  - `src/lib/logger.ts` disables `eslint/no-console` because it is the single logger adapter for debug output.
  - Test files disable Vitest padding aggregate rules and `eslint/max-lines-per-function`, because a `describe` callback is a container for independent test cases and file size remains bounded by `eslint/max-lines`.
- **`oxfmt.config.ts`:** Project-specific Oxfmt overrides.
- **`knip.config.ts`:** Entry points, project files, and test configuration for unused-code analysis.
- **`vitest.config.ts`:** Browser test configuration, V8 coverage, and thresholds.
- **`vite.config.ts`:** Library build configuration; declarations are emitted by `tsc -p tsconfig.build.json`.

---

## Development Notes

### Node Version

- Package engines: Node.js >= 24.0.0.
- Development runtime and CI: Node.js 26.

### Project Structure

```text
src/
  lib/
    NTChart.ts
    RealTimeGauge.ts
    HistoryChart.ts
    logger.ts
  test-harness/
    index.ts
    chart-factory.ts
    event-handlers.ts
    resize-manager.ts
    state.ts
    types.ts
    constants.ts
tests/
  lib/
  test-harness/
```

### Quick Reference

- Run full verification: `pnpm run verify`
- Fix formatting: `pnpm run format`
- Add new feature: create component logic in `src/lib/`, tests in `tests/`, and export from `NTChart.ts` when public.
