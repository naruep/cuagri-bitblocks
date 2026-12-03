import { useState } from 'react';
import type { Lang } from '../i18n';
import { iosWithoutChrome } from '../device';

/**
 * Short "how do I get my program onto the board" guides (computer = USB, iPad = Bluetooth).
 * iPad steps follow the official guide https://support.microbit.org/support/solutions/articles/19000117215
 * (an iPad cannot use a USB cable, so the micro:bit iOS app sends the program over Bluetooth; the hand-over
 * from MakeCode to the app only works from Chrome, not Safari; Bluetooth mode = reset x3, or hold A+B and press
 * reset, and the LEDs fill and then show the Bluetooth logo; the article describes no pairing pattern).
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
type IpadStep = L & { icon: string; press?: string[] };
const STEPS_IPAD: IpadStep[] = [
  { icon: '🧩', th: 'ใน BitBlocks กดปุ่มดาวน์โหลดโปรเจกต์ (ได้ไฟล์ .mkcd)', en: 'In BitBlocks press Download project (you get a .mkcd file).' },
  { icon: '🌐', th: 'เปิด MakeCode ด้วย Chrome แล้วนำเข้าไฟล์นั้น (extension ติดตั้งให้เอง ต้องมีอินเทอร์เน็ต)', en: 'Open MakeCode in Chrome and import that file (the extension installs itself; internet needed).', press: ['Import'] },
  { icon: '📤', th: 'ใน MakeCode กด Download แล้วกด Download อีกครั้งในกล่องที่ขึ้นมา จากนั้นกด Open เพื่อเปิดแอป micro:bit', en: 'In MakeCode press Download, press Download again in the box that appears, then Open to switch to the micro:bit app.', press: ['Download', 'Download', 'Open'] },
  { icon: '📲', th: 'ในแอป micro:bit กด Download แล้วทำตามที่หน้าจอบอก', en: 'In the micro:bit app press Download and follow the screen.', press: ['Download'] },
  { icon: '🟩', th: 'บนบอร์ดกดปุ่มรีเซ็ต (ด้านหลัง) 3 ครั้ง ไฟ LED จะติดเต็มแล้วขึ้นโลโก้ Bluetooth จากนั้นรอให้ส่งเสร็จ', en: 'On the board press the reset button (on the back) 3 times. The LEDs fill, then show the Bluetooth logo; wait for the transfer to finish.' },
];

const T = {
  title: { th: 'ส่งโปรแกรมจาก iPad ไปยัง micro:bit', en: 'Send a program from an iPad to the micro:bit' } as L,
  chrome: { th: 'ถ้ากำลังใช้ Safari ให้เปลี่ยนเป็น Chrome ก่อนเปิด MakeCode (Safari ส่งโปรแกรมเข้าแอป micro:bit ไม่ได้)', en: 'If you are using Safari, switch to Chrome before opening MakeCode (Safari cannot hand over to the micro:bit app).' } as L,
  step: { th: 'ขั้นที่', en: 'Step' } as L,
  prev: { th: 'ก่อนหน้า', en: 'Previous' } as L,
  next: { th: 'ถัดไป', en: 'Next' } as L,
  back: { th: 'ด้านหลังบอร์ด', en: 'Back of the board' } as L,
  front: { th: 'ด้านหน้าบอร์ด', en: 'Front of the board' } as L,
  alt: { th: 'ไม่ขึ้นโลโก้? กด A+B ค้างไว้ แล้วกดรีเซ็ต 1 ครั้ง ค้าง A+B จนไฟติดครบ', en: 'No logo? Hold A+B, press reset once, and keep holding A+B until all LEDs light.' } as L,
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
    { th: 'ต้องเข้าโหมด Bluetooth ใหม่ทุกครั้งที่ส่ง (รีเซ็ต 3 ครั้ง หรือกด A+B ค้างแล้วกดรีเซ็ต)', en: 'Enter Bluetooth mode again every time (reset ×3, or hold A+B and press reset).' },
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

/** the board entering Bluetooth mode: three presses on reset, the LEDs fill, then the Bluetooth logo (schematic) */
function ResetAnim({ lang }: { lang: Lang }) {
  return (
    <svg className="bt-anim" viewBox="0 0 320 150" role="img" aria-label={STEPS_IPAD[4][lang]}>
      <rect x="10" y="20" width="130" height="104" rx="10" className="bt-board" />
      <rect x="58" y="14" width="34" height="18" rx="3" className="bt-usb" />
      <circle cx="116" cy="38" r="11" className="bt-reset" />
      <circle cx="116" cy="38" r="17" className="bt-tap" />
      {[1, 2, 3].map((n) => (
        <text key={n} x={44 + (n - 1) * 31} y="88" textAnchor="middle" className={`bt-count c${n}`}>{n}</text>
      ))}
      <text x="75" y="142" textAnchor="middle" className="bt-label">{T.back[lang]}</text>
      <text x="160" y="78" textAnchor="middle" className="bt-arrow">→</text>
      <rect x="180" y="20" width="130" height="104" rx="10" className="bt-board" />
      {Array.from({ length: 25 }, (_, i) => (
        <rect key={i} x={211 + (i % 5) * 15} y={38 + Math.floor(i / 5) * 15} width="8" height="11" rx="2" className="bt-led" />
      ))}
      <g className="bt-logo">
        <rect x="205" y="32" width="80" height="80" rx="8" />
        <path d="M229 54 L261 90 L245 104 L245 40 L261 54 L229 90" />
      </g>
      <text x="245" y="142" textAnchor="middle" className="bt-label">{T.front[lang]}</text>
    </svg>
  );
}

/** one step at a time, so students can follow along while switching between apps */
function IpadSteps({ lang }: { lang: Lang }) {
  const [i, setI] = useState(0);
  const s = STEPS_IPAD[i];
  const last = STEPS_IPAD.length - 1;
  return (
    <div className="bt-steps">
      <div className="bt-dots" role="group" aria-label={T.step[lang]}>
        {STEPS_IPAD.map((_, k) => (
          <button key={k} className={`bt-dot ${k === i ? 'on' : ''}`} onClick={() => setI(k)} aria-label={`${T.step[lang]} ${k + 1}`} aria-current={k === i}>{k + 1}</button>
        ))}
      </div>
      <div className="bt-card" aria-live="polite">
        {i === last ? <ResetAnim lang={lang} /> : <span className="bt-icon" aria-hidden>{s.icon}</span>}
        {s.press && (
          <div className="bt-press">
            {s.press.map((label, k) => (
              <span key={k}>{k > 0 && <span className="flow-arrow">→</span>}<b>{label}</b></span>
            ))}
          </div>
        )}
        <p>{s[lang]}</p>
        {i === last && <p className="bt-alt">{T.alt[lang]}</p>}
      </div>
      <div className="bt-nav">
        <button onClick={() => setI(i - 1)} disabled={i === 0}>‹ {T.prev[lang]}</button>
        <button className="primary" onClick={() => setI(i + 1)} disabled={i === last}>{T.next[lang]} ›</button>
      </div>
    </div>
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
      {/* the export dialog is short on a landscape iPad: the overview stays in the help dialog only */}
      {!compact && <Flow steps={FLOW_IPAD} lang={lang} />}
      <p className="hint">{T.why[lang]}</p>
      {iosWithoutChrome() && <div className="warn">⚠️ {T.chrome[lang]}</div>}
      <IpadSteps lang={lang} />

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
