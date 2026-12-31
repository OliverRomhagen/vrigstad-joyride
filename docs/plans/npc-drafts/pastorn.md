# Pastorn

The village priest at Vrigstad kyrka, and the first named character with a conversation of choices ([#719](https://github.com/OliverRomhagen/vrigstad-joyride/issues/719)). He has misplaced his Bible, which is the start of his errand in [#4](https://github.com/OliverRomhagen/vrigstad-joyride/issues/4) ("Hitta pastorns bibel", after the priest in *Bygg båtar med Mulle Meck* who keeps losing his Bible along the shore).

He is invented and named only by his title: the parish has real clergy, and nothing of theirs is taken.

## Who he is

A mild, sleepy priest in his sixties who speaks the same Småländska as the rest of the village and calls the player *mitt barn*. He sees exactly what the player is and blesses them anyway, "and the car you're driving, whoever's it is". His running joke is *"Som dä står skrivet…"*: he starts to quote scripture, loses the thread, and admits it says so somewhere. He can't look it up, because his Bible is gone.

## How he looks

Code: `src/game/cast/pastorn.ts`. In the workbench under The church.

- **His colour is syjuntans petrol** (`#2a6f6a`), the parish sewing circle's yarn, and nobody else's: his clergy shirt, both cuffs, his soles and his Bible's knitted cosy. So the Bible reads as his wherever it lies.
- **A Swedish priest as he's known from across Torget**: the coloured clergy shirt with a white *rundkrage* all the way round, under an open black jacket to the thigh, and a silver cross on a long chain. (Svenska kyrkan: priests most often wear blue or black and deacons green, so petrol leans towards a deacon's colour; it was kept as his colour.)
- **Bald, with a grey fringe**: the one named man without a hat, so the chase camera knows him by his crown.
- **The joke is his left arm**, folded to hold the Bible he always carries, with a curled hand and nothing in it. Nothing else on him competes with it.
- **The Bible as a drop** floats and turns as the pickups do, in the cosy, with the cross on both covers and the pages' cream edge down its open side, in a pale petrol glow.

## Where he is and what he does

Code: `src/game/pastorn.ts`, drawn by `src/game/render/pastorn.ts`.

He strolls about in front of the church tower, from its north door out over the path between the lanterns, using the lingering Dragen does at a stop on Knallen's round (`src/game/sim/linger.ts`). He pauses at each spot and looks about, and comes back to the door at each stay's start and end. While you talk to him he stops and turns to you, with his right hand up.

## His conversation

Code: `src/game/dialogue/pastorn.ts`, played by `src/game/dialogue/conversation.ts`. From the writer agent.

- He greets a stranger, someone he knows, someone wanted and someone at night differently: the first opening that holds plays.
- Each line has two or three answers, one always polite. "Har pastorn tappat nåt?" can be asked from most places, and is the one answer #4 will change to start his errand.
- He tells about his Bible once (the `asked-bible` flag), and after that only that it is still lost; at night he is too tired to.

## Not yet

- His errand itself, the Bible lying lost somewhere to bring back: #4.
- The player walks through him: none of the cast stands in your way yet.
- He strolls on a clock of his own, so two players in a room see him in different places.
- No wiki page yet, so the prompt doesn't offer to show who he is (B).
