import type { L10n } from '../lessons/lessons';

export type ModuleId =
  | 'oled' | 'bme280' | 'soil' | 'water' | 'light' | 'noise' | 'dust' | 'sonar' | 'pir' | 'servo' | 'esp8266' | 'rtc' | 'buzzer';

export interface ModuleDef {
  id: ModuleId;
  name: L10n;
  /** ports on the IoT:bit (P-pins or IIC); verified against the ELECFREAKS iot:kit cases */
  ports: string[];
  onboard?: boolean;
  /** block types that use this module (for "used in your program") */
  blocks: string[];
  steps: L10n[];
}

const plug = (port: string): L10n => ({
  th: `เสียบสายของโมดูลเข้ากับพอร์ต ${port} บนบอร์ด IoT:bit (ดูให้ตรงกับป้ายตัวอักษรบนบอร์ด)`,
  en: `Plug the module cable into port ${port} on the IoT:bit (match the silk-screen label).`,
});
const prep = (n: L10n): L10n => ({
  th: `หยิบโมดูล ${n.th} และสายต่อ ปิดไฟบอร์ดไว้ก่อนต่อสายทุกครั้ง`,
  en: `Take the ${n.en} module and its cable. Keep the board powered off while wiring.`,
});

const mk = (id: ModuleId, name: L10n, ports: string[], blocks: string[], check: L10n, p: string = ports.join(' + ')): ModuleDef => ({
  id, name, ports, blocks,
  steps: [prep(name), plug(p), check],
});

