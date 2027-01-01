import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Loader, LoadNeed } from '#game/sim/loader';

// the view mounts the fill and the sign; the tests read its state, not what the components draw
vi.mock('svelte', async importOriginal => ({
  ...(await importOriginal<typeof import('svelte')>()),
  mount: () => ({}),
}));
vi.mock('#game/ui/LoadingSign.svelte', () => ({ default: {} }));
vi.mock('#game/ui/StartFill.svelte', () => ({ default: {} }));

const { LoadingView } = await import('#game/ui/loading.svelte');

// a view over a real loader, with Start as a stand-in button and the game's started flag as the test sets it
function setup() {
  const loader = new Loader();
  const game = { started: false };
  const go = {
    parentElement: {},
    textContent: '',
    toggleAttribute() {},
  } as unknown as HTMLButtonElement;
  const view = new LoadingView(loader, {
    go,
    plates: {} as HTMLElement,
    isStarted: () => game.started,
    rnd: () => 0.5,
  });
  return { loader, game, view };
}

describe('LoadingView', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('document', { hidden: false });
    vi.stubGlobal('requestAnimationFrame', (paint: () => void) => setTimeout(paint, 16));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('holds a failure that waited for Start until the HUD has painted, even when the loader changes before then', async () => {
    const { loader, game, view } = setup();
    loader.add('church', { line: 'Church', need: LoadNeed.OPTIONAL }).fail('No church');
    const cars = loader.counter('cars', { line: 'Cars', need: LoadNeed.OPTIONAL }, 'No cars');
    expect(view.failure).toBeNull();

    // the game's own flag is set before the view hears of Start, as loop.startGame does
    game.started = true;
    view.started();
    cars.ask(); // the loader changes in the same frame
    expect(view.failure).toBeNull();

    await vi.advanceTimersByTimeAsync(20); // the frame paints
    expect(view.failure).toBe('No church');
  });

  it('keeps a failure before Start hidden however long the start screen stays up', async () => {
    const { loader, view } = setup();
    loader.add('church', { line: 'Church', need: LoadNeed.OPTIONAL }).fail('No church');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(view.failure).toBeNull();
  });

  it('shows a failure after the paint at once, and the next one 6 s behind it', async () => {
    const { loader, game, view } = setup();
    game.started = true;
    view.started();
    await vi.advanceTimersByTimeAsync(20);

    loader.add('church', { line: 'Church', need: LoadNeed.OPTIONAL }).fail('No church');
    expect(view.failure).toBe('No church');
    loader.add('lake', { line: 'Lake', need: LoadNeed.OPTIONAL }).fail('No lake');
    expect(view.failure).toBe('No church');

    await vi.advanceTimersByTimeAsync(5999);
    expect(view.failure).toBe('No church');
    await vi.advanceTimersByTimeAsync(1);
    expect(view.failure).toBe('No lake');
    await vi.advanceTimersByTimeAsync(6000);
    expect(view.failure).toBeNull();
  });
});
