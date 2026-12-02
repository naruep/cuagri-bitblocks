import type { Lang } from '../i18n';

/**
 * Sending a program to a micro:bit from an iPad. Steps follow the official guide
 * https://support.microbit.org/support/solutions/articles/19000117215 (iPads cannot use a USB cable, so the
 * micro:bit iOS app sends the program over Bluetooth; that hand-over only works from Chrome, not Safari).
 */
type L = { th: string; en: string };

const T = {
  title: { th: 'ส่งโปรแกรมจาก iPad ไปยัง micro:bit', en: 'Send a program from an iPad to the micro:bit' } as L,
  why: {
    th: 'iPad ใช้สาย USB กับ micro:bit ไม่ได้ จึงส่งโปรแกรมผ่านแอป micro:bit ทางบลูทูธ',
    en: 'An iPad cannot use a USB cable with the micro:bit, so the program is sent through the micro:bit app over Bluetooth.',
  } as L,
  onceTitle: { th: 'เตรียมครั้งเดียว', en: 'One-time setup' } as L,
  once: [
    { th: 'ติดตั้งแอป micro:bit จาก App Store (ต้องใช้ iOS 13 ขึ้นไป)', en: 'Install the micro:bit app from the App Store (needs iOS 13 or later).' },
    { th: 'ติดตั้งเบราว์เซอร์ Chrome ขั้นตอนส่งเข้าแอปใช้ Safari ไม่ได้', en: 'Install the Chrome browser. Handing the program to the app does not work from Safari.' },
    { th: 'เปิด Bluetooth ในการตั้งค่า และเปิดสิทธิ์ Bluetooth ให้แอป micro:bit (การตั้งค่า → micro:bit → Bluetooth)', en: 'Turn Bluetooth on in Settings and allow it for the micro:bit app (Settings → micro:bit → Bluetooth).' },
    { th: 'ใช้ micro:bit รุ่น V2 ที่ใส่ถ่านใหม่หรือต่อไฟ USB จากแหล่งจ่ายไฟ (ถ่านอ่อนทำให้บลูทูธมีปัญหา)', en: 'Use a micro:bit V2 with fresh batteries or USB power (weak batteries cause Bluetooth problems).' },
  ] as L[],
  eachTitle: { th: 'ทุกครั้งที่ส่งโปรแกรม', en: 'Every time you send a program' } as L,
  each: [
    { th: 'ใน BitBlocks กด ส่งออก แล้วกด ดาวน์โหลดโปรเจกต์ MakeCode (.mkcd) ไฟล์จะอยู่ในแอป ไฟล์ (Files) โฟลเดอร์ Downloads', en: 'In BitBlocks press Export, then Download MakeCode project (.mkcd). The file is saved in the Files app (Downloads folder).' },
    { th: 'เปิด Chrome ไปที่ makecode.microbit.org กด นำเข้า (Import) → นำเข้าไฟล์ แล้วเลือกไฟล์ .mkcd (extension จะถูกเพิ่มให้เอง ต้องมีอินเทอร์เน็ต)', en: 'Open Chrome at makecode.microbit.org, press Import → Import File and pick the .mkcd file (the extension is added for you; internet needed).' },
    { th: 'กด Download ในกล่อง "Download ready…" กด Download อีกครั้ง เมื่อขึ้นว่า "Chrome" wants to open "micro:bit" กด Open', en: 'Press Download. In the "Download ready…" box press Download again. When it says "Chrome" wants to open "micro:bit", press Open.' },
    { th: 'แอป micro:bit จะเปิดขึ้นพร้อมโค้ดของคุณ กด Download ในแอป', en: 'The micro:bit app opens with your code. Press Download in the app.' },
    { th: 'ที่ตัวบอร์ด กดปุ่มรีเซ็ต 3 ครั้ง จนจอ LED ติดเต็มและขึ้นโลโก้ Bluetooth (ถ้าไม่ได้ ให้กดปุ่ม A และ B ค้างไว้ แล้วกดปล่อยปุ่มรีเซ็ต โดยยังกด A+B ค้างจนจอติดทั้งหมด)', en: 'On the board press the reset button 3 times until the LEDs fill and the Bluetooth logo appears (if that fails: hold A and B, press and release reset, keep holding A+B until all LEDs light).' },
    { th: 'ทำตามที่แอปบอกเพื่อจับคู่และส่งโปรแกรม รอจนส่งเสร็จ บอร์ดจะเริ่มทำงานตามโปรแกรม', en: 'Follow the app to pair and send the program. When it finishes, the board starts running it.' },
  ] as L[],
  note: { th: 'ต้องเข้าโหมดบลูทูธ (ขั้นที่ 5) ใหม่ทุกครั้งที่ส่งโปรแกรม', en: 'You must enter Bluetooth mode (step 5) again every time you send a program.' } as L,
  fixTitle: { th: 'ส่งไม่สำเร็จ?', en: 'Not working?' } as L,
  fix: [
    { th: 'ให้อาจารย์ลงโปรแกรมใหม่ (เช่นโปรแกรมแสดงรูปหัวใจ) ลงบอร์ดจากคอมพิวเตอร์หนึ่งครั้งก่อน แล้วลองบนไอแพดอีกครั้ง (วิธีนี้รีเซ็ตบอร์ดที่มีโปรแกรมเดิมค้างอยู่)', en: 'Ask the teacher to load a fresh program (e.g. the heart) from a computer once, then try the iPad again (this resets a board with a problematic program).' },
    { th: 'เปลี่ยนถ่านใหม่ และอย่าลืมเข้าโหมดบลูทูธทุกครั้งที่แอปขอ', en: 'Replace the batteries, and enter Bluetooth mode every time the app asks.' },
    { th: 'ใช้ Safari ในขั้นที่ 2–3 ไม่ได้ ต้องเป็น Chrome', en: 'Steps 2–3 do not work in Safari; use Chrome.' },
    { th: 'โปรเจกต์ที่ใช้ OLED, RTC หรือ WiFi ต้องมีอินเทอร์เน็ตตอนนำเข้า เพราะ MakeCode ดึง extension จาก GitHub', en: 'Projects using the OLED, RTC or WiFi need internet while importing, because MakeCode fetches the extension from GitHub.' },
  ] as L[],
  source: { th: 'อ้างอิง: คู่มือทางการของ micro:bit สำหรับ iPad', en: 'Source: official micro:bit guide for iPad' } as L,
};

