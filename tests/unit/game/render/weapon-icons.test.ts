import { beforeAll, describe, expect, it, vi } from 'vitest';
import { AmmoId } from '#game/sim/ammo';
import { GUN_BUILDS, NAMED_BUILDS } from '#game/sim/gun-builds';
import { SHOVEL } from '#game/sim/shovel';
import { WeaponId } from '#game/sim/weapon-id';

// weapon-icons.ts builds with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D context
// draws nothing, as gun-preview.test.ts does
let icons: typeof import('#game/render/weapon-icons');
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  icons = await import('#game/render/weapon-icons');
});

describe('iconSideM', () => {
  it('leaves a tenth of the side round a square outline', () => {
    // a square's diagonal over 0.85 of the tile's is the larger: 1 / 0.85
    expect(icons.iconSideM(1, 1)).toBeCloseTo(1 / 0.85);
  });

  it('fits a long gun by its length', () => {
    // 1 m long, 0.1 m tall: the length over 0.9 beats the diagonal (√1.01 / (0.85 √2) ≈ 0.836)
    expect(icons.iconSideM(1, 0.1)).toBeCloseTo(1 / 0.9);
    expect(icons.iconSideM(0.1, 1)).toBeCloseTo(1 / 0.9);
  });

  it('grows in step with the outline', () => {
    expect(icons.iconSideM(0.8, 0.3)).toBeCloseTo(2 * icons.iconSideM(0.4, 0.15));
  });
});

describe('iconPx', () => {
  it("draws the tile at the screen's pixel ratio, up to the cap", () => {
    expect(icons.iconPx(1)).toBe(40);
    expect(icons.iconPx(2)).toBe(80);
    expect(icons.iconPx(1.5)).toBe(60);
    expect(icons.iconPx(4)).toBe(icons.ICON_MAX_PX);
    expect(icons.iconPx(0)).toBe(40); // a ratio the page can't tell
  });
});

describe('iconKey', () => {
  const pickadoll = GUN_BUILDS[WeaponId.PICKADOLL];

  it("keys a gun by its model's key and the picture's size", () => {
    expect(icons.iconKey(WeaponId.PICKADOLL, pickadoll, 80)).toBe(icons.iconKey(WeaponId.PICKADOLL, pickadoll, 80));
    expect(icons.iconKey(WeaponId.PICKADOLL, pickadoll, 80)).not.toBe(icons.iconKey(WeaponId.PICKADOLL, pickadoll, 40));
  });

  it('tells two builds of one gun apart, ammo included', () => {
    if (!pickadoll) throw new Error('no build');
    expect(icons.iconKey(WeaponId.PICKADOLL, { ...pickadoll, ammo: AmmoId.PANG }, 80)).not.toBe(
      icons.iconKey(WeaponId.PICKADOLL, pickadoll, 80),
    );
  });

  it('keys an item with no build by its id', () => {
    expect(icons.iconKey(SHOVEL.id, undefined, 40)).toBe('shovel@40');
  });
});

