import * as Blockly from 'blockly';
import { isProvisional, registerKitGenerators } from './kit';
import { generateSim } from '../sim/simgen';
import { installCommon, installScrub, generateProgram } from './common';

/** Blockly workspace -> MakeCode (micro:bit) TypeScript. */
export const makeCodeGen = new Blockly.Generator('MakeCodeTS');
installScrub(makeCodeGen);
registerKitGenerators(makeCodeGen);
installCommon(makeCodeGen, false);

export interface PinUse {
  module: string; // block type
  pin: string;
}

export interface GenResult {
  code: string;
  /** JS for the simulator (async, uses `rt`) */
  simCode: string;
  /** block types whose MakeCode function names are not verified */
  provisional: string[];
  /** every pin claimed by a block in the workspace */
  pins: PinUse[];
  /** block types present in the workspace */
  used: string[];
}

/** pins that a block type claims (field PIN, or fixed pins for dust / wifi) */
export function pinsOf(b: Blockly.Block): string[] {
  if (b.type === 's_dust') return ['P9', 'P10'];
  if (b.type === 'i_wifi') return ['P8', 'P12'];
  const f = b.getField('PIN');
  return f ? [String(b.getFieldValue('PIN'))] : [];
}

export function generateCode(ws: Blockly.Workspace): GenResult {
  const code = generateProgram(makeCodeGen, ws);
  const blocks = ws.getAllBlocks(false);
  const pins: PinUse[] = blocks.flatMap((b) => pinsOf(b).map((pin) => ({ module: b.type, pin })));
  return {
    code: code ? code + '\n' : '',
    simCode: generateSim(ws),
    provisional: [...new Set(blocks.map((b) => b.type).filter(isProvisional))],
    pins,
    used: [...new Set(blocks.map((b) => b.type))],
  };
}
