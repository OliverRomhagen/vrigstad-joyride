# Windows over the game: one system for panels, windows and screens

A proposal, not decided. It grows out of [#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386) (the console as a Svelte component you can resize) and is part of [#51](https://github.com/OliverRomhagen/vrigstad-joyride/issues/51) (Svelte for the UI over the canvas). It builds on the panel contract in [the console's design](../console.md#panels-and-plugins) and doesn't change it.

## Why now

Several windows over the game are on their way, and each is being built on its own:

- the dev console, about to become Svelte and resizable ([#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386)), then to get tabs, a Log tab and panels ([#358](https://github.com/OliverRomhagen/vrigstad-joyride/issues/358));
- the tune panel, a Svelte board of sliders for the driving numbers ([#788](https://github.com/OliverRomhagen/vrigstad-joyride/pull/788));
- the audio studio's rack, a board of sound modules with knobs and wires ([#577](https://github.com/OliverRomhagen/vrigstad-joyride/pull/577)), which plans to use the console's panel contract;
- the flat map on M, a full-screen Svelte overlay that pauses the game ([#766](https://github.com/OliverRomhagen/vrigstad-joyride/pull/766));
- the pause menu, the garage and the kiosk menu, which exist today as hand-built DOM;
- the bag on I, a screen of its own with its own plate, the weapons lab's plates and wheel, and the multiplayer lab's invite panel, first in a corner of its own ([#411](https://github.com/OliverRomhagen/vrigstad-joyride/pull/411)) and now the menu's Friends tab (below), with help, the wiki and chat asked for next.

The long-term picture is WoW-style: windows with tabs and toolbars that you place and size yourself (the first comment on [#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386)).

Three questions are answered again by every one of them today:

1. **Where is it, and how big?** The console grows with its output; nothing remembers a size.
2. **What covers what?** Whatever comes later in `src/index.html` is on top; only two elements set a `z-index` ([#668](https://github.com/OliverRomhagen/vrigstad-joyride/issues/668)).
3. **Who gets the keys and the mouse?** `src/game/main.ts` asks "is something open" in six places, each listing different things (`!kmenu.hidden || pause.isOpen || inGarage()` and shorter versions), and they mean different things: in `actions.ts` "E closes it", in `prompt.ts` "it covers the prompt", in `input.ts` "a control can't be pressed". The order in which modules see a key is a chain written by hand (`devcon.takeKey(e) || pause.key(e) || garageHud.takeKey(e) || menuKey(e)`). The console, the pause menu, the kiosk menu and the garage each keep their own flag to lock the mouse again on close, and the kiosk menu takes over the console's flag when it opens over it. The map in [#766](https://github.com/OliverRomhagen/vrigstad-joyride/pull/766) frees the mouse and never takes it back.

## Words

Three words, one meaning each:

| Word | What it is | Examples |
|---|---|---|
| **Panel** | Content: page code that mounts itself into an element. The console's contract (`consoleUi.addPanel({ id, title, mount(el) })`); it changes the game only through commands. It doesn't know where it is shown. | the console's line, the Log, the tune sliders, the audio rack |
| **Window** | Where panels show while the game keeps running: a frame with one panel, or several as tabs. Placed by the chosen host (below). A non-modal dialog. | the console window, the tune window |
| **Screen** | Fills or blocks the view, and pauses or blocks the game. Fixed, not movable. A modal dialog (`aria-modal="true"`, as the pause menu is today). | pause menu, map, garage |

The kiosk menu keeps its look, a prompt in the HUD, but registers with the store like a screen: it is in every "is something open" check, so leaving it out would keep an `||` beside every store query.

## The proposal

One store holds what every window and screen shares. Components stay dumb: they draw what the store says and report what the player did.

### Two hosts, as a preference

A panel doesn't change with the host; the host decides where windows go.

- **Floating** (the default on desktop): each window floats in a fixed corner (the console bottom-left, the tune window top-right), so they don't overlap, and the player resizes it.
- **Docked**: one drawer along an edge, every panel a tab in it, one resizable edge. On a phone it is the only host: a drawer across the top, half the screen high, since one at the bottom would cover the joystick and the touch buttons.

The choice is a value, `PanelHost = { FLOATING: 'floating', DOCKED: 'docked' }` (an `as const` map), set with `panels host docked` in the console; it moves to the pause menu's settings with the first panel players see. The docked host is its own PR after the floating one, so the first stack builds one host, on a store that already has the choice.

### The store: `Panels` (`src/game/panels.svelte.ts`)

A class with `$state` fields, like the settings store (`src/game/settings.svelte.ts`). It knows:

- **Which panels, windows and screens exist.** Each registers once with an id (an `as const` map, per AGENTS.md's naming rules), its kind, its default corner and size, a minimum size, and whether it needs the cursor and the keyboard.
- **Which are open, and their order.** Opening or clicking a window brings it to the front. A screen is always above every window.
- **The layout,** as one plain object: the host, and per window its corner, its size and its panels (tabs). It is data, with no functions in it, so it is saved, reset and later shared as it is (see "Layouts as data" under Later). Saved in `localStorage` under one key with a version number, read with `try/catch`; a missing, broken or older save gives the defaults. Sizes are kept from the window's corner, so a resize of the browser keeps a window in place, and a window is always kept inside the screen. Three rules from the start, so layouts can be shared later without changing the format:
  - **A layout is read strictly**, as if someone else wrote it: only known ids and numbers, an unknown window or panel dropped, every size clamped to the screen. It never holds a command, so opening a shared layout can't do anything but arrange windows.
  - **Sizes are a share of the screen**, with a minimum in pixels, so a layout made on a wide monitor fits a laptop.
  - **Ids are a public format.** A panel's id is kebab-case and declared once; the saved object carries a version, and an older version is migrated or falls back to the defaults. Renaming a panel's id is a breaking change to every saved layout.
- **Who has the input, as separate questions.** Each window and screen registers with flags: it needs the cursor, it takes the keys, it pauses the game, it covers the HUD. The store answers each question on its own (`cursorFree`, `keysTaken`, `paused`, `hudCovered`), so the six checks in `main.ts` keep their different meanings. The one on top gets keys first, replacing the hand-written key chain.
- **Focus, not just open.** A window takes keys only while focus is inside it. A click on the game gives focus and the mouse lock back to the game and leaves the window open, so you can drive with the tune window up. Esc closes the focused window; with none focused, it does what it does today (pause). Today's console is the opposite: it takes every key while open and closes on a click on the game (`devconsole.ts`).
- **The mouse lock.** The first window or screen that needs the cursor frees the locked mouse; when the last one closes, the lock comes back if it was on before. This replaces the four relock flags (console, pause menu, kiosk menu, garage), and is what [#335](https://github.com/OliverRomhagen/vrigstad-joyride/issues/335) asks for: `Input` owns the cursor, and windows ask for it through the store.
- **Freeing the mouse without pausing.** Today the only way out of the lock is Esc, which also pauses the game, so leaving the browser window for a screenshot stops play. A held key (Alt, say) could free the cursor and leave the game running; a click on the game takes the lock back. Letting go of the key doesn't lock it again, since a browser won't take the lock on a key release. It changes what the player can do, so it is its own PR after step 1.
- **Things that arrive late.** A panel or screen can register at any time: a lab experiment's code loads with `import()` behind its flag, and a plugin's panel when its flag is on.

The geometry (clamping, anchoring, resizing by an edge) is pure functions in `src/game/sim/panel-geometry.ts`, with unit tests. No DOM there.

### The frame: `Window.svelte` (`src/game/ui/`)

One dumb component every floating window uses:

- a title row (its tabs, once there are several, and a close button with a Lucide icon), the panel's element below, and resize grips on the edges and corners that face away from its corner;
- reads its rectangle and order from the store, writes back only through store methods (`resize`, `focus`, `close`);
- resizing is a Svelte attachment (`{@attach resizable(...)}`) over pointer events, so mouse and touch both work;
- `role="dialog"`, not modal, with a label; the grips are focusable and arrow keys resize by 16 px, so a keyboard player can resize too.

The docked host is a second component that shows the same panels as tabs. Screens use neither; they use the store only to register, open, close and take input.

### Layers

Two kinds of "layer" are easy to mix up:

- **What covers what on screen** is the stacking order (`z-index`). All windows live in one container, `#windows`, with `isolation: isolate`, so a window's order number never competes with the rest of the page. The container takes its place among the page's layers from [#668](https://github.com/OliverRomhagen/vrigstad-joyride/issues/668) (`--layer-windows`) once that lands; until then it sits where `#devcon` sits today in `src/index.html`: above the HUD and below the pause menu and the intro, so nothing changes.
- **CSS `@layer`** orders which style rule wins. It doesn't move anything on screen, and isn't needed here.
- The browser's own top layer (`popover`, `<dialog>.showModal()`) is avoided for windows and screens: it covers everything, so the order would be the browser's, not ours. The exception is a confirmation that must beat everything, such as "leave without saving?" once there is something to save: `showModal()` then gives a focus trap, an inert page behind and Esc for free. (Closing the tab itself can only ask through the browser's own `beforeunload` prompt, which can't be styled.)

### Look and motion

Subtle first (AGENTS.md, UI and motion):

- 1 px border in the text colour at about 12 %, the HUD's dark plate slightly see-through, a small `backdrop-filter` blur where supported.
- Open: 160 ms fade and a 6 px rise. Close: 100 ms fade only. Plain CSS, inside `prefers-reduced-motion: no-preference`; with reduced motion, nothing moves.
- Grips show a thin line on hover, for pointers that hover only.
- While a screen is open (the map, the pause menu), windows are hidden and keep their state, then come back when it closes: closing them would lose a half-typed line.
- `panels` in the console lists the panels and opens one, since only the console has its own key today, `§`, and nothing opens a panel by touch. `panels reset` puts the layout back to the defaults. A "Reset window layout" button in the pause menu's settings comes with the first panel players see.

### The menu: one screen with tabs

Added after the rest of this plan, for [#1471](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1471). **This section is decided** (2026-12-16, its questions answered as listed at its end); the rest of the plan is still a proposal. The windows above are for tools you keep open while you play. What a player opens to stop and look (settings, the bag, help, friends) is one screen, the menu, so the HUD stops gaining a plate or a panel for each new thing. "The Menu button" here is the HUD's plate that opens it (`#menu` in `src/index.html`), not the kiosk menu, which the code calls the menu plate (`menu.ts`, `PanelId.MENU_PLATE`).

**What stays on the HUD.** Top left: the minimap, the street sign and the clock (and the coordinates with `?debug=coords`). Top right: hearts, stars and money, then the weapon (in its lab) and the Menu button. Bottom right: the speed plate, in a car. "Cars stolen", the trisslott and the treats move into the menu's Play tab. On touch, the Bag and Pets plates fold into the Menu button: the bag is its own tab, and Pets a button on Play that opens the kiosk plate's pets menu as P does; on desktop they stay, small, with their key on them. Short-lived things stay where they are: the E prompt, toasts, the kiosk plate, the countdown, *Gripen!*, the hurt edge, the weapon wheel. The map and the garage stay screens of their own.

**The version** is a dim second line on the Menu button (about 11 px, about 55 % opacity: "Menu" over the build), always visible without taking a place of its own, and where a player reporting a bug looks ([#387](https://github.com/OliverRomhagen/vrigstad-joyride/issues/387)).

**The tabs**, kebab-case ids in an `as const` map (`MenuTab`) that later work adds to. Each tab is a panel on the console's contract (`{ id, title, mount(el) }`), so a lab's tab (Friends) or a plugin's comes in the same way as Settings, and the tab bar is one `Tabs.svelte` that the windows' tabs ([#358](https://github.com/OliverRomhagen/vrigstad-joyride/issues/358)) use too:

| Tab | What it holds | When |
|---|---|---|
| Play | Resume, the map, back to Torget, the counts moved off the HUD, and Pets on touch | first |
| Settings | today's settings panel | first |
| Lab | every lab experiment, its cost and a switch that loads the page again with it on or off ([#1678](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1678)) | its own PR |
| Help | the controls for the input in use, and links to the wiki ([#1472](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1472)) | first |
| About | what it is drawn with and the build, today's About panel, and the credits and map attribution from the intro card | first |
| Bag | the inventory: I opens the menu on this tab, and the bag's own screen goes | its own PR, after the first |
| Friends | invite a friend and the room, only with the multiplayer lab on | its own PR |

**Layout.** On desktop a centred card with the tabs down the left; on a phone held upright it fills the screen, with the tabs as icons and labels along the top. The tabs are a real tab list: arrow keys move, Esc closes, focus starts on the open tab, and every tab has a text label beside its Lucide icon. The look and motion are the windows' (above).

**Opening it.** Esc or the Menu button opens it on Play; the very first time, on Help (a flag in `localStorage`, read with `try/catch`). When the game pauses itself as the browser tab is hidden (`pauseWhenHidden`), it opens on Play too, so a player comes back to Resume. `?menu=<tab>` opens it on a tab, for links, screenshots and the smoke tests, and the test hook says which tab is open: `MenuTab` is then a URL parameter's set of values, so its module exports it and the console's `url` command lists it (`src/game/url-commands.ts`), as `LightsMode` is. Given before Start, it opens the menu on that tab once Start is pressed. A gamepad's Start opens it once there is gamepad input ([#50](https://github.com/OliverRomhagen/vrigstad-joyride/issues/50)).

**In the store** it is a screen, and keeps the pause menu's id (`PanelId.PAUSE`) and its `#pause` and `#resume` elements, so the smoke tests that use them keep working. Like the pause menu it replaces, it frees the cursor and takes the keys, and the module pauses the game itself (`game.paused`), as the pause menu and the bag do. Today's store takes it without changes.

**The map from Play.** The map isn't in the store yet: it runs on its own flag in `input.ts`, and M opens it only while the cursor is locked, so not while the menu is open. Play's map button closes the menu and opens the map; that handover is simple once the map registers as a screen ([#1195](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1195)), so that comes first, or the button waits.

**Chat** is not part of it. The multiplayer design puts Discord and emotes before any chat of our own ([#7](https://github.com/OliverRomhagen/vrigstad-joyride/issues/7)). If it comes, it is a window, not a tab of the menu: Chat and Console as two tabs of one window in the bottom left (Console only with `?dev`), Enter for Chat and `§` for Console, and the docked drawer across the top on a phone.

**Decided** (2026-12-16), the questions this section first left open:

1. One menu with tabs, not separate screens for settings and help.
2. A tab is a panel on the console's contract, not a plain Svelte component.
3. The menu's tabs and the windows' tabs share one `Tabs.svelte`, built with the menu.
4. The menu comes before the floating frame: it needs only the store, step 1 below.
5. "Cars stolen", the trisslott and the treats move into Play; on touch, Bag and Pets fold into the Menu button.
6. The bag becomes the Bag tab, in its own PR; I opens the menu on it.
7. The menu keeps `PanelId.PAUSE`, `#pause` and `#resume`.
8. When the game pauses itself as the browser tab hides, the menu opens on Play.
9. A first-time player gets Help first, once ever.
10. `?menu=` before Start opens that tab once Start is pressed.
11. Chat is out of scope for now.

## How it is built

A stack, one concern per PR:

1. **The input stack**: the store without layout. The pause menu, the kiosk menu, the garage and the console register with their flags, and `main.ts` asks the store instead of its six checks, its key chain and the four relock flags. No visible change; this is where today's bugs would be, so it lands first ([#335](https://github.com/OliverRomhagen/vrigstad-joyride/issues/335)).
2. **The menu** ([#1471](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1471)) and `Tabs.svelte`, from what the pause menu shows today, with the version on the Menu button; then its Help tab ([#1472](https://github.com/OliverRomhagen/vrigstad-joyride/issues/1472)) and its Bag tab, each its own PR.
3. **The layout, the geometry and the floating frame, with the console in it**: [#386](https://github.com/OliverRomhagen/vrigstad-joyride/issues/386). The console's logic (history, Tab completion, the command runner) stays a plain class; its line becomes the first panel, in a `Window.svelte`, and it moves to focus-based input. A smoke step resizes it and reloads.
4. **The docked host**, and `panels host`: the same panels as tabs in one drawer, and the phone's layout.

After that, [#788](https://github.com/OliverRomhagen/vrigstad-joyride/pull/788) registers the tune sliders as a panel, [#766](https://github.com/OliverRomhagen/vrigstad-joyride/pull/766) registers the map as a screen, [#358](https://github.com/OliverRomhagen/vrigstad-joyride/issues/358) adds the Log panel and tabs, and the audio studio ([#577](https://github.com/OliverRomhagen/vrigstad-joyride/pull/577)) registers its rack.

## Later

Not in the first stack; written down so the first one leaves room for them.

- **Moving and snapping.** Drag a window by its title row; near a screen edge or another window it snaps flush. Snapping is a pure function of the window, the others and the screen, beside the rest of the geometry, so it is unit-tested like it.
- **Keeping clear of the HUD.** The minimap, the hearts and the street sign register their rectangles as places a window won't snap onto or cover.
- **Windows that stick together.** Windows snapped side by side move as a group, as WoW's chat windows do.
- **Dropping a tab onto another window** moves that panel there, and dragging a tab out makes a window of its own.
- **Layouts as data.** Because the layout is one plain object, it can be saved under a name ("tuning", "clean") and switched with `panels layout tuning`, exported as text or a link, and imported from someone else; a lock stops a stray drag from moving anything. Built-in layouts ship as data, as the built-in console macros do.
- **Cursor shapes.** Which cursor shows when the mouse is free (pointer, grab, a minigame's own) is a set of named cursor kinds (an `as const` map) the store picks from by what is under it. Scope and aim reticles are drawn by the game while the mouse is locked, so they belong to the weapons, not here. Its own issue, when the first custom cursor is needed.
