import * as Blockly from 'blockly';
import { installCommon, installScrub, generateProgram } from '../blocks/common';
import { iconBits } from '../blocks/icons';

/** Blockly workspace -> async JS run by the simulator (`rt` is the Sim instance). */
export const simGen = new Blockly.Generator('SimJS');
installScrub(simGen);
installCommon(simGen, true);

type Out = string | [string, number];
type Fn = (g: Blockly.Generator, b: Blockly.Block) => Out;

const v = (g: Blockly.Generator, b: Blockly.Block, n: string, d: string) => g.valueToCode(b, n, 0) || d;
const body = (g: Blockly.Generator, b: Blockly.Block) => g.statementToCode(b, 'DO');
const dedent = (s: string) => s.replace(/^ {4}/gm, '');
const read = (id: string): Fn => () => [`rt.read("${id}")`, 0];

const MAP: Record<string, Fn> = {
  mb_on_start: (g, b) => dedent(body(g, b)),
  mb_forever: (g, b) => `rt.forever(async () => {\n${body(g, b)}})\n`,
  mb_on_button: (g, b) => `rt.onButton("${b.getFieldValue('BTN')}", async () => {\n${body(g, b)}})\n`,
  mb_pause: (g, b) => `await rt.pause(${v(g, b, 'MS', '1000')})\n`,
  mb_show_number: (g, b) => `await rt.show(String(Math.round(${v(g, b, 'X', '0')} * 100) / 100))\n`,
  mb_show_string: (g, b) => `await rt.show(String(${v(g, b, 'X', '""')}))\n`,
  mb_clear: () => 'rt.clearLeds()\n',
  mb_show_leds: (_g, b) => `rt.showLeds("${b.getFieldValue('LEDS')}")\n`,
  mb_show_icon: (_g, b) => `rt.showLeds("${iconBits(String(b.getFieldValue('ICON')))}")\n`,
  mb_beep: (g, b) => `await rt.beep(${v(g, b, 'F', '262')}, ${v(g, b, 'D', '200')})\n`,

  s_soil: read('soil'),
  s_water: read('water'),
  s_light: read('light'),
  s_noise: read('noise'),
  s_dust: read('dust'),
  s_sonar: read('distance'),
  s_pir: read('pir'),
  s_bme: (_g, b) => [`rt.read("${{ temperature_C: 'temperature', humidity: 'humidity', pressure: 'pressure' }[b.getFieldValue('KIND') as string]}")`, 0],

  o_oled_init: () => 'rt.oledInit()\n',
  o_oled_clear: () => 'rt.oledClear()\n',
  o_oled_string: (g, b) => `rt.oledString(String(${v(g, b, 'X', '""')}))\n`,
  o_oled_number: (g, b) => `rt.oledNumber(${v(g, b, 'X', '0')})\n`,
  o_oled_newline: () => 'rt.oledNewLine()\n',
  o_servo: (g, b) => `rt.servo("${b.getFieldValue('PIN')}", ${v(g, b, 'DEG', '0')})\n`,

  t_rtc_set: (g, b) => `rt.rtcSet(${v(g, b, 'H', '0')}, ${v(g, b, 'M', '0')})\n`,
  t_rtc_hour: () => ['rt.rtcHour()', 0],
  t_rtc_minute: () => ['rt.rtcMinute()', 0],

  i_wifi: (g, b) => `await rt.wifi(${v(g, b, 'SSID', '""')}, ${v(g, b, 'PASS', '""')})\n`,
  i_smartiot: (g, b) => `await rt.smartiot(${v(g, b, 'TOKEN', '""')}, ${v(g, b, 'TOPIC', '""')})\n`,
  i_upload: (g, b) =>
    `await rt.upload([${['D1', 'D2', 'D3', 'D4'].map((n) => v(g, b, n, '0')).join(', ')}])\n`,
  i_connected: () => ['rt.iotConnected()', 0],
};

for (const [type, fn] of Object.entries(MAP)) {
  simGen.forBlock[type] = (b: Blockly.Block, g: Blockly.Generator) => fn(g, b);
}

export function generateSim(ws: Blockly.Workspace): string {
  return generateProgram(simGen, ws);
}
