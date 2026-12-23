// A rotor's or a propeller's turn for one frame, drawn so it reads as turning the right way. A two-blade rotor looks the
// same every half turn, so at 22 turns a second, 60 frames a second, each frame's 132° reads as 48° backwards: the
// strobe of a wagon wheel in a film. Held under a quarter turn a frame, the eye follows it forwards. The toys turn
// their rotors no faster than FULL_TURNS_PER_S, so the cap only slows them on a screen under 60 frames a second, and
// idle, hover and full still look different.
import { clamp } from '#world/math';

/** rad a rotor turns at most in one frame: under a quarter turn, so a two-blade rotor never seems to turn backwards */
const MAX_STEP_RAD = 1;
const TURN = Math.PI * 2;
/**
 * turns a second a toy's rotor or propeller makes at full power: the most a frame may turn at 60 frames a second, about
 * 9.5, so idle, hover and full (0.3, 0.75, 1 of it) read as 0.3, 0.75 and 1 rad a frame
 */
export const FULL_TURNS_PER_S = (MAX_STEP_RAD * 60) / TURN;

/** `angle` (rad) turned on by one frame of `dt` s at `turnsPerS` (negative turns the other way), within a turn. */
export function spinStep(angle: number, turnsPerS: number, dt: number) {
  return (angle + clamp(turnsPerS * TURN * dt, -MAX_STEP_RAD, MAX_STEP_RAD)) % TURN;
}
