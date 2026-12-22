// `?debug=`: the views that show what the world is made of, for review screenshots (AGENTS.md, Tests). main.ts reads the
// parameter and switches the view on; the dev console's `url` lists the values from here.

/** What `?debug=` shows: the streetscape tinted by evidence, the furniture by source, the greenery by context, coords, or
 * the plots each house owns, or (with dev) the frame times from the start. */
export const DebugView = {
  STREETSCAPE: 'streetscape',
  FURNITURE: 'furniture',
  VEGETATION: 'vegetation',
  COORDS: 'coords',
  PLOTS: 'plots',
  FPS: 'fps',
} as const;
type DebugView = (typeof DebugView)[keyof typeof DebugView];

/** Whether `?debug=` asks for this view: `param` is its value, one view or several with commas between (`fps,coords`). */
export const showsDebugView = (param: string | null, view: DebugView) => !!param?.split(',').includes(view);
