import * as Blockly from 'blockly';
import type { T } from '../i18n';
import './ledField';
import { ICONS, patternUri, ledsToTs } from './icons';
import { CAT } from './categories';

/**
 * Single source of truth for the kit blocks: Blockly definition + MakeCode TypeScript output.
 * `provisional: true` => function names not yet verified against the real MakeCode "IoT" extension.
 * Pins follow the official ELECFREAKS cases (see docs/PLAN.md).
 */

export const ANALOG_PINS = ['P1', 'P2', 'P3', 'P4', 'P10'];
// ports that exist on the IoT:bit (S/V/G headers); P0 = buzzer, P8/P12 = WiFi are NOT available
export const DIGITAL_PINS = ['P1', 'P2', 'P3', 'P4', 'P6', 'P7', 'P9', 'P10', 'P13', 'P14', 'P15', 'P16'];
const pinOpts = (l: string[]) => l.map((p) => [p, p]);

type Gen = Blockly.Generator;
type Out = string | [string, number];

export interface KitBlock {
  type: string;
  kind: 'hat' | 'stmt' | 'value';
  colour: number | string;
  /** a second row of fields (e.g. the LED grid under the label) */
  after?: Record<string, unknown>[];
  output?: 'Number' | 'Boolean' | 'String';
  args?: Record<string, unknown>[];
  provisional?: boolean;
  /** extra arg builder needing the translator (dropdown labels) */
  argsT?: (t: T) => Record<string, unknown>[];
  ts: (g: Gen, b: Blockly.Block) => Out;
}

const num = (g: Gen, b: Blockly.Block, name: string, dflt = '0') =>
  g.valueToCode(b, name, 0) || dflt;
const pin = (b: Blockly.Block, field = 'PIN') => b.getFieldValue(field) as string;
const dedent = (s: string) => s.replace(/^ {4}/gm, '');

const C = { mb: CAT.basic, input: CAT.input, music: CAT.music, sensor: CAT.sensors, out: CAT.oled, servo: CAT.servo, time: CAT.time, iot: CAT.iot };

