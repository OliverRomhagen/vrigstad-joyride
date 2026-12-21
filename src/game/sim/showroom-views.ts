// Where the garage's turntable and camera stand to show the part on a shelf (#1786). Plain data: the garage eases to a view,
// the camera rig reads the pitch, and takes its side and starting pitch from here (render/camera-rig.ts).

/** The named views a shelf can ask for. */
export const SHOWROOM_VIEWS = {
  FRONT: 'front',
  FRONT_HIGH: 'front-high',
  THREE_QUARTER: 'three-quarter', // the right front corner, where the garage opens; WHEEL is the true side view
  WHEEL: 'wheel',
  REAR: 'rear',
  REAR_LOW: 'rear-low',
  LOW: 'low',
} as const;
export type ShowroomView = (typeof SHOWROOM_VIEWS)[keyof typeof SHOWROOM_VIEWS];

/**
 * Where the showroom camera stands round a car whose model isn't turned (rad clockwise from the car's nose, seen from above):
 * its right front corner. The camera rig's SHOWROOM_SIDE (render/camera-rig.ts) is this turned half a round.
 */
export const SHOWROOM_CAMERA_FROM_NOSE_RAD = Math.PI / 2 - 0.6;

/** The camera's pitch from the horizon when the garage opens (rad); the rig's SHOWROOM_PITCH reads it from here. */
export const SHOWROOM_PITCH_DEFAULT_RAD = 0.26;

/** `from`: the side of the car the camera should see, rad clockwise from the nose (0 front, π/2 right side, π rear). `pitch`: rad, within the 0.1 to 0.5 the drag allows. */
export const SHOWROOM_VIEW_TABLE: Readonly<Record<ShowroomView, { from: number; pitch: number }>> = {
  [SHOWROOM_VIEWS.FRONT]: { from: 0.35, pitch: SHOWROOM_PITCH_DEFAULT_RAD },
  [SHOWROOM_VIEWS.FRONT_HIGH]: { from: 0.35, pitch: 0.5 },
  [SHOWROOM_VIEWS.THREE_QUARTER]: { from: SHOWROOM_CAMERA_FROM_NOSE_RAD, pitch: SHOWROOM_PITCH_DEFAULT_RAD },
  [SHOWROOM_VIEWS.WHEEL]: { from: Math.PI / 2, pitch: 0.14 },
  [SHOWROOM_VIEWS.REAR]: { from: Math.PI - 0.35, pitch: SHOWROOM_PITCH_DEFAULT_RAD },
  [SHOWROOM_VIEWS.REAR_LOW]: { from: Math.PI - 0.35, pitch: 0.12 },
  [SHOWROOM_VIEWS.LOW]: { from: SHOWROOM_CAMERA_FROM_NOSE_RAD, pitch: 0.1 },
};

/** The turntable's turn that shows `view` to the fixed camera (rad, as Garage.turn). */
export function turnFor(view: ShowroomView): number {
  return SHOWROOM_CAMERA_FROM_NOSE_RAD - SHOWROOM_VIEW_TABLE[view].from;
}
