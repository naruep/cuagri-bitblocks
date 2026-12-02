import type { Lang } from '../i18n';

/**
 * Short "how do I get my program onto the board" guides (computer = USB, iPad = Bluetooth).
 * iPad steps follow the official guide https://support.microbit.org/support/solutions/articles/19000117215
 * (an iPad cannot use a USB cable, so the micro:bit iOS app sends the program over Bluetooth; the hand-over
 * from MakeCode to the app only works from Chrome, not Safari).
 */
type L = { th: string; en: string };
type Step = { icon: string; th: string; en: string };

export const IPAD_SUPPORT_URL = 'https://support.microbit.org/support/solutions/articles/19000117215';

const FLOW_PC: Step[] = [
  { icon: '🧩', th: 'BitBlocks', en: 'BitBlocks' },
  { icon: '🌐', th: 'MakeCode', en: 'MakeCode' },
  { icon: '🔌', th: 'สาย USB', en: 'USB' },
  { icon: '🟩', th: 'micro:bit', en: 'micro:bit' },
];
const FLOW_IPAD: Step[] = [
  { icon: '🧩', th: 'BitBlocks', en: 'BitBlocks' },
  { icon: '🌐', th: 'MakeCode (Chrome)', en: 'MakeCode (Chrome)' },
  { icon: '📲', th: 'แอป micro:bit', en: 'micro:bit app' },
  { icon: '🟩', th: 'บลูทูธ', en: 'Bluetooth' },
];

const STEPS_PC: L[] = [
  { th: 'กด ดาวน์โหลดโปรเจกต์ ด้านล่าง', en: 'Press Download project below.' },
  { th: 'เปิด MakeCode → นำเข้า (Import) → เลือกไฟล์ที่ได้ (extension ติดตั้งให้เอง ต้องมีอินเทอร์เน็ต)', en: 'Open MakeCode → Import → pick the file (the extension installs itself; internet needed).' },
  { th: 'ต่อสาย USB แล้วกด Download ใน MakeCode', en: 'Plug in the USB cable and press Download in MakeCode.' },
];
const STEPS_IPAD: L[] = [
  { th: 'กด ดาวน์โหลดโปรเจกต์ ด้านล่าง', en: 'Press Download project below.' },
  { th: 'เปิด MakeCode ใน Chrome → นำเข้า (extension ติดตั้งให้เอง) → Download → Open', en: 'In Chrome open MakeCode → Import (extension installs itself) → Download → Open.' },
  { th: 'ในแอป micro:bit กด Download', en: 'In the micro:bit app press Download.' },
  { th: 'บนบอร์ดกดรีเซ็ต 3 ครั้ง (ขึ้นโลโก้ Bluetooth) แล้วจับคู่', en: 'On the board press reset 3 times (Bluetooth logo), then pair.' },
];

const T = {
  title: { th: 'ส่งโปรแกรมจาก iPad ไปยัง micro:bit', en: 'Send a program from an iPad to the micro:bit' } as L,
  why: { th: 'iPad ไม่มีช่อง USB จึงส่งผ่านแอป micro:bit ทางบลูทูธ', en: 'An iPad has no USB, so the program goes through the micro:bit app over Bluetooth.' } as L,
  onceTitle: { th: 'เตรียมครั้งเดียว', en: 'One-time setup' } as L,
  once: [
    { th: 'ติดตั้งแอป micro:bit จาก App Store (iOS 13 ขึ้นไป)', en: 'Install the micro:bit app from the App Store (iOS 13+).' },
    { th: 'ติดตั้ง Chrome (ส่งเข้าแอปจาก Safari ไม่ได้)', en: 'Install Chrome (Safari cannot hand over to the app).' },
    { th: 'เปิด Bluetooth และให้สิทธิ์แอป micro:bit (การตั้งค่า → micro:bit)', en: 'Turn on Bluetooth and allow it for the app (Settings → micro:bit).' },
    { th: 'ใช้ micro:bit V2 ถ่านใหม่หรือต่อไฟ USB', en: 'Use a micro:bit V2 with fresh batteries or USB power.' },
  ] as L[],
  fixTitle: { th: 'ส่งไม่สำเร็จ?', en: 'Not working?' } as L,
  fix: [
    { th: 'ต้องกดรีเซ็ต 3 ครั้งใหม่ทุกครั้งที่ส่ง (หรือกด A+B ค้างแล้วกดรีเซ็ต)', en: 'Enter Bluetooth mode again every time (reset ×3, or hold A+B and press reset).' },
    { th: 'เปลี่ยนถ่านใหม่', en: 'Replace the batteries.' },
    { th: 'ให้อาจารย์ลงโปรแกรมใหม่จากคอมพิวเตอร์ 1 ครั้ง แล้วลองอีกครั้ง', en: 'Ask the teacher to flash a fresh program from a computer once, then retry.' },
    { th: 'โปรเจกต์ที่ใช้ OLED/RTC/WiFi ต้องมีอินเทอร์เน็ตตอนนำเข้า', en: 'Projects with OLED/RTC/WiFi need internet while importing.' },
  ] as L[],
  source: { th: 'อ้างอิง: คู่มือทางการของ micro:bit สำหรับ iPad', en: 'Source: official micro:bit guide for iPad' } as L,
};

function Flow({ steps, lang }: { steps: Step[]; lang: Lang }) {
  return (
    <div className="flow" aria-hidden>
      {steps.map((s, i) => (
        <div className="flow-item" key={i}>
          {i > 0 && <span className="flow-arrow">→</span>}
          <div className="flow-node"><span className="flow-ic">{s.icon}</span><span>{s[lang]}</span></div>
        </div>
      ))}
    </div>
  );
}

function Steps({ steps, lang }: { steps: L[]; lang: Lang }) {
  return (
    <ol className="cstep">
      {steps.map((s, i) => (
        <li key={i}><span className="cnum">{i + 1}</span><span>{s[lang]}</span></li>
      ))}
    </ol>
  );
}

export function PcGuide({ lang }: { lang: Lang }) {
  return (
    <div className="ipad-guide">
      <Flow steps={FLOW_PC} lang={lang} />
      <Steps steps={STEPS_PC} lang={lang} />
    </div>
  );
}

export default function IpadGuide({ lang, compact = false }: { lang: Lang; compact?: boolean }) {
  return (
    <div className="ipad-guide">
      {!compact && <h4>📱 {T.title[lang]}</h4>}
      <Flow steps={FLOW_IPAD} lang={lang} />
      <p className="hint">{T.why[lang]}</p>
      <Steps steps={STEPS_IPAD} lang={lang} />

      <details className="more">
        <summary>{T.onceTitle[lang]}</summary>
        <ul>{T.once.map((s, i) => <li key={i}>{s[lang]}</li>)}</ul>
      </details>
      <details className="more">
        <summary>{T.fixTitle[lang]}</summary>
        <ul>{T.fix.map((s, i) => <li key={i}>{s[lang]}</li>)}</ul>
        <a className="small" href={IPAD_SUPPORT_URL} target="_blank" rel="noreferrer">{T.source[lang]} ↗</a>
      </details>
    </div>
  );
}
