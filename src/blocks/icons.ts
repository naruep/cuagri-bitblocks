/** 5x5 LED patterns as 25-char strings of 0/1 (row by row), plus MakeCode IconNames. */
export const LED_OFF = '0'.repeat(25);

const rows = (...r: string[]) => r.join('');

export interface IconDef {
  /** MakeCode `IconNames` member */
  id: string;
  en: string;
  th: string;
  bits: string;
}

export const ICONS: IconDef[] = [
  { id: 'Heart', en: 'Heart', th: 'หัวใจ', bits: rows('01010', '11111', '11111', '01110', '00100') },
  { id: 'SmallHeart', en: 'Small heart', th: 'หัวใจเล็ก', bits: rows('00000', '01010', '01110', '00100', '00000') },
  { id: 'Yes', en: 'Yes', th: 'ถูก', bits: rows('00000', '00001', '00010', '10100', '01000') },
  { id: 'No', en: 'No', th: 'ผิด', bits: rows('10001', '01010', '00100', '01010', '10001') },
  { id: 'Happy', en: 'Happy', th: 'ยิ้ม', bits: rows('00000', '01010', '00000', '10001', '01110') },
  { id: 'Sad', en: 'Sad', th: 'เศร้า', bits: rows('00000', '01010', '00000', '01110', '10001') },
  { id: 'Confused', en: 'Confused', th: 'งง', bits: rows('00000', '01010', '00000', '01010', '10101') },
  { id: 'Angry', en: 'Angry', th: 'โกรธ', bits: rows('10001', '01010', '00000', '11111', '10101') },
  { id: 'Asleep', en: 'Asleep', th: 'หลับ', bits: rows('00000', '11011', '00000', '01110', '00000') },
  { id: 'Surprised', en: 'Surprised', th: 'ตกใจ', bits: rows('01010', '00000', '00100', '01010', '00100') },
  { id: 'Silly', en: 'Silly', th: 'ตลก', bits: rows('10001', '00000', '11111', '00101', '00111') },
  { id: 'Fabulous', en: 'Fabulous', th: 'เท่', bits: rows('11111', '11011', '00000', '01010', '01110') },
  { id: 'Diamond', en: 'Diamond', th: 'เพชร', bits: rows('00100', '01010', '10001', '01010', '00100') },
  { id: 'Square', en: 'Square', th: 'สี่เหลี่ยม', bits: rows('11111', '10001', '10001', '10001', '11111') },
];

export const iconBits = (id: string) => ICONS.find((i) => i.id === id)?.bits ?? LED_OFF;

/** tiny SVG picture of a pattern, used as the dropdown image (like MakeCode's icon picker) */
export function patternUri(bits: string, on = '#ff3b30', off = '#3a2226', bg = '#0f172a'): string {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><rect width="40" height="40" rx="6" fill="${bg}"/>`;
  for (let i = 0; i < 25; i++) {
    const x = 4 + (i % 5) * 7;
    const y = 4 + Math.floor(i / 5) * 7;
    s += `<rect x="${x}" y="${y}" width="5" height="5" rx="1.2" fill="${bits[i] === '1' ? on : off}"/>`;
  }
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(s + '</svg>');
}

/** MakeCode `basic.showLeds` template literal */
export function ledsToTs(bits: string): string {
  const lines: string[] = [];
  for (let r = 0; r < 5; r++) {
    lines.push('    ' + [...bits.slice(r * 5, r * 5 + 5)].map((c) => (c === '1' ? '#' : '.')).join(' '));
  }
  return 'basic.showLeds(`\n' + lines.join('\n') + '\n    `)';
}