export const KIT_BLOCKS: KitBlock[] = [
  // ---------- micro:bit ----------
  { type: 'mb_on_start', kind: 'hat', colour: C.mb, ts: (g, b) => dedent(g.statementToCode(b, 'DO')) },
  {
    type: 'mb_forever', kind: 'hat', colour: C.mb,
    ts: (g, b) => `basic.forever(function () {\n${g.statementToCode(b, 'DO')}})\n`,
  },
  {
    type: 'mb_on_button', kind: 'hat', colour: C.input,
    args: [{ type: 'field_dropdown', name: 'BTN', options: [['A', 'A'], ['B', 'B'], ['A+B', 'AB']] }],
    ts: (g, b) => `input.onButtonPressed(Button.${b.getFieldValue('BTN')}, function () {\n${g.statementToCode(b, 'DO')}})\n`,
  },
  {
    type: 'mb_pause', kind: 'stmt', colour: C.mb,
    args: [{ type: 'input_value', name: 'MS', check: 'Number' }],
    ts: (g, b) => `basic.pause(${num(g, b, 'MS', '1000')})\n`,
  },
  {
    type: 'mb_show_number', kind: 'stmt', colour: C.mb,
    args: [{ type: 'input_value', name: 'X', check: 'Number' }],
    ts: (g, b) => `basic.showNumber(${num(g, b, 'X')})\n`,
  },
  {
    type: 'mb_show_string', kind: 'stmt', colour: C.mb,
    args: [{ type: 'input_value', name: 'X', check: 'String' }],
    ts: (g, b) => `basic.showString(${g.valueToCode(b, 'X', 0) || '""'})\n`,
  },
  { type: 'mb_clear', kind: 'stmt', colour: C.mb, ts: () => 'basic.clearScreen()\n' },
  {
    type: 'mb_show_leds', kind: 'stmt', colour: C.mb,
    after: [{ type: 'field_leds', name: 'LEDS', value: '0'.repeat(25) }],
    ts: (_g, b) => `${ledsToTs(String(b.getFieldValue('LEDS')))}\n`,
  },
  {
    type: 'mb_show_icon', kind: 'stmt', colour: C.mb,
    argsT: () => [
      {
        type: 'field_dropdown', name: 'ICON',
        options: ICONS.map((i) => [{ src: patternUri(i.bits), width: 34, height: 34, alt: i.en }, i.id]),
      },
    ],
    ts: (_g, b) => `basic.showIcon(IconNames.${b.getFieldValue('ICON')})\n`,
  },
  {
    type: 'mb_beep', kind: 'stmt', colour: C.music,
    args: [
      { type: 'input_value', name: 'F', check: 'Number' },
      { type: 'input_value', name: 'D', check: 'Number' },
    ],
    ts: (g, b) => `music.playTone(${num(g, b, 'F', '262')}, ${num(g, b, 'D', '200')})\n`,
  },

  // ---------- sensors ----------
  {
    type: 's_soil', kind: 'value', colour: C.sensor, output: 'Number',
    args: [{ type: 'field_dropdown', name: 'PIN', options: pinOpts(ANALOG_PINS) }],
    ts: (_g, b) => [`Environment.ReadSoilHumidity(AnalogPin.${pin(b)})`, 0],
  },
  {
    type: 's_water', kind: 'value', colour: C.sensor, output: 'Number',
    args: [{ type: 'field_dropdown', name: 'PIN', options: pinOpts(ANALOG_PINS) }],
    ts: (_g, b) => [`Environment.ReadWaterLevel(AnalogPin.${pin(b)})`, 0],
  },
  {
    type: 's_light', kind: 'value', colour: C.sensor, output: 'Number',
    args: [{ type: 'field_dropdown', name: 'PIN', options: pinOpts(ANALOG_PINS) }],
    ts: (_g, b) => [`Environment.ReadLightIntensity(AnalogPin.${pin(b)})`, 0],
  },
  {
    type: 's_noise', kind: 'value', colour: C.sensor, output: 'Number',
    args: [{ type: 'field_dropdown', name: 'PIN', options: pinOpts(ANALOG_PINS) }],
    ts: (_g, b) => [`Environment.ReadNoise(AnalogPin.${pin(b)})`, 0],
  },
  {
    type: 's_dust', kind: 'value', colour: C.sensor, output: 'Number',
    ts: () => ['Environment.ReadDust(DigitalPin.P9, AnalogPin.P10)', 0],
  },
  {
    type: 's_sonar', kind: 'value', colour: C.sensor, output: 'Number',
    args: [{ type: 'field_dropdown', name: 'PIN', options: pinOpts(DIGITAL_PINS) }],
    ts: (_g, b) => [`Environment.sonarbit_distance(Environment.Distance_Unit.Distance_Unit_cm, DigitalPin.${pin(b)})`, 0],
  },
  {
    type: 's_pir', kind: 'value', colour: C.sensor, output: 'Boolean',
    args: [{ type: 'field_dropdown', name: 'PIN', options: pinOpts(DIGITAL_PINS) }],
    ts: (_g, b) => [`Environment.PIR(DigitalPin.${pin(b)})`, 0],
  },
  {
    type: 's_bme', kind: 'value', colour: C.sensor, output: 'Number',
    argsT: (t) => [
      {
        type: 'field_dropdown', name: 'KIND',
        options: [[t('opt_temp'), 'temperature_C'], [t('opt_hum'), 'humidity'], [t('opt_pres'), 'pressure']],
      },
    ],
    ts: (_g, b) => [`Environment.octopus_BME280(Environment.BME280_state.BME280_${b.getFieldValue('KIND')})`, 0],
  },

  // ---------- OLED / servo ----------
  { type: 'o_oled_init', kind: 'stmt', colour: C.out, ts: () => 'OLED.init(128, 64)\n' },
  { type: 'o_oled_clear', kind: 'stmt', colour: C.out, ts: () => 'OLED.clear()\n' },
  {
    type: 'o_oled_string', kind: 'stmt', colour: C.out,
    args: [{ type: 'input_value', name: 'X', check: 'String' }],
    ts: (g, b) => `OLED.writeString(${g.valueToCode(b, 'X', 0) || '""'})\n`,
  },
  {
    type: 'o_oled_number', kind: 'stmt', colour: C.out,
    args: [{ type: 'input_value', name: 'X', check: 'Number' }],
    ts: (g, b) => `OLED.writeNum(${num(g, b, 'X')})\n`,
  },
  { type: 'o_oled_newline', kind: 'stmt', colour: C.out, ts: () => 'OLED.newLine()\n' },
  {
    type: 'o_servo', kind: 'stmt', colour: C.servo,
    args: [
      { type: 'field_dropdown', name: 'PIN', options: pinOpts(ANALOG_PINS) },
      { type: 'input_value', name: 'DEG', check: 'Number' },
    ],
    ts: (g, b) => `pins.servoWritePin(AnalogPin.${pin(b)}, ${num(g, b, 'DEG')})\n`,
  },

  // ---------- RTC ----------
  {
    type: 't_rtc_set', kind: 'stmt', colour: C.time,
    args: [
      { type: 'input_value', name: 'H', check: 'Number' },
      { type: 'input_value', name: 'M', check: 'Number' },
    ],
    ts: (g, b) =>
      `RTC_DS1307.setTime(RTC_DS1307.TimeType.HOUR, ${num(g, b, 'H')})\nRTC_DS1307.setTime(RTC_DS1307.TimeType.MINUTE, ${num(g, b, 'M')})\n`,
  },
  {
    type: 't_rtc_hour', kind: 'value', colour: C.time, output: 'Number',
    ts: () => ['RTC_DS1307.getTime(RTC_DS1307.TimeType.HOUR)', 0],
  },
  {
    type: 't_rtc_minute', kind: 'value', colour: C.time, output: 'Number',
    ts: () => ['RTC_DS1307.getTime(RTC_DS1307.TimeType.MINUTE)', 0],
  },

  // ---------- IoT (simulated in the app; real calls on export) ----------
  {
    type: 'i_wifi', kind: 'stmt', colour: C.iot,
    args: [
      { type: 'input_value', name: 'SSID', check: 'String' },
      { type: 'input_value', name: 'PASS', check: 'String' },
    ],
    ts: (g, b) =>
      `ESP8266_IoT.initWIFI(SerialPin.P8, SerialPin.P12, BaudRate.BaudRate115200)\nESP8266_IoT.connectWifi(${g.valueToCode(b, 'SSID', 0) || '""'}, ${g.valueToCode(b, 'PASS', 0) || '""'})\n`,
  },
  {
    type: 'i_smartiot', kind: 'stmt', colour: C.iot,
    args: [
      { type: 'input_value', name: 'TOKEN', check: 'String' },
      { type: 'input_value', name: 'TOPIC', check: 'String' },
    ],
    ts: (g, b) => `ESP8266_IoT.connectSmartiot(${g.valueToCode(b, 'TOKEN', 0) || '""'}, ${g.valueToCode(b, 'TOPIC', 0) || '""'})\n`,
  },
  {
    type: 'i_upload', kind: 'stmt', colour: C.iot,
    args: [
      { type: 'input_value', name: 'D1', check: 'Number' },
      { type: 'input_value', name: 'D2', check: 'Number' },
      { type: 'input_value', name: 'D3', check: 'Number' },
      { type: 'input_value', name: 'D4', check: 'Number' },
    ],
    ts: (g, b) =>
      `ESP8266_IoT.setSmartIotUploadData(${num(g, b, 'D1')}, ${num(g, b, 'D2')}, ${num(g, b, 'D3')}, ${num(g, b, 'D4')})\nESP8266_IoT.uploadSmartIotData()\n`,
  },
  {
    type: 'i_connected', kind: 'value', colour: C.iot, output: 'Boolean',
    ts: () => ['ESP8266_IoT.smartiotState(true)', 0],
  },
];