export const IPAD_SUPPORT_URL = 'https://support.microbit.org/support/solutions/articles/19000117215';

export default function IpadGuide({ lang, compact = false }: { lang: Lang; compact?: boolean }) {
  return (
    <div className="ipad-guide">
      {!compact && <h4>📱 {T.title[lang]}</h4>}
      <p className="hint">{T.why[lang]}</p>

      <div className="ipad-block">
        <div className="ipad-h">{T.onceTitle[lang]}</div>
        <ul className="ipad-list">
          {T.once.map((s, i) => (
            <li key={i}><span className="ck" aria-hidden>☐</span> {s[lang]}</li>
          ))}
        </ul>
      </div>

      <div className="ipad-block">
        <div className="ipad-h">{T.eachTitle[lang]}</div>
        <ol className="ipad-steps">
          {T.each.map((s, i) => (
            <li key={i}>{s[lang]}</li>
          ))}
        </ol>
        <div className="okbox">🔁 {T.note[lang]}</div>
      </div>

      {!compact && (
        <div className="ipad-block">
          <div className="ipad-h">{T.fixTitle[lang]}</div>
          <ul className="ipad-list">
            {T.fix.map((s, i) => (
              <li key={i}>• {s[lang]}</li>
            ))}
          </ul>
        </div>
      )}

      <a className="small" href={IPAD_SUPPORT_URL} target="_blank" rel="noreferrer">{T.source[lang]} ↗</a>
    </div>
  );
}
