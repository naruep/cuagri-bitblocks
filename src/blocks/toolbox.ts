import type { T } from '../i18n';

const n = (v: number) => ({ shadow: { type: 'math_number', fields: { NUM: v } } });
const s = (v: string) => ({ shadow: { type: 'text', fields: { TEXT: v } } });
const blk = (type: string, inputs?: Record<string, unknown>) => ({ kind: 'block', type, ...(inputs ? { inputs } : {}) });

export function makeToolbox(t: T) {
  return {
    kind: 'categoryToolbox',
    contents: [
      {
        // same order as MakeCode's "Basic", then the button event and tone that MakeCode keeps in Input / Music
        kind: 'category', name: t('catMicrobit'), colour: '#1e90ff',
        contents: [
          blk('mb_on_start'), blk('mb_forever'),
          blk('mb_show_number', { X: n(0) }), blk('mb_show_leds'), blk('mb_show_icon'),
          blk('mb_show_string', { X: s('Hello!') }), blk('mb_clear'),
          blk('mb_pause', { MS: n(100) }),
          blk('mb_on_button'),
          blk('mb_beep', { F: n(262), D: n(200) }),
        ],
      },
      {
        kind: 'category', name: t('catSensors'), colour: '140',
        contents: ['s_soil', 's_water', 's_light', 's_noise', 's_dust', 's_sonar', 's_pir', 's_bme'].map((x) => blk(x)),
      },
      {
        kind: 'category', name: t('catOutput'), colour: '20',
        contents: [
          blk('o_oled_init'), blk('o_oled_clear'),
          blk('o_oled_string', { X: s('Soil:') }), blk('o_oled_number', { X: n(0) }), blk('o_oled_newline'),
          blk('o_servo', { DEG: n(90) }),
        ],
      },
      {
        kind: 'category', name: t('catTime'), colour: '260',
        contents: [blk('t_rtc_set', { H: n(14), M: n(15) }), blk('t_rtc_hour'), blk('t_rtc_minute')],
      },
      {
        kind: 'category', name: t('catIot'), colour: '300',
        contents: [
          blk('i_wifi', { SSID: s('wifi'), PASS: s('password') }),
          blk('i_smartiot', { TOKEN: s('token'), TOPIC: s('topic') }),
          blk('i_upload', { D1: n(0), D2: n(0), D3: n(0), D4: n(0) }),
          blk('i_connected'),
        ],
      },
      { kind: 'sep' },
      {
        kind: 'category', name: t('catLogic'), colour: '#5C81A6',
        contents: [
          { kind: 'block', type: 'controls_if' },
          { kind: 'block', type: 'controls_if', extraState: { hasElse: true } },
          { kind: 'block', type: 'logic_compare' }, { kind: 'block', type: 'logic_operation' },
          { kind: 'block', type: 'logic_negate' }, { kind: 'block', type: 'logic_boolean' },
        ],
      },
      {
        kind: 'category', name: t('catLoops'), colour: '#5CA65C',
        contents: [
          blk('controls_repeat_ext', { TIMES: n(10) }),
          { kind: 'block', type: 'controls_whileUntil' },
        ],
      },
      {
        kind: 'category', name: t('catMath'), colour: '#5C68A6',
        contents: [
          blk('math_number'),
          blk('math_arithmetic', { A: n(1), B: n(1) }),
          blk('math_modulo', { DIVIDEND: n(10), DIVISOR: n(3) }),
          blk('math_round', { NUM: n(3.14) }),
          blk('math_random_int', { FROM: n(0), TO: n(10) }),
        ],
      },
      { kind: 'category', name: t('catText'), colour: '#5CA68D', contents: [blk('text')] },
      { kind: 'category', name: t('catVariables'), colour: '#A65C81', custom: 'VARIABLE' },
    ],
  };
}
