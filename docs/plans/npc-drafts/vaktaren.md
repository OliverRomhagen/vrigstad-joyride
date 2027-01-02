# Väktaren: the masked man who walks the village at night

A draft, nothing in the game yet: no model, no code. A pedestrian with a beat, out only at night, built on the
witnesses of [senses.md](../senses.md). His senses are about twice everyone else's, and he always calls. You don't want
to meet him while you're taking a car at night. His lines below are drafts for the `writer` agent; his numbers are
first guesses for `systems-designer`, and his look is a brief for `art-director`.

## The real Väktaren

Väktaren ("the Watchman") was a real-life "superhero" in Malmö. From July 2013 a young man walked the city's streets at
night a couple of times a week, in a dark suit that covered him from head to toe, with padded knees and elbows, a white
mask and a white V on his chest. He was part performance, part a point about civil courage: he said he'd seen people
stand by while crimes happened. He wanted to put people off just by being there, to be a witness for the police, and to
step in only if a crime was happening in front of him. In his own words: *"Jag vill se till att ingen råkar illa ut och
försöka hjälpa Polisen"*, and *"Jag är inte intresserad av att hoppa på eller provocera, utan det är den svenska lagen
jag förhåller mig till."* The police shrugged: it's a free country, as long as he doesn't harass anyone or pass himself
off as police. The mask also kept his ordinary life his own, and it still does. Nobody knows who he is.

