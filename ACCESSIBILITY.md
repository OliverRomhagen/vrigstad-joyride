# Accessibility

Vrigstad Joyride is a 3D driving game in the browser, so some barriers come with the genre: the world is drawn on a canvas, and driving takes steering and timing. We want the parts around it (menus, the HUD, settings, the wiki) to work for as many players as we can, and we treat a barrier as a bug.

This page says what works today, what doesn't, and how to report a barrier. It is kept short on purpose: it lists only what the code does now. Change it in the same PR as the change that makes it untrue.

## For players

### What works today

- **Keyboard and mouse** play the whole game (the keys are in the [README](README.md#play)). The menus and the pause menu can be used with the keyboard.
- **Touch** has a stick and buttons on a phone held upright.
- **Reduced motion.** With `prefers-reduced-motion: reduce` set in your system, the stars' blink, the health beat and the win toast stop, and the camera shake on a crash and the adopt heart stay still. The film grain's motion does too, in the lab (`?lab=grain`).
- **Look controls** in the pause menu: look speed and inverting the look.
- **Screen readers** get labels on the game view, the minimap, the health and car damage meters, the dialogs (pause, garage, console) and the kiosk menu, and the kiosk menu is announced when it changes. The weapon wheel's name is announced too, in the lab (`?lab=pickadoll`).
- **Hover styles** apply only to pointers that hover in most of the HUD.

### Known limitations

- **The game view isn't readable by a screen reader.** The world, the cars and the people are drawn on a canvas. Driving and the chase are visual.
- **Keys can't be remapped yet**, and there is **no gamepad support**. The keys are fixed, and some actions (such as steering and braking at once) need several keys together.
- **Some motion ignores reduced motion:** the minimap's police dots still blink, and the red flash on a hit still shows.
- **Some buttons stay lit on a touch screen after a tap:** the kiosk menu, Start and the map's tools.
- **Text size can't be changed in the game.** Some HUD text is small on a phone.
- **Colour carries meaning in places**, such as the police dots on the minimap, which blink between blue and red. Not every such place has a second cue (a shape or a word) yet.
- **Not every message is announced**: the wanted level and some toasts aren't read out when they change ([#884](https://github.com/OliverRomhagen/vrigstad-joyride/issues/884), in progress).
- **It needs WebGL**, and a phone or computer that can draw a 3D world. On a slow device the frame rate drops.
- We haven't tested with every screen reader, browser or assistive device. What is listed above as working was checked in the code, not by people who rely on these tools. If you do, we would like to hear what you find.

### Report a barrier

Open an issue at https://github.com/OliverRomhagen/vrigstad-joyride/issues and add the `accessibility` label if you can (if you can't, we add it). Say what you tried to do, what stopped you, and your browser, device and any assistive technology. You don't need to know the cause. We read them all.

## For contributors

A change that adds something a person sees, hears or touches should keep to these:

- **Everything the HUD or a menu offers works from the keyboard and by touch.** Don't require two simultaneous presses or rapid tapping for something outside driving itself.
- **Motion respects `prefers-reduced-motion`.** CSS animations and transitions go inside `@media (prefers-reduced-motion: no-preference)`; code that moves something by itself checks `matchMedia('(prefers-reduced-motion: reduce)')` (see "UI and motion" in [AGENTS.md](AGENTS.md)). Nothing flashes more than three times a second.
- **Colour is never the only cue.** Text has at least a 4.5:1 contrast with its background, and other HUD parts 3:1.
- **Text isn't smaller than 12 px** on screen.
- **DOM controls are real `<button>`s with a `type`**, meters have `role="meter"` and `aria-value*`, decorative elements are `aria-hidden`, and a message that matters goes in an `aria-live` region.
- **A new setting** goes in `src/game/settings.svelte.ts`, so it shows in the pause menu and is saved.

The `accessibility-specialist` agent ([.claude/agents/accessibility-specialist.md](.claude/agents/accessibility-specialist.md)) reviews a change against these. The standards behind them are [WCAG 2.1](https://www.w3.org/TR/WCAG21/) for the HUD and menus and the [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/) for play.
