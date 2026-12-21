// What Plåt-Pelle's performance parts do to the driving (#462), in one object so the tunables registry can change it
// (car-tunables.ts holds the units and ranges). Each is a multiplier on the car's own number and stacks with #441's engine tune.
// Volvo 240 for scale: 38 m/s (137 km/h) and 7 m/s² stock, 43.7 m/s and 9.1 m/s² with the engine; the police car has 35 m/s and 9 m/s².
export const PERFORMANCE = {
  // A turbo gives pull before it gives top speed: a car is felt in the acceleration out of Växjövägen's bends, long before the speedometer.
  // The top speeds stay near the police's: a stock Volvo is already above them, and the police catch it in the bends, where LAT_MAX_MS2 slows everyone.
  SMALL_TURBO_TOP: 1.04,
  SMALL_TURBO_ACC: 1.12,
  BIG_TURBO_TOP: 1.08,
  BIG_TURBO_ACC: 1.25,
  BIG_TURBO_GRIP: 0.95, // the price of the big one: it breaks the tyres loose a little sooner
  SHORT_GEARBOX_ACC: 1.2, // shorter gears pull harder off the mark...
  SHORT_GEARBOX_TOP: 0.92, // ...and run out of them sooner
  SPORT_BRAKES: 1.25, // of the braking, m/s²: 21 stock; firm enough to feel before the corner, not enough to stop in a car's length
  RACING_BRAKES: 1.5,
  SPORT_TYRES_GRIP: 1.25, // a little under the sport springs' 1.4; the two together make 1.75
  STUDDED_GRIP: 1.1, // studs bite loose ground rather than tarmac: a little more grip on the road...
  STUDDED_DIRT_GRIP: 1.25, // ...and on the raceway's dirt a car keeps all of its grip (0.8 × 1.25 = 1), instead of a fifth less
};
