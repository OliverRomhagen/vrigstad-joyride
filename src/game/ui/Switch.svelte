<script lang="ts">
// A switch: a checkbox drawn as a track with a knob, gold when on. The row around it gives the label (a <label> whose
// `for` is the id) and the line of help it points to.
const {
  id,
  checked,
  change,
  describedBy,
  disabled = false,
}: {
  id: string;
  checked: boolean;
  /** the switch was flipped: on is its new state. Returning false, and only false, refuses the flip and puts the switch back */
  change: (on: boolean) => unknown;
  /** the id of the line that says what it does */
  describedBy?: string;
  disabled?: boolean;
} = $props();
</script>

<!-- biome-ignore-start lint/a11y/useAriaPropsForRole: a native checkbox's checked is its state; ARIA in HTML forbids aria-checked on it -->
<input
  {id}
  type="checkbox"
  role="switch"
  {checked}
  aria-describedby={describedBy}
  {disabled}
  onchange={e => {
    // the checked prop hasn't changed on a refusal, so Svelte wouldn't write it back: the input is put back here
    const input = e.currentTarget;
    if (change(input.checked) === false) input.checked = !input.checked;
  }}
>
<!-- biome-ignore-end lint/a11y/useAriaPropsForRole: the switch above -->

<style>
input {
  appearance: none;
  flex: none;
  position: relative;
  width: 36px;
  height: 20px;
  margin: 0;
  border-radius: 10px;
  background: rgba(244, 241, 230, 0.22);
  cursor: pointer;
}
input::after {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--ink);
}
input:checked {
  background: var(--gold);
}
input:checked::after {
  transform: translateX(16px);
  background: #1a1a14;
}
input:disabled {
  cursor: default;
}
input:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: no-preference) {
  input,
  input::after {
    transition:
      transform 160ms ease-out,
      background-color 160ms ease-out;
  }
}
</style>
