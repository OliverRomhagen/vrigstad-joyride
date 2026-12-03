// `?debug=`: the views that show what the world is made of, for review screenshots (AGENTS.md, Tests). main.ts reads the
// parameter and switches the view on; the dev console's `url` lists the values from here.

/** What `?debug=` shows: the streetscape tinted by evidence, the furniture by source, the greenery by context, coords, or
 * the plots each house owns. */
export const DebugView = {
  STREETSCAPE: 'streetscape',
  FURNITURE: 'furniture',
  VEGETATION: 'vegetation',
  COORDS: 'coords',
  PLOTS: 'plots',
} as const;
