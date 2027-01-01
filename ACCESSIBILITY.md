# Accessibility

Vrigstad Joyride is a 3D driving game in the browser, so some barriers come with the genre: the world is drawn on a canvas, and driving takes steering and timing. We want the parts around it (menus, the HUD, settings, the wiki) to work for as many players as we can, and we treat a barrier as a bug.

This page says what works today, what doesn't, and how to report a barrier. It is kept short on purpose: it lists only what the code does now. Change it in the same PR as the change that makes it untrue.

## For players

### What works today

- **Keyboard and mouse** play the whole game (the keys are in the [README](README.md#play)). The menus and the pause menu can be used with the keyboard.
- **Touch** has a stick and buttons on any touch screen.
- **Messages are read out.** Each message that shows over the game (a toast) is also announced, politely, to a screen reader. So is each line someone in the street says (a speech bubble): who says it ("They say:" for an answer when you talk to them, "Someone says:" for a remark as you pass), then the line, marked as Swedish so a Swedish voice reads it.
- **What people say can be made larger.** The Text size setting (Settings, Accessibility) shows the speech bubbles, and the title and answers on the menu plate, up to twice as large; on a phone, fewer bubbles show at once as it grows, so they don't cover the screen.
- **Reduced motion.** With `prefers-reduced-motion: reduce` set in your system, the stars' blink, the health beat and the win toast stop, a win throws no confetti, and the camera shake on a crash, the car camera's widening with speed and the adopt heart stay still. The marks where E does something stay still too: their icons don't turn or bob but face you, a lit ring doesn't pulse and a gateway's dashes don't move round it. The film grain holds still, and the Graphics settings can switch it off. A bass box's cones, its beat rings and their rays hold still too (`?lab=crews`): a ring then shows once a bar, at one size, instead of growing on every kick, and no rays fly.
- **The film grain waits.** It holds still on the title screen and moves only once you press Start; then Graphics > Film grain switches it off. It starts off if your system asks for more contrast (`prefers-contrast: more`) or uses forced colours, unless you have saved settings in the game before.
- **Look controls** in the pause menu: look speed, inverting the look, and inverting the RC plane's climb.
- **Screen readers** get labels on the game view, the minimap, the health and car damage meters, the dialogs (pause, garage, map, console, a handwritten note open to read, the RC toys' build mode, and a mode's setup screen, Lillebror's for the RC toys among them, where the toy picked is said with what to do with it) and the kiosk menu, and a change in the kiosk menu while it is open is announced. The weapon wheel's name is announced too.
- **Hover styles** apply only to pointers that hover, so a button doesn't stay lit after a tap.
- The minimap's marks can be hidden by kind, with the Map layers button beside it or in Settings, Minimap.
- **Dialogs keep the focus.** The map, the garage and the RC toys' build mode take it when they open (the garage and the build mode on the picked choice), keep Tab inside, and give it back when they close. A note open to read takes it on the note, whose text is read with its heading, and keeps Tab on its buttons.
- **Handwritten notes can be read in print.** Graphics > Handwriting off shows a note the village pinned up (Gunnar's at Torget) in the game's print, upright, instead of in the writer's hand. The note's text is marked as Swedish.

### Known limitations

- **The game view isn't readable by a screen reader.** The world, the cars and the people are drawn on a canvas. Driving and the chase are visual.
- **The map can't be panned or given a waypoint from the keyboard.** Both take a pointer (dragging, and tapping a spot); only its zoom buttons, Centre on me and its close button work from the keyboard.
- **Opening a menu on the menu plate (the kiosk, cats, pets, Skroten) probably isn't announced:** the menu is written while it is still hidden, and screen readers usually skip that.
- **On a touch screen you can't open the map or go back to Torget when stuck:** only the M and R keys do. The garage's car, and the camera round an RC toy in its build mode, turn only by dragging, and the map's buttons are smaller than 44 px. In the lab, a bass box can't be switched off or turned up or down by touch (the Music setting still turns it down), and neither can the neon be switched.
- **Keys can't be remapped yet**, and there is **no gamepad support**. The keys are fixed, and some actions (such as steering and braking at once) need several keys together.
- **Reduced motion follows only your system's setting;** there is no switch in the game. Some motion ignores it: the camera keeps circling the village behind the title screen, the police cars' light bars and the minimap's police dots still blink, and the red flash on a hit still shows, which the EPA gang's bass cannon (`?lab=crews`) repeats on its kicks while it fires at you, and the arena's paintballs as they hit you, never more than three times in any second, with other hurts counted. Its bass wave on the drop still flies at you, since it shows where it will land; its burst then shows at full size and fades, without growing.
- **Being knocked flat can't be turned off yet:** in the lab (`?lab=crews`) the bass cannon's wave knocks you down for about two seconds, with no way to move. It is warned of by the music's drop, the wave's flight and a ring where it lands, and you get up by yourself; god mode keeps you on your feet.
- **Firing a bass box yourself is aimed by looking, and needs the fire input held:** in the lab (`?lab=crews`), up on a parked car's bass box you turn it with the mouse or a drag and hold X, the left mouse button or the touch Fire button to fire on the music's kicks. No key turns it, so a keyboard alone fires it only the way the camera already looks, and there is no toggle to fire without holding yet. It fires only on the beat, so holding it down is all the timing it asks.
- **In the arena, what a bot's warning sound tells is limited:** for 0.3 to 0.6 s before he fires, the calmer bots longer, a gold "!" grows over him, he stops strafing and a creak of rubber is heard from where he stands. On headphones or stereo speakers the creak comes from his left or right (not on a mono speaker), but sounds the same from ahead and behind (`?place=hrtf` on headphones tells them apart better), and with the sound off the warning is by sight only. Crouch is held on Z, or Option on a Mac, with no toggle for the keys yet; the arena's touch Crouch button stays down until tapped again.
- **Only what people say, and the title and answers on the menu plate, can be made larger** (the speech bubbles and the plate, in the menu's Settings, Accessibility, Text size), not the rest of the HUD yet ([#343](https://github.com/OliverRomhagen/vrigstad-joyride/issues/343)), **and the game page blocks zoom:** pinch-zoom on phones, and ctrl/⌘ with the wheel or + and − on a computer. Some text is small on a phone, and some is 11 px at any size: the "near …" line under the street sign, and on a wide screen the second line of the garage's sign and of the RC toys' stand's.
- **Colour carries meaning in places**, and not every such place has a second cue (a shape or a word) yet.
- **The wanted level can't be read**, as its plate says only "Wanted level" whatever the level, and the messages that are read out are read in an English voice, Swedish lines too, though not what people in the street say ([#884](https://github.com/OliverRomhagen/vrigstad-joyride/issues/884)).
- **Swedish buttons are read with an English voice** ("Ångra", "Spara"), as the page is marked as English. The ways out of the garage and the RC toys' build mode, and their tabs, are marked as Swedish.
- **It needs WebGL**, and a phone or computer that can draw a 3D world. On a slow device the frame rate drops.
- We haven't tested with every screen reader, browser or assistive device. What is listed above as working was checked in the code, not by people who rely on these tools. If you do, we would like to hear what you find.

### Report a barrier

Open an issue at https://github.com/OliverRomhagen/vrigstad-joyride/issues and add the `accessibility` label if you can (if you can't, we add it). Say what you tried to do, what stopped you, and your browser, device and any assistive technology. You don't need to know the cause. We read them all.

## For contributors

A change that adds something a person sees, hears or touches should keep to these:

- **Everything the HUD or a menu offers works from the keyboard and by touch.** Don't require two simultaneous presses or rapid tapping for something outside moving and driving (sprinting is Shift and a move key).
- **Motion respects `prefers-reduced-motion`.** CSS animations and transitions go inside `@media (prefers-reduced-motion: no-preference)`; code that moves something by itself checks `matchMedia('(prefers-reduced-motion: reduce)')` (see "UI and motion" in [AGENTS.md](AGENTS.md)). Nothing flashes more than three times a second.
- **Colour is never the only cue.** Text has at least a 4.5:1 contrast with its background, and other HUD parts 3:1, measured over the brightest scene a see-through plate can sit over (a bright sky).
- **New text isn't smaller than 12 px** on screen (some existing text still is; see Known limitations).
- **Touch targets are at least 44 px**, and **a drag has a tap or key alternative**, outside driving and looking.
- **A dialog takes focus when it opens, is marked `aria-modal`, and gives focus back when it closes.**
- **DOM controls are real `<button>`s with a `type`**, meters have `role="meter"` and `aria-value*`, decorative elements are `aria-hidden`, and a message that matters goes in an `aria-live` region that is shown before it is written to. Swedish text in the UI is marked `lang="sv"`.
- **A new setting** goes in `src/game/settings.svelte.ts`, so it shows in the pause menu and is saved.

The `accessibility-specialist` agent ([.claude/agents/accessibility-specialist.md](.claude/agents/accessibility-specialist.md)) reviews a change against these. The standards behind them are [WCAG 2.1](https://www.w3.org/TR/WCAG21/) for the HUD and menus and the [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/) for play.
