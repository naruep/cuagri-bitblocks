import type { L10n } from '../lessons/lessons';

export type ModuleId =
  | 'oled' | 'bme280' | 'soil' | 'water' | 'light' | 'noise' | 'dust' | 'sonar' | 'pir' | 'servo' | 'esp8266' | 'rtc' | 'buzzer';

/** gvs = 3-wire cable into an S/V/G port, iic = 4-wire cable into the IIC socket, onboard = built into the board */
export type WireKind = 'gvs' | 'iic' | 'i2cpins' | 'onboard';
export type ModuleGroup = 'sensor' | 'output' | 'onboard';

export interface ModuleDef {
  id: ModuleId;
  name: L10n;
  icon: string;
  group: ModuleGroup;
  kind: WireKind;
  /** ports on the IoT:bit (P-pins or IIC); verified against the ELECFREAKS iot:kit cases */
  ports: string[];
  /** optional per-port role label, e.g. dust sensor LED / OUT */
  portRoles?: Record<string, L10n>;
  /** block types that use this module (for "used in your program") */
  blocks: string[];
  steps: [L10n, L10n, L10n];
  /** optional "why this port" explanation for curious students */
  why?: L10n;
}

const GVS_PLUG = (port: string): L10n => ({
  th: `เสียบสายเข้าพอร์ต ${port} ให้สีสายตรงกับแถวพิน: เหลือง = สัญญาณ (S) · แดง = ไฟ (V) · ดำ = กราวด์ (G)`,
  en: `Plug the cable into port ${port}, matching wire colour to pin row: yellow = signal (S) · red = power (V) · black = ground (G).`,
});
const prep = (n: L10n): L10n => ({
  th: `หยิบ${n.th} และสายต่อ ปิดไฟบอร์ดไว้ก่อนต่อสายทุกครั้ง`,
  en: `Take the ${n.en} and its cable. Keep the board powered off while wiring.`,
});

const gvs = (
  id: ModuleId, name: L10n, icon: string, group: ModuleGroup, ports: string[], blocks: string[], check: L10n,
  portRoles?: Record<string, L10n>, plug?: L10n,
): ModuleDef => ({
  id, name, icon, group, kind: 'gvs', ports, blocks, portRoles,
  steps: [prep(name), plug ?? GVS_PLUG(ports.join(' + ')), check],
  why: {
    th: 'พอร์ตที่มีแถวสี เหลือง/แดง/ดำ ส่งทั้งสัญญาณ ไฟเลี้ยง และกราวด์ในสายเส้นเดียว จึงเสียบได้ทางเดียวตามสี',
    en: 'Each coloured port carries signal, power and ground in one cable, so it only fits one way: match the colours.',
  },
});

