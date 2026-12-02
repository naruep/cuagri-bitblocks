import * as Blockly from 'blockly';
import { LED_OFF } from './icons';

const CELL = 15;
const GAP = 3;
const PAD = 5;
const SIDE = PAD * 2 + CELL * 5 + GAP * 4;

/** MakeCode-style 5x5 LED grid: click a dot to switch it on/off. Value = 25 chars of 0/1. */
export class FieldLeds extends Blockly.Field<string> {
  private cells: SVGRectElement[] = [];

  constructor(value?: string, validator?: Blockly.FieldValidator<string>) {
    super(value ?? LED_OFF, validator);
    this.size_ = new Blockly.utils.Size(SIDE, SIDE);
  }

  static override fromJson(options: Blockly.FieldConfig) {
    return new FieldLeds((options as { value?: string }).value);
  }

  protected override doClassValidation_(newValue?: unknown): string | null {
    return typeof newValue === 'string' && /^[01]{25}$/.test(newValue) ? newValue : null;
  }

  protected override initView() {
    const g = this.fieldGroup_ as SVGGElement;
    Blockly.utils.dom.createSvgElement('rect', { x: 0, y: 0, width: SIDE, height: SIDE, rx: 8, class: 'led-bg' }, g);
    this.cells = [];
    for (let i = 0; i < 25; i++) {
      const x = PAD + (i % 5) * (CELL + GAP);
      const y = PAD + Math.floor(i / 5) * (CELL + GAP);
      const rect = Blockly.utils.dom.createSvgElement('rect', { x, y, width: CELL, height: CELL, rx: 3, class: 'led-cell' }, g) as SVGRectElement;
      Blockly.browserEvents.conditionalBind(rect, 'pointerdown', this, (e: Event) => {
        e.stopPropagation();
        const v = this.getValue() ?? LED_OFF;
        this.setValue(v.slice(0, i) + (v[i] === '1' ? '0' : '1') + v.slice(i + 1));
      });
      this.cells.push(rect);
    }
    this.paint();
  }

  /** clicking the field itself opens nothing: the cells are the editor */
  protected override showEditor_() {
    /* no popup */
  }

  protected override render_() {
    this.paint();
    this.size_ = new Blockly.utils.Size(SIDE, SIDE);
  }

  protected override doValueUpdate_(newValue: string) {
    super.doValueUpdate_(newValue);
    this.paint();
  }

  private paint() {
    const v = this.getValue() ?? LED_OFF;
    (this.cells ?? []).forEach((c, i) => c.setAttribute('class', v[i] === '1' ? 'led-cell on' : 'led-cell'));
  }
}

try {
  Blockly.fieldRegistry.register('field_leds', FieldLeds);
} catch {
  /* already registered (hot reload) */
}
