import { defineConfig } from '@playwright/test';

// Smoke tests run against the built pages in dist/ (pnpm run build first), served the way GitHub Pages serves them.
// Set E2E_PORT per worktree when running several at once, so a run never reuses another worktree's server.
const PORT = Number(process.env.E2E_PORT) || 8043;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true, // every test loads its own page, so spread them over the workers, not one file per worker
  // One worker locally: WebGL in software, or on a Mac's GPU, stalls a laptop on more and fails tests from load alone. CI keeps
  // Playwright's default and splits the suite over runners instead (.github/workflows/e2e.yml).
  workers: process.env.CI ? undefined : 1,
  timeout: 120_000, // headless WebGL (SwiftShader in CI) renders only a few frames a second
  expect: {
    timeout: 30_000,
  },
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0, // do not fail a PR on one flaky run; the fonts no longer load from a CDN (#75), so try 0 next
  reporter: process.env.CI
    ? [
        [
          'github',
        ],
        [
          'list',
        ],
      ]
    : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: {
      width: 1280,
      height: 720,
    },
    trace: 'retain-on-failure', // not 'on-first-retry': a test that fails and then passes on its retry would lose the failed try's trace, the one that explains a flake (#2311)
    screenshot: 'only-on-failure', // the tests take one screenshot of each page by hand, for the e2e-screenshots artifact (#275)
    // Software WebGL by default, so a local run takes the same render path as CI (which has no GPU). E2E_GPU=1 draws on a
    // Mac's GPU instead, about 5x faster locally; CI stays the reference run. It hides WebGPU's adapter, which headless
    // Chromium has on a Mac's GPU, so the game takes CI's path there too: the WebGPU renderer's WebGL 2 fallback, which the
    // tests that read the WebGL context or lose it expect.
    launchOptions: {
      args: process.env.E2E_GPU
        ? [
            '--use-angle=metal',
            '--disable-features=WebGPUService',
          ]
        : [
            '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
          ],
    },
  },
  webServer: {
    command: `python3 -m http.server ${PORT} --bind 127.0.0.1 --directory dist`,
    url: `http://127.0.0.1:${PORT}/play/`,
    reuseExistingServer: !process.env.CI,
  },
});
