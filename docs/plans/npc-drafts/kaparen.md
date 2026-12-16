# Kaparen: the pirate in the woods

A draft, nothing in the game yet. The model is `BodyKind.KAPAREN` in `people-model.ts`, and the workbench shows him
beside his bike at `preview.html?model=kaparen`. A player character first, built by the dev who dreamt him up, and a
man you can meet in the woods second. His lines below are drafts for the `writer` agent.

![Kaparen beside his crosser](kaparen.png)
![From behind: the skull on the cape and the flag on the whip](kaparen-back.png)

## Who he is

A kapare is a privateer: a pirate with a letter that says it's legal. Kaparen has no such letter, only the attitude.

He grew up in Motala on summer nights at the speedway, with the home team's pirate flag over the stands, and that is
where the skull and crossbones on everything he owns comes from. Work brought him down to Småland, and the woods kept
him there. He joined Jaktlaget, the village's hunting club, for the woods and the rifle, and lasted one season.

**Or so he says.** He can't leave a pun alone: every second thing he says is a play on words, groan-worthy and
delivered with a straight face. Anyone in Småland knows what that means. Nobody from Motala talks like that; it's the
mark of a Gothenburger, and the village has its suspicions. Ask him straight out and he changes the subject, with
another pun.

**Why he left:** the club's rule is an orange vest and an orange cap in the woods, so nobody shoots you by mistake. A
sniper who wants to be seen by nobody would not wear one. The meeting about it went on for three hours. He walked out
of the clubhouse with the club's Älgstudsare over his shoulder, "on loan", and has been "returning it soon" ever since.

**How he lives:** in a camp under a tarp in the spruce woods out past Hagabanan, the motocross track, on what he
catches, coffee from a sooty kettle and petrol from a green jerrycan. He is a rebel the way a man is when nobody asked
him to be one: no rules but his own, and his own are strict. He never shoots what he won't eat, never leaves litter and
never rides on the farmers' fields.

## His gear, and who made it

Everything he owns was someone else's first, and the makers still show (the makers are in
`../paintball-pistol/README.md`):

- **The rifle** is Jaktlaget's Älgstudsare. He painted it black, wrapped it in camo strips and screwed on a
  suppressor he made himself. The walnut shows where the paint wore off, the bolt handle is still the club's antler
  tine, and the sling is still the club's orange baler twine. It's the only orange he'll wear.
- **The crosser** was a burnt-out Husqvarna 250 CR on Plåt-Pelle's scrap heap at Skroten. Pelle sold it to him for a
  crate of perch and helped with the welding, as he did with Gamla Bettan, the club's crossbow. Its paint is a camo
  he sprayed through a fern. On the back: a bedroll and saddlebags tied on with twine, and a jerrycan in hunter green,
  also the club's.
- **The cape** is an old army camo tarp with a hood sewn on, and the skull on its back is painted in bone white. The
  **flag** on his speedway whip is a hunting vest dyed black, with the same skull. Bone white is his colour: nobody
  else in the village wears it.
- **The bandana** stays up. Some say it's for the dust off the track; he says it's for the mosquitoes.
- **Tysta Tora** is what he calls the rifle now: with the suppressor on, nobody sees where its shot came from.

## Hofmästaren

His crow, and the only other member of his crew. A pirate is meant to have a parrot on his shoulder; the woods' answer
is a hooded crow who carries himself like a head waiter. Hooded crows are already dressed for it: a black hood, black
wings and tail over a grey body, a tailcoat over a waistcoat. Hofmästaren stands at attention on Kaparen's left
shoulder, chin up, in a starched shirt front of the crew's bone white and a bow tie Kaparen tied for him from the
hunting club's orange baler twine. On the bike he rides on the handlebars, the crosser's figurehead.

![Hofmästaren](hofmastaren.png)

- **Why the left shoulder:** the rifle hangs on the right, and its suppressor would merge with him from behind.
- **His manner:** dignified, a little disapproving of everything, never flustered. He announces Kaparen's arrival
  with one dry caw, and looks away from the puns.
- **What he doesn't have:** no eyepatch, tricorn or parrot gags (Kaparen is the pirate; the crow is staff), no top
  hat or monocle (the shirt front is the one butler mark), and no skull (the bone white already says crew).
- **The rule for the crew:** bone white marks a member of his crew; the club's twine shows only where Kaparen tied it.
  Anyone who joins them later follows it.

The model is a draft in `animals-model.ts` (`AnimalId.HOFMASTAREN`), on his shoulder in the workbench's scene of him
(`preview.html?model=kaparen`), from the `art-director` agent's design.

## The village and him

- **Jaktlaget** want their rifle back, and say so on a note pinned up in the clubhouse ("Efterlyst: Älgstudsare. Och
  en jägare"). The jägarinna, the club's coffee keeper, still leaves a thermos for him at the edge of the woods.
- **The police:** Landsfiskalen has a thick file of unpaid fines for riding the crosser on the forest roads. Nobody
  has managed to serve them, since nobody has managed to find him.
- **EPA-gänget** think he is the coolest man alive. The little brother has started wearing a bandana.
- **The raggare** meet him at Hagabanan on summer nights, where the crosser beats every car round the track, and they
  respect that, grudgingly.

## What he says (drafts for the `writer`)

- *"Orange väst? Då kan jag lika gärna ringa älgen och säga att jag kommer."*
- *"Bössan? Den är på lån. Långtidslån."*
- *"Spår av mig? Nej. Det är det som är grejen."*
- More of his puns, the Gothenburg kind, are for the `writer` to write: one in every other line, never explained.

## In the game

**Next, behind a lab flag** (#1484, built in #1486, #1488 and #1490, open as this is written): `?lab=kaparen` will
play as him, on his camo crosser with the flag, and with `?lab=kaparen,pickadoll` he will fire Tysta Tora, in place of
the club's Älgstudsare. Hofmästaren isn't in the game yet.

**Some day:**

- **Your character:** a whole outfit in the character builder (#18, Oliver's), not seven parts: the cape, the
  hood, the rifle on his back and the skull come as one. The look is saved in the browser as every look is, so he's
  there every time you play.
- **His own, as a joke:** he's the dev's character. Everyone else can meet him in the woods, but wearing him needs a
  phrase typed into the console that only the dev knows. The game's code is public, so a determined player could
  find a way round it, and that's fine: it's a joke, not a lock.
- **An NPC:** in his camp past Hagabanan. Ride up on the crosser and he'll race you; turn up with Jaktlaget's
  orange on and he's gone before you get off the bike.
- **In a fight** (`../hero-battle.md`): the Jaktlaget role, damage at range, with stealth as his own move. Standing
  still in the woods, he fades into the moss until he fires.
- **His flag** is the first one a player could fly from the flag editor (#1481), and his speedway nights are the
  oval at Hagabanan (#1482).

Open questions: is he a playable outfit, an NPC or both; is the console phrase the way to unlock him; and does
Jaktlaget ever get their rifle back.