const BY_TYPE = new Map(KIT_BLOCKS.map((d) => [d.type, d]));
export const isProvisional = (type: string) => BY_TYPE.get(type)?.provisional === true;

const MSG_KEY: Record<string, string> = {
  mb_on_start: 'b_on_start', mb_forever: 'b_forever', mb_on_button: 'b_on_button', mb_pause: 'b_pause',
  mb_show_number: 'b_show_number', mb_show_string: 'b_show_string', mb_clear: 'b_clear', mb_beep: 'b_beep', mb_show_leds: 'b_show_leds', mb_show_icon: 'b_show_icon',
  s_soil: 'b_soil', s_water: 'b_water', s_light: 'b_light', s_noise: 'b_noise', s_dust: 'b_dust',
  s_sonar: 'b_sonar', s_pir: 'b_pir', s_bme: 'b_bme',
  o_oled_init: 'b_oled_init', o_oled_clear: 'b_oled_clear', o_oled_string: 'b_oled_string',
  o_oled_number: 'b_oled_number', o_oled_newline: 'b_oled_newline', o_servo: 'b_servo',
  t_rtc_set: 'b_rtc_set', t_rtc_hour: 'b_rtc_hour', t_rtc_minute: 'b_rtc_minute',
  i_wifi: 'b_wifi', i_smartiot: 'b_smartiot', i_upload: 'b_iot_upload', i_connected: 'b_iot_ok',
};
export const blockLabel = (type: string, t: T) =>
  t(MSG_KEY[type] ?? type).replace(/\s*%\d+\s*/g, ' ').trim();

/** Register (or re-register, after a language change) the kit blocks with Blockly. */
export function registerKitBlocks(t: T) {
  const defs = KIT_BLOCKS.map((d) => {
    const args = [...(d.argsT ? d.argsT(t) : d.args ?? [])];
    const json: Record<string, unknown> = { type: d.type, colour: d.colour };
    if (d.kind === 'hat') {
      args.push({ type: 'input_statement', name: 'DO' });
    }
    const msg = t(MSG_KEY[d.type]);
    // message uses %1..%n in order; hats append the statement slot as the last arg
    json.message0 = d.kind === 'hat' ? `${msg} %${args.length}` : msg;
    json.args0 = args;
    if (d.after) {
      json.message1 = '%1';
      json.args1 = d.after;
    }
    if (d.kind === 'value') json.output = d.output;
    else if (d.kind === 'stmt') {
      json.previousStatement = null;
      json.nextStatement = null;
    }
    return json;
  });
  Blockly.common.defineBlocksWithJsonArray(defs);
}

export function registerKitGenerators(gen: Gen) {
  for (const d of KIT_BLOCKS) {
    gen.forBlock[d.type] = (b: Blockly.Block, g: Gen) => d.ts(g, b);
  }
}
