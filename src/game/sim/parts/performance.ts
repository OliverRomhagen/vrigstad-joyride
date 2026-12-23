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
  // The motocross (#1785): 25 m/s and 8.5 m/s² stock, against the police car's 35 and 9. Even with every part it stays well under the
  // police's top speed, so they catch it on the road; what the parts buy is pull out of the bends and a bike that stays on its wheels.
  LONG_TRAVEL_LANDING: 0.7, // of a landing's downward speed that is felt: a jump that crashes above 8 m/s (HARD_LAND_MS) holds up to 11.4
  BIG_SPROCKET_ACC: 1.25, // a bigger rear sprocket pulls harder out of the bends...
  BIG_SPROCKET_TOP: 0.9, // ...and runs out of gears sooner
  SMALL_SPROCKET_ACC: 0.85,
  SMALL_SPROCKET_TOP: 1.1, // 27.5 m/s: still short of the police's 35
  KNOBBLY_GRIP: 0.8, // knobbly tyres wash out on tarmac...
  KNOBBLY_OFFROAD_GRIP: 1.5, // ...and bite grass, gravel and dirt: 1.2 off the road, 0.96 on the raceway (with DRIVING.DIRT_GRIP's 0.8)
  SUPERMOTO_GRIP: 1.25, // slicks stick to tarmac...
  SUPERMOTO_OFFROAD_GRIP: 0.7, // ...and skate on loose ground: 0.875 off the road
  PIPE_ACC: 1.1, // an expansion chamber: a bit more pull and a little top end
  PIPE_TOP: 1.04,
};
