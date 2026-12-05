# Raggarna: the close-range brawlers

A plan from the `game-designer` agent, nothing in the game yet. **Every number is a starting value for the
`systems-designer` agent.** The player has 100 HP; a cat's scratch takes 5.

The drafts so far (`people-model.ts`, `effects-model.ts`, the weapon drafts in `../paintball-pistol/`) gave the raggare a
burp and a fart, both a gas cloud with a comic word: one joke told twice, and nothing to fight with. Here they become
the class that fights at arm's length, and the two gases become two different jobs.

## The class

Raggarna fight at arm's length. Jaktlaget hit you from far off if you stand still. EPA-gänget fill a street with bass
you can outrun but can't dodge. Pigga Pensionärer stop you from moving. Raggare are only dangerous once they're close.
They're slow and loud, and every move has a wind-up as big as in an old film, so your answers are space and your car.
Their gas holds ground rather than reaching far: Wagge shoves you out, and Conny leaves spots you can't stand in.

Moment to moment, you read a tell and step aside or drive off. Over a session, a raggare gang is a place to avoid, or
to beat for a garage weapon.

## The characters

Timing is wind-up / how long it lasts / cooldown, in seconds.

| Who | Move | Range and shape | Timing | Effect | Tell | Counter |
|---|---|---|---|---|---|---|
| Wagge | **Rapen** (burp) | a 60° cone, 4 m deep | 0.8 / 0.3 / 6 | shoves you 5 m back, 5 HP | leans back, thumps his chest, cheeks swell, a low rumble | step out of the cone sideways, or get behind him |
| Conny | **Prutten** (fart) | a cloud 2.5 m across where he stood, which stays | 1.0 / 8 / 10 | 4 HP/s while you're inside | stops, squats, red face, a small squeak | don't chase him through his own trail; a car is immune |
| Tvåvåningsraggarn | **Markslaget** (ground slam) | a circle of 3 m | 1.5 / 0.2 / 8 | knocks you down for 1.5 s, 15 HP | Wagge sways, Conny raises both arms, both shout | get out of the circle; it walks at 60% speed |
| Tvåvåningsraggarn | **Tutan** (the fart horn) | a 120° wave rolling out to 10 m | 1.2 / 0.6 / 12 | staggers you 0.5 s, shoves you 3 m, no damage | the horn swells, Conny puffs his cheeks | stand behind them |
| Raggarbrud | **Hårsprejlågan** (hairspray flame) | a 20° cone, 5 m deep | 0.6 / 1.5 / 7 | 6 HP/s | shakes the can (a rattle), then the lighter clicks | she can't turn while it burns: step sideways |
| Freddie För Tusan | **Rock-Rullen**, his legendary six-shooter, and an aura | 15 m round him | — | raggare inside move 20% faster, their cooldowns 20% shorter | you hear his song before you see him | deal with him first, or draw the others out of range |

Freddie is the ranged exception: Rock-Rullen fires his song.

## Melee weapons (maker: Raggarna)

The maker's look (black lacquer, chrome, fox-rust flames, a fuzzy die) is enough; no new maker. Default builds, not
levels: each tier swings slower and hits harder, so it trades speed for weight rather than climbing a ladder.

| Tier | Weapon | Holder | Reach | Swing (s) | Hit |
|---|---|---|---|---|---|
| 1 | **Däckjärnet** (tyre iron), bare steel | any raggare in the gang | 1.5 m | 0.5 | 10 HP, a small knockback |
| 2 | **Hjulkorset** (lug wrench), the full kit: lacquer, flames, a die | Wagge | 1.8 m, a 120° arc | 0.8 | 12 HP, shoves you 2 m |
| 3 | **Domkraften** (car jack), with brass; its screw is the part that visibly works | Conny | 1.2 m, overhead | 1.3 | 18 HP, staggers you 1 s |

**Kammen**, the long chrome comb, is Raggarbrud's own: a quick jab (1.2 m, 0.3 s, 6 HP, no knockback), the hairspray
in her other hand. No legendary yet; a gold-leaf comb could come later.

## Car moves

- **Now**, with a parked raggarbil as a prop:
  - **Tutan** (the horn): a raggare leans in and honks. An 8 m cone that staggers you for 1 s, every 10 s.
  - **Helljuset** (full beam), at night only: the screen goes white for 0.8 s if you're in front of the car.
- **Later**, each its own issue: a burnout smoke cloud (the car has to spin its wheels), and raggare chasing you by car
  (they have to drive as NPCs).

## The effects

The two gases share the stink olive (`#7d8a2e`, its rim `#5f5a22`) but never the shape.

- **The burp:** a see-through fan, 60° wide and 4 m deep, out of the mouth in 0.15 s and gone after 0.4 s, with rays
  along it. During the wind-up its size shows faintly on the ground, so the player learns its reach. Word: **RAAAP**.
- **The fart:** a low dome 2.5 m across and about 1.2 m tall, low enough to see over but plainly not a place to stand.
  Its edge is a darker ring on the ground, with puffs rolling slowly round it. It holds 8 s, and in its last 2 s it
  shrinks and thins, so it shows it's ending. Two cartoon flies circle it. Word: **PRUTT**, at the release only. At
  most two clouds at once.
- **The fart horn:** rings of sound, the shape of Dunken's wave so the player already reads it, in olive with a brass
  glint.
- **The flame:** a short orange tongue with a pale mist of hairspray in front.

Drafted in the workbench so far: the four melee weapons in the raggare's hands, the burp's cone and the fart's dome.

## Decided

By the maintainers, on the plan's three questions:

1. **Both enemies and playable.** The raggare are enemies, and could open as a class the player takes: in multiplayer,
   or through a pick-your-side storyline in story mode. The specifics are open; Freddie's aura would then help the
   player's side too.
2. **Raggarna's ranged guns stay**, the Kassettbandaren and the workshop's Rapkanonen, as guns the player builds from
   this maker. The raggare themselves carry garage tools.
3. **Freddie is Vrigstad's legend; Wagge and Conny come from Moheda**, so the gang has a reason to turn up, and the
   village keeps its own.

## Later, each its own issue

- The hairspray flame lights Conny's cloud into a puff: a combo between their moves.
- Knock Wagge's legs and Tvåvåningsraggarn topples into two raggare for 3 s.
- The burnout cloud; raggare driving; a legendary comb.
