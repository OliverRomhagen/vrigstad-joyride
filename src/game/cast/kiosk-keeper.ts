// The kiosk keeper on Torget (#1521), by day and after dark (#717): one character with two faces. Drafted in
// docs/plans/npc-drafts/ ("The kiosk keeper after dark"), and built by the cast's builder (body.ts), which the drafts'
// workbench shares. Plain data: render/cast-mesh.ts draws her. She stands behind the kiosk's counter, the face along +z.
import { SKIN } from '#game/appearance-colours';
import type { BoxPart } from '#game/box-part';
import { isOpenAt, KIOSK_HOURS, KIOSK_NIGHT_HOURS } from '#game/opening-hours';
import { type CastBody, type CastPerson, mirrored, SKIN_SHADE } from './body';

/** The keeper's two looks, by the drafts' names for them: an id's length seeds the grime, so the workbench must use these. */
export const KioskKeeperId = { DAY: 'kiosk-keeper', NIGHT: 'kiosk-keeper-night' } as const;
export type KioskKeeperId = (typeof KioskKeeperId)[keyof typeof KioskKeeperId];

// ---------- the kiosk's hagelbössa ----------
// The day keeper's answer to a player who attacks her: a sawn-off double barrel that fires a spray of the dried yellow
// peas she keeps for the ärtsoppa, the big sister of the puffra she sells after dark. The fore-end is taped in the
// kiosk's yellow, and the stock has a price sticker like everything she sells, the only one in the kiosk crossed out
// "not for sale" in felt pen. No red on it: no dark red at the chest. From the art-director agent's design.
// Her forearms on the counter, with the korvtång and its korv: what the gun replaces when it comes up.
const KEEPER_AT_COUNTER: BoxPart[] = [
  ...mirrored([0.1, 0.1, 0.28, 0.29, 1.105, 0.2, SKIN]), // forearms on the counter,
  ...mirrored([0.11, 0.11, 0.12, 0.29, 1.11, 0.4, SKIN_SHADE]), // and mittens at their ends, not 40 cm loaves
  [0.02, 0.26, 0.03, 0.29, 1.27, 0.42, '#b8bcc0'], // the korvtång, up,
  [0.035, 0.035, 0.16, 0.29, 1.39, 0.42, '#a8643f'], // with a korv in it
];
// Hanging at knee height on two hooks on the counter's back, muzzle to +x: seen side-on and from behind, between her
// legs. Higher, it would run through her apron and hips.
const KIOSK_HAGELBOSSA: BoxPart[] = [
  [0.34, 0.04, 0.04, 0.1, 0.61, 0.129, '#5f656b'], // the barrels, side by side, sawn short
  [0.34, 0.04, 0.04, 0.1, 0.61, 0.171, '#5f656b'],
  [0.01, 0.022, 0.022, 0.275, 0.61, 0.129, '#151515'], // their bores
  [0.01, 0.022, 0.022, 0.275, 0.61, 0.171, '#151515'],
  [0.025, 0.052, 0.092, 0.23, 0.61, 0.15, '#b8bcc0'], // a hose clamp where they were sawn
  [0.15, 0.04, 0.07, 0.02, 0.57, 0.15, '#f2c230'], // the fore-end, taped in the kiosk's yellow
  [0.1, 0.07, 0.09, -0.12, 0.6, 0.15, '#4a4e53'], // the action
  [0.03, 0.04, 0.02, -0.155, 0.645, 0.122, '#4a4e53'], // two hammers, an old gun
  [0.03, 0.04, 0.02, -0.155, 0.645, 0.178, '#4a4e53'],
  [0.06, 0.035, 0.02, -0.14, 0.55, 0.15, '#4a4e53'], // the trigger guard
  [0.12, 0.06, 0.045, -0.23, 0.58, 0.15, '#7a4a2c'], // the wrist
  [0.18, 0.12, 0.055, -0.37, 0.55, 0.15, '#7a4a2c'], // the stock
  [0.02, 0.125, 0.058, -0.47, 0.55, 0.15, '#24201e'], // the butt pad
  [0.08, 0.06, 0.01, -0.37, 0.55, 0.12, '#f4f1ea'], // a price sticker,
  [0.06, 0.015, 0.01, -0.37, 0.555, 0.114, '#24201e'], // written over in felt pen
  // the two hooks it rests on, screwed into the counter's back (the kiosk's, not the gun's)
  [0.02, 0.02, 0.11, 0.02, 0.54, 0.145, '#9aa0a6'],
  [0.02, 0.05, 0.015, 0.02, 0.555, 0.0975, '#9aa0a6'],
  [0.02, 0.02, 0.11, -0.23, 0.54, 0.145, '#9aa0a6'],
  [0.02, 0.05, 0.015, -0.23, 0.555, 0.0975, '#9aa0a6'],
];
// Up over the counter: elbows on it, the gun level on her forearms, the butt against the apron and the muzzle 23 cm
// past the counter's front, two black holes under her face. Her arms are steps, as a box can't turn.
const KEEPER_ARMED: BoxPart[] = [
  [0.1, 0.1, 0.32, -0.29, 1.105, 0.2, SKIN], // the right forearm on the counter,
  [0.14, 0.1, 0.1, -0.16, 1.17, 0.4, SKIN_SHADE], // its hand turned in round the grip
  [0.1, 0.1, 0.36, 0.29, 1.105, 0.22, SKIN], // the left forearm, further forward,
  [0.1, 0.09, 0.12, 0.2, 1.11, 0.44, SKIN], // turned in, in steps, as a box can't turn: an arm, not a slab
  [0.1, 0.09, 0.12, 0.1, 1.115, 0.54, SKIN],
  [0.11, 0.07, 0.12, -0.06, 1.135, 0.64, SKIN], // the hand under the fore-end
  [0.04, 0.04, 0.34, -0.039, 1.23, 0.75, '#5f656b'], // the barrels
  [0.04, 0.04, 0.34, -0.081, 1.23, 0.75, '#5f656b'],
  [0.022, 0.022, 0.01, -0.039, 1.23, 0.925, '#151515'], // two black holes, at you
  [0.022, 0.022, 0.01, -0.081, 1.23, 0.925, '#151515'],
  [0.092, 0.052, 0.025, -0.06, 1.23, 0.88, '#b8bcc0'], // the hose clamp
  [0.07, 0.04, 0.15, -0.06, 1.19, 0.67, '#f2c230'], // the yellow-taped fore-end
  [0.09, 0.07, 0.1, -0.06, 1.22, 0.53, '#4a4e53'], // the action
  [0.02, 0.04, 0.03, -0.032, 1.265, 0.495, '#4a4e53'], // the hammers, cocked
  [0.02, 0.04, 0.03, -0.088, 1.265, 0.495, '#4a4e53'],
  [0.02, 0.035, 0.06, -0.06, 1.17, 0.51, '#4a4e53'], // the trigger guard
  [0.045, 0.06, 0.12, -0.06, 1.2, 0.42, '#7a4a2c'], // the wrist
  [0.055, 0.12, 0.18, -0.06, 1.17, 0.28, '#7a4a2c'], // the stock
  [0.058, 0.125, 0.02, -0.06, 1.17, 0.18, '#24201e'], // the butt pad, against the apron
  [0.01, 0.06, 0.08, -0.03, 1.17, 0.28, '#f4f1ea'], // the price sticker,
  [0.01, 0.015, 0.06, -0.024, 1.175, 0.28, '#24201e'], // written over
];

