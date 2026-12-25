<!-- A place's infobox: where it is and its facts first, then the 3D map focused on it and a link to drive there. -->
<script lang="ts">
import ArrowRight from '@lucide/svelte/icons/arrow-right';
import type { GameFact } from '../game-tables';
import MapView from '../MapView.svelte';
import { GAME_URL } from '../site';
import { whereabouts } from '../whereabouts';
import Facts from './Facts.svelte';

let {
  title,
  position,
  start,
  facts = [],
}: { title: string; position: [number, number]; start?: [number, number]; facts?: readonly GameFact[] } = $props();
// "Drive here" uses the game's ?at=x,z, which puts you there on foot: at `start` when the place has one, as a lake's
// position is in the water
const at = $derived(start ?? position);
</script>

<Facts facts={[{ label: 'Where', value: whereabouts(position) }, ...facts]} />
<MapView focus={position} label={title} shape="box" />
<a class="button" rel="external" href="{GAME_URL}?at={at[0]},{at[1]}"
  >Drive here <ArrowRight size="1em" strokeWidth={2.5} /></a
>
