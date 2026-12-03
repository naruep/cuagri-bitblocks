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
  starter: object;
  solution: object;
  checks: L10n[];
  /** drives the simulator and returns one boolean per check */
  plan: (sim: Sim) => Promise<boolean[]>;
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

const SOIL = () => sensor('s_soil', 'P1');
const WATER = () => sensor('s_water', 'P2');
const LIGHT = () => sensor('s_light', 'P1');
const PIR = () => sensor('s_pir', 'P10');
const SONAR = () => sensor('s_sonar', 'P1');

/* ---------- helpers for plans ---------- */
const oledText = (s: Sim) => s.state.oled.join('\n');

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
    goal: { th: 'ถ้าความชื้นดินต่ำกว่า 30 ให้ส่งเสียงเตือน', en: 'If soil moisture is below 30, play a warning sound.' },
    hint: { th: 'ใช้ "ถ้า ... ความชื้นดิน < 30 ... ส่งเสียง" ใน "วนซ้ำตลอดไป"', en: 'Use "if soil moisture < 30 then play tone" inside forever.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"วนซ้ำตลอดไป\" และ \"ถ้า\" ให้แล้ว)", en: "Load the starter (it has \"forever\" and \"if\")" }, { th: "หมวด \"เงื่อนไข\": ลาก บล็อกเปรียบเทียบ (0 = 0) ไปใส่ช่องของ \"ถ้า\" แล้วเปลี่ยนเครื่องหมายเป็น <", en: "\"Logic\": drag the compare block (0 = 0) into the \"if\" slot and change = to <" }, { th: "หมวด \"เซนเซอร์\": ลาก \"ความชื้นดิน\" ไปใส่ช่องซ้ายของบล็อกเปรียบเทียบ", en: "\"Sensors\": drag \"soil moisture\" into the left slot of the compare block" }, { th: "พิมพ์ 30 ในช่องขวา", en: "Type 30 in the right slot" }, { th: "หมวด \"ดนตรี\": ลาก \"ส่งเสียง\" ไปใส่ในส่วน \"ทำ\" ของ \"ถ้า\"", en: "\"Music\": drag \"play tone\" into the \"then\" part of \"if\"" }],
    parts: ['soil'],
    starter: ws(forever([ifThen(null, [])], 20)),
    solution: ws(forever([ifThen(cmp('LT', SOIL(), 30), [beep()])], 20)),
    checks: [
      { th: 'ดินชื้น (60) ต้องไม่มีเสียง', en: 'Moist soil (60): no sound' },
      { th: 'ดินแห้ง (20) ต้องมีเสียงเตือน', en: 'Dry soil (20): warning sound' },
    ],
    plan: async (s) => {
      s.setSensor('soil', 60);
      await s.advance(2000);
      const quiet = s.state.beeps === 0;
      s.setSensor('soil', 20);
      await s.advance(2000);
      return [quiet, s.state.beeps > 0];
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
    goal: { th: 'ถ้าอุณหภูมิสูงกว่า 32 °C ให้เซอร์โวเปิดช่องระบายอากาศ (90°) ไม่เช่นนั้นปิด (0°)', en: 'If temperature is above 32 °C open the vent (servo 90°), otherwise close it (0°).' },
    hint: { th: 'ใช้บล็อก "ถ้า ... ไม่เช่นนั้น" แล้วสั่งเซอร์โวขา P10', en: 'Use an if/else block and drive the servo on P10.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"วนซ้ำตลอดไป\" และ \"ถ้า ... ไม่เช่นนั้น\" ให้แล้ว)", en: "Load the starter (it has \"forever\" and \"if ... else\")" }, { th: "หมวด \"เงื่อนไข\": ลาก บล็อกเปรียบเทียบไปใส่ช่องของ \"ถ้า\" แล้วเปลี่ยนเป็น >", en: "\"Logic\": drag the compare block into the \"if\" slot and change it to >" }, { th: "ซ้าย: \"BME280\" อุณหภูมิ (หมวด \"เซนเซอร์\") ขวา: พิมพ์ 32", en: "Left: \"BME280\" temperature (\"Sensors\"); right: type 32" }, { th: "หมวด \"เซอร์โว\": ลาก \"เซอร์โว\" ใส่ส่วน \"ทำ\" ตั้งขา P10 หมุนไป 90 องศา (เปิดช่องระบายอากาศ)", en: "\"Servo\": drag \"servo\" into \"then\": pin P10, 90 degrees (vent open)" }, { th: "ลาก \"เซอร์โว\" อีกอันใส่ส่วน \"ไม่เช่นนั้น\" ตั้ง P10 หมุนไป 0 องศา (ปิด)", en: "Another \"servo\" into \"else\": P10, 0 degrees (closed)" }],
    parts: ['bme280', 'servo'],
    starter: ws(forever([ifThen(null, [], [])], 20)),
    solution: ws(forever([ifThen(cmp('GT', bme('temperature_C'), 32), [servo(90)], [servo(0)])], 20)),
    checks: [
      { th: '25 °C: ช่องปิด (0°)', en: '25 °C: vent closed (0°)' },
      { th: '35 °C: ช่องเปิด (90°)', en: '35 °C: vent open (90°)' },
      { th: 'กลับมา 25 °C: ช่องปิดอีกครั้ง', en: 'Back to 25 °C: closes again' },
    ],
    plan: async (s) => {
      s.setSensor('temperature', 25);
      await s.advance(500);
      const a = s.state.servos['P10'] === 0;
      s.setSensor('temperature', 35);
      await s.advance(500);
      const b = s.state.servos['P10'] === 90;
      s.setSensor('temperature', 25);
      await s.advance(500);
      return [a, b, s.state.servos['P10'] === 0];
    },
  },
  {
    id: 'farm-watch',
    title: { th: '6. เฝ้าระวังแปลง', en: '6. Farm watch' },
    goal: { th: 'ถ้า PIR ตรวจพบการเคลื่อนไหว และสิ่งที่เข้ามาอยู่ใกล้กว่า 30 ซม. ให้ส่งเสียงเตือน', en: 'If the PIR detects motion and the object is closer than 30 cm, sound an alarm.' },
    hint: { th: 'ใช้บล็อก "และ" เพื่อรวมเงื่อนไข PIR กับระยะทาง', en: 'Combine the PIR and distance conditions with "and".' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"วนซ้ำตลอดไป\" และ \"ถ้า\" ให้แล้ว)", en: "Load the starter (it has \"forever\" and \"if\")" }, { th: "หมวด \"เงื่อนไข\": ลาก \"และ\" ไปใส่ช่องของ \"ถ้า\"", en: "\"Logic\": drag \"and\" into the \"if\" slot" }, { th: "ช่องซ้ายของ \"และ\": ใส่ \"PIR ตรวจพบการเคลื่อนไหว\" (หมวด \"เซนเซอร์\")", en: "Left slot of \"and\": \"PIR detects motion\" (\"Sensors\")" }, { th: "ช่องขวาของ \"และ\": ใส่บล็อกเปรียบเทียบ \"ระยะทางอัลตราโซนิก < 30\"", en: "Right slot of \"and\": a compare block \"ultrasonic distance < 30\"" }, { th: "หมวด \"ดนตรี\": ลาก \"ส่งเสียง\" ใส่ในส่วน \"ทำ\"", en: "\"Music\": drag \"play tone\" into \"then\"" }],
    parts: ['pir', 'sonar'],
    starter: ws(forever([ifThen(null, [])], 20)),
    solution: ws(forever([ifThen(and(PIR(), cmp('LT', SONAR(), 30)), [beep()])], 20)),
    checks: [
      { th: 'มีการเคลื่อนไหวแต่ไกล (200 ซม.) ต้องไม่มีเสียง', en: 'Motion but far (200 cm): no sound' },
      { th: 'ไม่มีการเคลื่อนไหวแต่ใกล้ ต้องไม่มีเสียง', en: 'No motion but near: no sound' },
      { th: 'เคลื่อนไหวและใกล้ (20 ซม.) ต้องมีเสียง', en: 'Motion and near (20 cm): alarm' },
    ],
    plan: async (s) => {
      s.setSensor('pir', 1);
      s.setSensor('distance', 200);
      await s.advance(1500);
      const a = s.state.beeps === 0;
      s.setSensor('pir', 0);
      s.setSensor('distance', 20);
      await s.advance(1500);
      const b = s.state.beeps === 0;
      s.setSensor('pir', 1);
      await s.advance(1500);
      return [a, b, s.state.beeps > 0];
    },
  },
  {
    id: 'irrigation',
    title: { th: '7. รดน้ำอัตโนมัติ', en: '7. Automatic irrigation' },
    goal: { th: 'ถ้าดิน < 30 เปิดวาล์ว (เซอร์โว 90°) ไม่เช่นนั้นปิด และถ้าน้ำในถัง < 10 ให้ส่งเสียงเตือน', en: 'Soil < 30: open the valve (servo 90°), else close it. Water tank < 10: beep.' },
    hint: { th: 'เริ่มต้นปิดวาล์ว (0°) ใน "เมื่อเริ่มต้น" แล้วตรวจดินกับน้ำใน "วนซ้ำ"', en: 'Close the valve (0°) on start; check soil and water in forever.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"เซอร์โว 0 องศา\" ใน \"เมื่อเริ่มต้น\" = ปิดวาล์ว และ \"ถ้า\" ใน \"วนซ้ำ\")", en: "Load the starter (servo 0° on start = valve closed, and an \"if\" in forever)" }, { th: "\"ถ้า\" ตัวแรก: ระดับน้ำ < 10 แล้วใส่ \"ส่งเสียง\"", en: "First \"if\": water level < 10, then \"play tone\"" }, { th: "หมวด \"เงื่อนไข\": ลาก \"ถ้า ... ไม่เช่นนั้น\" ต่อใต้ ตั้งเงื่อนไข ความชื้นดิน < 30", en: "\"Logic\": drag \"if ... else\" under it with: soil moisture < 30" }, { th: "ใส่ \"เซอร์โว\" P10 90 องศา ในส่วน \"ทำ\" (เปิดวาล์ว) และ 0 องศา ในส่วน \"ไม่เช่นนั้น\" (ปิด)", en: "Servo P10 90° in \"then\" (valve open) and 0° in \"else\" (closed)" }],
    parts: ['soil', 'water', 'servo'],
    starter: ws(onStart([servo(0)]), forever([ifThen(null, [])])),
    solution: ws(
      onStart([servo(0)]),
      forever([
        ifThen(cmp('LT', WATER(), 10), [beep()]),
        ifThen(cmp('LT', SOIL(), 30), [servo(90)], [servo(0)]),
      ]),
    ),
    checks: [
      { th: 'ดินแห้ง (20): วาล์วเปิด (90°)', en: 'Dry soil (20): valve opens (90°)' },
      { th: 'ดินชื้น (50): วาล์วปิด (0°)', en: 'Moist soil (50): valve closes (0°)' },
      { th: 'น้ำในถังเหลือน้อย (5): มีเสียงเตือน', en: 'Low tank (5): warning sound' },
    ],
    plan: async (s) => {
      s.setSensor('water', 80);
      s.setSensor('soil', 20);
      await s.advance(1000);
      const a = s.state.servos['P10'] === 90;
      s.setSensor('soil', 50);
      await s.advance(1000);
      const b = s.state.servos['P10'] === 0 && s.state.beeps === 0;
      s.setSensor('water', 5);
      await s.advance(1000);
      return [a, b, s.state.beeps > 0];
    },
  },
  {
    id: 'smartiot',
    title: { th: '8. ส่งข้อมูลขึ้น SmartIoT (จำลอง)', en: '8. Upload to SmartIoT (simulated)' },
    goal: {
      th: 'เชื่อม WiFi และ SmartIoT แล้วส่งความชื้นดิน อุณหภูมิ ความชื้นอากาศ และแสง ทุก 5 วินาที',
      en: 'Connect WiFi and SmartIoT, then upload soil moisture, temperature, humidity and light every 5 s.',
    },
    hint: { th: 'ใส่บล็อกเชื่อมต่อใน "เมื่อเริ่มต้น" และบล็อก "ส่งข้อมูล" ใน "วนซ้ำ" พร้อมหยุดรอ 5000', en: 'Put the connect blocks in on start and the upload block in forever with pause 5000.' },
    build: [{ th: "โหลดบล็อกตั้งต้น (มี \"เมื่อเริ่มต้น\" และ \"วนซ้ำ\" พร้อม \"หยุดรอ 5000\")", en: "Load the starter (\"on start\" and a \"forever\" with \"pause 5000\")" }, { th: "หมวด \"ขั้นสูง\" → \"IoT (จำลอง)\": ลาก \"เชื่อมต่อ WiFi\" ใส่ใน \"เมื่อเริ่มต้น\"", en: "\"Advanced\" → \"IoT (simulated)\": drag \"connect WiFi\" into \"on start\"" }, { th: "ลาก \"เชื่อมต่อ SmartIoT\" ต่อใต้ \"เชื่อมต่อ WiFi\"", en: "Drag \"connect SmartIoT\" under \"connect WiFi\"" }, { th: "ลาก \"ส่งข้อมูลไป SmartIoT\" ใส่ใน \"วนซ้ำ\" เหนือ \"หยุดรอ\"", en: "Drag \"upload to SmartIoT\" into \"forever\" above \"pause\"" }, { th: "ข้อมูล1 = ความชื้นดิน (ต้องเป็นตัวแรก) · 2 = BME280 อุณหภูมิ · 3 = BME280 ความชื้นอากาศ · 4 = ความเข้มแสง", en: "data1 = soil moisture (must be first) · 2 = BME280 temperature · 3 = BME280 humidity · 4 = light intensity" }],
    parts: ['esp8266'],
    starter: ws(onStart([]), forever([pause(5000)])),
    solution: ws(
      onStart([
        { type: 'i_wifi', inputs: { SSID: txt('my-wifi'), PASS: txt('password') } },
        { type: 'i_smartiot', inputs: { TOKEN: txt('token'), TOPIC: txt('topic') } },
      ]),
      forever([
        { type: 'i_upload', inputs: { D1: val(SOIL()), D2: val(bme('temperature_C')), D3: val(bme('humidity')), D4: val(LIGHT()) } },
        pause(5000),
      ]),
    ),
    checks: [
      { th: 'เชื่อมต่อ SmartIoT สำเร็จ', en: 'SmartIoT connected' },
      { th: 'ส่งข้อมูลอย่างน้อย 2 ครั้งใน 20 วินาที', en: 'At least 2 uploads within 20 s' },
      { th: 'ค่าแรกที่ส่งคือความชื้นดิน', en: 'First value uploaded is soil moisture' },
    ],
    plan: async (s) => {
      s.setSensor('soil', 42);
      await s.advance(20000);
      return [s.state.connected, s.state.uploads.length >= 2, s.state.uploads[0]?.[0] === 42];
    },
  },
];

export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);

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
