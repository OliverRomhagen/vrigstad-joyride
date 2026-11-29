// ?lab=drive-v5's telemetry: what each tyre of the car you drive is doing, so you can see why it behaves as it does —
// slip, load, forces and torque per wheel, and the yaw rate, drift and drivetrain. Text over the game, a few times a second.
import { command, optional, toggle } from '../command-args';
import type { Commands } from '../commands';
import { carSpec, type V5State } from '../sim/drive-v5';
import type { CarType } from '../sim/vehicle-spec';

const TEXT_EVERY_MS = 125;
const DEG = 180 / Math.PI;

// bottom left, clear of the speed and the minimap; on a touch screen it sits over the stick: `telemetry off` hides it
const CSS = `
#drive-telemetry { position: absolute; left: 8px; bottom: 8px; z-index: 40; pointer-events: none; white-space: pre;
  font: 500 10px/1.3 ui-monospace, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums;
  color: var(--ink); background: var(--hud); border-radius: 4px; padding: 4px 6px; }
`;

/** What the panel reads of the car you drive. */
interface Driven {
  type: CarType;
  v: number;
  yr: number;
}

const row = (label: string, values: readonly number[], digits = 0, scale = 1) =>
  label.padEnd(6) + values.map(v => (v * scale).toFixed(digits).padStart(7)).join('');

/**
 * Puts the panel on the page and the console's `telemetry [on|off]` in `commands`. Call what it returns every frame with
 * the car you drive on the V5 model and its state, or nulls when there is none.
 */
export function startDriveTelemetry(parent: HTMLElement, commands: Pick<Commands, 'register'>) {
  const doc = parent.ownerDocument,
    style = doc.createElement('style'),
    el = doc.createElement('div');
  style.textContent = CSS;
  doc.head.append(style);
  el.id = 'drive-telemetry';
  parent.append(el);
  let textAt = 0,
    off = false;
  commands.register(
    'telemetry',
    command({
      help: 'show what each tyre of the car you drive is doing (V5 model)',
      examples: ['telemetry', 'telemetry off'],
      args: [optional(toggle('on'))],
      run: ({ on }) => {
        off = !(on ?? off); // on its own it flips
        return off ? 'Telemetry off.' : 'Telemetry on.';
      },
    }),
  );
  return (now: number, car: Driven | null, s: V5State | null) => {
    const show = !!car && !!s && !off;
    el.hidden = !show;
    if (!show || now - textAt < TEXT_EVERY_MS) return;
    textAt = now;
    const spec = carSpec(car.type, s);
    el.textContent = [
      `V5 ${spec.drive.toUpperCase()}  gear ${s.gear < 0 ? 'R' : s.gear}  ${Math.round(s.rpm)} rpm  ${Math.round(Math.abs(car.v) * 3.6)} km/h`,
      `yaw ${car.yr.toFixed(2)} rad/s  β ${(s.beta * DEG).toFixed(0)}°  drift ${s.drift.toFixed(2)}`,
      `handbrake ${s.hb.toFixed(2)}  front torque ${(s.front * 100).toFixed(0)}%  diff ${spec.diffLock}`,
      '          FL     FR     RL     RR',
      row('slip', s.slipRatio, 2),
      row('α °', s.slipAngle, 0, DEG),
      row('load', s.load),
      row('Fx', s.forceX),
      row('Fy', s.forceY),
      row('T N·m', s.torque),
      row('μ', s.mu, 2),
    ].join('\n');
  };
}