export const MODULES: ModuleDef[] = [
  mk('soil', { th: 'เซนเซอร์ความชื้นดิน', en: 'Soil moisture sensor' }, ['P1'], ['s_soil'],
    { th: 'ปักปลายเซนเซอร์ลงดิน (ไม่เกินเส้นที่กำหนด) แล้วเปิดไฟ ค่าต้องเปลี่ยนเมื่อดินเปียก', en: 'Insert the probe into soil (not past the marked line), power on; the value should rise when wet.' }),
  mk('water', { th: 'เซนเซอร์ระดับน้ำ', en: 'Water level sensor' }, ['P2'], ['s_water'],
    { th: 'จุ่มแผ่นเซนเซอร์ในน้ำเพียงบางส่วน ห้ามให้ขั้วต่อสายเปียก', en: 'Dip only part of the plate in water; keep the connector dry.' }),
  mk('light', { th: 'เซนเซอร์แสง', en: 'Light sensor' }, ['P1'], ['s_light'],
    { th: 'ใช้มือบังเซนเซอร์ ค่าแสงต้องลดลง', en: 'Cover the sensor with a hand; the value should drop.' }),
  mk('noise', { th: 'เซนเซอร์เสียง', en: 'Noise sensor' }, ['P1'], ['s_noise'],
    { th: 'ลองปรบมือใกล้เซนเซอร์ ค่า dB ต้องเพิ่มขึ้น', en: 'Clap near the sensor; the dB value should jump.' }),
  mk('dust', { th: 'เซนเซอร์ฝุ่น', en: 'Dust sensor' }, ['P9', 'P10'], ['s_dust'],
    { th: 'ต่อขา LED เข้า P9 และขา OUT เข้า P10 วางเซนเซอร์ให้ช่องลมไม่ถูกบัง', en: 'Connect LED to P9 and OUT to P10; keep the air vents unobstructed.' }, 'P9 (LED) / P10 (OUT)'),
  mk('sonar', { th: 'เซนเซอร์อัลตราโซนิก Sonar:bit', en: 'Sonar:bit ultrasonic sensor' }, ['P1'], ['s_sonar'],
    { th: 'หันหัววัดไปข้างหน้าโล่ง ๆ แล้วลองวางมือที่ระยะ 20 ซม.', en: 'Point it at open space, then hold a hand at 20 cm.' }),
  mk('pir', { th: 'เซนเซอร์ตรวจจับความเคลื่อนไหว PIR', en: 'PIR motion sensor' }, ['P10'], ['s_pir'],
    { th: 'รอให้เซนเซอร์อุ่นเครื่องประมาณ 30 วินาที แล้วลองโบกมือ', en: 'Wait about 30 s to warm up, then wave a hand.' }),
  mk('servo', { th: 'เซอร์โว 180°', en: '180° servo' }, ['P10'], ['o_servo'],
    { th: 'สายสีน้ำตาล/ดำคือ GND ให้ตรงกับขา G ของพอร์ต ปล่อยให้แขนเซอร์โวหมุนอิสระ', en: 'Brown/black wire is GND and goes to the G pin; keep the servo horn free to turn.' }),
  {
    id: 'oled', name: { th: 'จอ OLED', en: 'OLED display' }, ports: ['IIC'], blocks: ['o_oled_init', 'o_oled_clear', 'o_oled_string', 'o_oled_number', 'o_oled_newline'],
    steps: [
      prep({ th: 'จอ OLED', en: 'OLED display' }),
      plug('IIC'),
      { th: 'เปิดไฟ ถ้าโปรแกรมมี "เริ่มต้นจอ OLED" จอต้องสว่างและแสดงข้อความ', en: 'Power on; with an "initialize OLED" block the screen should light up.' },
    ],
  },
  {
    id: 'bme280', name: { th: 'เซนเซอร์ BME280', en: 'BME280 sensor' }, ports: ['IIC'], blocks: ['s_bme'],
    steps: [
      prep({ th: 'BME280', en: 'BME280' }),
      { th: 'เสียบเข้าพอร์ต IIC (SCL = P19, SDA = P20) ใช้ร่วมกับ OLED ได้โดยต่อพ่วงกัน', en: 'Plug into IIC (SCL = P19, SDA = P20); it can share the bus with the OLED.' },
      { th: 'อ่านอุณหภูมิ ถ้าได้ค่าสมเหตุสมผล (ราว 25–35 °C) แสดงว่าต่อถูกต้อง', en: 'Read the temperature; a sensible value (about 25–35 °C) means it is wired correctly.' },
    ],
  },
  {
    id: 'rtc', name: { th: 'นาฬิกา RTC (ในบอร์ด)', en: 'Onboard RTC clock' }, ports: ['IIC'], onboard: true, blocks: ['t_rtc_set', 't_rtc_hour', 't_rtc_minute'],
    steps: [
      { th: 'RTC อยู่บนบอร์ด IoT:bit แล้ว ไม่ต้องต่อสาย', en: 'The RTC is built into the IoT:bit; no cable needed.' },
      { th: 'ใส่ถ่านกระดุม CR1220 ลงในช่องใส่ถ่านบนบอร์ด เพื่อให้นาฬิกาเดินแม้ปิดไฟ', en: 'Insert a CR1220 coin cell in the holder so the clock keeps time while powered off.' },
      { th: 'ตั้งเวลาด้วยบล็อก RTC แล้วอ่านกลับมาตรวจสอบ', en: 'Set the time with the RTC block and read it back to check.' },
    ],
  },
  {
    id: 'buzzer', name: { th: 'ลำโพง Buzzer (ในบอร์ด)', en: 'Onboard buzzer' }, ports: ['P0'], onboard: true, blocks: ['mb_beep'],
    steps: [
      { th: 'Buzzer อยู่บนบอร์ด IoT:bit และใช้ขา P0 ไม่ต้องต่อสาย', en: 'The buzzer is built in and uses pin P0; no cable needed.' },
      { th: 'เสียบ micro:bit ให้แน่นในช่องของบอร์ดก่อนใช้งาน', en: 'Seat the micro:bit firmly in the board slot first.' },
      { th: 'ใช้บล็อก "ส่งเสียง" ทดสอบ ควรได้ยินเสียงจากบอร์ด', en: 'Test with the "play tone" block; you should hear it from the board.' },
    ],
  },
  {
    id: 'esp8266', name: { th: 'โมดูล WiFi (ในบอร์ด)', en: 'Onboard WiFi module' }, ports: ['P8', 'P12'], onboard: true, blocks: ['i_wifi', 'i_smartiot', 'i_upload', 'i_connected'],
    steps: [
      { th: 'โมดูล WiFi อยู่บนบอร์ดแล้ว สื่อสารกับ micro:bit ผ่านขา P8 (RX) และ P12 (TX)', en: 'The WiFi module is onboard and talks to the micro:bit over P8 (RX) and P12 (TX).' },
      { th: 'ห้ามใช้ขา P8 และ P12 กับเซนเซอร์อื่นเมื่อใช้ WiFi', en: 'Do not use P8 or P12 for other sensors while using WiFi.' },
      { th: 'ใช้เครือข่าย WiFi แบบ 2.4 GHz เท่านั้น', en: 'Use a 2.4 GHz WiFi network only.' },
    ],
  },
];

export const moduleById = (id: ModuleId) => MODULES.find((m) => m.id === id)!;
