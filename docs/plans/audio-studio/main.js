// The sound studio prototype's entry: the store, and the Svelte app that draws it (README.md says how to open it).
import { mount } from 'svelte';
import { BOARDS } from './boards.js';
import { Player, patchLength } from './player.js';
import { buildSimplePatch, SIMPLE_BOARDS } from './simple.js';
import './studio.css';
import { Studio } from './studio.svelte.js';
import App from './ui/App.svelte';
import { keepUrlInStep, restoreFromUrl } from './url-state.svelte.js';

const studio = new Studio();
// the sound and tab from the address first, then the address follows them, so a reload stays where you were. Started
// before the page draws, so it opens on them: only a sound saved in this browser waits for the saved sounds to load
const restored = restoreFromUrl(studio);
mount(App, { target: document.getElementById('app'), props: { studio } });
restored.finally(() => keepUrlInStep(studio));

// for a check in a headless browser: render a board offline and measure it
window.__studio = { studio, BOARDS, SIMPLE_BOARDS, Player, patchLength, buildSimplePatch };
