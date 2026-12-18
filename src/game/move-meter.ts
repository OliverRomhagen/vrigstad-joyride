// A character's move meter under the hearts (#1527, #1538): Conny's gas, lillebror's sneaker charges. A thin bar,
// see-through, that shows only while it isn't full, in the character's own colour. Redrawn only when its value moves.
const STEP = 0.01; // the bar is redrawn only once its value moves this much
const STYLE_ID = 'move-meter-style';
// fades out once full: quicker going than coming, and with less motion asked for, at once
const STYLE = `.move-meter{width:96px;height:5px;border-radius:3px;background:rgb(0 0 0/.28);overflow:hidden;opacity:1}
.move-meter.full{opacity:0}
.move-meter>i{display:block;height:100%;background:var(--fill);transform-origin:left}
@media (prefers-reduced-motion:no-preference){.move-meter{transition:opacity .25s ease-out}.move-meter.full{transition-duration:.15s}}`;

/** One meter, placed under `hearts`. `label` is what a screen reader calls it; `colour`, its fill (a CSS colour). */
export class MoveMeter {
  private readonly bar: HTMLElement;
  private readonly fill: HTMLElement;
  private shown = -1;
  private hidden = true;

  constructor(doc: Document, hearts: HTMLElement, label: string, colour: string) {
    if (!doc.getElementById(STYLE_ID)) {
      const style = doc.createElement('style');
      style.id = STYLE_ID;
      style.textContent = STYLE;
      doc.head.append(style);
    }
    this.bar = doc.createElement('div');
    this.bar.className = 'move-meter full';
    this.bar.style.setProperty('--fill', colour);
    this.bar.setAttribute('role', 'meter');
    this.bar.setAttribute('aria-label', label);
    this.bar.setAttribute('aria-valuemin', '0');
    this.bar.setAttribute('aria-valuemax', '100');
    this.bar.setAttribute('aria-hidden', 'true');
    this.fill = doc.createElement('i');
    this.bar.append(this.fill);
    hearts.after(this.bar);
  }

  /** Shows `share` of the meter full, 0 to 1; `away` hides it whatever it holds, as while a character can't use it. */
  show(share: number, away = false) {
    const hidden = share >= 1 || away;
    // drawn as it moves, and once more as it fills: a meter that fills slowly ends a step short of full otherwise
    if (hidden === this.hidden && Math.abs(share - this.shown) < STEP && (share < 1 || this.shown >= 1)) return;
    this.shown = share;
    this.hidden = hidden;
    this.bar.classList.toggle('full', hidden);
    this.bar.setAttribute('aria-hidden', String(hidden)); // a hidden meter is gone for a screen reader too
    this.bar.setAttribute('aria-valuenow', String(Math.round(share * 100)));
    this.fill.style.transform = `scaleX(${share})`;
  }
}
