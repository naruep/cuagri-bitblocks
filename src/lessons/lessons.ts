import type { Sim } from '../sim/runtime';
import type { ModuleId } from '../wiring/modules';

export interface L10n {
  th: string;
  en: string;
}

export interface Lesson {
  id: string;
  title: L10n;
  goal: L10n;
  hint: L10n;
  /** ordered recipe for the build step, assuming the starter blocks are loaded */
  build: L10n[];
  parts: ModuleId[];
  /** ports this lesson uses instead of a part's usual one */
  pins?: Partial<Record<ModuleId, string>>;
  starter: object;
  solution: object;
  checks: L10n[];
  /** drives the simulator and returns one boolean per check */
  plan: (sim: Sim) => Promise<boolean[]>;
  /** advice for a common mistake, shown with a failed check */
  tip?: (results: boolean[], simCode: string) => L10n | null;
  /** set on self-practice challenges only: no build recipe or starter, passes are not remembered, and the
   *  answer (steps to read, nothing is loaded) unlocks after both hints and a few failed checks */
  practice?: {
    level: L10n; after: number; hint2: L10n; answer: L10n[];
    /** the program after each answer step, shown as a picture (same length as `answer`) */
    preview: object[];
  };
}

/* ---------- tiny builders for Blockly serialization JSON ---------- */
type B = Record<string, unknown>;
const num = (n: number): B => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
const txt = (s: string): B => ({ shadow: { type: 'text', fields: { TEXT: s } } });
const val = (block: B): B => ({ block });

const chain = (bs: B[]): B | undefined =>
  bs.reduceRight<B | undefined>((nxt, b) => (nxt ? { ...b, next: { block: nxt } } : b), undefined);
const hat = (type: string, y: number, bs: B[], fields?: B): B => ({
  type, x: 20, y, ...(fields ? { fields } : {}),
  ...(bs.length ? { inputs: { DO: { block: chain(bs) } } } : {}),
});
const ws = (...blocks: B[]) => ({ blocks: { languageVersion: 0, blocks } });

const onStart = (bs: B[] = []) => hat('mb_on_start', 20, bs);
const forever = (bs: B[] = [], y = 180) => hat('mb_forever', y, bs);
const onButton = (btn: string, bs: B[] = []) => hat('mb_on_button', 20, bs, { BTN: btn });
const pause = (ms: number): B => ({ type: 'mb_pause', inputs: { MS: num(ms) } });
const beep = (): B => ({ type: 'mb_beep', inputs: { F: num(262), D: num(200) } });
const servo = (deg: number): B => ({ type: 'o_servo', fields: { PIN: 'P10' }, inputs: { DEG: num(deg) } });
const showNum = (n: number): B => ({ type: 'mb_show_number', inputs: { X: num(n) } });
const sensor = (type: string, pin?: string): B => ({ type, ...(pin ? { fields: { PIN: pin } } : {}) });
const bme = (kind: string): B => ({ type: 's_bme', fields: { KIND: kind } });
const cmp = (op: string, a: B, b: number): B => ({
  type: 'logic_compare', fields: { OP: op }, inputs: { A: val(a), B: num(b) },
});
const and = (a: B, b: B): B => ({ type: 'logic_operation', fields: { OP: 'AND' }, inputs: { A: val(a), B: val(b) } });
const ifThen = (cond: B | null, then: B[], els?: B[]): B => ({
  type: 'controls_if',
  ...(els ? { extraState: { hasElse: true } } : {}),
  inputs: {
    ...(cond ? { IF0: val(cond) } : {}),
    ...(then.length ? { DO0: { block: chain(then) } } : {}),
    ...(els?.length ? { ELSE: { block: chain(els) } } : {}),
  },
});
const oledInit = (): B => ({ type: 'o_oled_init' });
const oledClear = (): B => ({ type: 'o_oled_clear' });
const oledStr = (s: string): B => ({ type: 'o_oled_string', inputs: { X: txt(s) } });
const oledNum = (value: B): B => ({ type: 'o_oled_number', inputs: { X: val(value) } });
const oledNl = (): B => ({ type: 'o_oled_newline' });
/** "show number" with an empty slot: the student drags the sensor block onto it */
const oledSlot = (): B => ({ type: 'o_oled_number', inputs: { X: num(0) } });

const SOIL = () => sensor('s_soil', 'P1');
const WATER = () => sensor('s_water', 'P2');
// P2, not the usual P1: lesson 8 uses it together with the soil sensor on P1
const LIGHT = () => sensor('s_light', 'P2');
const PIR = () => sensor('s_pir', 'P10');
const SONAR = () => sensor('s_sonar', 'P1');

/* ---------- helpers for plans ---------- */
const oledText = (s: Sim) => s.state.oled.join('\n');
/** the screen shows exactly this number (so "200" does not count as "20") */
const oledShows = (s: Sim, n: number) => new RegExp(`(^|[^0-9.])${n}([^0-9.]|$)`, 'm').test(oledText(s));

