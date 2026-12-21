import { describe, expect, it } from 'vitest';
import { headingId, uniqueIds } from '../../../wiki/src/lib/anchors';

describe('headingId', () => {
  it('makes an id as GitHub does: lower case, punctuation dropped, spaces to hyphens', () => {
    expect(headingId('Where to sell')).toBe('where-to-sell');
    expect(headingId('Lack & dekor')).toBe('lack--dekor'); // GitHub keeps both spaces round a dropped &
    expect(headingId('Plåt-Pelle’s prices, in riksdaler')).toBe('plåt-pelles-prices-in-riksdaler');
  });
});

describe('uniqueIds', () => {
  it('numbers a repeated heading from 1, as the Markdown does', () => {
    expect(uniqueIds(['Prices', 'Hours', 'Prices', 'Prices'])).toEqual(['prices', 'hours', 'prices-1', 'prices-2']);
  });
});