// 1.79 m with the cap, seen from the chest up through the hatch: the kiosk's own colours on her head, its roof's red
// as a glossy plastic cap and its sign's yellow on the brim, so you know who sells what from across Torget. A white
// apron with a yellow edge over a dark polo, leaning on the counter, the korvtång up. Red stays on the cap, none at
// the chest. A price sticker on the cap, as on everything the kiosk sells.
const DAY_BODY: CastBody = {
  hipY: 0.86,
  legX: 0.1,
  leg: [
    [0.16, 0.76, 0.18, 0, -0.38, 0, '#2b2d33'],
    [0.16, 0.1, 0.28, 0, -0.81, 0.04, '#1b1b1b'],
  ],
  body: [
    [0.44, 0.14, 0.26, 0, 0.86, 0, '#2b2d33'],
    [0.48, 0.5, 0.28, 0, 1.17, 0, '#2b2d33'],
    [0.4, 0.66, 0.03, 0, 1.02, 0.15, '#f0ece2'], // the apron
    [0.41, 0.03, 0.035, 0, 1.35, 0.15, '#f2c230'], // its edge in the kiosk's yellow, 5 mm past its sides
    ...mirrored([0.14, 0.16, 0.16, 0.31, 1.34, 0, '#2b2d33']),
    ...mirrored([0.11, 0.14, 0.13, 0.31, 1.2, 0.02, SKIN]),
    ...KEEPER_AT_COUNTER,
    [0.11, 0.05, 0.11, 0, 1.445, 0, SKIN],
    [0.26, 0.26, 0.25, 0, 1.58, 0.01, SKIN],
    [0.28, 0.16, 0.2, 0, 1.6, -0.04, '#3a2a22'], // a bob under the cap
    [0.28, 0.09, 0.27, 0, 1.735, 0, '#c8372d'], // the cap, the kiosk roof's red
    [0.18, 0.012, 0.12, -0.03, 1.786, 0.04, '#e2685c'], // a shine on top: it's plastic
    [0.26, 0.025, 0.13, 0, 1.7, 0.19, '#f2c230'], // the brim, the sign's yellow
    [0.07, 0.06, 0.01, 0.06, 1.74, 0.137, '#f4f1ea'], // a price sticker
  ],
};
// The same keeper after dark (#717): the same height and the same cap, so you know her from across Torget, but a
// hood up over it now, the cap's red front, its price sticker and the yellow brim poking out of it. A long coat she
// holds open on one side like a wing: its lining is the kiosk's yellow, with what she sells after dark hanging in it,
// lotter, a korv and a puffra with the biggest price sticker in the kiosk. The other forearm lies across the counter:
// she leans in. Square by day, one wing by night. The coat is a lifted brown-grey, not near-black, so the game's
// darkest light band doesn't lose it in the ink. From the art-director agent's design.
const NIGHT_BODY: CastBody = {
  hipY: 0.86,
  legX: 0.1,
  leg: [
    [0.16, 0.76, 0.18, 0, -0.38, 0, '#2b2d33'],
    [0.16, 0.1, 0.28, 0, -0.81, 0.04, '#1b1b1b'],
  ],
  body: [
    [0.5, 0.5, 0.3, 0, 0.72, 0, '#45403a'], // the coat, to the knee
    [0.52, 0.54, 0.32, 0, 1.18, 0, '#45403a'],
    [0.22, 0.36, 0.015, 0.13, 1.13, 0.168, '#f0ece2'], // the day's apron, in the open half
    [0.23, 0.03, 0.02, 0.13, 1.315, 0.17, '#f2c230'], // its yellow edge, 5 mm past its sides
    [0.36, 0.1, 0.3, 0, 1.46, 0, '#45403a'], // the collar, up
    [0.36, 0.34, 0.26, 0, 1.61, -0.01, '#45403a'], // the hood, up over the cap
    [0.3, 0.06, 0.22, 0, 1.81, -0.03, '#45403a'], // its crown
    [0.26, 0.26, 0.25, 0, 1.58, 0.06, SKIN], // the head, leaning in
    [0.28, 0.095, 0.27, 0, 1.7375, 0.06, '#c8372d'], // the day's cap, its front out of the hood
    [0.26, 0.025, 0.13, 0, 1.69, 0.255, '#f2c230'], // the brim, the sign's yellow, low
    [0.07, 0.06, 0.01, 0.06, 1.74, 0.2, '#f4f1ea'], // the price sticker, as by day
    [0.15, 0.16, 0.17, 0.31, 1.39, 0, '#45403a'], // this shoulder up: it holds the coat open
    [0.15, 0.15, 0.17, -0.31, 1.35, 0.03, '#45403a'],
    [0.2, 0.13, 0.15, 0.46, 1.41, 0.03, '#45403a'], // the arm out to the side,
    [0.12, 0.12, 0.22, 0.6, 1.4, 0.15, '#45403a'], // forward,
    [0.09, 0.1, 0.08, 0.6, 1.37, 0.29, SKIN], // and the hand on the coat's corner
    [0.18, 0.4, 0.03, 0.35, 1.13, 0.172, '#45403a'], // the open flap, near the body,
    [0.17, 0.38, 0.01, 0.35, 1.13, 0.192, '#f2c230'], // its lining
    [0.2, 0.28, 0.06, 0.54, 1.2, 0.23, '#45403a'], // and swung forward to the hand
    [0.19, 0.27, 0.01, 0.54, 1.2, 0.265, '#f2c230'],
    [0.07, 0.22, 0.01, 0.31, 1.2, 0.202, '#9cc3e0'], // a strip of lotter
    [0.035, 0.15, 0.035, 0.39, 1.21, 0.215, '#a8643f'], // a korv
    [0.16, 0.045, 0.045, 0.54, 1.25, 0.293, '#9aa0a6'], // the puffra,
    [0.045, 0.09, 0.04, 0.49, 1.185, 0.29, '#24201e'], // its grip,
    [0.055, 0.06, 0.05, 0.52, 1.3, 0.295, '#7aa83a'], // a jam jar of peas for a hopper,
    [0.09, 0.07, 0.01, 0.58, 1.15, 0.275, '#f4f1ea'], // and the kiosk's biggest price sticker
    [0.13, 0.24, 0.22, -0.33, 1.22, 0.15, '#45403a'], // the other arm down to the counter,
    [0.32, 0.1, 0.13, -0.21, 1.106, 0.31, '#45403a'], // the forearm across it: she leans in
    [0.09, 0.07, 0.11, -0.02, 1.094, 0.31, SKIN], // its underside 3 mm over the sleeve's, not 1 mm under it
  ],
};

