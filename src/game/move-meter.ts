// A character's move meter under the hearts (#1527, #1538): Conny's gas, lillebror's sneaker charges. A bar
// on the HUD's plate, as the hearts are, so it reads over a white sky, that shows only while it isn't full, in the
// character's own colour, which needs 3:1 against the plate (ACCESSIBILITY.md). Redrawn only when its value moves.
// Stamina's (#92) runs low: then alarm red and striped, so not by colour alone, and still.
const STEP = 0.01; // the bar is redrawn only once its value moves this much
const STYLE_ID = 'move-meter-style';
// 8 px of fill inside the plate; fades out once full: quicker going than coming, and with less motion asked for, at once
const STYLE = `.move-meter{box-sizing:border-box;width:96px;height:12px;padding:2px;border-radius:4px;background:var(--hud);overflow:hidden;opacity:1}
.move-meter.full{opacity:0}
.move-meter>i{display:block;height:100%;border-radius:2px;background:var(--fill);transform-origin:left}
.move-meter.low>i{background:repeating-linear-gradient(135deg,var(--alarm) 0 4px,#7d1d12 4px 7px)}
@media (prefers-reduced-motion:no-preference){.move-meter{transition:opacity .25s ease-out}.move-meter.full{transition-duration:.15s}}`;

/** One meter, placed under `hearts`. `label` is what a screen reader calls it; `colour`, its fill (a CSS colour). */
export class MoveMeter {
  private readonly bar: HTMLElement;
  private readonly fill: HTMLElement;
  private shown = -1;
  private hidden = true;
  private low = false;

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

  /**
   * Shows `share` of the meter full, 0 to 1; `away` hides it whatever it holds, as while a character can't use it; `low`
   * draws it as running out.
   */
  show(share: number, away = false, low = false) {
    const hidden = share >= 1 || away;
    // drawn as it moves, and once more as it fills: a meter that fills slowly ends a step short of full otherwise
    if (
      hidden === this.hidden &&
      low === this.low &&
      Math.abs(share - this.shown) < STEP &&
      (share < 1 || this.shown >= 1)
    )
      return;
    this.shown = share;
    this.hidden = hidden;
    this.low = low;
    this.bar.classList.toggle('full', hidden);
    this.bar.classList.toggle('low', low);
    this.bar.setAttribute('aria-hidden', String(hidden)); // a hidden meter is gone for a screen reader too
    this.bar.setAttribute('aria-valuenow', String(Math.round(share * 100)));
    this.fill.style.transform = `scaleX(${share})`;
  }
}
