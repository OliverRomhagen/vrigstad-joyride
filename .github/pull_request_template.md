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

<!-- If Yes: how to get to the change (a mode, a macro, a console command, or where to go), and what to try there. -->

<!-- The URL parameters for the preview's dev link, on the same line as "Preview params:", after it, e.g. lab=rc&time=12&cycle=off&cmd=macro rc-stand. Letters, digits, spaces and . , ; : = & - _ + only, and % with two hex digits (%20), so params copied from an address work. The link always has ?dev; leave the line empty for nothing more. A push updates the link. -->
Preview params:

## Pics or it didn't happen

<!-- Screenshots or a short clip of the change in the game or map. Remove this section if nothing visible changed. -->

## Checklist

- [ ] One concern; no unrelated refactors or reformatting
- [ ] A `feat` PR that adds something to try brings a mode for it (`showcase` in `src/game/built-in-macros.ts`), and its `?mode=` link to the preview is above; or there is nothing to try
- [ ] Labelled with a scope, if one fits (a scope in the title, or on the linked issue, adds it when the PR is opened)