export const LESSONS: Lesson[] = [
  {
    id: 'hello',
    title: { th: '1. สวัสดี micro:bit', en: '1. Hello micro:bit' },
    goal: { th: 'เมื่อกดปุ่ม A ให้ micro:bit แสดงตัวเลขบนหน้าจอ LED', en: 'When button A is pressed, show a number on the LED screen.' },
    hint: { th: 'ใช้บล็อก "เมื่อกดปุ่ม A" แล้วใส่ "แสดงตัวเลข"', en: 'Use "on button A pressed" and add "show number".' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"เมื่อกดปุ่ม A\" ให้แล้ว)", en: "Load the starter (it already has \"on button A pressed\")" }, { th: "หมวด \"พื้นฐาน\": ลาก \"แสดงตัวเลข\" ไปใส่ข้างในบล็อก \"เมื่อกดปุ่ม A\"", en: "\"Basic\": drag \"show number\" inside \"on button A pressed\"" }, { th: "พิมพ์ตัวเลขที่อยากแสดง เช่น 1", en: "Type the number to show, e.g. 1" }],
    parts: [],
    starter: ws(onButton('A')),
    solution: ws(onButton('A', [showNum(1)])),
    checks: [{ th: 'กดปุ่ม A แล้วมีตัวเลขแสดง', en: 'Pressing A shows a number' }],
    plan: async (s) => {
      s.pressButton('A');
      await s.advance(1000);
      return [s.state.text !== ''];
    },
  },
  {
    id: 'temp-oled',
    title: { th: '2. อุณหภูมิอากาศบนจอ OLED', en: '2. Air temperature on OLED' },
    goal: { th: 'อ่านอุณหภูมิจาก BME280 แล้วแสดงบนจอ OLED ทุก 1 วินาที', en: 'Read temperature from the BME280 and show it on the OLED every second.' },
    hint: { th: 'เริ่มต้นจอ OLED ใน "เมื่อเริ่มต้น" แล้วใน "วนซ้ำ" ให้ล้างจอ แสดงข้อความ และแสดงตัวเลข', en: 'Initialize the OLED on start; in forever: clear, show text, show number.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"เริ่มต้นจอ OLED\" \"ล้างจอ OLED\" และ \"หยุดรอ\" ให้แล้ว)", en: "Load the starter (it has \"initialize OLED\", \"clear OLED\" and \"pause\")" }, { th: "หมวด \"จอ OLED\": ลาก \"OLED แสดงข้อความ\" ต่อใต้ \"ล้างจอ OLED\" แล้วพิมพ์ Temp:", en: "\"OLED display\": drag \"OLED show string\" under \"clear OLED\" and type Temp:" }, { th: "หมวด \"จอ OLED\": ลาก \"OLED แสดงตัวเลข\" ต่อใต้ข้อความ (เหนือ \"หยุดรอ\")", en: "\"OLED display\": drag \"OLED show number\" under the text (above \"pause\")" }, { th: "หมวด \"เซนเซอร์\": ลาก \"BME280\" ไปวางในช่องตัวเลข แล้วเลือกเป็นอุณหภูมิ (°C)", en: "\"Sensors\": drag \"BME280\" into the number slot and choose temperature (°C)" }],
    parts: ['oled', 'bme280'],
    starter: ws(onStart([oledInit()]), forever([oledClear(), pause(1000)])),
    solution: ws(onStart([oledInit()]), forever([oledClear(), oledStr('Temp:'), oledNum(bme('temperature_C')), pause(1000)])),
    checks: [
      { th: 'อุณหภูมิ 31 °C แสดง "31" บนจอ', en: 'At 31 °C the OLED shows "31"' },
      { th: 'เมื่ออุณหภูมิเปลี่ยนเป็น 24 °C จอแสดง "24"', en: 'At 24 °C the OLED shows "24"' },
    ],
    plan: async (s) => {
      s.setSensor('temperature', 31);
      await s.advance(2500);
      const a = oledText(s).includes('31');
      s.setSensor('temperature', 24);
      await s.advance(2500);
      return [a, oledText(s).includes('24')];
    },
  },
  {
    id: 'dry-soil',
    title: { th: '3. เตือนเมื่อดินแห้ง', en: '3. Dry soil alert' },
    goal: { th: 'แสดงความชื้นดินบนจอ OLED และถ้าต่ำกว่า 30 ให้ส่งเสียงเตือน', en: 'Show soil moisture on the OLED; if it is below 30, play a warning sound.' },
    hint: { th: 'ใน "วนซ้ำ": แสดงความชื้นดินบนจอ แล้วใช้ "ถ้า ความชื้นดิน < 30" ส่งเสียง', en: 'In forever: show soil moisture on the OLED, then "if soil moisture < 30" play a tone.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มีจอ OLED ข้อความ Soil: \"ถ้า\" และ \"หยุดรอ\" ให้แล้ว)", en: "Load the starter (it has the OLED blocks with Soil:, an \"if\" and a \"pause\")" }, { th: "หมวด \"เซนเซอร์\": ลาก \"ความชื้นดิน\" ไปใส่ช่องตัวเลขของ \"OLED แสดงตัวเลข\"", en: "\"Sensors\": drag \"soil moisture\" into the number slot of \"OLED show number\"" }, { th: "หมวด \"เงื่อนไข\": ลาก บล็อกเปรียบเทียบ (0 = 0) ไปใส่ช่องของ \"ถ้า\" แล้วเปลี่ยนเครื่องหมายเป็น <", en: "\"Logic\": drag the compare block (0 = 0) into the \"if\" slot and change = to <" }, { th: "หมวด \"เซนเซอร์\": ลาก \"ความชื้นดิน\" อีกอันไปใส่ช่องซ้ายของบล็อกเปรียบเทียบ", en: "\"Sensors\": drag another \"soil moisture\" into the left slot of the compare block" }, { th: "พิมพ์ 30 ในช่องขวา", en: "Type 30 in the right slot" }, { th: "หมวด \"ดนตรี\": ลาก \"ส่งเสียง\" ไปใส่ในส่วน \"ทำ\" ของ \"ถ้า\"", en: "\"Music\": drag \"play tone\" into the \"then\" part of \"if\"" }],
    parts: ['oled', 'soil'],
    starter: ws(onStart([oledInit()]), forever([oledClear(), oledStr('Soil:'), oledSlot(), ifThen(null, []), pause(500)])),
    solution: ws(
      onStart([oledInit()]),
      forever([oledClear(), oledStr('Soil:'), oledNum(SOIL()), ifThen(cmp('LT', SOIL(), 30), [beep()]), pause(500)]),
    ),
    checks: [
      { th: 'ดินชื้น (60) ต้องไม่มีเสียง', en: 'Moist soil (60): no sound' },
      { th: 'ดินแห้ง (20) ต้องมีเสียงเตือน', en: 'Dry soil (20): warning sound' },
      { th: 'จอ OLED แสดงความชื้นดินตามจริง', en: 'The OLED shows the current soil moisture' },
    ],
    plan: async (s) => {
      s.setSensor('soil', 60);
      await s.advance(2000);
      const quiet = s.state.beeps === 0;
      const shown = oledShows(s, 60);
      s.setSensor('soil', 20);
      await s.advance(2000);
      return [quiet, s.state.beeps > 0, shown && oledShows(s, 20)];
    },
  },
  {
    id: 'water-tank',
    title: { th: '4. ระดับน้ำในถัง', en: '4. Water tank level' },
    goal: { th: 'แสดงระดับน้ำบน OLED และส่งเสียงเตือนเมื่อน้ำต่ำกว่า 10', en: 'Show the water level on the OLED and beep when it drops below 10.' },
    hint: { th: 'ใน "วนซ้ำ": ล้างจอ, แสดงระดับน้ำ, ถ้าน้ำ < 10 ให้ส่งเสียง, หยุดรอ 1 วินาที', en: 'In forever: clear, show level, if water < 10 play tone, pause 1 s.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"เริ่มต้นจอ OLED\" \"ล้างจอ OLED\" และ \"หยุดรอ\" ให้แล้ว)", en: "Load the starter (it has \"initialize OLED\", \"clear OLED\" and \"pause\")" }, { th: "หมวด \"จอ OLED\": ลาก \"OLED แสดงข้อความ\" ต่อใต้ \"ล้างจอ OLED\" แล้วพิมพ์ Water:", en: "\"OLED display\": drag \"OLED show string\" under \"clear OLED\" and type Water:" }, { th: "ลาก \"OLED แสดงตัวเลข\" ต่อใต้ข้อความ แล้วใส่ \"ระดับน้ำ\" (หมวด \"เซนเซอร์\") ในช่องตัวเลข", en: "Drag \"OLED show number\" under it and put \"water level\" (\"Sensors\") in its slot" }, { th: "หมวด \"เงื่อนไข\": ลาก \"ถ้า\" ต่อใต้ (เหนือ \"หยุดรอ\") แล้วตั้งเงื่อนไข ระดับน้ำ < 10", en: "\"Logic\": drag \"if\" under it (above \"pause\") and set: water level < 10" }, { th: "หมวด \"ดนตรี\": ลาก \"ส่งเสียง\" ไปใส่ในส่วน \"ทำ\" ของ \"ถ้า\"", en: "\"Music\": drag \"play tone\" into the \"then\" part of \"if\"" }],
    parts: ['oled', 'water'],
    starter: ws(onStart([oledInit()]), forever([oledClear(), pause(1000)])),
    solution: ws(
      onStart([oledInit()]),
      forever([oledClear(), oledStr('Water:'), oledNum(WATER()), ifThen(cmp('LT', WATER(), 10), [beep()]), pause(1000)]),
    ),
    checks: [
      { th: 'น้ำ 80 แสดง "80" และไม่มีเสียง', en: 'Water 80 shows "80", no sound' },
      { th: 'น้ำ 5 ต้องมีเสียงเตือน', en: 'Water 5 gives a warning sound' },
    ],
    plan: async (s) => {
      s.setSensor('water', 80);
      await s.advance(2500);
      const a = oledText(s).includes('80') && s.state.beeps === 0;
      s.setSensor('water', 5);
      await s.advance(2500);
      return [a, s.state.beeps > 0];
    },
  },
  {
    id: 'greenhouse',
    title: { th: '5. โรงเรือนเปิดช่องระบายอากาศ', en: '5. Greenhouse vent' },
    goal: { th: 'แสดงอุณหภูมิบนจอ OLED ถ้าสูงกว่า 32 °C ให้เซอร์โวเปิดช่องระบายอากาศ (90°) ไม่เช่นนั้นปิด (0°)', en: 'Show the temperature on the OLED. Above 32 °C open the vent (servo 90°), otherwise close it (0°).' },
    hint: { th: 'ใช้บล็อก "ถ้า ... นอกเหนือจากนี้" แล้วสั่งเซอร์โวขา P10', en: 'Use an if/else block and drive the servo on P10.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มีจอ OLED ข้อความ Temp: \"ถ้า ... นอกเหนือจากนี้\" และ \"หยุดรอ\" ให้แล้ว)", en: "Load the starter (it has the OLED blocks with Temp:, an \"if ... else\" and a \"pause\")" }, { th: "หมวด \"เซนเซอร์\": ลาก \"BME280\" ไปใส่ช่องตัวเลขของ \"OLED แสดงตัวเลข\" แล้วเลือกเป็นอุณหภูมิ (°C)", en: "\"Sensors\": drag \"BME280\" into the number slot of \"OLED show number\" and choose temperature (°C)" }, { th: "หมวด \"เงื่อนไข\": ลาก บล็อกเปรียบเทียบไปใส่ช่องของ \"ถ้า\" แล้วเปลี่ยนเป็น >", en: "\"Logic\": drag the compare block into the \"if\" slot and change it to >" }, { th: "ซ้าย: \"BME280\" อุณหภูมิ (หมวด \"เซนเซอร์\") ขวา: พิมพ์ 32", en: "Left: \"BME280\" temperature (\"Sensors\"); right: type 32" }, { th: "หมวด \"เซอร์โว\": ลาก \"เซอร์โว\" ใส่ส่วน \"ทำ\" ตั้งขา P10 หมุนไป 90 องศา (เปิดช่องระบายอากาศ)", en: "\"Servo\": drag \"servo\" into \"then\": pin P10, 90 degrees (vent open)" }, { th: "ลาก \"เซอร์โว\" อีกอันใส่ส่วน \"นอกเหนือจากนี้\" ตั้ง P10 หมุนไป 0 องศา (ปิด)", en: "Another \"servo\" into \"else\": P10, 0 degrees (closed)" }],
    parts: ['oled', 'bme280', 'servo'],
    starter: ws(onStart([oledInit()]), forever([oledClear(), oledStr('Temp:'), oledSlot(), ifThen(null, [], []), pause(500)])),
    solution: ws(
      onStart([oledInit()]),
      forever([
        oledClear(), oledStr('Temp:'), oledNum(bme('temperature_C')),
        ifThen(cmp('GT', bme('temperature_C'), 32), [servo(90)], [servo(0)]),
        pause(500),
      ]),
    ),
    checks: [
      { th: '25 °C: ช่องปิด (0°)', en: '25 °C: vent closed (0°)' },
      { th: '35 °C: ช่องเปิด (90°)', en: '35 °C: vent open (90°)' },
      { th: 'กลับมา 25 °C: ช่องปิดอีกครั้ง', en: 'Back to 25 °C: closes again' },
      { th: 'จอ OLED แสดงอุณหภูมิตามจริง', en: 'The OLED shows the current temperature' },
    ],
    plan: async (s) => {
      s.setSensor('temperature', 25);
      await s.advance(1500);
      const a = s.state.servos['P10'] === 0;
      const shown = oledShows(s, 25);
      s.setSensor('temperature', 35);
      await s.advance(1500);
      const b = s.state.servos['P10'] === 90;
      const shownHot = oledShows(s, 35);
      s.setSensor('temperature', 25);
      await s.advance(1500);
      return [a, b, s.state.servos['P10'] === 0, shown && shownHot];
    },
  },
  {
    id: 'farm-watch',
    title: { th: '6. เฝ้าระวังแปลง', en: '6. Farm watch' },
    goal: { th: 'แสดงระยะทางบนจอ OLED และถ้า PIR ตรวจพบการเคลื่อนไหวในระยะใกล้กว่า 30 ซม. ให้ส่งเสียงเตือน', en: 'Show the distance on the OLED. If the PIR detects motion closer than 30 cm, sound an alarm.' },
    hint: { th: 'ใช้บล็อก "และ" เพื่อรวมเงื่อนไข PIR กับระยะทาง', en: 'Combine the PIR and distance conditions with "and".' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มีจอ OLED ข้อความ Dist: \"ถ้า\" และ \"หยุดรอ\" ให้แล้ว)", en: "Load the starter (it has the OLED blocks with Dist:, an \"if\" and a \"pause\")" }, { th: "หมวด \"เซนเซอร์\": ลาก \"ระยะทางอัลตราโซนิก\" ไปใส่ช่องตัวเลขของ \"OLED แสดงตัวเลข\"", en: "\"Sensors\": drag \"ultrasonic distance\" into the number slot of \"OLED show number\"" }, { th: "หมวด \"เงื่อนไข\": ลาก \"และ\" ไปใส่ช่องของ \"ถ้า\"", en: "\"Logic\": drag \"and\" into the \"if\" slot" }, { th: "ช่องซ้ายของ \"และ\": ใส่ \"PIR ตรวจพบการเคลื่อนไหว\" (หมวด \"เซนเซอร์\")", en: "Left slot of \"and\": \"PIR detects motion\" (\"Sensors\")" }, { th: "ช่องขวาของ \"และ\": ใส่บล็อกเปรียบเทียบ \"ระยะทางอัลตราโซนิก < 30\"", en: "Right slot of \"and\": a compare block \"ultrasonic distance < 30\"" }, { th: "หมวด \"ดนตรี\": ลาก \"ส่งเสียง\" ใส่ในส่วน \"ทำ\"", en: "\"Music\": drag \"play tone\" into \"then\"" }],
    parts: ['oled', 'pir', 'sonar'],
    starter: ws(onStart([oledInit()]), forever([oledClear(), oledStr('Dist:'), oledSlot(), ifThen(null, []), pause(500)])),
    solution: ws(
      onStart([oledInit()]),
      forever([oledClear(), oledStr('Dist:'), oledNum(SONAR()), ifThen(and(PIR(), cmp('LT', SONAR(), 30)), [beep()]), pause(500)]),
    ),
    checks: [
      { th: 'มีการเคลื่อนไหวแต่ไกล (200 ซม.) ต้องไม่มีเสียง', en: 'Motion but far (200 cm): no sound' },
      { th: 'ไม่มีการเคลื่อนไหวแต่ใกล้ ต้องไม่มีเสียง', en: 'No motion but near: no sound' },
      { th: 'เคลื่อนไหวและใกล้ (20 ซม.) ต้องมีเสียง', en: 'Motion and near (20 cm): alarm' },
      { th: 'จอ OLED แสดงระยะทางตามจริง', en: 'The OLED shows the current distance' },
    ],
    plan: async (s) => {
      s.setSensor('pir', 1);
      s.setSensor('distance', 200);
      await s.advance(1500);
      const a = s.state.beeps === 0;
      const shown = oledShows(s, 200);
      s.setSensor('pir', 0);
      s.setSensor('distance', 20);
      await s.advance(1500);
      const b = s.state.beeps === 0;
      const shownNear = oledShows(s, 20);
      s.setSensor('pir', 1);
      await s.advance(1500);
      return [a, b, s.state.beeps > 0, shown && shownNear];
    },
  },
  {
    id: 'irrigation',
    title: { th: '7. รดน้ำอัตโนมัติ', en: '7. Automatic irrigation' },
    goal: { th: 'แสดงความชื้นดินและระดับน้ำบนจอ OLED ถ้าดิน < 30 เปิดวาล์ว (เซอร์โว 90°) ไม่เช่นนั้นปิด และถ้าน้ำในถัง < 10 ให้ส่งเสียงเตือน', en: 'Show soil and water level on the OLED. Soil < 30: open the valve (servo 90°), else close it. Water tank < 10: beep.' },
    hint: { th: 'เริ่มต้นปิดวาล์ว (0°) ใน "เมื่อเริ่มต้น" แล้วใน "วนซ้ำ" แสดงค่าบนจอ และตรวจดินกับน้ำ', en: 'Close the valve (0°) on start; in forever show the values, then check soil and water.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (ปิดวาล์วและเริ่มต้นจอ OLED ใน \"เมื่อเริ่มต้น\"; ใน \"วนซ้ำ\" มีข้อความ Soil: Water: \"ถ้า\" และ \"หยุดรอ\")", en: "Load the starter (valve closed and OLED initialized on start; forever has Soil:, Water:, an \"if\" and a \"pause\")" }, { th: "หมวด \"เซนเซอร์\": ลาก \"ความชื้นดิน\" ใส่ช่องตัวเลขใต้ Soil: และ \"ระดับน้ำ\" ใส่ช่องตัวเลขใต้ Water:", en: "\"Sensors\": drag \"soil moisture\" into the slot under Soil: and \"water level\" into the slot under Water:" }, { th: "\"ถ้า\" ตัวแรก: ระดับน้ำ < 10 แล้วใส่ \"ส่งเสียง\"", en: "First \"if\": water level < 10, then \"play tone\"" }, { th: "หมวด \"เงื่อนไข\": ลาก \"ถ้า ... นอกเหนือจากนี้\" ต่อใต้ (เหนือ \"หยุดรอ\") ตั้งเงื่อนไข ความชื้นดิน < 30", en: "\"Logic\": drag \"if ... else\" under it (above \"pause\") with: soil moisture < 30" }, { th: "ใส่ \"เซอร์โว\" P10 90 องศา ในส่วน \"ทำ\" (เปิดวาล์ว) และ 0 องศา ในส่วน \"นอกเหนือจากนี้\" (ปิด)", en: "Servo P10 90° in \"then\" (valve open) and 0° in \"else\" (closed)" }],
    parts: ['oled', 'soil', 'water', 'servo'],
    starter: ws(
      onStart([servo(0), oledInit()]),
      forever([oledClear(), oledStr('Soil:'), oledSlot(), oledNl(), oledStr('Water:'), oledSlot(), ifThen(null, []), pause(500)]),
    ),
    solution: ws(
      onStart([servo(0), oledInit()]),
      forever([
        oledClear(), oledStr('Soil:'), oledNum(SOIL()), oledNl(), oledStr('Water:'), oledNum(WATER()),
        ifThen(cmp('LT', WATER(), 10), [beep()]),
        ifThen(cmp('LT', SOIL(), 30), [servo(90)], [servo(0)]),
        pause(500),
      ]),
    ),
    checks: [
      { th: 'ดินแห้ง (20): วาล์วเปิด (90°)', en: 'Dry soil (20): valve opens (90°)' },
      { th: 'ดินชื้น (50): วาล์วปิด (0°)', en: 'Moist soil (50): valve closes (0°)' },
      { th: 'น้ำในถังเหลือน้อย (5): มีเสียงเตือน', en: 'Low tank (5): warning sound' },
      { th: 'จอ OLED แสดงความชื้นดินและระดับน้ำตามจริง', en: 'The OLED shows the current soil moisture and water level' },
    ],
    plan: async (s) => {
      s.setSensor('water', 80);
      s.setSensor('soil', 20);
      await s.advance(1500);
      const a = s.state.servos['P10'] === 90;
      const shown = oledShows(s, 20) && oledShows(s, 80);
      s.setSensor('soil', 50);
      await s.advance(1500);
      const b = s.state.servos['P10'] === 0 && s.state.beeps === 0;
      s.setSensor('water', 5);
      await s.advance(1500);
      return [a, b, s.state.beeps > 0, shown && oledShows(s, 50) && oledShows(s, 5)];
    },
  },
  {
    id: 'smartiot',
    title: { th: '8. ส่งข้อมูลขึ้น SmartIoT (จำลอง)', en: '8. Upload to SmartIoT (simulated)' },
    goal: {
      th: 'เชื่อม WiFi และ SmartIoT แล้วแสดงความชื้นดิน อุณหภูมิ ความชื้นอากาศ และแสงบนจอ OLED พร้อมส่งขึ้น SmartIoT ทุก 5 วินาที',
      en: 'Connect WiFi and SmartIoT; show soil moisture, temperature, humidity and light on the OLED and upload them every 5 s.',
    },
    hint: { th: 'ใส่บล็อกเชื่อมต่อใน "เมื่อเริ่มต้น" ส่วน "วนซ้ำ" ให้แสดงค่าบนจอ แล้ว "ส่งข้อมูล" ก่อน "หยุดรอ 5000"', en: 'Put the connect blocks in on start; in forever show the values, then upload before "pause 5000".' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"เริ่มต้นจอ OLED\" ใน \"เมื่อเริ่มต้น\" และใน \"วนซ้ำ\" มีข้อความบนจอ 4 บรรทัด กับ \"หยุดรอ 5000\")", en: "Load the starter (\"initialize OLED\" on start; forever has 4 text lines for the OLED and \"pause 5000\")" }, { th: "หมวด \"ขั้นสูง\" → \"IoT (จำลอง)\": ลาก \"เชื่อมต่อ WiFi\" ต่อใต้ \"เริ่มต้นจอ OLED\"", en: "\"Advanced\" → \"IoT (simulated)\": drag \"connect WiFi\" under \"initialize OLED\"" }, { th: "ลาก \"เชื่อมต่อ SmartIoT\" ต่อใต้ \"เชื่อมต่อ WiFi\"", en: "Drag \"connect SmartIoT\" under \"connect WiFi\"" }, { th: "หมวด \"เซนเซอร์\": ใส่ช่องตัวเลขบนจอตามป้าย Soil: = ความชื้นดิน, Temp: = BME280 อุณหภูมิ, Humid: = BME280 ความชื้นอากาศ, Light: = ความเข้มแสง แล้วเปลี่ยนขาเป็น P2 (P1 ใช้กับความชื้นดินแล้ว)", en: "\"Sensors\": fill the OLED number slots by label: Soil: = soil moisture, Temp: = BME280 temperature, Humid: = BME280 humidity, Light: = light intensity, then change its pin to P2 (P1 is taken by soil moisture)" }, { th: "ลาก \"ส่งข้อมูลไป SmartIoT\" ใส่ใน \"วนซ้ำ\" เหนือ \"หยุดรอ\"", en: "Drag \"upload to SmartIoT\" into \"forever\" above \"pause\"" }, { th: "ข้อมูล1 = ความชื้นดิน (ต้องเป็นตัวแรก) · 2 = BME280 อุณหภูมิ · 3 = BME280 ความชื้นอากาศ · 4 = ความเข้มแสง (ขา P2)", en: "data1 = soil moisture (must be first) · 2 = BME280 temperature · 3 = BME280 humidity · 4 = light intensity (pin P2)" }],
    parts: ['oled', 'soil', 'bme280', 'light', 'esp8266'],
    pins: { light: 'P2' },
    starter: ws(
      onStart([oledInit()]),
      forever([
        oledClear(), oledStr('Soil:'), oledSlot(), oledNl(), oledStr('Temp:'), oledSlot(), oledNl(),
        oledStr('Humid:'), oledSlot(), oledNl(), oledStr('Light:'), oledSlot(), pause(5000),
      ], 260),
    ),
    solution: ws(
      onStart([
        oledInit(),
        { type: 'i_wifi', inputs: { SSID: txt('my-wifi'), PASS: txt('password') } },
        { type: 'i_smartiot', inputs: { TOKEN: txt('token'), TOPIC: txt('topic') } },
      ]),
      forever([
        oledClear(), oledStr('Soil:'), oledNum(SOIL()), oledNl(), oledStr('Temp:'), oledNum(bme('temperature_C')), oledNl(),
        oledStr('Humid:'), oledNum(bme('humidity')), oledNl(), oledStr('Light:'), oledNum(LIGHT()),
        { type: 'i_upload', inputs: { D1: val(SOIL()), D2: val(bme('temperature_C')), D3: val(bme('humidity')), D4: val(LIGHT()) } },
        pause(5000),
      ], 260),
    ),
    checks: [
      { th: 'เชื่อมต่อ SmartIoT สำเร็จ', en: 'SmartIoT connected' },
      { th: 'ส่งข้อมูลอย่างน้อย 2 ครั้งใน 20 วินาที', en: 'At least 2 uploads within 20 s' },
      { th: 'ค่าแรกที่ส่งคือความชื้นดิน', en: 'First value uploaded is soil moisture' },
      { th: 'จอ OLED แสดงค่าเซนเซอร์ครบ 4 ค่า', en: 'The OLED shows all 4 sensor values' },
    ],
    plan: async (s) => {
      const values = { soil: 42, temperature: 31, humidity: 73, light: 87 } as const;
      s.setSensor('soil', values.soil);
      s.setSensor('temperature', values.temperature);
      s.setSensor('humidity', values.humidity);
      s.setSensor('light', values.light);
      await s.advance(20000);
      return [
        s.state.connected,
        s.state.uploads.length >= 2,
        s.state.uploads[0]?.[0] === 42,
        Object.values(values).every((v) => oledShows(s, v)),
      ];
    },
  },
];

/* ---------- self-practice challenges ---------- */
const EASY = { th: 'ง่าย', en: 'Easy' };
const MEDIUM = { th: 'กลาง', en: 'Medium' };
const HARD = { th: 'ยาก', en: 'Hard' };
const showIcon = (icon: string): B => ({ type: 'mb_show_icon', fields: { ICON: icon } });
const clearLeds = (): B => ({ type: 'mb_clear' });
const varField = { VAR: { id: 'v_count' } };
const ledsOn = (s: Sim) => s.state.leds.some((row) => row.some(Boolean));

/* The answers as pictures: the program after each answer step. The ids say which blocks are new
 * (highlighted); the picture stacks the top blocks itself, so y only gives their order. */
const tag = (id: string, b: B): B => ({ ...b, id });
const steps = (count: number, program: (step: number) => object): object[] =>
  Array.from({ length: count }, (_, k) => program(k + 1));

const nightLightSteps = () => steps(6, (step) => {
  const light = tag('light', sensor('s_light', 'P1'));
  const cond = step >= 3 ? tag('compare', cmp('LT', light, 30)) : null;
  const check = tag('if', ifThen(cond, step >= 4 ? [tag('icon', showIcon('Heart'))] : [], step >= 5 ? [tag('clear', clearLeds())] : []));
  const body = step >= 6 ? [check, tag('pause', pause(200))] : step >= 2 ? [check] : [];
  return ws(tag('forever', forever(body, 20)));
});

const soundWatchSteps = () => steps(6, (step) => {
  const noise = (id: string) => tag(id, sensor('s_noise', 'P1'));
  const start = tag('start', onStart([tag('init', oledInit())]));
  if (step < 2) return ws(start);
  const body = [tag('clear', oledClear()), tag('label', oledStr('Noise:'))];
  if (step >= 3) body.push(tag('number', oledNum(noise('noise1'))));
  if (step >= 4) body.push(tag('if', ifThen(tag('compare', cmp('GT', noise('noise2'), 70)), step >= 5 ? [tag('beep', beep())] : [])));
  if (step >= 6) body.push(tag('pause', pause(500)));
  return ws(start, tag('forever', forever(body)));
});

const buttonValuesSteps = () => steps(5, (step) => {
  const screen = (id: string, label: string, value: B) =>
    [tag(`${id}clear`, oledClear()), tag(`${id}label`, oledStr(label)), tag(`${id}number`, oledNum(tag(`${id}value`, value)))];
  const blocks = [tag('start', onStart([tag('init', oledInit())]))];
  if (step >= 2) blocks.push(tag('onA', hat('mb_on_button', 200, step >= 3 ? screen('a', 'Soil:', SOIL()) : [], { BTN: 'A' })));
  if (step >= 4) blocks.push(tag('onB', hat('mb_on_button', 400, step >= 5 ? screen('b', 'Temp:', bme('temperature_C')) : [], { BTN: 'B' })));
  return ws(...blocks);
});

const ventSteps = () => steps(6, (step) => {
  const temp = (id: string) => tag(id, bme('temperature_C'));
  const start = tag('start', onStart([tag('close', servo(0))]));
  if (step < 2) return ws(start);
  const body = [tag('hot', ifThen(tag('gt', cmp('GT', temp('temp1'), 32)), step >= 3 ? [tag('open', servo(90))] : []))];
  if (step >= 4) body.push(tag('cool', ifThen(tag('lt', cmp('LT', temp('temp2'), 28)), step >= 5 ? [tag('shut', servo(0))] : [])));
  if (step >= 6) body.push(tag('pause', pause(500)));
  return ws(start, tag('forever', forever(body)));
});

const counterSteps = () => steps(6, (step) => {
  const blocks: B[] = [];
  if (step >= 2) blocks.push(tag('start', onStart([tag('init', oledInit())])));
  if (step >= 3) blocks.push(tag('onA', hat('mb_on_button', 200, [tag('add', { type: 'math_change', fields: varField, inputs: { DELTA: num(1) } })], { BTN: 'A' })));
  if (step >= 4) {
    const zero = val(tag('zero', { type: 'math_number', fields: { NUM: 0 } }));
    blocks.push(tag('onB', hat('mb_on_button', 400, [tag('reset', { type: 'variables_set', fields: varField, inputs: { VALUE: zero } })], { BTN: 'B' })));
  }
  if (step >= 5) {
    const body = [tag('clear', oledClear()), tag('show', oledNum(tag('count', { type: 'variables_get', fields: varField })))];
    if (step >= 6) body.push(tag('pause', pause(200)));
    blocks.push(tag('forever', forever(body, 600)));
  }
  // step 1 only creates the variable: no blocks yet
  return { ...ws(...blocks), variables: [{ name: 'count', id: 'v_count' }] };
});

/* The lessons' answers as pictures: the program after each `build` step. Step 1 is the starter; only the
 * blocks added or changed by a step carry an id, so only those are highlighted. */
const typed = (id: string, n: number): B => ({ shadow: { type: 'math_number', id, fields: { NUM: n } } });
/** show number / compare / servo with chosen inputs, for the half-finished states */
const oledOf = (input: B): B => ({ type: 'o_oled_number', inputs: { X: input } });
const compare = (op: string, a: B, b: B): B => ({ type: 'logic_compare', fields: { OP: op }, inputs: { A: a, B: b } });
const wifi = (): B => ({ type: 'i_wifi', inputs: { SSID: txt('my-wifi'), PASS: txt('password') } });
const smartIot = (): B => ({ type: 'i_smartiot', inputs: { TOKEN: txt('token'), TOPIC: txt('topic') } });
/** an empty slot until `filled`, then the sensor block (tagged as new) */
const slot = (filled: boolean, id: string, block: B): B => (filled ? oledOf(val(tag(id, block))) : oledSlot());

export const LESSON_PREVIEWS: Record<string, object[]> = {
  hello: steps(3, (step) => {
    const show = { type: 'mb_show_number', inputs: { X: step >= 3 ? typed('one', 1) : num(0) } };
    return ws(onButton('A', step >= 2 ? [tag('show', show)] : []));
  }),
  'temp-oled': steps(4, (step) => {
    const body = [oledClear()];
    if (step >= 2) body.push(tag('label', oledStr('Temp:')));
    if (step >= 3) body.push(tag('number', slot(step >= 4, 'bme', bme('temperature_C'))));
    return ws(onStart([oledInit()]), forever([...body, pause(1000)]));
  }),
  'dry-soil': steps(6, (step) => {
    const left = step >= 4 ? val(tag('soil2', SOIL())) : num(0);
    const cond = step >= 3 ? tag('compare', compare('LT', left, step >= 5 ? typed('limit', 30) : num(0))) : null;
    const check = ifThen(cond, step >= 6 ? [tag('beep', beep())] : []);
    return ws(onStart([oledInit()]), forever([oledClear(), oledStr('Soil:'), slot(step >= 2, 'soil1', SOIL()), check, pause(500)]));
  }),
  'water-tank': steps(5, (step) => {
    const body = [oledClear()];
    if (step >= 2) body.push(tag('label', oledStr('Water:')));
    if (step >= 3) body.push(tag('number', oledNum(tag('water1', WATER()))));
    if (step >= 4) body.push(tag('if', ifThen(tag('compare', cmp('LT', tag('water2', WATER()), 10)), step >= 5 ? [tag('beep', beep())] : [])));
    return ws(onStart([oledInit()]), forever([...body, pause(1000)]));
  }),
  greenhouse: steps(6, (step) => {
    const left = step >= 4 ? val(tag('temp', bme('temperature_C'))) : num(0);
    const cond = step >= 3 ? tag('compare', compare('GT', left, step >= 4 ? typed('limit', 32) : num(0))) : null;
    const check = ifThen(cond, step >= 5 ? [tag('open', servo(90))] : [], step >= 6 ? [tag('shut', servo(0))] : []);
    return ws(
      onStart([oledInit()]),
      forever([oledClear(), oledStr('Temp:'), slot(step >= 2, 'bme', bme('temperature_C')), check, pause(500)]),
    );
  }),
  'farm-watch': steps(6, (step) => {
    const both = {
      type: 'logic_operation', fields: { OP: 'AND' },
      inputs: {
        ...(step >= 4 ? { A: val(tag('pir', PIR())) } : {}),
        ...(step >= 5 ? { B: val(tag('compare', cmp('LT', tag('sonar2', SONAR()), 30))) } : {}),
      },
    };
    const check = ifThen(step >= 3 ? tag('and', both) : null, step >= 6 ? [tag('beep', beep())] : []);
    return ws(onStart([oledInit()]), forever([oledClear(), oledStr('Dist:'), slot(step >= 2, 'sonar1', SONAR()), check, pause(500)]));
  }),
  irrigation: steps(5, (step) => {
    const low = step >= 3
      ? ifThen(tag('lowcompare', cmp('LT', tag('water2', WATER()), 10)), [tag('beep', beep())])
      : ifThen(null, []);
    const body = [
      oledClear(), oledStr('Soil:'), slot(step >= 2, 'soil1', SOIL()), oledNl(), oledStr('Water:'), slot(step >= 2, 'water1', WATER()), low,
    ];
    if (step >= 4) {
      const dry = ifThen(tag('drycompare', cmp('LT', tag('soil2', SOIL()), 30)), step >= 5 ? [tag('open', servo(90))] : [], step >= 5 ? [tag('shut', servo(0))] : []);
      body.push(tag('dry', dry));
    }
    return ws(onStart([servo(0), oledInit()]), forever([...body, pause(500)]));
  }),
  smartiot: steps(6, (step) => {
    const start = [oledInit()];
    if (step >= 2) start.push(tag('wifi', wifi()));
    if (step >= 3) start.push(tag('iot', smartIot()));
    const filled = step >= 4;
    const body = [
      oledClear(), oledStr('Soil:'), slot(filled, 'soil1', SOIL()), oledNl(), oledStr('Temp:'), slot(filled, 'temp1', bme('temperature_C')), oledNl(),
      oledStr('Humid:'), slot(filled, 'hum1', bme('humidity')), oledNl(), oledStr('Light:'), slot(filled, 'light1', LIGHT()),
    ];
    if (step >= 5) {
      const data = (id: string, block: B) => (step >= 6 ? val(tag(id, block)) : num(0));
      body.push(tag('upload', {
        type: 'i_upload',
        inputs: { D1: data('d1', SOIL()), D2: data('d2', bme('temperature_C')), D3: data('d3', bme('humidity')), D4: data('d4', LIGHT()) },
      }));
    }
    return ws(onStart(start), forever([...body, pause(5000)], 260));
  }),
};

/** Different from the lessons: students start from an empty workspace and build the whole program.
 *  The solution blocks are only used by ?selftest; keep each practice.answer in step with them. */
export const CHALLENGES: Lesson[] = [
  {
    id: 'night-light',
    title: { th: 'ไฟกลางคืน', en: 'Night light' },
    goal: {
      th: 'เมื่อมืด (ความเข้มแสงต่ำกว่า 30) ให้จอ LED ของ micro:bit แสดงไอคอน เมื่อสว่างให้จอดับ',
      en: 'When it is dark (light below 30) show an icon on the micro:bit LEDs. When it is bright, turn the screen off.',
    },
    hint: { th: 'ต้องตรวจแสงซ้ำตลอดเวลา และต้องบอกว่าทั้งตอนมืดและตอนสว่างให้จอทำอะไร', en: 'Keep checking the light, and say what the screen does both when dark and when bright.' },
    build: [],
    parts: ['light'],
    starter: ws(),
    solution: ws(forever([ifThen(cmp('LT', sensor('s_light', 'P1'), 30), [showIcon('Heart')], [clearLeds()]), pause(200)])),
    checks: [
      { th: 'สว่าง (80): จอ LED ดับ', en: 'Bright (80): LEDs off' },
      { th: 'มืด (20): จอ LED ติด', en: 'Dark (20): LEDs on' },
      { th: 'กลับมาสว่าง (40): จอ LED ดับอีกครั้ง', en: 'Bright again (40): LEDs off again' },
    ],
    plan: async (s) => {
      s.setSensor('light', 80);
      await s.advance(3000);
      const a = !ledsOn(s);
      s.setSensor('light', 20);
      await s.advance(3000);
      const b = ledsOn(s);
      s.setSensor('light', 40);
      await s.advance(6000);
      return [a, b, !ledsOn(s)];
    },
    // the icon stays lit and the program clears the OLED instead of the LEDs
    tip: ([, lit, offAgain], code) =>
      lit && !offAgain && code.includes('rt.oledClear()') && !code.includes('rt.clearLeds()')
        ? {
            th: 'จอ LED บน micro:bit กับจอ OLED เป็นคนละจอ: "ล้างจอ OLED" ไม่ทำให้ไอคอนดับ ลองใช้ "ล้างหน้าจอ LED" จากหมวด "พื้นฐาน"',
            en: 'The micro:bit LEDs and the OLED are different screens: "clear OLED" does not turn the icon off. Try "clear LED screen" from "Basic".',
          }
        : null,
    practice: {
      level: EASY,
      after: 3,
      preview: nightLightSteps(),
      answer: [
        { th: 'หมวด "พื้นฐาน": ลาก "วนซ้ำตลอดไป"', en: '"Basic": drag out "forever"' },
        { th: 'หมวด "เงื่อนไข": ใส่ "ถ้า" แบบที่มีส่วน "นอกเหนือจากนี้" (คือ ไม่เช่นนั้น) ไว้ข้างใน', en: '"Logic": put the "if" that has an "else" part inside it' },
        { th: 'ช่องเงื่อนไข: บล็อกเปรียบเทียบ เปลี่ยนเป็น < ซ้ายใส่ "ความเข้มแสง" ขา P1 (หมวด "เซนเซอร์") ขวาพิมพ์ 30', en: 'Condition: a compare block set to <, "light intensity" pin P1 (from "Sensors") on the left, type 30 on the right' },
        { th: 'ส่วน "ทำ": ใส่ "แสดงไอคอน" (หมวด "พื้นฐาน")', en: 'In "do": "show icon" (from "Basic")' },
        { th: 'ส่วน "นอกเหนือจากนี้": ใส่ "ล้างหน้าจอ LED"', en: 'In "else": "clear LED screen"' },
        { th: 'ใต้ "ถ้า": ใส่ "หยุดรอ" 200 มิลลิวินาที', en: 'Under the "if": "pause" 200 ms' },
      ],
      hint2: {
        th: 'ใน "วนซ้ำตลอดไป": "ถ้า ... นอกเหนือจากนี้" ความเข้มแสง < 30 → "แสดงไอคอน" · นอกเหนือจากนี้ → "ล้างหน้าจอ LED" · แล้ว "หยุดรอ"',
        en: 'In "forever": an "if ... else" with light < 30 → "show icon", else → "clear LED screen" · then "pause".',
      },
    },
  },
  {
    id: 'sound-watch',
    title: { th: 'เฝ้าเสียง', en: 'Noise watch' },
    goal: {
      th: 'แสดงระดับเสียงบนจอ OLED ตลอดเวลา และเมื่อดังเกิน 70 dB ให้ส่งเสียงเตือน',
      en: 'Keep showing the noise level on the OLED, and play a warning tone when it is above 70 dB.',
    },
    hint: { th: 'คิดถึงบทที่ 3: แสดงค่าก่อน แล้วตรวจเงื่อนไข คราวนี้เตือนเมื่อค่าสูง ไม่ใช่ต่ำ', en: 'Think of lesson 3: show the value, then test it. This time warn when the value is high, not low.' },
    build: [],
    parts: ['oled', 'noise'],
    starter: ws(),
    solution: ws(
      onStart([oledInit()]),
      forever([oledClear(), oledStr('Noise:'), oledNum(sensor('s_noise', 'P1')), ifThen(cmp('GT', sensor('s_noise', 'P1'), 70), [beep()]), pause(500)]),
    ),
    checks: [
      { th: 'เงียบ (45 dB): ไม่มีเสียงเตือน', en: 'Quiet (45 dB): no warning' },
      { th: 'ดัง (85 dB): มีเสียงเตือน', en: 'Loud (85 dB): warning sound' },
      { th: 'จอ OLED แสดงระดับเสียงตามจริง', en: 'The OLED shows the current noise level' },
    ],
    plan: async (s) => {
      s.setSensor('noise', 45);
      await s.advance(2500);
      const quiet = s.state.beeps === 0;
      const shown = oledShows(s, 45);
      s.setSensor('noise', 85);
      await s.advance(2500);
      return [quiet, s.state.beeps > 0, shown && oledShows(s, 85)];
    },
    practice: {
      level: EASY,
      after: 4,
      preview: soundWatchSteps(),
      answer: [
        { th: '"เมื่อเริ่มต้น": ใส่ "เริ่มต้นจอ OLED"', en: '"on start": add "initialize OLED"' },
        { th: '"วนซ้ำตลอดไป": ใส่ "ล้างจอ OLED" แล้ว "OLED แสดงข้อความ" พิมพ์ Noise:', en: '"forever": add "clear OLED", then "OLED show string" with Noise:' },
        { th: 'ต่อด้วย "OLED แสดงตัวเลข" แล้วลาก "ระดับเสียง" ขา P1 ใส่ช่องตัวเลข', en: 'Then "OLED show number" with "noise" pin P1 in its slot' },
        { th: 'ต่อด้วย "ถ้า" เงื่อนไข "ระดับเสียง" > 70', en: 'Then an "if" with the condition "noise" > 70' },
        { th: 'ส่วน "ทำ": ใส่ "ส่งเสียง" (หมวด "ดนตรี")', en: 'In "do": "play tone" (from "Music")' },
        { th: 'ท้ายสุดใน "วนซ้ำตลอดไป": "หยุดรอ" 500 มิลลิวินาที', en: 'Last in "forever": "pause" 500 ms' },
      ],
      hint2: {
        th: '"เมื่อเริ่มต้น": เริ่มต้นจอ OLED · "วนซ้ำตลอดไป": "ล้างจอ OLED" → "OLED แสดงข้อความ" Noise: → "OLED แสดงตัวเลข" ระดับเสียง → "ถ้า" ระดับเสียง > 70 ส่งเสียง → "หยุดรอ"',
        en: '"on start": initialize OLED · "forever": "clear OLED" → "OLED show string" Noise: → "OLED show number" noise → "if" noise > 70 play tone → "pause".',
      },
    },
  },
  {
    id: 'button-values',
    title: { th: 'ปุ่มเลือกดูค่า', en: 'Pick a reading with buttons' },
    goal: {
      th: 'กดปุ่ม A ให้จอ OLED แสดงความชื้นดิน กดปุ่ม B ให้แสดงอุณหภูมิ (จอแสดงเฉพาะค่าที่เลือก)',
      en: 'Button A shows soil moisture on the OLED, button B shows temperature (only the chosen value is on screen).',
    },
    hint: { th: 'ใช้บล็อก "เมื่อกดปุ่ม" สองอัน และอย่าลืมล้างค่าเก่าออกจากจอก่อนแสดงค่าใหม่', en: 'Use two "on button pressed" blocks, and remove the old value before showing the new one.' },
    build: [],
    parts: ['oled', 'soil', 'bme280'],
    starter: ws(),
    solution: ws(
      onStart([oledInit()]),
      hat('mb_on_button', 140, [oledClear(), oledStr('Soil:'), oledNum(SOIL())], { BTN: 'A' }),
      hat('mb_on_button', 300, [oledClear(), oledStr('Temp:'), oledNum(bme('temperature_C'))], { BTN: 'B' }),
    ),
    checks: [
      { th: 'กด A: แสดงความชื้นดินอย่างเดียว', en: 'A: shows soil moisture only' },
      { th: 'กด B: แสดงอุณหภูมิอย่างเดียว', en: 'B: shows temperature only' },
      { th: 'ค่าดินเปลี่ยนแล้วกด A อีกครั้ง: แสดงค่าใหม่', en: 'Soil changes, press A again: shows the new value' },
    ],
    plan: async (s) => {
      s.setSensor('soil', 42);
      s.setSensor('temperature', 31);
      await s.advance(500);
      s.pressButton('A');
      await s.advance(1500);
      const a = oledShows(s, 42) && !oledShows(s, 31);
      s.pressButton('B');
      await s.advance(1500);
      const b = oledShows(s, 31) && !oledShows(s, 42);
      s.setSensor('soil', 77);
      s.pressButton('A');
      await s.advance(1500);
      return [a, b, oledShows(s, 77) && !oledShows(s, 31)];
    },
    practice: {
      level: MEDIUM,
      after: 4,
      preview: buttonValuesSteps(),
      answer: [
        { th: '"เมื่อเริ่มต้น": ใส่ "เริ่มต้นจอ OLED"', en: '"on start": add "initialize OLED"' },
        { th: 'หมวด "อินพุต": ลาก "เมื่อกดปุ่ม A"', en: '"Input": drag out "on button A pressed"' },
        { th: 'ใน "เมื่อกดปุ่ม A": "ล้างจอ OLED" → "OLED แสดงข้อความ" Soil: → "OLED แสดงตัวเลข" ใส่ "ความชื้นดิน" ขา P1', en: 'Inside it: "clear OLED" → "OLED show string" Soil: → "OLED show number" with "soil moisture" pin P1' },
        { th: 'ลาก "เมื่อกดปุ่ม" อีกอัน เปลี่ยนเป็น B', en: 'Drag another "on button pressed" and change it to B' },
        { th: 'ใน "เมื่อกดปุ่ม B": "ล้างจอ OLED" → "OLED แสดงข้อความ" Temp: → "OLED แสดงตัวเลข" ใส่ "BME280" อุณหภูมิ', en: 'Inside it: "clear OLED" → "OLED show string" Temp: → "OLED show number" with "BME280" temperature' },
      ],
      hint2: {
        th: '"เมื่อเริ่มต้น": เริ่มต้นจอ OLED · ใน "เมื่อกดปุ่ม A": "ล้างจอ OLED" → "OLED แสดงข้อความ" Soil: → "OLED แสดงตัวเลข" ความชื้นดิน · ใน "เมื่อกดปุ่ม B" ทำแบบเดียวกันกับ Temp: และ "BME280" อุณหภูมิ',
        en: '"on start": initialize OLED · in "on button A pressed": "clear OLED" → "OLED show string" Soil: → "OLED show number" soil moisture · do the same in "on button B pressed" with Temp: and "BME280" temperature.',
      },
    },
  },
  {
    id: 'vent-two',
    title: { th: 'ช่องลมสองเกณฑ์', en: 'Vent with two thresholds' },
    goal: {
      th: 'อุณหภูมิสูงกว่า 32 °C ให้เปิดช่องลม (เซอร์โว P10 ที่ 90°) ต่ำกว่า 28 °C ให้ปิด (0°) ช่วง 28–32 °C ให้คงสถานะเดิม',
      en: 'Above 32 °C open the vent (servo P10 at 90°), below 28 °C close it (0°). Between 28 and 32 °C leave it as it is.',
    },
    hint: { th: '"ถ้า ... นอกเหนือจากนี้" อันเดียวไม่พอ เพราะช่วงกลางต้องไม่สั่งเซอร์โวเลย', en: 'A single "if ... else" is not enough: in the middle range the servo gets no command at all.' },
    build: [],
    parts: ['bme280', 'servo'],
    starter: ws(),
    solution: ws(
      onStart([servo(0)]),
      forever([
        ifThen(cmp('GT', bme('temperature_C'), 32), [servo(90)]),
        ifThen(cmp('LT', bme('temperature_C'), 28), [servo(0)]),
        pause(500),
      ]),
    ),
    checks: [
      { th: '25 °C: ช่องปิด (0°)', en: '25 °C: closed (0°)' },
      { th: 'ร้อนขึ้นเป็น 35 °C: ช่องเปิด (90°)', en: 'Warms to 35 °C: opens (90°)' },
      { th: 'ลดลงมา 30 °C: ยังเปิดอยู่', en: 'Cools to 30 °C: stays open' },
      { th: 'ลดลงเป็น 26 °C: ช่องปิด', en: 'Cools to 26 °C: closes' },
      { th: 'ขึ้นมา 30 °C: ยังปิดอยู่', en: 'Warms to 30 °C: stays closed' },
    ],
    plan: async (s) => {
      const at = async (temp: number, deg: number) => {
        s.setSensor('temperature', temp);
        await s.advance(1500);
        return s.state.servos['P10'] === deg;
      };
      return [await at(25, 0), await at(35, 90), await at(30, 90), await at(26, 0), await at(30, 0)];
    },
    practice: {
      level: MEDIUM,
      after: 5,
      preview: ventSteps(),
      answer: [
        { th: '"เมื่อเริ่มต้น": ใส่ "เซอร์โว" ขา P10 หมุนไป 0 องศา', en: '"on start": "servo" pin P10 to 0 degrees' },
        { th: '"วนซ้ำตลอดไป": ใส่ "ถ้า" (แบบธรรมดา) เงื่อนไข "BME280" อุณหภูมิ > 32', en: '"forever": a plain "if" with "BME280" temperature > 32' },
        { th: 'ส่วน "ทำ": "เซอร์โว" ขา P10 หมุนไป 90 องศา', en: 'In "do": "servo" pin P10 to 90 degrees' },
        { th: 'ต่อใต้ด้วย "ถ้า" อันที่สอง เงื่อนไข "BME280" อุณหภูมิ < 28', en: 'Under it, a second "if" with "BME280" temperature < 28' },
        { th: 'ส่วน "ทำ": "เซอร์โว" ขา P10 หมุนไป 0 องศา', en: 'In "do": "servo" pin P10 to 0 degrees' },
        { th: 'ท้ายสุด: "หยุดรอ" 500 มิลลิวินาที (ช่วง 28–32 ไม่มีบล็อกสั่ง เซอร์โวจึงค้างที่เดิม)', en: 'Last: "pause" 500 ms (nothing commands the servo between 28 and 32, so it stays put)' },
      ],
      hint2: {
        th: '"เมื่อเริ่มต้น": ปิดช่องลม (เซอร์โว 0) · "วนซ้ำตลอดไป": ใช้ "ถ้า" สองอันแยกกัน อุณหภูมิ > 32 → เซอร์โว 90 และอุณหภูมิ < 28 → เซอร์โว 0 · แล้ว "หยุดรอ"',
        en: '"on start": close the vent (servo 0) · "forever": two separate "if" blocks, temperature > 32 → servo 90 and temperature < 28 → servo 0 · then "pause".',
      },
    },
  },
  {
    id: 'counter',
    title: { th: 'นับการกดปุ่ม', en: 'Button counter' },
    goal: {
      th: 'กดปุ่ม A นับเพิ่มทีละ 1 กดปุ่ม B ล้างเป็น 0 และให้จอ OLED แสดงจำนวนปัจจุบัน',
      en: 'Button A adds 1, button B resets to 0, and the OLED shows the current count.',
    },
    hint: { th: 'ต้องมีที่เก็บตัวเลขไว้จำจำนวน ลองดูหมวด "ตัวแปร" (ยังไม่เคยใช้ในบทเรียน)', en: 'You need somewhere to remember the number: look in "Variables" (not used in the lessons).' },
    build: [],
    parts: ['oled'],
    starter: ws(),
    solution: {
      ...ws(
        onStart([oledInit()]),
        hat('mb_on_button', 140, [{ type: 'math_change', fields: varField, inputs: { DELTA: num(1) } }], { BTN: 'A' }),
        hat('mb_on_button', 260, [{ type: 'variables_set', fields: varField, inputs: { VALUE: num(0) } }], { BTN: 'B' }),
        forever([oledClear(), oledNum({ type: 'variables_get', fields: varField }), pause(200)], 380),
      ),
      variables: [{ name: 'count', id: 'v_count' }],
    },
    checks: [
      { th: 'กด A 3 ครั้ง: จอแสดง 3', en: 'Press A 3 times: shows 3' },
      { th: 'กด B: จอแสดง 0', en: 'Press B: shows 0' },
      { th: 'กด A อีก 1 ครั้ง: จอแสดง 1', en: 'Press A once more: shows 1' },
    ],
    plan: async (s) => {
      const press = async (btn: 'A' | 'B') => {
        s.pressButton(btn);
        await s.advance(1500);
      };
      await s.advance(500);
      await press('A');
      await press('A');
      await press('A');
      const a = oledShows(s, 3) && !oledShows(s, 2);
      await press('B');
      const b = oledShows(s, 0) && !oledShows(s, 3);
      await press('A');
      return [a, b, oledShows(s, 1) && !oledShows(s, 0)];
    },
    practice: {
      level: HARD,
      after: 8,
      preview: counterSteps(),
      answer: [
        { th: 'หมวด "ตัวแปร": กด "สร้างตัวแปร..." ตั้งชื่อ count', en: '"Variables": press "Create variable..." and name it count' },
        { th: '"เมื่อเริ่มต้น": ใส่ "เริ่มต้นจอ OLED"', en: '"on start": add "initialize OLED"' },
        { th: 'ใน "เมื่อกดปุ่ม A": ใส่ "เปลี่ยนค่า count เป็น 1" (หมายถึงเพิ่มขึ้น 1)', en: 'In "on button A pressed": "change count by 1"' },
        { th: 'ใน "เมื่อกดปุ่ม B": ใส่ "กำหนด count จนถึง" แล้วใส่เลข 0 จากหมวด "คณิตศาสตร์"', en: 'In "on button B pressed": "set count to" with the number 0 from "Math"' },
        { th: '"วนซ้ำตลอดไป": "ล้างจอ OLED" → "OLED แสดงตัวเลข" แล้วลากบล็อก "count" ใส่ช่องตัวเลข', en: '"forever": "clear OLED" → "OLED show number" with the "count" block in its slot' },
        { th: 'ท้ายสุด: "หยุดรอ" 200 มิลลิวินาที', en: 'Last: "pause" 200 ms' },
      ],
      hint2: {
        th: 'สร้างตัวแปรชื่อ count · "เมื่อเริ่มต้น": เริ่มต้นจอ OLED · ปุ่ม A: "เปลี่ยนค่า count เป็น 1" (หมายถึงเพิ่มขึ้น 1) · ปุ่ม B: "กำหนด count จนถึง 0" · "วนซ้ำตลอดไป": "ล้างจอ OLED" → "OLED แสดงตัวเลข" count → "หยุดรอ"',
        en: 'Create a variable named count · "on start": initialize OLED · button A: "change count by 1" · button B: "set count to 0" · "forever": "clear OLED" → "OLED show number" count → "pause".',
      },
    },
  },
];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id) ?? CHALLENGES.find((l) => l.id === id);

/** where the student is (lesson + step 0..3). Kept in storage because the lessons panel unmounts
 *  while the sensor guide is shown in the same dock. */
const STATE_KEY = 'cuagri.lesson';
export const loadLessonState = (): { id: string; step: number } => {
  try {
    const s = JSON.parse(localStorage.getItem(STATE_KEY) ?? 'null');
    if (s && lessonById(s.id)) return { id: s.id, step: Math.min(3, Math.max(0, Number(s.step) || 0)) };
  } catch {
    /* ignore */
  }
  return { id: LESSONS[0].id, step: 0 };
};
export const saveLessonState = (id: string, step: number) => {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify({ id, step }));
  } catch {
    /* ignore */
  }
};
