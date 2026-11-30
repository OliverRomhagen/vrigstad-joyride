# Panels: one system for the windows over the game

A proposal, not decided. It grows out of [#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386) (the console as a Svelte component you can resize) and is part of [#51](https://github.com/OliverRomhagen/vrigstad-joyride/issues/51) (Svelte for the UI over the canvas).

## Why now

Several windows over the game are on their way, and each is being built on its own:

- the dev console, about to become Svelte and resizable ([#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386)), then to get tabs, a Log tab and panels ([#358](https://github.com/OliverRomhagen/vrigstad-joyride/issues/358));
- the tune panel, a Svelte window of sliders for the driving numbers ([#788](https://github.com/OliverRomhagen/vrigstad-joyride/pull/788));
- the flat map on M, a full-screen Svelte overlay that pauses the game ([#766](https://github.com/OliverRomhagen/vrigstad-joyride/pull/766));
- the pause menu, the garage and the kiosk menu, which exist today as hand-built DOM.

The long-term picture is WoW-style: windows with tabs and toolbars that you place and size yourself (the first comment on [#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386)).

Three questions are answered again by every one of them today:

1. **Where is it, and how big?** The console grows with its output; nothing remembers a size.
2. **What covers what?** Whatever comes later in `src/index.html` is on top; only two elements set a `z-index` ([#668](https://github.com/OliverRomhagen/vrigstad-joyride/issues/668)).
3. **Who gets the keys and the mouse?** `src/game/main.ts` asks "is something open" in six places, each listing different things (`!kmenu.hidden || pause.isOpen || inGarage()` and shorter versions), and they mean different things: in `actions.ts` "E closes it", in `prompt.ts` "it covers the prompt", in `input.ts` "a control can't be pressed". The order in which modules see a key is a chain written by hand (`devcon.takeKey(e) || pause.key(e) || garageHud?.takeKey(e) || menuKey(e)`). The console, the pause menu, the kiosk menu and the garage each keep their own flag to lock the mouse again on close, and the kiosk menu takes over the console's flag when it opens over it. The map in [#766](https://github.com/OliverRomhagen/vrigstad-joyride/pull/766) frees the mouse and never takes it back.

## The proposal

One store holds what every window shares. Components stay dumb: they draw what the store says and report what the player did.

### Two kinds of window

| Kind | Game behind it | Examples | Placement |
|---|---|---|---|
| **Panel** | keeps running | console, tune panel, later a log, a minimap settings box | floating in a fixed corner; the player resizes it; remembered |
| **Screen** | paused or blocked | pause menu, map, garage | fixed, full screen or centred; not movable |

In web terms, a panel is a non-modal dialog (`role="dialog"`, the page behind stays usable) and a screen is a modal one (`aria-modal="true"`, as the pause menu is today).

The kiosk menu keeps its look, a prompt in the HUD, but registers with the store like a screen: it is in every "is something open" check, so leaving it out would keep an `||` beside every store query.

### The store: `Panels` (`src/game/panels.svelte.ts`)

A class with `$state` fields, like the settings store (`src/game/settings.svelte.ts`). It knows:

- **Which windows exist.** Each registers once with a `PanelId` (an `as const` map, per AGENTS.md's naming rules), its kind, a default rectangle anchored to a corner, a minimum size, and whether it needs the cursor and the keyboard.
- **Which are open, and their order.** Opening or clicking a panel brings it to the front. A screen is always above every panel.
- **Each panel's rectangle,** anchored to its corner, so a window resize keeps it in place relative to that corner. Kept inside the screen. Saved in `localStorage` under one key, read with `try/catch`; a missing or broken save gives the defaults.
- **Who has the input, as separate questions.** Each window registers with flags: it needs the cursor, it takes the keys, it pauses the game, it covers the HUD. The store answers each question on its own (`cursorFree`, `keysTaken`, `paused`, `hudCovered`), so the six checks in `main.ts` keep their different meanings. The window on top of the stack gets keys first, replacing the hand-written key chain.
- **Focus, not just open.** A panel takes keys only while focus is inside it. A click on the game gives focus and the mouse lock back to the game and leaves the panel open, so you can drive with the tune panel up. Esc closes the focused panel; with none focused, it does what it does today (pause). Today's console is the opposite: it takes every key while open and closes on a click on the game (`devconsole.ts`).
- **The mouse lock.** The first window that needs the cursor frees the locked mouse; when the last one closes, the lock comes back if it was on before. This replaces the four relock flags (console, pause menu, kiosk menu, garage), and is what [#335](https://github.com/OliverRomhagen/vrigstad-joyride/issues/335) asks for: `Input` owns the cursor, and windows ask for it through the store.
- **Freeing the mouse without pausing.** Today the only way out of the lock is Esc, which also pauses the game, so leaving the window for a screenshot stops play. A held key (Alt, say) could free the cursor while held and leave the game running; a click on the game takes the lock back. Browsers only take the lock again after a click or a key press, which this fits. Letting go of the key doesn't lock it again, since a browser won't take the lock on a key release. It changes what the player can do, so it is its own PR after step 1.
- **Windows that arrive late.** A window can register at any time: the lab garage loads with `import()`.

The geometry (clamping, anchoring, resizing by an edge) is pure functions in `src/game/sim/panel-geometry.ts`, with unit tests. No DOM there.

### The frame: `Panel.svelte` (`src/game/ui/`)

One dumb component every floating panel uses:

- a title row (a close button with a Lucide icon), content in a slot, and resize grips on the edges and corners that face away from its corner;
- each panel has a fixed corner (the console bottom-left, the tune panel top-right), so they don't overlap; moving comes later, when an overlap asks for it;
- reads its rectangle and order from the store, writes back only through store methods (`resize`, `focus`, `close`);
- resizing is a Svelte attachment (`{@attach resizable(...)}`) over pointer events, so mouse and touch both work;
- `role="dialog"`, not modal, with a label; the grips are focusable and arrow keys resize by 16 px, so a keyboard player can resize too.

Screens don't use the frame; they use the store only to register, open, close and take input.

### Layers

Two kinds of "layer" are easy to mix up:

- **What covers what on screen** is the stacking order (`z-index`). All floating panels live in one container, `#panels`, with `isolation: isolate`, so a panel's order number never competes with the rest of the page. The container takes its place among the page's layers from [#668](https://github.com/OliverRomhagen/vrigstad-joyride/issues/668) (`--layer-panels`) once that lands; until then it sits where `#devcon` sits today in `src/index.html`: above the HUD and below the pause menu and the intro, so nothing changes.
- **CSS `@layer`** orders which style rule wins. It doesn't move anything on screen, and isn't needed here.
- The browser's own top layer (`popover`, `<dialog>.showModal()`) is avoided for panels and screens: it covers everything, so the order would be the browser's, not ours. The exception is a confirmation that must beat everything, such as "leave without saving?" once there is something to save: `showModal()` then gives a focus trap, an inert page behind and Esc for free. (Closing the tab itself can only ask through the browser's own `beforeunload` prompt, which can't be styled.)

### Look and motion

Subtle first (AGENTS.md, UI and motion):

- 1 px border in the text colour at about 12 %, the HUD's dark plate slightly see-through, a small `backdrop-filter` blur where supported.
- Open: 160 ms fade and a 6 px rise. Close: 100 ms fade only. Plain CSS, inside `prefers-reduced-motion: no-preference`; with reduced motion, nothing moves.
- Grips show a thin line on hover, for pointers that hover only.
- On a phone (coarse pointer, narrow screen), a panel opens as a sheet across the top, half the screen high, and isn't resized: a sheet at the bottom would cover the joystick and the touch buttons. Dev panels are mostly a desktop tool.
- While a screen is open (the map, the pause menu), panels are hidden and keep their state, then come back when it closes: closing them would lose a half-typed line.
- `panels` in the console lists the panels and opens one, since only the console has a key today (§) and nothing opens a panel by touch. `panels reset` puts every panel back to its default size. A "Reset window layout" button in the pause menu's settings comes with the first panel players see. A saved size that no longer fits the screen falls back to the default by itself.

## How it is built

A stack, one concern per PR:

1. **The input stack**: the store without layout. The pause menu, the kiosk menu, the garage and the console register with their flags, and `main.ts` asks the store instead of its six checks, its key chain and the four relock flags. No visible change; this is where today's bugs would be, so it lands first.
2. **The geometry and the frame, with the console on it**: [#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386). The console's logic (history, Tab completion, the command runner) stays a plain class; its box becomes content inside `Panel.svelte`, and it moves to focus-based input. A smoke step resizes it and reloads.

After that, [#788](https://github.com/OliverRomhagen/vrigstad-joyride/pull/788) moves the tune panel into the frame, [#766](https://github.com/OliverRomhagen/vrigstad-joyride/pull/766) registers the map as a screen, and [#358](https://github.com/OliverRomhagen/vrigstad-joyride/issues/358) adds tabs inside the console's panel.

## The alternative: one docked drawer with tabs

From a review by the `ux-designer` agent. Keep the input stack (step 1) either way; replace the floating panels with one drawer for every dev tool (console, tune, later a log), docked to the bottom on desktop and to the top on a phone, with tabs ([#358](https://github.com/OliverRomhagen/vrigstad-joyride/issues/358) asks for them anyway) and one resizable edge.

- **Better:** one window, so no stacking order, no overlap, no snapping and one saved size. It works the same on a phone.
- **Costs:** the WoW-style picture, windows you place yourself, waits until a window players see needs it. A drawer can later be split into floating panels.

Decided: floating panels in fixed corners. The drawer stays in reserve, should floating panels turn out fiddly.

## Later

Not in the first stack; written down so the first one leaves room for them.

- **Moving and snapping.** Drag a panel by its title row; near a screen edge or another panel it snaps flush. Snapping is a pure function of the panel, the others and the screen, beside the rest of the geometry, so it is unit-tested like it.
- **Keeping clear of the HUD.** The minimap, the hearts and the street sign register their rectangles as places a panel won't snap onto or cover.
- **Panels that stick together.** Panels snapped side by side move as a group, as WoW's chat windows do.
- **Dropping a panel onto another makes it a tab** of that panel, and dragging a tab out makes it a panel again. Builds on the console's tabs ([#358](https://github.com/OliverRomhagen/vrigstad-joyride/issues/358)).
- **Named layouts.** Save the current arrangement as "tuning" or "clean" and switch with `panels layout tuning`; a lock stops a stray drag from moving anything.
- **Cursor shapes.** Which cursor shows when the mouse is free (pointer, grab, a minigame's own) is a set of named cursor kinds (an `as const` map) the store picks from by what is under it. Scope and aim reticles are drawn by the game while the mouse is locked, so they belong to the weapons, not here. Its own issue, when the first custom cursor is needed.
