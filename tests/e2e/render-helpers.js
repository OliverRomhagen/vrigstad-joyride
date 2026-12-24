import { test as base } from '@playwright/test';

// The game keeps Swedish time (#1677), so a page loaded without ?time= would depend on when the tests run: dark at night,
// Skroten shut. Every page the tests open starts at 10:00 Swedish summer time on 15 July instead, and its clock runs on
// from there at the real pace. Only Date moves: timers, frames and performance.now() keep the browser's own.
const TEST_START_UTC_MS = Date.UTC(2026, 6, 15, 8, 0);

/** Starts every page of `context` at TEST_START_UTC_MS; for a context a test makes itself, before its first page. */
export async function fixClock(context) {
  await context.addInitScript(startMs => {
    const RealDate = Date,
      offset = startMs - RealDate.now();
    class TestDate extends RealDate {
      constructor(...args) {
        if (args.length) super(...args);
        else super(RealDate.now() + offset);
      }
      static now() {
        return RealDate.now() + offset;
      }
    }
    globalThis.Date = TestDate;
  }, TEST_START_UTC_MS);
}

/** Playwright's test, with every page on the fixed clock above. */
export const test = base.extend({
  context: async ({ context }, use) => {
    await fixClock(context);
    await use(context);
  },
});

// Shared by the browser regression tests; attach before navigation.
export function watchErrors(page) {
  const errors = [];
  page.on('console', m => {
    if (m.type() !== 'error' && !/WebGL.*(error|INVALID|lost)|GL_INVALID|THREE.WebGLProgram/i.test(m.text())) return;
    // A third-party outage is not our bug; failed loads from our own origin, the fonts included, still count.
    const url = m.location().url;
    if (m.text().startsWith('Failed to load resource') && url && new URL(url).origin !== new URL(page.url()).origin)
      return;
    errors.push(m.text());
  });
  page.on('pageerror', e => errors.push(String(e)));
  return errors;
}

// The game paints between its setup steps (#542), so goto returns before the test hook exists: it comes at the end of the
// setup, after the renderer. Waits for the hook, or for the fail screen a page that can't draw shows instead of it.
export const hookReady = page =>
  page.waitForFunction(() => window.__joyride || document.getElementById('fail')?.checkVisibility(), undefined, {
    polling: 100, // not on frames, which a test may hold
  });