/** The kiosk keeper by day: the service smile, the korvtång up and the hagelbössa on its hooks under the counter, or
 * `armed`, up over the counter at you instead of the korvtång. Without `gunOnHooks` the hooks and the gun on them are
 * left out: the game turns her to watch you (render/kiosk-keeper.ts), and turned they would poke out through the
 * kiosk's front wall at her knees. */
export const kioskKeeper = (armed = false, { gunOnHooks = true } = {}): CastPerson => ({
  id: KioskKeeperId.DAY,
  body: {
    ...DAY_BODY,
    body: armed
      ? [...DAY_BODY.body.filter(p => !KEEPER_AT_COUNTER.includes(p)), ...KEEPER_ARMED]
      : [...DAY_BODY.body, ...(gunOnHooks ? KIOSK_HAGELBOSSA : [])],
  },
  head: [0.26, 0.26, 0.25, 0, 1.58, 0.01, SKIN],
  face: { brow: '#3a2a22', mouth: [0.34, 0.06, 0] }, // the service smile
  grime: { mudM: 0, mud: 0, wear: 0.04 }, // indoors behind the counter
});

/** The day look the game draws behind the counter: no gun on the hooks, as she turns (kioskKeeper). Her bringing it
 * up over the counter when angered is its own thing, still to come (#1635). */