Sources: [Polistidningen, 8 Oct 2013](https://polistidningen.se/2013/10/vaktaren-patrullerar-langs-malmos-gator/),
[Sveriges Radio P3, 27 Aug 2013](https://www.sverigesradio.se/artikel/5628239),
[Vårt Skåne: "Väktaren – en RIKTIG superhjälte!!!" (AntennenFilm, YouTube)](https://www.youtube.com/watch?v=wNdcFLajfVU),
[RLSH Wiki](https://wiki.rlsh.net/wiki/V%C3%A4ktaren) (which couldn't be read from here).

**What we take and what we don't.** We use the character: the name, the suit, the V, the night walks and the rules he
set himself. We never use, guess or hint at the person behind the mask. The joke is never on him: the game treats him
as what he set out to be, the one person in the village who doesn't look away. AGENTS.md asks for the maintainers'
go-ahead before a real, identifiable person goes in: he is a character, and anonymous, and a maintainer gave it on
2027-01-02, for the character under his name.

## Who he is in Vrigstad

He came up from Malmö. Nobody knows when, or why, and he won't say. Some say Malmö got too big to watch over, and a
village of 1,500 is a beat one man can cover. Others say he was looking for the last place in Sweden where nobody had
seen him. Either way, one autumn night the kiosk keeper looked up from the till to see a white mask at the window,
pointing at a bike with no lock. *"Den där är inte fastlåst. Bara så du vet."*

He talks Skånska. In Småland that stands out more than the mask does.

**His rules**, which he keeps more strictly than the police keep theirs:

- He never touches anyone. He watches, he calls, he gives his statement.
- He never says he's the police. He is a witness, and he says so.
- He never looks away. That is the whole point of him.
- He's polite. Say hello and he says hello back, and maybe tells you your back light is out.

## What a player meets

- **Out at night only**, from 22:00 to 04:00 Swedish time (the game's clock, #1677). By day there's no trace of him.
  Whether that's because he sleeps or because he's someone else is a question the village argues about.
- **A beat, not a wander**: a fixed loop through the centre: Torget, past the kiosk, the car park where the raggare
  meet, down Gästgivaregatan and back, at a slow, even walk. He stops at corners and sweeps the street with his torch,
  as a guard on his round does. The route is for `level-designer` to place.
- **Senses about twice a pedestrian's** (numbers below): he sees twice as far, notices at once, hears twice as far and
  remembers for twice as long.
- **His torch is his tell.** At night a pedestrian sees 8 m at most; he sees 16 m all round, and in his torch's beam
  far further. The beam is a narrow cone of light on the ground, so a player sees exactly where he's looking. That keeps
  him fair: he is the hardest witness in the game, but never an unfair one. Watch the beam, wait for it to sweep past,
  keep a hedge between you and him (a witness needs your chest, senses.md decision 2).
- **He always calls.** His nerve never fails (no `scared`), and he calls about every deed, vandalism included, which
  most people only sometimes bother to. His call is quicker than anyone's.
- **He doesn't drop the call.** Walking up to a caller stops their call; walking up to him doesn't. He steps back to
  keep 4 m between you, still talking: *"Jag står tre meter ifrån honom nu, han ser sur ut."*
- **His statement is live.** Other witnesses tell the police where the deed was (senses.md, "Where the police go").
  Väktaren keeps you in sight and keeps telling them where you are now, for as long as he can see you: the police come
  to you, not to where the car stood. Get out of his sight and the updates stop. Once you're caught, he is the one who
  told them.
- **Knock him down** and he is a victim, as anyone your car hits. He gets up, brushes off his suit and calls. It costs
  you a star and gets you nothing.
- **By day**, if a player asks around, people have opinions: the kiosk keeper thinks he's lovely, the raggare think
  he's a nuisance, and Pastorn thinks he has the right idea and the wrong outfit.

## His numbers

First guesses, as a new `SenseKind.VAKTAREN` in `SENSES` (`src/game/sim/senses.ts`), beside the pedestrian he is built
from:

| | Pedestrian | Väktaren | Why |
|---|---|---|---|
| `sightM` (by day) | 35 | 70 | twice |
| `nearSenseM` (in the dark, all round) | 8 | 16 | twice |
| torch beam | – | ±0.3 rad, 45 m in the dark | new: his reach at night, and what the player reads |
| `sightHalfAngleRad` | 1.2 | 1.2 | not doubled: a field of view past 180° would see you behind him, and the cone is what a player learns |
| `hearScale` | 1 | 2 | twice: a sprint or a horn round the corner brings his torch round |
| `memoryS` | 10 | 20 | twice |
| attentiveness | 0.7–1 | 1 | always the most watchful |
| notice dwell | up to 1 s | up to 0.5 s | notices at the edge twice as quickly |
| nerve fails | 10–50% | never | he stays |
| calls at all (`callShare`) | 35–100% | 100% | always |
| call time | a deed's `callS` (3–6 s) | half of it (1.5–3 s) | he has the number ready |

The torch is the one new sense rule: a second range inside his field of view, lit whatever the hour, as a car's
headlights would be (`src/game/car-lamps.ts` draws those). It needs `visibleShare` to take a cone that's lit apart from
the light at the target's spot.

## His look

From a photo of the real suit, as a brief for `art-director`. The box model is a draft in `people-model.ts`
(`BodyKind.VAKTAREN`), in the workbench at `preview.html?model=p:vaktaren`.

- **The suit**: one dark colour head to toe, a navy so dark it reads as black, lifted off the ink's colour as the cast's
  black is. A zipped jacket; padded knees and elbows in a second dark shade. No cape. He's a walker, not a flyer.
- **The mask**: white, over the whole head, smooth, with big black eyes that slant up and out. The brightest thing on
  him, so he reads as a white face floating down the street at night before the rest of him shows.
- **The V**: two wide reflective bands from his shoulders down to a point mid-chest, each turning level across its
  shoulder, and a thin white line from the point down his zip to the belt.
- **Cuffs and gloves**: white cuffs between the sleeves and black gloves.
- **The belt**: pouches all round, one with a white first-aid cross, and a small red light.
- **Ours, for the game**: the long black torch held up at the shoulder, whose beam is his tell (What a player meets,
  above), the phone in his left hand while he calls, and a reflective band on each arm.
- Nothing that says police: no blue, no badge, no cap, no yellow hi-vis. That's the line the real Väktaren kept.

## His lines

Drafts for `writer`, in Skånska, the one voice in the village that isn't Småländska. Polite, calm, a bit formal, and
dead serious.

- Seeing a deed (the freeze and the shout): *"Hallå där! Jag ser dig, påg."* / *"Det där är inte din bil."* / *"Stopp.
  Jag är vittne."*
- Calling: *"Ja hej, det är Väktaren. Jag har en bilstöld vid Torget."* / *"Han kör norrut nu, en röd Volvo."* /
  *"Jag håller avstånd, precis som ni sagt."*
- Stepping back as you come up: *"Backa, tack. Jag pratar med polisen."*
- Knocked down: *"Aj. Det där skriver jag också upp."*
- Said hello to: *"God kväll. Ditt bakljus är trasigt, förresten."* / *"Allt lugnt? Bra."*
- At the end of his round, 04:00: *"Lugn natt, Vrigstad."*

## What it builds on, and what's missing

Built on the witnesses (senses.md, all of it on `main` since 2026-12-30). New parts, each its own piece of work:

1. **An NPC with a beat**: a pedestrian that walks a fixed route at set hours, the first of its kind. The crowd
   (`src/game/onlookers.ts` and the pedestrians) spawns and despawns by distance; he must be a fixed NPC who is always
   somewhere on his route, whether you're near or not. As the first NPC with a schedule, it sets the shape the
   neighbour at her window (#1606) and any later fixed character copies: raise that before building it.
2. **A sense kind of his own** (`SenseKind.VAKTAREN`), and the torch beam as a lit cone in `visibleShare`.
3. **A witness mode that follows**: keeps you in sight and sends your position while his call lasts, instead of the
   deed's spot. It depends on the police going where they're told (#1727, still behind `?lab=heist`).
4. **His model**, the torch's light and beam (a cone on the ground, as the debug view's viewsheds, but for everyone),
   and his lines.
5. **A lab** while it's tried (`?lab=vaktaren`), and a gateway, say his torch left on a bench at Torget by day, which
   says he'll be out tonight.

## Open questions

- Does his live statement make him too strong? If a playtest says so, he could send your position every few seconds
  instead of all the time.
- Should he step in ever, as the real one said he would when a crime was happening? The game has no citizen's arrest;
  standing in a car's way at the car park, arms spread, is one idea. Leave it out for now.
- Does anything make him leave you alone? A trisslott won't buy him (he'd report the bribe). Maybe nothing should.
- In multiplayer, whose window's Väktaren is he? As the police, he'd be each window's own until #1307.
