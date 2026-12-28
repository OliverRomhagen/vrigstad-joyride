<!-- Title: Conventional Commits, e.g. `feat(police): add roadblocks at three stars`. A check enforces it. -->

Closes #
<!-- or "Part of #" if it doesn't fully close the issue -->

## What changed

## Not done

<!-- What this PR deliberately leaves out, or follow-ups. "Nothing" is a fine answer. A follow-up someone should still do links its issue (#n), new or existing, before the merge, with no "fixes" or "closes" before it. -->

## How it was tested

<!-- What you ran or played, on which device, and what you didn't test (e.g. "not played on a phone"). -->

## Does this need to be playtested before merge?

<!-- Yes or No. Yes if it changes what players see or feel: visuals, driving feel, controls, the HUD, a new place or minigame, or a fix to any of these. -->

### How to playtest

<!-- If Yes: NUMBERED steps, one action each, in order, so someone who's been away for weeks or doesn't code can follow them without asking. Each step names the key or button to press and where to go. A step that uses an earlier feature says in a few words how ("press E by your cat to open its menu, then pick Leka"); a console line that only sets things up goes in `Preview params` as `cmd=time 23` instead, so it runs at Start and works on a phone, which has no key for the console; a console step that must come mid-test says how to open it ("press § to open the dev console, or the backquote key on an English keyboard, and type `time 23`") and that it needs a computer. Name the on-screen button where a phone differs (E is the Use button). Example:

1. Walk up to your cat and press **E** to open its menu, then pick **Leka**. You now hold a wand with a feather your cat chases.
2. Walk into the lake until your cat stops at the shore, then stand still for about 3 seconds.
-->

### What to expect

<!-- One line per thing to check, as a checkbox, saying what should happen: the tester ticks each or reports which failed. This is the acceptance criteria — it's how a tester tells a bug from the expected result. Include anything that looks wrong but is expected. Example:

- [ ] After step 2, your cat says *"Vart tog du vägen?"* and stops playing.
- [ ] Behind a house corner your cat finds its way round and keeps playing — expected, not a bug.
-->

<!-- The URL parameters for the preview's dev link, on the same line as "Preview params:", after it, e.g. lab=rc&time=12&cycle=off&cmd=macro rc-stand. Letters, digits, spaces and . , ; : = & - _ + only, and % with two hex digits (%20), so params copied from an address work. The link always has ?dev; leave the line empty for nothing more. A push updates the link. -->
Preview params:

## Pics or it didn't happen

<!-- Screenshots or a short clip of the change in the game or map. Remove this section if nothing visible changed. -->

## Checklist

- [ ] One concern; no unrelated refactors or reformatting
- [ ] A `feat` PR that adds something to try brings a mode for it (`showcase` in `src/game/built-in-macros.ts`), and its `?mode=` link to the preview is above; or there is nothing to try
- [ ] Labelled with a scope, if one fits (a scope in the title, or on the linked issue, adds it when the PR is opened)
