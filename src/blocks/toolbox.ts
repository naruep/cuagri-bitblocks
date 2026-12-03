import type { T } from '../i18n';
import { CAT, catCss, type CatId } from './categories';

const n = (v: number) => ({ shadow: { type: 'math_number', fields: { NUM: v } } });
const s = (v: string) => ({ shadow: { type: 'text', fields: { TEXT: v } } });
const blk = (type: string, inputs?: Record<string, unknown>, fields?: Record<string, unknown>) =>
  ({ kind: 'block', type, ...(inputs ? { inputs } : {}), ...(fields ? { fields } : {}) });
/** starting pin for parts the kit does not plug into P1 (must match src/wiring/modules.ts) */
const PIN: Record<string, string> = { s_water: 'P2', s_pir: 'P10', o_servo: 'P10' };
const pinned = (type: string, inputs?: Record<string, unknown>) => blk(type, inputs, PIN[type] ? { PIN: PIN[type] } : undefined);

export interface BlockDef {
  kind: 'block';
  type: string;
  inputs?: Record<string, unknown>;
  fields?: Record<string, unknown>;
  extraState?: unknown;
}

const cat = (t: T, id: CatId, nameKey: string, contents: unknown[], extra: Record<string, unknown> = {}) => ({
  kind: 'category',
  name: t(nameKey),
  colour: CAT[id],
  cssConfig: catCss(id),
  // MakeCode shows the category name as a title above its blocks; categories that only hold sub-categories have none
  contents: (contents[0] as { kind?: string } | undefined)?.kind === 'category' ? contents : [{ kind: 'label', text: t(nameKey) }, ...contents],
  ...extra,
});

/**
 * Same order as MakeCode (Basic, Input, Music, ..., Loops, Logic, Variables, Math) with the kit's own
 * categories in between, and the less common ones folded into "Advanced".
 */
export function makeToolbox(t: T) {
  return {
    kind: 'categoryToolbox',
    contents: [
      // hidden category that shows the search results (see Editor)
      { kind: 'category', name: t('searchTitle'), hidden: 'true', toolboxitemid: 'cuagri-search', colour: CAT.advanced, custom: 'CUAGRI_SEARCH', cssConfig: catCss('advanced') },
      cat(t, 'basic', 'catBasic', [
        blk('mb_on_start'), blk('mb_forever'),
        blk('mb_show_number', { X: n(0) }), blk('mb_show_leds'), blk('mb_show_icon'),
        blk('mb_show_string', { X: s('Hello!') }), blk('mb_clear'),
        blk('mb_pause', { MS: n(100) }),
      ]),
      cat(t, 'input', 'catInput', [blk('mb_on_button')]),
      cat(t, 'music', 'catMusic', [blk('mb_beep', { F: n(262), D: n(200) })]),
      cat(t, 'sensors', 'catSensors', ['s_soil', 's_water', 's_light', 's_noise', 's_dust', 's_sonar', 's_pir', 's_bme'].map((x) => pinned(x))),
      cat(t, 'oled', 'catOled', [
        blk('o_oled_init'), blk('o_oled_clear'),
        blk('o_oled_string', { X: s('Soil:') }), blk('o_oled_number', { X: n(0) }), blk('o_oled_newline'),
      ]),
      cat(t, 'servo', 'catServo', [pinned('o_servo', { DEG: n(90) })]),
      cat(t, 'loops', 'catLoops', [blk('controls_repeat_ext', { TIMES: n(4) }), { kind: 'block', type: 'controls_whileUntil' }]),
      cat(t, 'logic', 'catLogic', [
        { kind: 'block', type: 'controls_if' },
        { kind: 'block', type: 'controls_if', extraState: { hasElse: true } },
        // like MakeCode (0 = 0): students type the threshold without fetching a number block
        blk('logic_compare', { A: n(0), B: n(0) }), { kind: 'block', type: 'logic_operation' },
        { kind: 'block', type: 'logic_negate' }, { kind: 'block', type: 'logic_boolean' },
      ]),
      { kind: 'category', name: t('catVariables'), colour: CAT.variables, cssConfig: catCss('variables'), custom: 'CUAGRI_VARIABLES' },
      cat(t, 'math', 'catMath', [
        blk('math_number'),
        blk('math_arithmetic', { A: n(1), B: n(1) }),
        blk('math_modulo', { DIVIDEND: n(10), DIVISOR: n(3) }),
        blk('math_round', { NUM: n(3.14) }),
        blk('math_random_int', { FROM: n(0), TO: n(10) }),
      ]),
      cat(
        t, 'advanced', 'catAdvanced',
        [
          cat(t, 'time', 'catTime', [blk('t_rtc_set', { H: n(14), M: n(15) }), blk('t_rtc_hour'), blk('t_rtc_minute')]),
          cat(t, 'iot', 'catIot', [
            blk('i_wifi', { SSID: s('wifi'), PASS: s('password') }),
            blk('i_smartiot', { TOKEN: s('token'), TOPIC: s('topic') }),
            blk('i_upload', { D1: n(0), D2: n(0), D3: n(0), D4: n(0) }),
            blk('i_connected'),
          ]),
          cat(t, 'text', 'catText', [blk('text')]),
        ],
        { expanded: 'false' },
      ),
    ],
  };
}

/** every block definition in the toolbox (with its default inputs), first occurrence per type */
export function flattenBlocks(toolbox: { contents: unknown[] }): Map<string, BlockDef> {
  const out = new Map<string, BlockDef>();
  const walk = (items: unknown[]) => {
    for (const it of items as Record<string, unknown>[]) {
      if (it.kind === 'block' && typeof it.type === 'string') {
        if (!out.has(it.type)) out.set(it.type, it as unknown as BlockDef);
      } else if (Array.isArray(it.contents)) walk(it.contents);
    }
  };
  walk(toolbox.contents);
  return out;
}
