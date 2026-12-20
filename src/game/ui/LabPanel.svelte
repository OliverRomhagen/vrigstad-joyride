<script lang="ts">
// The menu's Lab tab (#1678): every experiment in the lab, with what it costs and a switch. The flags are read once, at
// page load, so a switch loads the page again with the experiment on or off, as the console's `lab on` does; the note at
// the top says so before anyone flips one.
import { LAB_EXPERIMENTS, type LabFlags, type LabId } from '#lab/flags';
import Switch from './Switch.svelte';

const {
  lab,
  switchTo,
}: {
  /** the flags this page load runs with */
  lab: Pick<LabFlags, 'on'>;
  /** loads the page again with the experiment on or off, through the `lab` command: false when it doesn't reload */
  switchTo: (id: LabId, on: boolean) => boolean;
} = $props();

// once one is flipped the page is on its way out: a second flip would only race the first reload
let reloading = $state(false);
// false puts the switch back (Switch), so it never shows a state the page doesn't run with
const flip = (id: LabId, on: boolean) => {
  reloading = switchTo(id, on);
  return reloading;
};
</script>

<p class="note" id="lab-note">
  Unfinished experiments, which may break. Switching one loads the page again: you start where you stand, on foot, and
  your car, money and stars start over.
</p>
<ul>
  {#each LAB_EXPERIMENTS as experiment (experiment.id)}
    <li>
      <label for="lab-switch-{experiment.id}">
        <span class="name">{experiment.name}</span>
        <Switch
          id="lab-switch-{experiment.id}"
          checked={lab.on(experiment.id)}
          change={on => flip(experiment.id, on)}
          describedBy="lab-note lab-switch-{experiment.id}-cost"
          disabled={reloading}
        />
      </label>
      <p class="cost" id="lab-switch-{experiment.id}-cost">{experiment.cost}</p>
    </li>
  {/each}
</ul>

<style>
.note {
  margin: 0 0 4px;
  color: var(--dim);
  font-size: 12px;
  text-wrap: pretty;
}
ul {
  margin: 0;
  padding: 0;
  list-style: none;
}
/* rows, as the settings' are: a line between each, none after the last */
li {
  padding: 12px 0;
  border-bottom: 1px solid rgba(244, 241, 230, 0.08);
}
li:last-child {
  border-bottom: 0;
}
label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  cursor: pointer;
}
.name {
  font-weight: 600;
}
.cost {
  margin: 2px 0 0;
  color: var(--dim);
  font-size: 12px;
  text-wrap: pretty;
}
</style>
