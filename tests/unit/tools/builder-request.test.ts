import { describe, expect, it } from 'vitest';
import { fromGamePage, isJsonBody } from '../../../tools/builder-request';

describe('the builder endpoints take only the game page', () => {
  it('accepts the page itself: same site, and its own origin', () => {
    expect(
      fromGamePage({ host: 'localhost:5173', origin: 'http://localhost:5173', 'sec-fetch-site': 'same-origin' }),
    ).toBe(true);
  });

  it('refuses a page on another site, even one that sends no origin', () => {
    expect(
      fromGamePage({ host: 'localhost:5173', origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' }),
    ).toBe(false);
    expect(fromGamePage({ host: 'localhost:5173', 'sec-fetch-site': 'cross-site' })).toBe(false);
    expect(fromGamePage({ host: 'localhost:5173', origin: 'https://evil.example' })).toBe(false);
  });

  it('takes JSON only', () => {
    expect(isJsonBody({ 'content-type': 'application/json' })).toBe(true);
    expect(isJsonBody({ 'content-type': 'application/json; charset=utf-8' })).toBe(true);
    expect(isJsonBody({ 'content-type': 'text/plain' })).toBe(false);
    expect(isJsonBody({})).toBe(false);
  });
});
