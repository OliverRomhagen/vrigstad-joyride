# Knallen: the pedlar who walks a round

In the game as a lab, `?lab=knallen`: he and Dragen walk a round by day, and Draugr walks the woods by night (see "The
round" and "Draugr" below). Their models are the game's (`src/game/cast/knallen.ts`), and the workbench shows him at
`preview.html?model=p:knallen` (add `&armed` for his staff raised). A man who sells things nobody in Vrigstad makes, on foot, on a
round that changes from day to day: you learn where he'll be, and you can still miss him. The touchstones are Beetle in
the Zelda games, who keeps a schedule and runs up to you when he sees you, and the old Swedish luffare, the tramp who
walked between farms, as in *Rasmus på luffen*. And a little of Radagast, the scruffy brown wizard of *The Lord of
the Rings*: not his look, but a man more at home with animals than people, who might know more than he lets on.

![Knallen, his pack and his staff](knallen.png)
![From behind: the rug across the top makes him a T](knallen-back.png)

His lines below are drafts for the `writer` agent.

## Who he is

A *knalle* is a pedlar from Sjuhärad, the country round Borås, who for two hundred years walked Småland's villages
with a pack of cloth, buttons and needles on his back and sold at the door. They were gone by the 1950s. Nobody told
Ivar.

He's half luffare too, the tramp of old Swedish country roads, as in Astrid Lindgren's *Rasmus på luffen*: a man who
walked from farm to farm, sold a few things, mended a pot or sharpened a knife for a meal, slept in the hayloft and
was gone before breakfast. Knallen sells like a knalle and lives like a luffare. He has nowhere he lives, only a
round.

Knallen, as the whole village calls him, walks out from Borås every spring with the knallebylte on his back, a pack
taller than he is, and sells at the roadside: socks, a kerosene lamp, a radio with one station, a pair of trainers
that say *Adibas*. Where the goods come from he never says. "Från stan, vettu."

**His manner:** he sees a customer from a hundred metres off and comes at a half-run, waving, already talking. He
haggles over everything and rounds every price down in your favour, out loud, so you know. Västgötska, not
småländska: *dä*, *å*, *hörru*, *int*, *la*, *vettu*. The village likes him and counts its change.

**A klok gubbe, maybe.** Every village had one once: the wise man who cured warts, found lost things and read the
weather, and was said to know a little *svartkonst*. Nobody in Vrigstad will say Knallen is one. But the cats follow
him through the village, a bullfinch nests in the rug on his pack, his rumours are always right, and Plåt-Pelle's dog
Bulten, who growls at everyone, lies down when he comes. He never does anything you'd call magic where anyone can see.

**He has no permit.** Gårdfarihandel has needed one for a hundred years, and Landsfiskalen has asked to see his. He
keeps no papers, and asks none of anyone either: he'll sell to you with three stars on your back.

## His look

From the `art-director` agent's design. 1.64 m to his cap, 2.32 m to the top of his staff: a short, wide man under a
walking pile of goods.

- **The knallebylte:** a wooden carrying frame with a bundle in ochre oilcloth, taller than his head, tied with twine.
  **Ochre is his colour**: nobody else wears it. A rag rug rolled across the top, wider than his shoulders, makes his
  outline a T from behind, where the chase camera sees him.
- **Goods on loops:** a kettle, a pair of boots by their laces, a kerosene lamp. Each has a **white price tag** on
  string: his mark, as gold is a legendary's. Tags go on goods only, never on him: Plåt-Pelle already priced himself.
- **A tin cowbell** off the rug's end, so you hear him round a corner before you see him, and a **bullfinch** nesting
  in the rug.
- **Borås check:** a tobacco waistcoat with a windowpane of ochre lines (lines, not squares, which are the police's),
  an oatmeal shirt, corduroy, a flat cap, a pencil behind his ear, and a scruffy brown-grey beard.

## His staff, the knallekäpp

His walking stick and his weapon, the way the Basbazookan is EPA-lillebror's own: crooked juniper, taller than he is,
forked at the top round an old glass fishing float in its net, like a crystal ball. It's the one hint of the wizard:
no robe and no pointed hat, as the cap and the pack keep him a pedlar.

- **Not a maker's:** no iron and ash (Smedjan), no green and orange (Jaktlaget). The grip is his own ochre oilcloth,
  with one tag on it, the only thing he owns that's *inte till salu*.
- **Walking**, it's planted in his right hand. **Armed**, he raises it upright before him in both hands, the float
  high over his head.
- **What it does** is for the `systems-designer` and the hero battle (`../hero-battle.md`) to decide. A melee knock,
  as the shovel is, with something a little odd: a thump on the ground that sends the cats running to him, or a knock
  that makes whoever it hits forget for a moment that they were chasing you.

![Armed: the staff raised](knallen-armed.png)

## At a stop: the shop set out

When he stops, the pack comes off and stands on its frame beside him, the rug unrolls on the ground in front of him and
the goods go out on it, every one with its tag turned to you: the kettle, the boots, the lamp, a radio with one
station, Adibas, rolled socks and a maker's loose parts. The day's find stands on a crate at the rug's corner under a
cloth turned back, in the gold leaf only a legendary has. His left hand is out over the goods, palm up. The workbench
shows it at `preview.html?model=knallen-shop`.

![Knallen's shop at a stop, Dragen beside him](knallen-shop.png)

## Dragen, who walks with him

Knallen doesn't always walk alone. Dragen played guitar in the sleaze band the two of them had in Borås in the 80s, and
some days he walks the round too: he plays at the stops while Knallen sells, and the music draws the crowd (and is a
third way to find them, after the bell and the whistle). The model is `BodyKind.DRAGEN`, at
`preview.html?model=p:dragen`; not yet shown to the `art-director` agent.

Dragen also goes by Dregel, Drummel and Dravel: people in the village mix his name up, and the game does too, as an
inside joke (*kärt barn har många namn*), so a different spelling now and then is on purpose. His nameplate (#1479) will
show it: mostly "Dragen", now and then another spelling, picked by the date so everyone in a room sees the same one. The
wiki calls him Dragen and leaves the drift for players to notice. In code he stays `BodyKind.DRAGEN`.

- **A goblin of a man,** 1.4 m: a big head with big ears and a big nose, arms that reach his knees, pointed boots and
  a wide grin. Beside short, wide Knallen he's short and narrow, with a long guitar where Knallen has his pack.
- **Hair still dyed black,** long and stringy, with the grey growing through in streaks: he's stopped keeping up.
- **His colour is burgundy,** the guitar's, and his scarf's. Nobody else wears it.
- **The guitar** on his back is taller than he is, its headstock over his head.
- **Nobody knows his real name.** Dragen is what everyone calls him, and has since Borås; ask Knallen and he says he
  promised never to tell. Ask Dragen and he tells you a different one each time.
- **The name** is a nod to Småland's rock king, and only the name: none of his face, tattoos or songs. Real people
  need the maintainers' go-ahead (AGENTS.md, Language and tone), and the maintainers gave it on 2026-12-19.

![Dragen](dragen.png)
![From behind: the guitar taller than him](dragen-back.png)

### At cards

An evening at a stop, before Knallen turns in: the pack laid on its side for a table with the rug over it for a cloth,
Knallen on a crate and Dragen on a chopping block, poker by the lamp, coffee from the kettle, the pot in kronor.
Dragen has an ace up his sleeve, its corner out of his cuff. Knallen has turned his glass float to the table, and
knows. The workbench shows it at `preview.html?model=knallen-cards`. Something to sit down to some day: a hand of
poker with the two of them, for money, where reading Dragen is the game.

![Knallen and Dragen at cards](knallen-cards.png)

## Draugr: Dragen after dark

Dragen has a night self, a Jekyll and Hyde. When the sun goes down he gets up from the camp and walks into the woods
alone, and he isn't Dragen any more: the village calls him **Draugr**, after the dead who walk at night in the old
stories. Knallen stays by the camp and doesn't ask. Before sunrise Draugr walks back, sits down where Dragen sat, and
it's Dragen who wakes, with pine needles in his hair and no idea why.

- **His look**, from the `art-director` agent: the same man gone dark. His outline stays (1.4 m, the ears and the
  nose, the pointed boots), and so do the burgundy guitar and scarf nobody else wears, so you know him. He hunches
  further, his arms hang to his knees, his skin goes a cold grey-green, his grey streaks go frost white and the grin
  is gone. The guitar hangs upside down on a slack strap, its body a hump between his shoulders and its headstock
  scraping the ground behind him. His eyes are two pale lichen-green plates that catch the moon. The workbench
  shows him at `preview.html?model=p:draugr`.
- **What he does**, from the `ai-programmer` agent: he skulks. He wanders the woods by the camp in creeps and
  freezes, hunched and swaying as he goes and dead still between. When he sees you, within 40 m and in any
  direction, he stops dead and stares; after a few seconds he sidles round you at the same distance, still staring,
  then stops and stares again. Walk away and he follows, 20 to 25 m behind, in fits and starts. Walk at him and he
  startles, freezes a moment facing you, and bolts. He never leaves the woods: from a field you see him stop at the
  treeline and stand there. He never attacks, for now.
- **The chase** is what he's for, for now: a night chase you can only just win. Fresh, he runs a little faster than
  you (8.8 m/s to your 8); he tires as he runs, down to 6.8, so a player who keeps after him on foot catches him after
  some fifteen seconds, and sooner by driving him into the treeline. Walk after him, or give up, and he gets away,
  and turns to stare again from 30 m. Caught, he's gone for the rest of the night. From a car he runs from you, but
  can't be caught. A second chase soon after the first starts him tired.
- **His disguise** (#2444): once he has followed or watched you and nobody has looked at him for 0.8 s, he
  stands still as a copy of a birch near him, one tree too many in a gap between the trunks, leaning a little towards
  you, with his burgundy scarf round its trunk as the one tell. Only a birch: a spruce's crown comes down low and wide
  and would hide the scarf. Each time you look away a while, he creeps a few metres nearer as himself and stands as a
  tree again, never nearer than 13 m: a tree never moves, so whatever you catch moving is him, and turn round mid-creep
  and he freezes and stares. Walk within 8 m of the tree and it turns back into him in front of you, and he bolts into
  the chase; after that he stays himself for 20 s. He never changes while anyone can see the tree, its crown included.
- **Knallen's lantern** is the safe place. At night Knallen sits by the fire with the kerosene lamp off his pack lit
  at his feet, and its warm light lies on the ground round the camp, 9 m across each way. Draugr slinks out of it at dusk and never comes back
  into it before dawn: standing by Knallen, you see him only at the edge of the light, watching. The light is drawn,
  not a light in the scene, as the street lamps' pools are.
- **Still open:** what catching him gives you (a line, a reward: for the `writer` and the `game-designer`), whether
  he does more than stalk and run (a scare, a theft from the car, something only at full moon), and whether players
  can find out that he's Dragen, or only guess.

## Their kits: the wizard and the bard

A proposal for the hero battle (`../hero-battle.md`) and for the open world, for the `game-designer` and
`systems-designer` agents to shape. Neither of them heals: Freddie För Tusan heals with song and Pigga Pensionärer with
coffee already, so these two hold a fight up instead. Knallen is the support who sees and tricks, Dragen the bard who
sets the tempo.

**Knallen, the klok gubbe:**

- **The knallekäpp** (weapon): a melee knock that staggers. Tapped on the ground, the glass float glows and every
  enemy within 20 m shows through walls to his team for 4 s: what he "just knows".
- **The bell** (ability): he rings it and the cats come, from wherever they are, weaving round the enemies' feet: a
  slow, in a circle, for a few seconds. Radagast's friendship with animals, in Vrigstad's own animals.
- **Dagens fynd** (ability): he tosses a teammate something from the pack, and nobody knows what until it lands: a
  shield, a burst of speed, a full clip, or now and then a kettle that does nothing at all.
- **Bytet** (ultimate): he swaps an enemy's weapon for a knock-off from the pack for 6 s, and they fight with what
  they're holding: a kettle, Adibas, a radio with one station.
- **In the open world:** the float shows him the police nearby on the minimap for a moment, and the cats follow him.

**Dragen, the bard:**

- **The guitar** (weapon): power chords, short range, that knock back; its sound, not a bullet, so it goes round
  corners.
- **Riffet** (ability): while he plays, his team nearby move faster, to his tempo. Lúcio's speed, where Freddie is
  Lúcio's heal.
- **Rundgång** (ability): feedback, a howl from the amp in his head: enemies in a cone before him are silenced, their
  abilities shut off for 2 s.
- **Extranummer** (ultimate): an encore. A spotlight from nowhere, and everyone near, the villagers too, stops to
  watch: enemies in the circle can't help turning to the stage, and in the open world the crowd blocks the road for
  the police.
- **In the open world:** busking at a stop earns kronor, more the bigger the crowd.

Silence, slow, reveal and a shield are already in the hero battle's list of effects it needs; the swap and the stage
would be new.

### To play: help Knallen and Dragen out of trouble

`kits.html`, beside the workbench, is a sketch to try the kits in: a yard at dusk with crates, the two of them, and
police on foot in waves, some with batons and some with paintball guns. You play one and the other fights beside you.
It's seen from above, the quickest way to see the circles and cones; in the game it would be from behind, as the rest
of the game is. Every number in it is a first guess. Serve the workbench (`README.md`) and open
`/docs/plans/npc-drafts/kits.html?as=knallen`, or `?as=dragen`.

It could grow into a minigame of its own, for the party night in `../game-design.md` (friends playing short minigames
around the village, Mario Party style), or a lab until then.

## The round

The part from Beetle that's worth taking: he's never in the same place at the same time, but he's never random
either.

- **A round each day.** The game keeps Swedish time now (#1677), so his day is a real one: he breaks camp half an
  hour after sunrise (never before 07:00) and is back at the camp as the sun sets. Between, he walks stop after
  stop, each a short one of 6 to 12 minutes, the next at least 400 m off and not one of the last two, until one more
  wouldn't leave time to walk home: on the move about three-quarters of the day, since a player who found him
  standing for an hour would see one piece of his round all session. Midwinter gives him six to nine stops, midsummer
  about twenty. A
  luffare keeps to the woods and the edge of the village, never its square: his stops are where the houses meet the
  trees (the top of Granbacksvägen, Slättsjövägen by the west woods, the camping at Slättsjön, Marknadsplatsen,
  Tallåsen, Eva Nydahls väg, the end of Industrigatan and the gate at Skroten, where he trades with Plåt-Pelle). He
  walks between them along the paths (the minimap's walking routes, #1232), choosing the woods' paths over the
  streets and going round the middle of the village, not through it; he steps onto the path at the point nearest
  where he stands, and on a street he walks the pavement's middle, as the crowd does, or the shoulder where there is
  none. 1.1 m/s, slowed to no less than 0.9 to fill a long day, and you can meet him on the way. The lab's numbers
  (`src/game/knallen-round.ts`) are first guesses, for the `systems-designer` agent.
- **Picked by the day, not by chance.** The stops come from the date through a seeded stream of their own
  (`makeRnd`), so the round is the same for every player on the same day, and where he is follows from the hour. That matters for multiplayer: a room is one
  village, and Knallen is in one place in it.
- **A schedule you can read.** The noticeboard at Torget has his round for today, in his hand, with times that are
  roughly right. The kiosk keeper knows where he was last seen.
- **He comes to you.** Within about 30 m, on foot, he sees you, rings his bell and half-runs over, as Beetle does.
  In a car he only waves: stop and get out.
- **At night** he keeps their camp, deep in the woods west of Granbacken, a few steps off a path, where a luffare would
  and allemansrätten lets him: 180 m from the nearest house and 75 m from the nearest street, out of sight of every
  home. His back
  to the trees, the village before him through them, a fire in a ring of stones and two seats, his crate and Dragen's
  chopping block. They sit there in the morning before they set off. After dark he sits alone, the lantern lit at his
  feet; Dragen's block stands empty, since Dragen is out as Draugr. The camp stays all day while they're out.
  Later it could be a hayloft, a different farm each day, as a luffare's was: a lantern in the barn door you can see
  across a field. Knock and he sells from the evening stock, half asleep.
- **Work for a meal:** as a luffare paid his way, he offers a small job at some stops: a pot mended, a knife
  sharpened, a dent in your car knocked out with his hammer. Cheap, a little rough, and done on the spot.
- **A lift to the next stop:** now and then he asks for one. Give him it and he pays in goods or a rumour, and tells
  you where he's going after: the way a player learns his round without reading the board.
- **His song:** he whistles on the road, the same old tune every time, a second way to hear him before you see him.

## What he sells

He's not a maker; he's how the makers' parts get around. The weapon plan (`../paintball-pistol/README.md`) leaves
open how you get parts, and says "The Knallen has no place yet". This is his place: he sells loose parts, from every
maker, that he picked up somewhere he won't name.

- **Loose parts:** a barrel, a stock, a hose, sold one at a time, never a whole gun. No part is strictly better than
  another, as the plan has it, so his are the makers' own, not worse copies: what he has is what's different, not what's
  cheap.
- **Dagens fynd:** one part a day that's worth the walk, never the same two days running, now and then the part a
  legendary needs. This is the reason to learn his round.
- **Knock-offs, as a joke only:** *Adibas* trainers, a cap that says *Volvå*. They look wrong and work the same.
- **The ordinary:** trisslotter he sells above the kiosk's price ("men dom här vinner oftare, dä ä la känt"; they don't), food that
  heals, a map of the village with one thing on it that the minimap doesn't show.
- **Rumours, for a coin:** where Kaparen's camp is today, where a cat has been seen, which house is a safehouse.

## The village and him

- **Plåt-Pelle** sells him scrap parts at the gate and calls him a thief for the prices he gets for them. They have
  coffee anyway.
- **Kaparen** is his best customer: petrol, coffee and string. Neither asks where the other's goods came from.
- **Landsfiskalen** wants the permit, and has a form ready for the day he catches him. Knallen sells to you with
  stars on your back, but hides nobody: the police are your problem.
- **Run him over** and it costs a star, as any pedestrian does, and the pack bursts: junk all over the road, nothing
  worth picking up. He remembers you for the rest of the day, with higher prices and a word about why.

## What he says (drafts for the `writer`)

- *”Hörru! Hörru du! Vänta lite!”*, *”Hörru! Stanna, ja ska bara visa en grej!”*, *”Hallå där! Vänta, vänta!”*
  (seeing you, half-running; it plays every time, so it needs all three)
- *”Dä ä int nåt fel på dom. Dom ä bara lite… töcke.”* (the *Adibas*; *töcke* is Borås for *sån*)
- *”Papper? Ja har inga papper. Du har la inga du heller, ser ja.”* (selling to you with stars)
- *”Ja ä ve kiosken i morrn. Eller ve sjön. Nånstans ä ja, dä ä la säkert.”*
- *”Tjugotre… vi säjer tjugo. Ja ä för snäll, dä ä mitt fel.”* (rounding down out loud; prices are placeholders)
- *”Ja glömmer int ansikten, vettu. Å int bilar heller.”* (after you've run him over)

## Other ideas, if Knallen isn't the one

Each keeps the round and the coming to you, and changes who walks it:

- **The ice-cream van** of our own, on a slow route through the village with its jingle: you hear it, you chase it.
  Drives instead of walks, so it can be stolen, which gives a chase of its own.
- **The knife grinder** on a bicycle with a grinding wheel on the carrier, who sharpens: he upgrades the shovel and
  the blades a tier, for a day, wherever he's stopped.
- **The loppis lady** with a trailer, who sets up a flea market at a different farm each weekend, with a hand-painted
  sign at the road.

## What building him needs first

He'd be the first person in the game who goes about a day on a schedule, so he sets the shape for the rest, and some
of what he stands on isn't there yet:

- **A day number** ([#1685](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1685)): the round comes from
  the real date, which the clock keeps since #1677, so each day in Vrigstad has its own round. A clock run fast
  (`time speed`) or held at an hour still shows one date's round, since nothing counts game days yet.
- **Named people with a day of their own** ([#1119 "Named people weigh their needs and go about their
  day, from a home of their own"](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1119)): he's that issue's
  simplest case, a schedule with no needs, and could be its first user.
- **Buying from you**, a new way to earn, is left out: it's the `economy-designer` agent's to weigh, as an issue of
  its own.
- **Something to sell and somewhere to keep it:** the weapons' loose parts and the one inventory
  ([#713](https://github.com/OliverRomhagen/vrigstad-joyride/issues/713)), as neither is in the game yet.

Open questions: is he the pedlar, or one of the other ideas above; does his round follow a real week (Monday's
round is always Monday's) or the game's days; and is he a man the village always had, or one who turns up for the
first time while you play.