export const MODULES: ModuleDef[] = [
  gvs('soil', { th: 'เซนเซอร์ความชื้นดิน', en: 'Soil moisture sensor' }, '🌱', 'sensor', ['P1'], ['s_soil'],
    { th: 'ปักปลายเซนเซอร์ลงดิน (ไม่เกินเส้นที่กำหนด) แล้วเปิดไฟ ค่าต้องเพิ่มขึ้นเมื่อดินเปียก', en: 'Insert the probe into soil (not past the marked line) and power on; the value should rise when wet.' }),
  gvs('water', { th: 'เซนเซอร์ระดับน้ำ', en: 'Water level sensor' }, '💧', 'sensor', ['P2'], ['s_water'],
    { th: 'จุ่มแผ่นเซนเซอร์ในน้ำเพียงบางส่วน ห้ามให้ขั้วต่อสายเปียก', en: 'Dip only part of the plate in water; keep the connector dry.' }),
  gvs('light', { th: 'เซนเซอร์แสง', en: 'Light sensor' }, '☀️', 'sensor', ['P1'], ['s_light'],
    { th: 'ใช้มือบังเซนเซอร์ ค่าแสงต้องลดลง', en: 'Cover the sensor with a hand; the value should drop.' }),
  gvs('noise', { th: 'เซนเซอร์เสียง', en: 'Noise sensor' }, '🎤', 'sensor', ['P1'], ['s_noise'],
    { th: 'ลองปรบมือใกล้เซนเซอร์ ค่า dB ต้องเพิ่มขึ้น', en: 'Clap near the sensor; the dB value should jump.' }),
  gvs('dust', { th: 'เซนเซอร์ฝุ่น', en: 'Dust sensor' }, '💨', 'sensor', ['P9', 'P10'], ['s_dust'],
    { th: 'วางเซนเซอร์ให้ช่องลมไม่ถูกบัง แล้วเป่าลมเบา ๆ ค่าฝุ่นต้องเปลี่ยน', en: 'Keep the air vents clear and blow gently; the dust value should change.' },
    { P9: { th: 'ขา LED', en: 'LED pin' }, P10: { th: 'ขา OUT', en: 'OUT pin' } },
    {
      th: 'ต่อสองสาย: สายที่เป็นขา LED เข้า P9 และสายที่เป็นขา OUT เข้า P10 แต่ละสายต่อให้สีตรงกับแถวพิน (เหลือง = สัญญาณ · แดง = ไฟ · ดำ = กราวด์)',
      en: 'Two cables: the LED-pin cable goes to P9 and the OUT-pin cable goes to P10; match wire colours to the pin rows (yellow = signal, red = power, black = ground).',
    }),
  gvs('sonar', { th: 'เซนเซอร์อัลตราโซนิก Sonar:bit', en: 'Sonar:bit ultrasonic sensor' }, '📏', 'sensor', ['P1'], ['s_sonar'],
    { th: 'หันหัววัดไปข้างหน้าโล่ง ๆ แล้วลองวางมือที่ระยะ 20 ซม.', en: 'Point it at open space, then hold a hand at 20 cm.' }),
  gvs('pir', { th: 'เซนเซอร์ตรวจจับความเคลื่อนไหว PIR', en: 'PIR motion sensor' }, '🚶', 'sensor', ['P10'], ['s_pir'],
    { th: 'รอให้เซนเซอร์อุ่นเครื่องประมาณ 30 วินาที แล้วลองโบกมือ', en: 'Wait about 30 s to warm up, then wave a hand.' }),
  gvs('servo', { th: 'เซอร์โว 180°', en: '180° servo' }, '⚙️', 'output', ['P10'], ['o_servo'],
    { th: 'สายสัญญาณของเซอร์โว (ส้ม/เหลือง) → แถวเหลือง · สายแดง → แถวแดง · สายน้ำตาล/ดำ (GND) → แถวดำ ปล่อยให้แขนเซอร์โวหมุนอิสระ', en: 'Servo signal wire (orange/yellow) → yellow row · red wire → red row · brown/black wire (GND) → black row. Keep the servo horn free to turn.' }),
  {
    id: 'oled', name: { th: 'จอ OLED', en: 'OLED display' }, icon: '🖥️', group: 'output', kind: 'iic', ports: ['IIC'],
    blocks: ['o_oled_init', 'o_oled_clear', 'o_oled_string', 'o_oled_number', 'o_oled_newline'],
    steps: [
      prep({ th: 'จอ OLED', en: 'OLED display' }),
      {
        th: 'เสียบสาย 4 เส้นเข้าช่อง IIC ตรงกลางบอร์ด (G V SCL SDA ตรงกับ G V 19 20 ที่พิมพ์บนบอร์ด) ดำ = กราวด์ · แดง = ไฟ · ฟ้า SCL = สายนาฬิกา · เขียว SDA = สายข้อมูล',
        en: 'Plug the 4-wire cable into the IIC socket in the middle (G V SCL SDA, printed on the board as G V 19 20): black = ground · red = power · blue SCL = clock · green SDA = data.',
      },
      { th: 'เปิดไฟ ถ้าโปรแกรมมี "เริ่มต้นจอ OLED" จอต้องสว่างและแสดงข้อความ', en: 'Power on; with an "initialize OLED" block the screen should light up.' },
    ],
    why: {
      th: 'จอ OLED ใช้ช่อง IIC 4 พินตรงกลางบอร์ด (G V SCL SDA = G V 19 20) ส่วน BME280 ใช้ขา 19 (CL) และ 20 (DA) ที่มุมขวาล่าง ทั้งสองอยู่บนบัส I2C เดียวกัน (ขา 19/20) จึงใช้พร้อมกันได้ ไม่ชนกัน เพราะแต่ละตัวมีที่อยู่ของตัวเอง',
      en: 'The OLED uses the 4-pin IIC socket in the middle (G V SCL SDA = G V 19 20); the BME280 uses pins 19 (CL) and 20 (DA) at the bottom-right. Both sit on the same I2C bus (pins 19/20), so they work together without clashing because each has its own address.',
    },
  },
  {
    id: 'bme280', name: { th: 'เซนเซอร์ BME280', en: 'BME280 sensor' }, icon: '🌡️', group: 'sensor', kind: 'i2cpins', ports: ['P19', 'P20'], blocks: ['s_bme'],
    steps: [
      prep({ th: 'เซนเซอร์ BME280', en: 'BME280 sensor' }),
      {
        th: 'เสียบสาย 4 เส้นที่ขา 19 (CL) และ 20 (DA) ที่มุมขวาล่างของบอร์ด (กรอบสีแดงในภาพ): ฟ้า SCL → ขา 19 · เขียว SDA → ขา 20 · แดง = ไฟ · ดำ = กราวด์ ไม่ใช้ช่อง IIC ตรงกลางเพราะ OLED ใช้อยู่ แต่ทั้งสองใช้บัส I2C ร่วมกันได้',
        en: 'Plug the 4-wire cable into pins 19 (CL) and 20 (DA) at the bottom-right corner of the board (the red box): blue SCL → pin 19 · green SDA → pin 20 · red = power · black = ground. The IIC socket in the middle is left for the OLED; both share the I2C bus.',
      },
      { th: 'ใช้บล็อก "BME280 อุณหภูมิ" แล้วแสดงค่าบนจอ OLED หรือดูในตัวจำลอง ถ้าได้ค่าสมเหตุสมผล ราว 25–35 °C แสดงว่าต่อถูกต้อง', en: 'Use the "BME280 temperature" block and show the value on the OLED (or check the simulator); a sensible reading, about 25–35 °C, means it is wired correctly.' },
    ],
    why: {
      th: 'ขา 19 (SCL = จังหวะนาฬิกา) และ 20 (SDA = ข้อมูล) คือบัส I2C ของ micro:bit ใช้ร่วมกันได้หลายอุปกรณ์ (OLED, BME280, RTC) เพราะแต่ละตัวมีที่อยู่ของตัวเอง จึงต่อ BME280 ที่คอลัมน์ CL/DA ได้ โดยไม่ชนกับ OLED ที่เสียบช่อง IIC',
      en: 'Pins 19 (SCL = clock) and 20 (SDA = data) are the micro:bit I2C bus, shared by several devices (OLED, BME280, RTC) because each has its own address. So the BME280 can use the CL/DA columns without clashing with the OLED in the IIC socket.',
    },
  },
  {
    id: 'rtc', name: { th: 'นาฬิกา RTC (ในบอร์ด)', en: 'Onboard RTC clock' }, icon: '🕐', group: 'onboard', kind: 'onboard', ports: [], blocks: ['t_rtc_set', 't_rtc_hour', 't_rtc_minute'],
    steps: [
      { th: 'RTC อยู่บนบอร์ด IoT:bit แล้ว (ชิป DS1307) ไม่ต้องต่อสาย', en: 'The RTC (DS1307 chip) is built into the IoT:bit; no cable needed.' },
      { th: 'ใส่ถ่านกระดุม CR1220 ลงในช่องใส่ถ่านบนบอร์ด เพื่อให้นาฬิกาเดินแม้ปิดไฟ', en: 'Insert a CR1220 coin cell in the holder so the clock keeps time while powered off.' },
      { th: 'ตั้งเวลาด้วยบล็อก RTC แล้วอ่านกลับมาตรวจสอบ', en: 'Set the time with the RTC block and read it back to check.' },
    ],
  },
  {
    id: 'buzzer', name: { th: 'ลำโพง Buzzer (ในบอร์ด)', en: 'Onboard buzzer' }, icon: '🔊', group: 'onboard', kind: 'onboard', ports: ['P0'], blocks: ['mb_beep'],
    steps: [
      { th: 'Buzzer อยู่บนบอร์ด IoT:bit และใช้ขา P0 ไม่ต้องต่อสาย', en: 'The buzzer is built in and uses pin P0; no cable needed.' },
      { th: 'เสียบ micro:bit ให้แน่นในช่องสีน้ำเงินของบอร์ด และเปิดสวิตช์ ON', en: 'Seat the micro:bit firmly in the blue slot and switch the board ON.' },
      { th: 'ใช้บล็อก "ส่งเสียง" ทดสอบ ควรได้ยินเสียงจากบอร์ด', en: 'Test with the "play tone" block; you should hear it from the board.' },
    ],
  },
  {
    id: 'esp8266', name: { th: 'โมดูล WiFi (ในบอร์ด)', en: 'Onboard WiFi module' }, icon: '📶', group: 'onboard', kind: 'onboard', ports: ['P8', 'P12'], blocks: ['i_wifi', 'i_smartiot', 'i_upload', 'i_connected'],
    steps: [
      { th: 'โมดูล WiFi อยู่บนบอร์ดแล้ว สื่อสารกับ micro:bit ผ่านขา P8 และ P12 ไม่ต้องต่อสาย', en: 'The WiFi module is onboard and talks to the micro:bit over P8 and P12; no cable needed.' },
      { th: 'ขา P8 และ P12 ถูกใช้โดย WiFi จึงไม่มีพอร์ตให้เสียบเซนเซอร์ตัวอื่น', en: 'P8 and P12 are used by WiFi, so there is no port for other sensors on them.' },
      { th: 'ใช้เครือข่าย WiFi แบบ 2.4 GHz เท่านั้น', en: 'Use a 2.4 GHz WiFi network only.' },
    ],
  },
];

export const moduleById = (id: ModuleId) => MODULES.find((m) => m.id === id)!;

/** a one-port S/V/G module drawn on the pin the program really uses (when its blocks agree on one pin) */
export const onProgramPin = (m: ModuleDef, pins: { module: string; pin: string }[]): ModuleDef => {
  if (m.kind !== 'gvs' || m.ports.length !== 1) return m;
  const used = [...new Set(pins.filter((p) => m.blocks.includes(p.module)).map((p) => p.pin))];
  if (used.length !== 1 || used[0] === m.ports[0]) return m;
  return { ...m, ports: used, steps: [m.steps[0], GVS_PLUG(used[0]), m.steps[2]] };
};
