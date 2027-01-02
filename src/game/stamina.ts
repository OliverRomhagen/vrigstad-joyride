// Stamina while swimming (#92): how long you can keep going in deep water before you drown. Plain data and pure rules, as
// health.ts is: one object per player, apart from PlayerState. The loop says what you're doing each step; the HUD's
// meter and the warnings read what it gives back.
import { command, num, optional } from './command-args';
import type { Commands } from './commands';
import { SWIM_MS } from './player';

/**
 * A full bar, in seconds of stroking: 90 m at SWIM_MS. Turn back at the first warning (TIRED_SHARE) and you make the
 * shore you came from: up to 36 m out. The diving tower at Slättsjön (66 m from the sand) is well past that, reached
 * with about a quarter of the bar left, and its ladder fills you up again. The middle, 135 m from any shore, is out of reach.
 */
export const STAMINA_S = 60;
/** treading water costs this share of what a stroke does */
export const TREAD_SHARE = 0.5;
/** and sprinting this many times it (#2831): at SPRINT_SWIM_MS a full bar is shorter, 72 m against 90 m */
const SPRINT_COST = 2;
/** it fills back up this many seconds a second on dry ground, a ladder or in a car (full in 6 s), and wading (12 s) */
export const REFILL_DRY_S = 10,
  REFILL_WADING_S = 5;
/**
 * The first warning, time to turn back: at 60% left, a straight swim out took 40% (24 s, 36 m), the same way back takes
 * 40% again, and 20% (12 s, 18 m) is left to spare: reading the line, treading a while, a detour.
 */
export const TIRED_SHARE = 0.6;
/** the second, get out: at a fifth (12 s, 18 m), where the meter looks spent */
export const SPENT_SHARE = 0.2;

export interface Stamina {
  leftS: number;
  /** a field, not the constant: something may lengthen it later (#2612's badges) */
  maxS: number;
  /** the last warning given (StaminaEvent): each comes once, until it is full again */
  warned: StaminaEvent;
}

export const newStamina = (): Stamina => ({ leftS: STAMINA_S, maxS: STAMINA_S, warned: StaminaEvent.NONE });

/** What you do this step, as the loop sees it. HELD: something else has the game (god mode, a title card, a toy) */
export const StaminaUse = { DRY: 0, WADING: 1, TREADING: 2, STROKING: 3, HELD: 4, SPRINTING: 5 } as const;
export type StaminaUse = (typeof StaminaUse)[keyof typeof StaminaUse];

/** What a step did: passed a warning, or ran out (every step it stays out while you swim, until you're fished out) */
export const StaminaEvent = { NONE: 0, TIRED: 1, SPENT: 2, OUT: 3 } as const;
export type StaminaEvent = (typeof StaminaEvent)[keyof typeof StaminaEvent];

/** What swimming at `speedMs` is: faster than a stroke, a sprint, which a stick pushed part of the way may not be. */
export const swimUse = (speedMs: number): StaminaUse =>
  speedMs > SWIM_MS ? StaminaUse.SPRINTING : speedMs > 0 ? StaminaUse.STROKING : StaminaUse.TREADING;

export const staminaShare = (s: Readonly<Stamina>) => s.leftS / s.maxS;

/** Runs `s` down or fills it up for dt s of `use`. */
export function stepStamina(s: Stamina, dt: number, use: StaminaUse): StaminaEvent {
  if (use === StaminaUse.HELD) return StaminaEvent.NONE;
  if (use === StaminaUse.DRY || use === StaminaUse.WADING) {
    s.leftS = Math.min(s.maxS, s.leftS + (use === StaminaUse.DRY ? REFILL_DRY_S : REFILL_WADING_S) * dt);
    if (s.leftS >= s.maxS) s.warned = StaminaEvent.NONE; // rested: the next swim warns afresh
    return StaminaEvent.NONE;
  }
  const cost = use === StaminaUse.SPRINTING ? SPRINT_COST : use === StaminaUse.STROKING ? 1 : TREAD_SHARE;
  s.leftS = Math.max(0, s.leftS - cost * dt);
  const now = staminaShare(s);
  if (s.leftS <= 0) return StaminaEvent.OUT;
  // once each, as it falls past the mark, and not again after a moment in the shallows lifts it back over
  const due = now <= SPENT_SHARE ? StaminaEvent.SPENT : now <= TIRED_SHARE ? StaminaEvent.TIRED : StaminaEvent.NONE;
  if (due <= s.warned) return StaminaEvent.NONE;
  s.warned = due;
  return due;
}

/** The dev console's `stamina [seconds]`: what's left, or set it, to try the warnings and drowning without the swim. */
export function registerStaminaCommands(commands: Pick<Commands, 'register'>, s: Stamina): void {
  commands.register(
    'stamina',
    command({
      help: 'show or set how long you can still swim, in seconds',
      details: 'It runs down while you swim in deep water and fills up out of it. At 0 you drown.',
      examples: ['stamina', 'stamina 10'],
      args: [optional(num('seconds', { min: 0 }))],
      run: ({ seconds }) => {
        if (seconds !== undefined) {
          if (seconds > s.maxS) return `At most ${s.maxS} s.`;
          s.leftS = seconds;
        }
        return `Stamina: ${Math.round(s.leftS)} of ${s.maxS} s.`;
      },
    }),
  );
}
