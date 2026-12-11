<script lang="ts">
// The Bag plate, at the top right: opens the inventory screen, as I does. It shows once you own something.
import { INVENTORY_KEY, type InventoryScreen } from '#game/inventory-screen.svelte';
import HudPlate from './HudPlate.svelte';

const { screen }: { screen: InventoryScreen } = $props();
</script>

{#if screen.hasItems}
  <HudPlate key={INVENTORY_KEY.LABEL} class="bag" onclick={() => screen.toggle()}>Bag</HudPlate>
{/if}
