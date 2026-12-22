// A rotor's or a propeller's turn for one frame, drawn so it reads as turning the right way. A two-blade rotor looks the
// same every half turn, so at 22 turns a second, 60 frames a second, each frame's 132° reads as 48° backwards: the
// strobe of a wagon wheel in a film. Held under a quarter turn a frame, the eye follows it forwards, only slower.
import { clamp } from '#world/math';

/** rad a rotor turns at most in one frame: under a quarter turn, so a two-blade rotor never seems to turn backwards */
const MAX_STEP_RAD = 1;
const TURN = Math.PI * 2;

/** `angle` (rad) turned on by one frame of `dt` s at `turnsPerS` (negative turns the other way), within a turn. */
export function spinStep(angle: number, turnsPerS: number, dt: number) {
  return (angle + clamp(turnsPerS * TURN * dt, -MAX_STEP_RAD, MAX_STEP_RAD)) % TURN;
}
