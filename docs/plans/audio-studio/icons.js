// The Lucide icons the studio picks by name: the Simple synth's sections and the modules that move knobs.
import AudioWaveform from '@lucide/svelte/icons/audio-waveform';
import Dices from '@lucide/svelte/icons/dices';
import Funnel from '@lucide/svelte/icons/funnel';
import Gauge from '@lucide/svelte/icons/gauge';
import Repeat from '@lucide/svelte/icons/repeat';
import TrendingDown from '@lucide/svelte/icons/trending-down';
import TrendingUp from '@lucide/svelte/icons/trending-up';
import Volume2 from '@lucide/svelte/icons/volume-2';
import Waves from '@lucide/svelte/icons/waves';
import { KIND } from './kinds.js';

export const ICONS = {
  'audio-waveform': AudioWaveform,
  dices: Dices,
  funnel: Funnel,
  gauge: Gauge,
  repeat: Repeat,
  'trending-down': TrendingDown,
  'trending-up': TrendingUp,
  'volume-2': Volume2,
  waves: Waves,
};

/** a modulator's icon, so what moves a knob reads apart from what makes sound */
export const CONTROL_ICONS = { [KIND.INPUT]: Gauge, [KIND.LFO]: AudioWaveform, [KIND.ENVELOPE]: TrendingUp };
