import { describe, expect, it } from 'vitest';
import { headingId } from '../../../site/src/lib/anchors';

describe('headingId', () => {
  it('makes an id as GitHub does: lower case, punctuation dropped, spaces to hyphens', () => {
    expect(headingId('Where to sell')).toBe('where-to-sell');
    expect(headingId('Lack & dekor')).toBe('lack--dekor'); // GitHub keeps both spaces round a dropped &
    expect(headingId('Plåt-Pelle’s prices, in riksdaler')).toBe('plåt-pelles-prices-in-riksdaler');
  });
});
