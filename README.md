# Windows Style Chart Component

Reusable, lightweight chart component that mimics the Windows Task Manager style. Built with TypeScript and HTML5 Canvas.

## Features

- **Real-time Visualization:** Smoothly updates with new data points.
- **Historical Data:** Displays a history of CPU usage over time.
- **Customizable:** Configure colors, grid lines, and update intervals.
- **High Performance:** Optimized canvas rendering for efficiency.
- **TypeScript Support:** Fully typed for excellent developer experience.

## Requirements

- Node.js >= 24.0.0 (development and CI use Node.js 26)
- pnpm (latest stable)

## Installation

```bash
pnpm install
```

## Usage

Import the `NTChart` component and initialize it with an HTML Canvas element.

```typescript
import {NTChart} from 'windows_style_cpu_usage_chart_component';

const canvas = document.getElementById('myCanvas') as HTMLCanvasElement;
const chart = new NTChart(canvas);

// Update with new data (0-100)
chart.update(45);
```

## Development

### Prerequisites

- Node.js 26 (package supports Node.js >= 24.0.0)
- Latest stable pnpm
- Playwright Chromium browser for browser tests: `pnpm exec playwright install chromium` (CI installs it with `--with-deps`)

### Scripts

- **Development Server:** `pnpm run dev`
- **Build:** `pnpm run build`
- **Preview Build:** `pnpm run preview`
- **Test:** `pnpm run test`
- **Test with Coverage:** `pnpm run test:coverage`
- **Test UI:** `pnpm run test:ui`
- **Type Check:** `pnpm run typecheck`
- **Lint:** `pnpm run lint`
- **Knip:** `pnpm run knip`
- **Format:** `pnpm run format`
- **Format Check:** `pnpm run format:check`
- **Verify:** `pnpm run verify` (typecheck, lint, knip, format check, build, and coverage)

Coverage thresholds match the development baseline: 90% statements, 90% lines, 90% functions, and 75% branches.

## Project Structure

- `src/lib/`: Chart components (`NTChart`, `HistoryChart`, `RealTimeGauge`) and logging adapter.
- `src/test-harness/`: Browser demo harness for the chart components.
- `tests/`: Unit and browser tests.
- `dist/`: Compiled JavaScript and declaration output.

## License

MIT © Dieter Oberkofler
