// Smoke test for the site's wiki and marketing page, built into dist/ next to the game: pnpm --filter ./site run build with no
// BASE_PATH, copied into dist/ after the game's own build (e2e.yml). The prerender already checks every page's markup and
// links; this checks what only a browser shows.
import { existsSync, readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { test, watchErrors } from './render-helpers.js';

// The site is its own build, so a local run of the game's tests doesn't need it: without one built for the root (no
// BASE_PATH, which is what this server serves) the test is skipped. CI builds it (e2e.yml) and never skips. about.html is
// only in this site's build: a wiki built before the site, with no BASE_PATH, has a dist/wiki/index.html for the root too.
const HOME = 'dist/wiki/index.html';
const builtForRoot =
  existsSync('dist/about.html') && existsSync(HOME) && !readFileSync(HOME, 'utf8').includes('assets: "/');
test.skip(
  !process.env.CI && !builtForRoot,
  'the site is not built for the root: pnpm --filter ./site run build, with no BASE_PATH',
);

test('wiki: the menu leads to a place with its map, a character in 3D and the garage, with no console errors', async ({
  page,
}, info) => {
  const errors = watchErrors(page);
  // a 3D model that fails only warns, and its caption says so: collect the warnings too
  page.on('console', m => {
    if (m.type() === 'warning' && m.text().startsWith('Wiki:')) errors.push(m.text());
  });
  // a phone's width, where the sidebar is a drawer behind the Menu button
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/wiki/');
  await expect(page.locator('h1')).toContainText('Vrigstad');

  // The test server has no page at /wiki/places/torget (GitHub Pages serves torget.html there), so a link that works
  // was followed by the wiki's own router: the page has hydrated. The drawer only opens once it has, too.
  const drawer = page.locator('#wiki-drawer');
  const menu = page.getByRole('button', { name: 'Menu' });
  await expect(async () => {
    // a click that worked leaves the button behind the open drawer: don't wait there for a second one
    if (!(await drawer.isVisible())) await menu.click({ timeout: 2000 });
    await expect(drawer).toBeVisible({ timeout: 1000 });
  }).toPass();
  // Pages are found by their file's name, and what they say is read from the page: a title or a position edited in
  // docs/lore/ doesn't run these tests (e2e.yml skips a PR of only .md files), so it mustn't be able to fail them.
  const openPage = async path => {
    const link = drawer.locator(`a[href$="${path}"]`);
    const title = await link.textContent();
    await link.click();
    await expect(page.locator('h1')).toHaveText(title);
    await expect(drawer).toBeHidden();
    return title;
  };
  await openPage('places/torget');

  // a place: a link that starts the game there, and the game's map in a frame, over the place (not always the spot the
  // game starts at: a page can give a `start` of its own), as its "Open full screen" link opens it
  await expect(page.getByRole('link', { name: 'Drive here' })).toHaveAttribute(
    'href',
    /^\/play\/\?at=-?[\d.]+,-?[\d.]+$/,
  );
  const fullMap = await page.getByRole('link', { name: 'Open full screen' }).getAttribute('href');
  expect(fullMap).toMatch(/^\/play\/map\.html\?focus=-?[\d.]+,-?[\d.]+$/);
  await expect(page.locator('.map-embed [role=status]')).toHaveCount(0); // the map's page has loaded in the frame
  expect(page.frames().map(frame => new URL(frame.url()).pathname + new URL(frame.url()).search)).toContain(
    `${fullMap}&embed`,
  );
  await page.screenshot({ path: info.outputPath('wiki-place.png') });

  // a character: the game's own model, drawn on a canvas
  await menu.click();
  const name = await openPage('characters/plat-pelle');
  const scene = page.getByRole('img', { name: `${name} in 3D: drag to look around` });
  await expect(scene.locator('canvas')).toBeVisible();
  await expect(page.locator('figure [role=status]')).toHaveCount(0); // the model stands in the scene
  await page.screenshot({ path: info.outputPath('wiki-character.png') });

  // the garage: the yard comes up with the first car's model on the ring, loaded from the game next door. Picking the
  // next car only checks the card: the page has no sign of a later car's model arriving.
  await menu.click();
  await drawer.locator('a[href$="garage"]').click();
  await expect(page.locator('h1')).toHaveText('Skroten');
  // the yard is up, with a car or word that it failed
  await expect(page.getByText('Opening the gate…')).toContainClass('gone', { timeout: 30_000 });
  await expect(page.getByRole('alert')).toHaveCount(0); // "can't find the keys" (a model) or "the gate is stuck" (the scene)
  await page.screenshot({ path: info.outputPath('wiki-garage.png') });
  const onRing = page.getByRole('region', { name: 'The car on the ring' }).getByRole('status');
  await expect(onRing).toContainText('car 1 of');
  await page.getByRole('button', { name: 'Next car' }).click();
  await expect(onRing).toContainText('car 2 of');

  expect(errors).toEqual([]);
});

test('wiki: the marketing page starts a getaway and W drives the Volvo, with no console errors', async ({
  page,
}, info) => {
  const errors = watchErrors(page);
  // the poster comes from the live site (only the deploy copies media/ next to the pages): serve the checkout's copy, so
  // the test needs no network. The teaser is in the media bucket and isn't fetched until someone plays it
  await page.route('**/media/**', route =>
    route.fulfill({ path: `media/${new URL(route.request().url()).pathname.split('/media/')[1]}` }),
  );
  // the front page: the marketing page is the site's root, which the test server serves as GitHub Pages does
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Joyride');
  await expect(page.getByRole('link', { name: 'Play free in your browser' })).toHaveAttribute('href', '/play/');
  await page.screenshot({ path: info.outputPath('about-hero.png') });

  // Drive is enabled once the page has hydrated and the map's data has loaded
  await page.getByRole('button', { name: 'Drive' }).click();
  await expect(page.getByRole('img', { name: 'Wanted level, 1 of 3 stars' })).toBeVisible(); // it starts at one star
  await page.keyboard.down('KeyW');
  await expect(page.getByTestId('kmh')).not.toHaveText('0');
  await page.keyboard.up('KeyW');
  await page.locator('#getaway').screenshot({ path: info.outputPath('about-getaway.png') });

  expect(errors).toEqual([]);
});

// The game was the site's root until it moved to play/ (#175): an old link with a game query goes on to it, a campaign tag
// doesn't. Only the address is checked, at its first byte, so the game itself costs this test no WebGL.
test('site: an old game or map link goes on to play/, a campaign tag on the front page stays', async ({ page }) => {
  await page.goto('/?at=-9,30');
  await page.waitForURL(/\/play\/\?at=-9,30$/, { waitUntil: 'commit' });

  // the map moved beside the game, to play/map.html: its old address goes on there, query and all (site/static/map.html)
  await page.goto('/map.html?focus=-433,-835');
  await page.waitForURL(/\/play\/map\.html\?focus=-433,-835$/, { waitUntil: 'commit' });

  await page.goto('/?utm_source=discord');
  await expect(page.locator('h1')).toContainText('Vrigstad');
  expect(new URL(page.url()).pathname).toBe('/');
});
