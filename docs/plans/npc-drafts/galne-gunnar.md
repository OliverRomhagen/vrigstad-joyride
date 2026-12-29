# Galne Gunnar: the shooting guild's last member

A draft, nothing decided: the person at the arena's gateway, who lets you into the arena mode. The ticket is
[#2677](https://github.com/OliverRomhagen/vrigstad-joyride/issues/2677). The workbench shows him at
`preview.html?model=p:gunnar` (add `&armed` for his gavel raised). His lines below are drafts from the `writer` agent,
and his look is from the `art-director` agent's design.

![Galne Gunnar, the banner and the ledger](galne-gunnar.png)
![From behind: the banner off his left shoulder](galne-gunnar-back.png)

## Who he is

Gunnar is the chairman of *Svinseryds Skyttegille, grundat 1949*. He is also its secretary and its treasurer, and its
only living member. The guild is made up, named for the farm on the economic map sheet the range comes from, so no
real club or its officers are in it.

A guild needs members to keep its range, so Gunnar stuffed some out of straw. The Halmgubbar are on his members' list,
with names and birth years, wearing the old members' overalls. He drills them like a sergeant every morning. The
village calls him *Galne Gunnar* because he swears they've learned to shoot back.

In the arena, they have.

**He runs everything as a meeting.** A round opens with a bang of the chairman's gavel ("Dunk! Mötet ä öppnat."), what
happens in it is entered in the protocol ("Antecknas."), and it is adjourned. He takes this as seriously as the drill,
and never winks: the player gets the joke without him explaining it.

**Under the joke**, he keeps the guild going so it isn't gone. That shows only in small things ("Du ä första levande
medlemmen på länge", "Hälsa i byn att gillet lever"), never as self-pity. A live visitor is the best thing that has
happened to the guild in years, so he's warm to you from the first line.

**The gavel** is village-built: the guild's real one went missing in 1974, so this one is a kubbe on a broom handle,
stained dark, with one brass band. Who took it is a story for the `writer`, and for a later quest.

**He carries no gun.** He is the only shooting man in the village with nothing to shoot, which keeps him affectionate,
and apart from the jägare and Kaparen.

## His look

1.80 m to his cap and 2.33 m to his banner's top: a narrow, upright man with his chest out as on parade, over thin old
legs. 47 boxes and 564 triangles, in line with the other drafted people.

- **Gillesblå, `#4d4a9c`, is his colour and nobody else's:** the indigo of the 1949 banner's velvet. It sits between
  the police's blue, which is only ever worn with its lime checks, and the pensioners' lilac. It is darker than the
  gegga's blue and purple, so a splat still shows on it. He wears it on the banner, the ledger and his sole stripe,
  nowhere else.
- **The guild's banner** stands off-centre over his left shoulder, on a pole from his belt up, with the guild's target
  in rings on it. From behind, where the chase camera sees him, he is a narrow man under a square flag.
- **A båtmössa,** the long, low side cap, which no other hat in the game has. It and his grey wool trousers are the
  bit of hemvärn about him, with no green and no camouflage, so he doesn't read as Jaktlaget.
- **A canvas shooting jacket** with a leather pad over the right shoulder, where the butt goes, and three
  *skyttemärken* on his left chest, in brass, silver and bronze.
- **Straw out of his collar,** the Halmgubbe's own straw (`#d8b45a`), as the one who stuffs them. That straw means
  "his members" wherever it shows.
- **The ledger of members** held to his chest on his left arm, and **the gavel** in his right.
- **A walrus moustache,** bushy grey brows and the warm smile.

**Armed**, he raises the gavel to bang it. With the banner on his left, he reads as a U from behind.

![Armed: the gavel up](galne-gunnar-armed.png)
![In solid black from behind](galne-gunnar-silhouette.png)

Left for the art-director's next round: the 3° lean back of a man on parade, which the drafts' bodies can't do yet.

## At the gateway

He is in the game now (`src/game/cast/gunnar.ts`, #2677), and the workbench draws him from there. He stands at the
shooting range, not at the arena: in the pavilion, by its back wall, facing the doorway you come in by from the
parking (`arenaSite` in `src/game/sim/gateways.ts`). E on him puts you at the arena, half a kilometre north-west, as
Lillebror's E puts you at the RC toys. His notice for the guild, nailed to the big tree on the lawn by where you start
at Torget (`src/game/sim/notes.ts`), is a second way in: E there opens it to read, and its button takes you to the arena.

He lives in the club's falu-red cottage behind the pavilion, and keeps the guild's hours, 08:00 to 18:00 (`GILLET_HOURS`
in `src/game/opening-hours.ts`): early enough that on a summer evening you see him walk home in daylight. At closing he
walks out through the pavilion's doorway, round its back corner and over to the cottage, whose door swings open for him
and shuts behind him; at 08:00 he comes out and walks back to his spot (`src/game/gillet-host.ts`). Standing in his way
stops him until you step aside, and standing on his spot, he takes up his post beside you. While he is away from it, his
E and his ring at the range are gone; his notice at Torget still leads to the arena. His walk, his door and his step
through it are the same rules as Plåt-Pelle's into his hut (`src/game/home-walk.ts`), which later NPCs who live behind a
door can share. Far from you, in the arena included, he isn't walked: he is where the clock says.

What is built: him at his post and going home, and his lines on the way in, out and when the police end it. Leaving the
arena by the Play tab after closing puts you back in the pavilion you came in by, with no line from him: he's gone home
(`saysAway` in `src/game/sim/gateways.ts`). The rest below is still to do.

1. You walk up, and he greets you.
2. E on him makes you a member, then starts the arena and its setup screen, as the gateway's E does now. The English
   line on crouching behind a bale stays, since no other text says it.
3. He lends the guild's guns at the rack, and opens each round with the gavel.
4. He calls out each Halmgubbe who goes down, by name and birth year.
5. He closes the round with the gavel, and the protocol takes your time.
6. Leaving the arena, he sees you off.

With stars on you, he turns you away, as the gateway already does ("Lose the police first.").

## His lines

From the `writer` agent. Småland dialect (*ä*, *dä*, *ja*, *mej/dej/sej*, *di*, *opp*, *te*, *tebaks*), in two
registers: the förening meeting (*Mötet ä öppnat*, *Antecknas*, *Bifalles*, *Paragraf*, *Protokollet justeras*) and the
drill sergeant (*Giv akt!*, *Rättning!*, short orders by first name). Never Knallen's *hörru* or *vettu*. The gavel is a
written "Dunk!" at the start of a line, since a toast has no italics. Each line is short enough for a toast.

| When | Lines |
|---|---|
| The first time you walk up | ”Halt! Ä du medlem? Nä. Dä ska vi rätta te.” · ”Gunnar. Ordförande. Å sekreterare. Å kassör.” · ”En besökare! Dä får ja föra in i protokollet.” |
| Later visits | ”Nämen, medlemmen! Välkommen tebaks.” · ”Där ä du ju. Gubbarna har saknat dej.” · ”Di kallar mej galen. Di har int sett gubbarna skjuta.” |
| E on him | ”Ansökan bifalles. Här ä ditt medlemskort.” · ”Avgiften? Den efterskänks. Styrelsen ä enig.” · ”Välkommen. Du ä första levande medlemmen på länge.” |
| At the rack | ”Gillets bössor. Ta va du vill, ja för in dä i boken.” · ”Lämna tebaks sen. Di ä inventerade, varenda en.” · ”Kvittera här. Nä, dä behövs int. Ja litar på dej.” |
| A round opens | ”Dunk! Mötet ä öppnat. Gubbar, giv akt!” · ”Dunk! Närvarande: samtliga. Mötet ä öppnat.” |
| A challenge opens | ”Dunk! Paragraf ett: den som faller, ligger.” |
| A round closes | ”Dunk! Mötet ä avslutat. Ja för protokollet.” · ”Dunk! Inga övriga frågor? Mötet ä avslutat.” · ”Dunk! Ajournerat. Protokollet justeras sen.” |
| A Halmgubbe goes down, and gets up again | ”{namn} ä utslagen. Opp me dej, {namn}!” · ”{namn}, född -{år}. Opp å stå igen!” · ”Antecknas: {namn} nere. Igen.” |
| A Halmgubbe goes down in a challenge | ”{namn}, född -{år}, utslagen. Antecknas.” · ”{namn} ä ute för kvällen. Bokförs.” · ”Där föll {namn}. Kom ändå alltid sist te kaffet.” |
| You win the challenge (your time follows) | ”Dunk! Alla nere. Tid te protokollet:” · ”Rekord! Dä skriver ja me stora bokstäver.” · ”Bifalles enhälligt: du vann. Ja röstade ja.” |
| The straw men down you | ”Gubbarna vann. Ja sa ju att di skjuter.” · ”Ser du? Di har lärt sej. Å ingen tror mej.” · ”Dunk! Halmen vann. Bättre lycka på årsmötet.” |
| You leave the arena | ”Mötet ajourneras. Kom tebaks te årsmötet!” · ”Hälsa i byn att gillet lever!” · ”Bössan stannar hos gillet. Du ä alltid välkommen.” |
| You come with stars on you | ”Polisen i hälarna? Kom tebaks när du ä ensam.” · ”Paragraf nie: inga medlemmar me blåljus efter sej.” · ”Skaka av dej polisen först. Ja vill ha lugn på mötet.” |
| Drilling the straw men, while you stand by | ”Rättning, Folke! Du lutar igen.” · ”Elof, du tappar halm. Igen.” · ”Giv akt! Ingen skjuter förrän ja säjer te.” · ”Ragnar, mössan rak! Vi har besök.” · ”Bra, Tekla. Resten av er: titta på Tekla.” |

### The members' list

First names only, so no line points at a real Vrigstad family. The founders were born before about 1931; the rest
joined later. Tekla is the guild's best shot.

Valfrid (-16), Algot (-19), Tekla (-21), Folke (-24), Elof (-27), Ragnar (-29), Sixten (-31), Bengt-Göran (-38),
Karl-Erik (-42).

## What building him needs

- **Names for the Halmgubbar.** Nothing gives a Halmgubbe a name yet. Each one on a stage takes a member from the list,
  by his place on the stage, so every player in a room hears the same name (never from `Math.random`).
- **His lines in place of the gun club's.** `src/game/arena.ts` says its lines as "the gun club" (`START_LINE`,
  `UTSLAGEN_LINE`, `CHALLENGE_LINE`, `WON_LINE`, `LOST_LINE`); they become his.
- **When the greeting and the drill lines play.** There is no idle timer or greeting cooldown to hang them on yet.
- **His body in the game** goes through the drafted cast's shared builder (`src/game/cast/`), as Knallen's did, not a
  hand copy.

## Open questions

- **His ring:** does he stand in for the gateway's ring on the ground, or beside it?
- **Pointing players to him:** does the range's firing line get a hint, such as a sign or a line from him there by day?
- **His colour:** indigo and the police's blue may merge for colour-blind players. Ask the `accessibility-specialist`
  agent to look at him beside the police.
- **Jaktlaget:** the cast review puts the hunting club at the range on Skyttevägen by day. The guild is a different
  club, which shoots targets, not elk. Do the two have a rivalry?
- **Ideas for later:** the guild's protocol as the arena's record board, with *Skyttekung* for whoever wins the
  challenge fastest. A gillesblå armband on each Halmgubbe would tie the members to him, if the Halmgubbe's body can
  take one more part.
