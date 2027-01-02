import { GameEvents } from '#game/sim/events';

/**
 * A bus for a unit test of a rule: each event raised is delivered at once, as though the step had ended, so a test reads
 * what its listeners did right after the call that raised it. `bus` is for adding listeners.
 */
export function eventsAtOnce(): { bus: GameEvents; events: Pick<GameEvents, 'emit'> } {
  const bus = new GameEvents();
  return {
    bus,
    events: {
      emit: (name, payload) => {
        bus.emit(name, payload);
        bus.flush();
      },
    },
  };
}
