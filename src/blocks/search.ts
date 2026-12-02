import { blockLabel, KIT_BLOCKS } from './kit';
import { makeT, type Lang } from '../i18n';
import { flattenBlocks, type BlockDef } from './toolbox';

/** names (EN + TH) for the built-in Blockly blocks, which have no kit label */
const BUILTIN_NAMES: Record<string, string> = {
  controls_if: 'if else then ถ้า ไม่เช่นนั้น เงื่อนไข',
  controls_repeat_ext: 'repeat times for loop วนซ้ำ ทำซ้ำ',
  controls_whileUntil: 'while until repeat วนซ้ำ จนกว่า ขณะที่',
  logic_compare: 'compare equal less greater = < > เปรียบเทียบ เท่ากับ น้อยกว่า มากกว่า',
  logic_operation: 'and or และ หรือ',
  logic_negate: 'not ไม่',
  logic_boolean: 'true false จริง เท็จ',
  math_number: 'number ตัวเลข',
  math_arithmetic: 'plus minus multiply divide add + - × ÷ บวก ลบ คูณ หาร',
  math_modulo: 'remainder modulo mod เศษ หารเอาเศษ',
  math_round: 'round ceil floor ปัดเศษ',
  math_random_int: 'random pick สุ่ม',
  text: 'text string ข้อความ ตัวอักษร',
};

export interface SearchEntry {
  def: BlockDef;
  hay: string;
}

/** searchable text for every block that appears in the toolbox */
export function buildSearchIndex(toolbox: { contents: unknown[] }): SearchEntry[] {
  const th = makeT('th' as Lang);
  const en = makeT('en' as Lang);
  const kit = new Set(KIT_BLOCKS.map((d) => d.type));
  return [...flattenBlocks(toolbox).values()].map((def) => {
    const names = kit.has(def.type) ? `${blockLabel(def.type, en)} ${blockLabel(def.type, th)}` : (BUILTIN_NAMES[def.type] ?? def.type);
    return { def, hay: `${names} ${def.type}`.toLowerCase() };
  });
}

/** every word of the query must appear somewhere in the block's text */
export function searchBlocks(index: SearchEntry[], query: string): BlockDef[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return index.filter((e) => words.every((w) => e.hay.includes(w))).map((e) => e.def);
}