export const KIOSK_KEEPER_IN_GAME = kioskKeeper(false, { gunOnHooks: false });

/** How long the front shutter takes to come down at closing, and to roll up at dawn (s of game time): quick to shut,
 * slow to open. The drawing (render/kiosk-keeper.ts) and the sounds (sim/sounds/kiosk-shutter.ts) both keep to them. */
export const SHUTTER_DOWN_S = 1.2;
export const SHUTTER_UP_S = 5;

/** Which side the kiosk shows: its day side with the menu at the front, shut, or her night side, round the back
 * (kiosk-back-hatch.ts), the front shut. */
export const KioskSide = { DAY: 'day', SHUT: 'shut', NIGHT: 'night' } as const;
export type KioskSide = (typeof KioskSide)[keyof typeof KioskSide];

/** The kiosk's side at `hour` on the game's clock (hourOf in day-cycle.ts): the day side in its hours, the night side in
 * its night hours, and shut between them. */
export function kioskSideAt(hour: number): KioskSide {
  if (isOpenAt(KIOSK_HOURS, hour)) return KioskSide.DAY;
  return isOpenAt(KIOSK_NIGHT_HOURS, hour) ? KioskSide.NIGHT : KioskSide.SHUT;
}

/** The kiosk keeper after dark: a squint under the brim, one brow up, and out of the side of her mouth. */
export const KIOSK_KEEPER_NIGHT: CastPerson = {
  id: KioskKeeperId.NIGHT,
  body: NIGHT_BODY,
  head: [0.26, 0.26, 0.25, 0, 1.58, 0.06, SKIN],
  face: { brow: '#3a2a22', browDy: -0.015, browCock: 0.02, eyeH: 0.5, mouth: [0.2, 0.05, 0.18] },
  grime: { mudM: 0, mud: 0, wear: 0.1 }, // still indoors; the coat has hung in the back room for years
};
