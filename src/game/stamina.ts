// Stamina while swimming (#92): how long you can keep going in deep water before you drown. Plain data and pure rules, as
// health.ts is: one object per player, apart from PlayerState. The loop says what you're doing each step; the HUD's
// meter and the warnings read what it gives back.
import { command, num, optional } from './command-args';
import type { Commands } from './commands';

/**
 * A full bar, in seconds of stroking: 180 m at SWIM_MS. Turn back at the first warning, half of it, and you make the
 * shore you came from, as the way back is no longer than the way out: up to 90 m out, past the sand to the diving
 * tower (66 m) at Slättsjön. Slättsjön's middle is 135 m from any shore, past that turn.
 */
export const STAMINA_S = 120;
/** treading water costs this share of what a stroke does */
export const TREAD_SHARE = 0.5;
/** it fills back up this many seconds a second on dry ground, a ladder or in a car (full in 12 s), and wading (24 s) */
export const REFILL_DRY_S = 10,
  REFILL_WADING_S = 5;
/** the warnings: at half the bar (turn back now), and at a fifth (24 s, 36 m: get out), where the meter looks spent */
export const TIRED_SHARE = 0.5,
  SPENT_SHARE = 0.2;

export interface Stamina {
  leftS: number;
  /** a field, not the constant: something may lengthen it later (#2612's badges) */
  maxS: number;
}

export const newStamina = (): Stamina => ({ leftS: STAMINA_S, maxS: STAMINA_S });

/** What you do this step, as the loop sees it. HELD: something else has the game (god mode, a title card, a toy) */
export const StaminaUse = { DRY: 0, WADING: 1, TREADING: 2, STROKING: 3, HELD: 4 } as const;
export type StaminaUse = (typeof StaminaUse)[keyof typeof StaminaUse];

/** What a step did: passed a warning, or ran out (every step it stays out while you swim, until you're fished out) */
export const StaminaEvent = { NONE: 0, TIRED: 1, SPENT: 2, OUT: 3 } as const;
export type StaminaEvent = (typeof StaminaEvent)[keyof typeof StaminaEvent];

export const staminaShare = (s: Readonly<Stamina>) => s.leftS / s.maxS;

/** Runs `s` down or fills it up for dt s of `use`. */
export function stepStamina(s: Stamina, dt: number, use: StaminaUse): StaminaEvent {
  if (use === StaminaUse.HELD) return StaminaEvent.NONE;
  if (use === StaminaUse.DRY || use === StaminaUse.WADING) {
    s.leftS = Math.min(s.maxS, s.leftS + (use === StaminaUse.DRY ? REFILL_DRY_S : REFILL_WADING_S) * dt);
    return StaminaEvent.NONE;
  }
  const was = staminaShare(s);
  s.leftS = Math.max(0, s.leftS - (use === StaminaUse.STROKING ? 1 : TREAD_SHARE) * dt);
  const now = staminaShare(s);
  if (s.leftS <= 0) return StaminaEvent.OUT;
  if (was > SPENT_SHARE && now <= SPENT_SHARE) return StaminaEvent.SPENT;
  if (was > TIRED_SHARE && now <= TIRED_SHARE) return StaminaEvent.TIRED;
  return StaminaEvent.NONE;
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
