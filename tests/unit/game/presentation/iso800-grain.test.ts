import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  cameraMoved,
  FilmGrain,
  GRAIN_STILL_UPDATES_PER_SECOND,
  GRAIN_TILE_SIZE,
  GRAIN_UPDATES_PER_SECOND,
  grainKeyframes,
  grainPixels,
} from '#game/presentation/iso800-grain';

describe('ISO 800 presentation texture', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('allocates nothing when switched off', () => {
    vi.stubGlobal('document', {
      createElement: vi.fn(() => {
        throw new Error('allocation');
      }),
    });
    const grain = new FilmGrain({} as HTMLElement, 0);
    expect(grain.enabled).toBe(false);
    expect(() => grain.dispose()).not.toThrow();
  });

  it('uses bounded deterministic independent discrete offsets', () => {
    const frames = grainKeyframes();
    expect(frames).toEqual(grainKeyframes());
    expect(new Set(frames.map(frame => frame.backgroundPosition)).size).toBe(frames.length);
    for (const frame of frames) {
      expect(frame.easing).toBe('steps(1, end)');
      const offsets = String(frame.backgroundPosition).match(/\d+/g)!.map(Number);
      expect(offsets.every(value => value >= 0 && value < 362)).toBe(true);
    }
  });

  it('holds still until the game starts, then boils slowly while still, at full rate while moving, and cleans up on disposal', () => {
    const cancel = vi.fn(),
      remove = vi.fn();
    const animation = { cancel, playbackRate: 1 };
    const animate = vi.fn(() => animation);
    const still = GRAIN_STILL_UPDATES_PER_SECOND / GRAIN_UPDATES_PER_SECOND;
    const layer = { style: {}, setAttribute: vi.fn(), animate, remove };
    const motion = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', () => motion);
    vi.stubGlobal('document', {
      createElement: (tag: string) =>
        tag === 'canvas'
          ? {
              getContext: () => ({
                createImageData: () => ({ data: new Uint8ClampedArray(256 ** 2 * 4) }),
                putImageData: vi.fn(),
              }),
              toDataURL: () => 'data:image/png;base64,test',
            }
          : layer,
    });
    const grain = new FilmGrain({ append: vi.fn() } as unknown as HTMLElement, 1);
    expect(grain.enabled).toBe(true);
    expect(animate).not.toHaveBeenCalled(); // on the title screen it holds still: its switch can't be reached there
    grain.start();
    expect(animate).toHaveBeenCalledOnce();
    expect(animation.playbackRate).toBeCloseTo(still);
    grain.setMoving(true);
    expect(animation.playbackRate).toBe(1);
    grain.setMoving(false);
    expect(animation.playbackRate).toBeCloseTo(still);
    const listener = motion.addEventListener.mock.calls[0][1] as () => void;
    motion.matches = true;
    listener();
    expect(cancel).toHaveBeenCalledOnce();
    motion.matches = false;
    listener();
    expect(animate).toHaveBeenCalledTimes(2);
    grain.dispose();
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(motion.removeEventListener).toHaveBeenCalledWith('change', listener);
    listener();
    expect(animate).toHaveBeenCalledTimes(2);
    expect(remove).toHaveBeenCalledOnce();
  });

  it('scales its strength by the amount, takes the layer away at 0 and makes it again from the same texture', () => {
    const layers: { style: Record<string, string>; remove: () => void }[] = [];
    const toDataURL = vi.fn(() => 'data:image/png;base64,test');
    const append = vi.fn();
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag === 'canvas')
          return {
            getContext: () => ({
              createImageData: () => ({ data: new Uint8ClampedArray(256 ** 2 * 4) }),
              putImageData: vi.fn(),
            }),
            toDataURL,
          };
        const layer = { style: {}, setAttribute: vi.fn(), remove: vi.fn() };
        layers.push(layer);
        return layer;
      },
    });
    const grain = new FilmGrain({ append } as unknown as HTMLElement, 0.3);
    expect(Number(layers[0].style.opacity)).toBeCloseTo(0.12); // 30% of the lab's 0.4
    grain.amount = 1;
    expect(Number(layers[0].style.opacity)).toBeCloseTo(0.4);
    grain.amount = 2; // held at full strength
    expect(Number(layers[0].style.opacity)).toBeCloseTo(0.4);
    grain.amount = 0;
    expect(grain.enabled).toBe(false);
    expect(layers[0].remove).toHaveBeenCalledOnce();
    grain.amount = 0.5;
    expect(grain.enabled).toBe(true);
    expect(layers).toHaveLength(2);
    expect(Number(layers[1].style.opacity)).toBeCloseTo(0.2);
    expect(append).toHaveBeenCalledTimes(2);
    expect(toDataURL).toHaveBeenCalledOnce(); // the texture is drawn once, however often it's switched
  });

  it('tries to draw the texture only once when the page has no 2D canvas', () => {
    const getContext = vi.fn(() => null);
    vi.stubGlobal('document', { createElement: () => ({ getContext }) });
    const grain = new FilmGrain({ append: vi.fn() } as unknown as HTMLElement, 0.5);
    grain.amount = 0;
    grain.amount = 1;
    expect(grain.enabled).toBe(false);
    expect(grain.amount).toBe(1);
    expect(getContext).toHaveBeenCalledOnce();
  });

  it('counts the camera as still below a millimetre and a tenth of a milliradian per frame', () => {
    const at = { x: 10, y: 2, z: -5 },
      level = { x: 0, y: 0, z: 0, w: 1 };
    const turned = (rad: number) => ({ x: 0, y: Math.sin(rad / 2), z: 0, w: Math.cos(rad / 2) });
    expect(cameraMoved(at, level, at, level)).toBe(false);
    expect(cameraMoved(at, level, { ...at, x: 10.0005 }, level)).toBe(false); // the chase camera still easing in
    expect(cameraMoved(at, level, { ...at, x: 10.01 }, level)).toBe(true);
    expect(cameraMoved(at, level, at, turned(5e-5))).toBe(false);
    expect(cameraMoved(at, level, at, turned(1e-3))).toBe(true);
    expect(cameraMoved(at, level, at, { x: 0, y: 0, z: 0, w: -1 })).toBe(false); // the same rotation, sign flipped
  });

  it('produces repeatable, neutral monochrome texture with visible fine variation and clusters', () => {
    const pixels = grainPixels();
    expect(pixels).toEqual(grainPixels());
    expect(pixels.length).toBe(GRAIN_TILE_SIZE ** 2 * 4);
    let mean = 0,
      square = 0,
      adjacent = 0,
      distant = 0;
    for (let y = 0; y < GRAIN_TILE_SIZE; y++) {
      for (let x = 0; x < GRAIN_TILE_SIZE; x++) {
        const i = (y * GRAIN_TILE_SIZE + x) * 4;
        expect(pixels[i]).toBe(pixels[i + 1]);
        expect(pixels[i]).toBe(pixels[i + 2]);
        expect(pixels[i + 3]).toBeGreaterThan(0);
        const value = pixels[i] - 127.5;
        mean += pixels[i];
        square += value * value;
        adjacent += value * (pixels[(y * GRAIN_TILE_SIZE + ((x + 1) % GRAIN_TILE_SIZE)) * 4] - 127.5);
        distant += value * (pixels[(y * GRAIN_TILE_SIZE + ((x + 64) % GRAIN_TILE_SIZE)) * 4] - 127.5);
      }
    }
    const count = GRAIN_TILE_SIZE ** 2;
    expect(mean / count).toBeGreaterThan(124);
    expect(mean / count).toBeLessThan(131);
    expect(Math.sqrt(square / count)).toBeGreaterThan(20);
    expect(Math.sqrt(square / count)).toBeLessThan(40);
    expect(adjacent / count).toBeGreaterThan(distant / count + 10);
  });
});