describe('IconCache', () => {
  const hagel = GUN_BUILDS[WeaponId.HAGELBOSSA],
    trimmaren = NAMED_BUILDS[0].build;

  function cacheWith(revoked: string[]) {
    const cache = new icons.IconCache(url => revoked.push(url));
    const pictures = new Map<string, Promise<string | null>>(); // the latest ask under each key
    const put = (item: string, build: typeof hagel, px: number, isOwnBuild: boolean) => {
      const key = icons.iconKey(item, build, px),
        picture = Promise.resolve(null);
      pictures.set(key, picture);
      cache.put(key, item, icons.iconModelKey(item, build), isOwnBuild, picture);
      return key;
    };
    const settle = (key: string, url: string | null) =>
      cache.settle(key, pictures.get(key) ?? Promise.resolve(null), url);
    return { cache, put, settle };
  }

  it('holds a picture once it is drawn', () => {
    const { cache, put, settle } = cacheWith([]);
    const key = put(WeaponId.HAGELBOSSA, hagel, 40, false);
    expect(cache.get(key)).toBeDefined();
    expect(cache.now(key)).toBeNull();
    expect(settle(key, 'blob:a')).toBe(true);
    expect(cache.now(key)).toBe('blob:a');
  });

  it("drops a refitted build's pictures for the next build's, and revokes them", () => {
    const revoked: string[] = [];
    const { cache, put, settle } = cacheWith(revoked);
    if (!hagel) throw new Error('no build');
    const first = put(WeaponId.HAGELBOSSA, trimmaren, 40, true),
      firstBig = put(WeaponId.HAGELBOSSA, trimmaren, 80, true); // another size of the same build stays
    settle(first, 'blob:first');
    settle(firstBig, 'blob:first-big');
    expect(revoked).toEqual([]);
    const next = put(WeaponId.HAGELBOSSA, { ...trimmaren, ammo: AmmoId.PANG }, 40, true);
    expect(cache.get(first)).toBeUndefined();
    expect(cache.get(firstBig)).toBeUndefined();
    expect(revoked.sort()).toEqual(['blob:first', 'blob:first-big']);
    expect(cache.get(next)).toBeDefined();
  });

  it("keeps a gun's default build and other guns' builds through a refit", () => {
    const revoked: string[] = [];
    const { cache, put } = cacheWith(revoked);
    const standard = put(WeaponId.HAGELBOSSA, hagel, 40, false),
      other = put(WeaponId.PICKADOLL, { ...trimmaren }, 40, true);
    put(WeaponId.HAGELBOSSA, trimmaren, 40, true);
    expect(cache.get(standard)).toBeDefined();
    expect(cache.get(other)).toBeDefined();
    expect(revoked).toEqual([]);
  });

  it('tells a picture that came out as none from one still being drawn', () => {
    const { cache, put, settle } = cacheWith([]);
    const drawing = put(WeaponId.HAGELBOSSA, hagel, 40, false),
      none = put(WeaponId.GRANAT, undefined, 40, false);
    settle(none, null);
    expect(cache.isNone(drawing)).toBe(false);
    expect(cache.isNone(none)).toBe(true);
    settle(drawing, 'blob:hagel');
    expect(cache.isNone(drawing)).toBe(false);
  });

  it('forgets a picture whose context was lost, so it is asked for anew', () => {
    const { cache, put } = cacheWith([]);
    const key = put(WeaponId.HAGELBOSSA, hagel, 40, false);
    cache.forget(key);
    expect(cache.get(key)).toBeUndefined();
  });

  it('says a picture dropped while it was drawn is for the caller to revoke', () => {
    const { put, settle } = cacheWith([]);
    const first = put(WeaponId.HAGELBOSSA, trimmaren, 40, true);
    put(WeaponId.HAGELBOSSA, { ...trimmaren, ammo: AmmoId.PANG }, 40, true);
    expect(settle(first, 'blob:late')).toBe(false);
  });

  it("leaves a newer ask under the same key alone when an older one's drawing settles", () => {
    const { cache, put } = cacheWith([]);
    const key = icons.iconKey(WeaponId.HAGELBOSSA, trimmaren, 40),
      older = Promise.resolve(null);
    cache.put(key, WeaponId.HAGELBOSSA, icons.iconModelKey(WeaponId.HAGELBOSSA, trimmaren), true, older);
    put(WeaponId.HAGELBOSSA, { ...trimmaren, ammo: AmmoId.PANG }, 40, true); // a refit drops it ...
    put(WeaponId.HAGELBOSSA, trimmaren, 40, true); // ... and one back asks for it anew
    expect(cache.settle(key, older, 'blob:old')).toBe(false);
    expect(cache.isNone(key)).toBe(false);
    expect(cache.now(key)).toBeNull();
  });
});

describe('WeaponIcons', () => {
  const trimmaren = NAMED_BUILDS[0].build,
    pang = { ...trimmaren, ammo: AmmoId.PANG };

  // idle moments run when the test says, and the drawing is a spy that draws nothing
  function iconsWithIdle() {
    vi.stubGlobal('devicePixelRatio', 1);
    const idle: (() => void)[] = [];
    const pictures = new icons.WeaponIcons(next => idle.push(next));
    // biome-ignore lint/suspicious/noExplicitAny: draw is private, and spied on to see which jobs reach it
    const draw = vi.spyOn(pictures as any, 'draw').mockReturnValue(null);
    const runIdle = () => {
      while (idle.length) idle.shift()?.();
    };
    const runOneIdle = () => idle.shift()?.();
    return { pictures, draw, runIdle, runOneIdle };
  }

  it('answers with the same promise every time once there are no pictures', () => {
    const { pictures } = iconsWithIdle();
    // biome-ignore lint/suspicious/noExplicitAny: isBroken is private; set as no WebGL would set it
    (pictures as any).isBroken = true;
    expect(pictures.want(WeaponId.HAGELBOSSA, trimmaren)).toBe(pictures.want(WeaponId.HAGELBOSSA, pang));
  });

  it("doesn't draw a build a refit dropped while it waited", async () => {
    const { pictures, draw, runIdle } = iconsWithIdle();
    const first = pictures.want(WeaponId.HAGELBOSSA, trimmaren);
    pictures.want(WeaponId.HAGELBOSSA, pang);
    runIdle();
    expect(await first).toBeNull();
    expect(draw).toHaveBeenCalledTimes(1);
    expect(draw.mock.calls[0][0]).toMatchObject({ build: pang });
  });

  it('draws a build once when a refit goes back to it before it was drawn', () => {
    const { pictures, draw, runIdle } = iconsWithIdle();
    pictures.want(WeaponId.HAGELBOSSA, trimmaren);
    pictures.want(WeaponId.HAGELBOSSA, pang);
    pictures.want(WeaponId.HAGELBOSSA, trimmaren);
    runIdle();
    // the refit back drops the one between too: only the build in hand is drawn, and once
    expect(draw.mock.calls.map(([job]) => (job as { build: unknown }).build)).toEqual([trimmaren]);
  });

  it('keeps a refit back still waiting while the ask it replaced is skipped', () => {
    const { pictures, draw, runOneIdle } = iconsWithIdle();
    pictures.want(WeaponId.HAGELBOSSA, trimmaren);
    pictures.want(WeaponId.HAGELBOSSA, pang);
    pictures.want(WeaponId.HAGELBOSSA, trimmaren);
    runOneIdle(); // the first ask, skipped
    expect(draw).not.toHaveBeenCalled();
    // the ask in hand is still to be drawn, not taken for a picture that came out as none
    expect(pictures.missing(WeaponId.HAGELBOSSA, trimmaren)).toBe(false);
  });
});
