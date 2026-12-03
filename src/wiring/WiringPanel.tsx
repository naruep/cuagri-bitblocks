import { useEffect, useMemo, useState } from 'react';
import type { Lang } from '../i18n';
import type { PinUse } from '../blocks/generator';
import { MODULES, moduleById, type ModuleDef, type ModuleId } from './modules';

/* ------------------------------------------------------------------ *
 * Real IoT:bit layout (from the board photo): all user ports are on the bottom edge, in three groups
 *   left : 1 2 3 4 6 7 9      (S/V/G, 3-wire)
 *   middle: G V 19 20         (IIC socket, 4-wire)
 *   right: 10 13 14 15 16 CL DA
 * P0 = onboard buzzer, P8/P12 = onboard WiFi (no port to plug into).
 * ------------------------------------------------------------------ */
const LEFT = ['1', '2', '3', '4', '6', '7', '9'];
const RIGHT = ['10', '13', '14', '15', '16', 'CL', 'DA'];
const MID = ['G', 'V', '19', '20'];
const LX = (i: number) => 62 + i * 26;
const MX = (i: number) => 262 + i * 26;
const RX = (i: number) => 388 + i * 26;
const ROW = { S: 352, V: 374, G: 396 };
const ANCHOR_Y = 410;

const portX = (p: string): number | null => {
  const n0 = p.replace(/^P/, '');
  const n = n0 === '19' ? 'CL' : n0 === '20' ? 'DA' : n0; // pins 19 / 20 are the CL / DA columns at the right edge
  const l = LEFT.indexOf(n);
  if (l >= 0) return LX(l);
  const r = RIGHT.indexOf(n);
  if (r >= 0) return RX(r);
  return null;
};

type Rect = { x: number; y: number; w: number; h: number };
const ONBOARD: Record<string, { ring: Rect; ring2?: Rect; label: string }> = {
  rtc: { ring: { x: 132, y: 172, w: 124, h: 66 }, ring2: { x: 148, y: 44, w: 114, h: 114 }, label: 'DS1307 RTC · CR1220' },
  buzzer: { ring: { x: 254, y: 162, w: 88, h: 84 }, ring2: { x: 36, y: 250, w: 508, h: 62 }, label: 'P0' },
  esp8266: { ring: { x: 332, y: 32, w: 216, h: 136 }, label: 'WiFi · P8 · P12' },
};

const UI = {
  th: {
    power: 'ก่อนเริ่ม: ใส่ micro:bit ให้แน่นในช่องสีน้ำเงิน แล้วเลื่อนสวิตช์ ON และจ่ายไฟทาง USB',
    plan: 'ชิ้นส่วนที่โปรแกรมของคุณใช้',
    noPlan: 'ยังไม่มีบล็อกที่ใช้เซนเซอร์ เลือกโมดูลที่อยากดูวิธีต่อด้านล่าง',
    all: 'ดูโมดูลทั้งหมด', step: 'ขั้นที่', prev: 'ขั้นก่อนหน้า', next: 'ขั้นถัดไป', nextPart: 'ชิ้นต่อไป', partOf: (i: number, n: number) => `ชิ้นที่ ${i}/${n}`,
    toBuild: 'ต่อครบแล้ว → ไปเขียนบล็อก',
    getReady: 'เตรียมอุปกรณ์', check: 'ตรวจสอบการทำงาน', play: 'เล่นอัตโนมัติ', pause: 'หยุดเล่น', onboard: 'อยู่บนบอร์ดแล้ว ไม่ต้องต่อสาย', plug: 'เสียบที่',
    groups: { sensor: 'เซนเซอร์', output: 'แสดงผล / ควบคุม', onboard: 'อยู่ในบอร์ด' },
    legend: 'สีของสายและขา', S: 'สัญญาณ', V: 'ไฟเลี้ยง', G: 'กราวด์', SCL: 'นาฬิกา', SDA: 'ข้อมูล',
    why: 'ทำไมต้องเป็นพอร์ตนี้?', pins: 'ขาที่โปรแกรมของคุณใช้', none: 'ยังไม่มีบล็อกที่ใช้ขา',
    conflict: 'ขาชนกัน! เซนเซอร์หลายตัวใช้ขาเดียวกัน เปลี่ยนขาของบล็อกหรือถอดตัวใดตัวหนึ่ง', ok: 'ไม่มีขาชนกัน',
    note: 'ภาพวาดตามตำแหน่งบนบอร์ด IoT:bit จริง ให้ยึดตัวเลขที่พิมพ์บนบอร์ดเป็นหลัก', usedBy: 'ใช้โดย', inProg: 'ใช้ในโปรแกรม',
  },
  en: {
    power: 'Before you start: seat the micro:bit firmly in the blue slot, slide the switch to ON and power the board over USB.',
    plan: 'Parts your program uses',
    noPlan: 'No sensor blocks yet. Pick a module below to see how to wire it.',
    all: 'All modules', step: 'Step', prev: 'Previous step', next: 'Next step', nextPart: 'Next part', partOf: (i: number, n: number) => `Part ${i}/${n}`,
    toBuild: 'All connected → Build the blocks',
    getReady: 'Get ready', check: 'Check it works', play: 'Auto-play', pause: 'Pause', onboard: 'built into the board, no cable', plug: 'Plug into',
    groups: { sensor: 'Sensors', output: 'Display / Control', onboard: 'Built into the board' },
    legend: 'Wire and pin colours', S: 'signal', V: 'power', G: 'ground', SCL: 'clock', SDA: 'data',
    why: 'Why this port?', pins: 'Pins used by your program', none: 'No pin-using blocks yet',
    conflict: 'Pin conflict! Several sensors use the same pin. Change a block’s pin or remove one.', ok: 'No pin conflicts',
    note: 'Drawn from the real IoT:bit layout. Always follow the numbers printed on the board.', usedBy: 'used by', inProg: 'in your program',
  },
} as const;

const WIRE = { S: '#f4c20d', V: '#e53935', G: '#1b1b1b', SCL: '#2f9bff', SDA: '#2ecc71' };

/* ---------- board drawing ---------- */
function PinGroup({ names, x, hot }: { names: string[]; x: (i: number) => number; hot: Set<string> }) {
  return (
    <g>
      {(['S', 'V', 'G'] as const).map((r) => (
        <rect key={r} x={x(0) - 13} y={ROW[r] - 10} width={names.length * 26} height="20" rx="3" fill={WIRE[r]} opacity=".92" />
      ))}
      {names.map((n, i) => (
        <g key={n}>
          <rect x={x(i) - 11} y="316" width="22" height="18" rx="4" className={hot.has(n) ? 'w-badge hot' : 'w-badge'} />
          <text x={x(i)} y="329" textAnchor="middle" className="w-num">{n === 'CL' ? '19' : n === 'DA' ? '20' : n}</text>
          {(['S', 'V', 'G'] as const).map((r) => (
            <circle key={r} cx={x(i)} cy={ROW[r]} r="4.2" fill={r === 'G' ? '#777' : '#2a2a2a'} />
          ))}
        </g>
      ))}
    </g>
  );
}

function Wires({ colors, x0, x1, y0 }: { colors: string[]; x0: number; x1: number; y0: number }) {
  // plugs travel from the module to the port; each wire has its own colour
  const n = colors.length;
  return (
    <>
      {colors.map((c, i) => {
        const o = (i - (n - 1) / 2) * (n === 4 ? 26 : 7);
        const sx = x0 + (i - (n - 1) / 2) * 9;
        const ex = n === 4 ? x1 + o + (x1 - x1) : x1 + o;
        return (
          <path key={i} d={`M ${sx} ${y0} C ${sx} ${y0 - 36}, ${ex} ${ANCHOR_Y + 42}, ${ex} ${n === 4 ? 392 : ANCHOR_Y}`} pathLength="100"
            className="w-cable" style={{ stroke: c, animationDelay: `${i * 0.08}s` }} />
        );
      })}
    </>
  );
}

/** what the student should observe when the part is wired correctly (shown in the "check" step) */
const READING: Partial<Record<ModuleId, { th: string; en: string }>> = {
  bme280: { th: 'อุณหภูมิ ≈ 25–35 °C', en: 'temperature ≈ 25–35 °C' },
  soil: { th: 'ค่า ↑ เมื่อดินเปียก', en: 'value ↑ in wet soil' },
  water: { th: 'ค่า ↑ เมื่อจุ่มน้ำ', en: 'value ↑ in water' },
  light: { th: 'ค่า ↓ เมื่อบังแสง', en: 'value ↓ when covered' },
  noise: { th: 'ค่า ↑ เมื่อปรบมือ', en: 'value ↑ on a clap' },
  dust: { th: 'ค่าเปลี่ยนเมื่อเป่าลม', en: 'changes when you blow' },
  sonar: { th: '≈ 20 ซม. เมื่อวางมือ', en: '≈ 20 cm with a hand' },
  pir: { th: 'ON เมื่อโบกมือ', en: 'ON when you wave' },
  servo: { th: 'หมุนไปมุมที่สั่ง', en: 'turns to the set angle' },
  oled: { th: 'แสดงข้อความของคุณ', en: 'shows your text' },
  rtc: { th: 'อ่านเวลาได้ถูกต้อง', en: 'reads the right time' },
  buzzer: { th: 'ได้ยินเสียงจากบอร์ด', en: 'you hear a tone' },
  esp8266: { th: 'เชื่อมต่อ WiFi ได้', en: 'WiFi connects' },
};

function Bubble({ text, x, y, anchor }: { text: string; x: number; y: number; anchor: 'start' | 'end' | 'middle' }) {
  const w = Math.min(190, text.length * 7.2 + 20);
  const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return (
    <g className="w-bubble">
      <rect x={left} y={y - 17} width={w} height="26" rx="13" />
      <text x={left + w / 2} y={y} textAnchor="middle">{text}</text>
    </g>
  );
}

function Diagram({ mod, step, lang, others }: { mod: ModuleDef; step: number; lang: Lang; others: ModuleDef[] }) {
  const u = UI[lang];
  const hot = new Set<string>();
  const onb = ONBOARD[mod.id];
  const gvsPorts = mod.kind === 'gvs' ? mod.ports : [];
  gvsPorts.forEach((p) => hot.add(p.replace(/^P/, '')));
  if (mod.kind === 'i2cpins') {
    hot.add('CL');
    hot.add('DA');
  }
  const xs = gvsPorts.map((p) => portX(p)).filter((v): v is number => v !== null);
  const modCx = mod.kind === 'iic' ? 301 : mod.kind === 'i2cpins' ? 470 : xs.length ? Math.min(500, Math.max(80, xs.reduce((a, b) => a + b, 0) / xs.length)) : 290;
  const done = step >= 2;
  const ringCls = `w-ring ${done ? 'ok' : ''}`;

  return (
    <svg viewBox="0 0 580 540" className="wire-svg" role="img" aria-label="IoT:bit wiring diagram">
      {/* PCB */}
      <rect x="10" y="10" width="560" height="420" rx="16" className="b-pcb" />
      {[[38, 36], [542, 36], [38, 232], [542, 232]].map(([cx, cy]) => <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="9" className="b-hole" />)}
      {/* USB + power switch */}
      <rect x="52" y="22" width="52" height="40" rx="4" className="b-metal" />
      <text x="78" y="46" textAnchor="middle" className="b-txt">USB</text>
      <rect x="26" y="116" width="48" height="66" rx="4" className="b-dark" />
      <rect x="32" y="122" width="22" height="54" rx="3" fill="#444" />
      <text x="50" y="108" textAnchor="middle" className="b-txt strong">ON</text>
      {/* battery */}
      <circle cx="205" cy="100" r="50" className="b-gold" />
      <text x="205" y="97" textAnchor="middle" className="b-txt strong">CR1220</text>
      <text x="205" y="112" textAnchor="middle" className="b-txt">battery</text>
      {/* RTC + crystal */}
      <rect x="140" y="182" width="62" height="30" rx="3" className="b-dark" />
      <text x="171" y="201" textAnchor="middle" className="b-chip">DS1307</text>
      <rect x="214" y="188" width="34" height="14" rx="3" className="b-metal" />
      <text x="171" y="228" textAnchor="middle" className="b-txt strong">RTC</text>
      {/* buzzer */}
      <rect x="262" y="170" width="72" height="64" rx="6" className="b-dark" />
      <circle cx="298" cy="202" r="19" fill="#4a4a4a" />
      <text x="298" y="207" textAnchor="middle" className="b-chip">P0</text>
      <text x="298" y="248" textAnchor="middle" className="b-txt strong">buzzer</text>
      {/* WiFi */}
      <rect x="340" y="40" width="200" height="120" rx="6" className="b-dark" />
      <rect x="468" y="48" width="64" height="104" rx="3" className="b-gold" />
      <text x="400" y="92" textAnchor="middle" className="b-chip big">WiFi</text>
      <text x="400" y="118" textAnchor="middle" className="b-chip">RX·P12  TX·P8</text>
      {/* micro:bit slot */}
      <rect x="40" y="258" width="500" height="46" rx="4" className="b-slot" />
      <text x="290" y="287" textAnchor="middle" className="b-chip big">micro:bit</text>

      {/* pin groups */}
      <PinGroup names={LEFT} x={LX} hot={hot} />
      <PinGroup names={RIGHT} x={RX} hot={hot} />
      {(['S', 'V', 'G'] as const).map((r) => (
        <text key={r} x="22" y={ROW[r] + 5} textAnchor="middle" className="w-rowlabel" style={{ fill: r === 'G' ? '#444' : WIRE[r] }}>{r}</text>
      ))}
      {/* IIC socket with coloured pin names */}
      <rect x="249" y="340" width="104" height="48" rx="4" fill="#1b1b1b" />
      {MID.map((n, i) => {
        const c = [WIRE.G, WIRE.V, WIRE.SCL, WIRE.SDA][i];
        const sym = ['−', '＋', '⏱', '⇄'][i];
        return (
          <g key={n}>
            <circle cx={MX(i)} cy="326" r="11" fill={c} stroke="#fff" strokeWidth="1.5" />
            <text x={MX(i)} y="330" textAnchor="middle" className="w-sym" style={{ fill: i === 0 ? '#fff' : '#101010' }}>{sym}</text>
            <text x={MX(i)} y="312" textAnchor="middle" className="b-txt strong">{n === 'G' ? 'G' : n === 'V' ? 'V' : n === '19' ? 'SCL' : 'SDA'}</text>
            <circle cx={MX(i)} cy="358" r="4.2" fill="#555" />
            <circle cx={MX(i)} cy="376" r="4.2" fill="#555" />
          </g>
        );
      })}
      {/* labels inside the socket housing: wires arrive from below, so nothing is drawn under it */}
      <text x="301" y="351" textAnchor="middle" className="b-chip strong">IIC</text>
      <text x={MX(2)} y="385" textAnchor="middle" className="b-pinnum">19</text>
      <text x={MX(3)} y="385" textAnchor="middle" className="b-pinnum">20</text>

      {/* highlight rings */}
      {mod.kind === 'gvs' &&
        xs.map((x) => (
          <g key={x}>
            <rect x={x - 17} y="308" width="34" height="108" rx="8" className={ringCls} />
            {done && <text x={x} y="304" textAnchor="middle" className="w-check">✔</text>}
          </g>
        ))}
      {mod.kind === 'iic' && (
        <g>
          <rect x="246" y="300" width="110" height="96" rx="8" className={ringCls} />
          {done && <text x="301" y="296" textAnchor="middle" className="w-check">✔</text>}
        </g>
      )}
      {mod.kind === 'i2cpins' && (
        <g>
          {/* pins 19 (CL) and 20 (DA) at the right edge: the I2C pair that is NOT used by the IIC socket's cable */}
          <rect x={RX(5) - 17} y="308" width="60" height="108" rx="8" className={ringCls} />
          {done && <text x={RX(5) + 13} y="304" textAnchor="middle" className="w-check">✔</text>}
        </g>
      )}
      {mod.kind === 'onboard' && onb && (
        <g>
          <rect x={(step === 1 && onb.ring2 ? onb.ring2 : onb.ring).x} y={(step === 1 && onb.ring2 ? onb.ring2 : onb.ring).y}
            width={(step === 1 && onb.ring2 ? onb.ring2 : onb.ring).w} height={(step === 1 && onb.ring2 ? onb.ring2 : onb.ring).h} rx="10" className={ringCls} />
          <text x="290" y="456" textAnchor="middle" className="w-callout">{onb.label}</text>
          {done && READING[mod.id] && <Bubble text={READING[mod.id]![lang]} x={290} y={490} anchor="middle" />}
        </g>
      )}

      {/* the other parts of this lesson: small faded badges on their own ports, so students see more is coming */}
      {others.map((m, k) => {
        const spots: number[] =
          m.kind === 'gvs' ? m.ports.map((p) => portX(p)).filter((v): v is number => v !== null) : m.kind === 'iic' ? [301 + (k % 2 === 0 ? -122 : 122)] : m.kind === 'i2cpins' ? [RX(5) + 13] : [];
        return spots.map((x) => (
          <g key={`${m.id}-${x}`} className="w-ghost">
            <title>{m.name[lang]}</title>
            <circle cx={x} cy={m.kind === 'iic' ? 418 : 292} r="13" />
            <text x={x} y={(m.kind === 'iic' ? 418 : 292) + 6} textAnchor="middle" className="w-ghost-icon">{m.icon}</text>
          </g>
        ));
      })}

      {/* the external module + animated cable */}
      {mod.kind !== 'onboard' && (
        <g>
          {step >= 1 && mod.kind === 'gvs' &&
            mod.ports.map((p) => {
              const x = portX(p);
              return x === null ? null : <Wires key={`${mod.id}-${p}-${step}`} colors={[WIRE.S, WIRE.V, WIRE.G]} x0={mod.ports.length > 1 ? modCx + (x < modCx ? -22 : 22) : modCx} x1={x} y0={476} />;
            })}
          {step >= 1 && mod.kind === 'iic' && (
            <Wires key={`${mod.id}-iic-${step}`} colors={[WIRE.G, WIRE.V, WIRE.SCL, WIRE.SDA]} x0={modCx} x1={MX(1.5)} y0={476} />
          )}
          {step >= 1 && mod.kind === 'i2cpins' && (
            <g key={`${mod.id}-i2c-${step}`}>
              {/* 4-wire plug sitting on the CL / DA columns */}
              <rect x={RX(5) - 14} y="412" width="54" height="13" rx="3" fill="#222" />
              {[WIRE.G, WIRE.V, WIRE.SCL, WIRE.SDA].map((c, i) => {
                const ex = RX(5) - 5 + i * 13;
                const sx = modCx + (i - 1.5) * 9;
                return (
                  <g key={i}>
                    <rect x={ex - 3} y="414" width="6" height="9" rx="1.5" fill={c} />
                    <path d={`M ${sx} 476 C ${sx} 450, ${ex} 446, ${ex} 424`} pathLength="100" className="w-cable" style={{ stroke: c, animationDelay: `${i * 0.08}s` }} />
                  </g>
                );
              })}
            </g>
          )}
          <rect x={modCx - 76} y="470" width="152" height="52" rx="12" className="w-module" />
          <text x={modCx - 50} y="504" textAnchor="middle" className="w-icon">{mod.icon}</text>
          <text x={modCx + 16} y="492" textAnchor="middle" className="w-small">{mod.name[lang].length > 16 ? mod.name[lang].slice(0, 15) + '…' : mod.name[lang]}</text>
          <text x={modCx + 16} y="508" textAnchor="middle" className="w-small dim">{mod.kind === 'iic' ? 'IIC' : mod.kind === 'i2cpins' ? '19 (CL) + 20 (DA)' : mod.ports.join(' + ')}</text>
          {done && <text x={modCx + 64} y="486" textAnchor="middle" className="w-check">✔</text>}
          {done && READING[mod.id] && <Bubble text={READING[mod.id]![lang]} x={modCx > 380 ? modCx - 84 : modCx + 84} y={496} anchor={modCx > 380 ? 'end' : 'start'} />}
        </g>
      )}
      {mod.kind === 'gvs' && mod.ports.map((p) => {
        const x = portX(p);
        const role = mod.portRoles?.[p];
        // a small pill above the port (wires come from below, so a label down there would be covered)
        return x === null || !role ? null : (
          <g key={p} className="w-role">
            <rect x={x - 30} y="286" width="60" height="17" rx="8.5" />
            <text x={x} y="298.5" textAnchor="middle">{role[lang]}</text>
          </g>
        );
      })}
      <text x="290" y="532" textAnchor="middle" className="w-note">{u.note}</text>
    </svg>
  );
}

/* ---------- panel ---------- */
interface Props {
  lang: Lang;
  pins: PinUse[];
  used: string[];
  focus?: ModuleId;
  /** parts the current lesson needs (shown in the plan even before their blocks are in the program) */
  lessonParts?: ModuleId[];
  /** set when opened from a lesson: continue to its "Build" step after the last part */
  onBuild?: () => void;
}

export default function WiringPanel({ lang, pins, used, focus, lessonParts, onBuild }: Props) {
  const u = UI[lang];
  // the plan = the lesson's parts (in lesson order) + every module the program already uses
  const plan = useMemo(() => {
    const fromLesson = (lessonParts ?? []).map((id) => moduleById(id));
    const fromBlocks = MODULES.filter((m) => m.blocks.some((b) => used.includes(b)) && !fromLesson.includes(m));
    const rank = (m: ModuleDef) => (m.group === 'onboard' ? 2 : m.group === 'output' ? 1 : 0);
    return [...fromLesson, ...[...fromBlocks].sort((a, b) => rank(a) - rank(b))];
  }, [used, lessonParts]);

  const [sel, setSel] = useState<ModuleId>(focus ?? plan[0]?.id ?? 'soil');
  const [step, setStep] = useState(0);
  const [play, setPlay] = useState(false);
  const mod = moduleById(sel);
  const planIdx = plan.findIndex((m) => m.id === sel);
  const nextPart = planIdx >= 0 ? plan[planIdx + 1] : undefined;

  useEffect(() => {
    if (focus) {
      setSel(focus);
      setStep(0);
    }
  }, [focus]);

  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => setStep((s) => (s >= 2 ? 0 : s + 1)), 2800);
    return () => clearInterval(id);
  }, [play]);

  const pick = (id: ModuleId) => {
    setSel(id);
    setStep(0);
  };
  const goNext = () => {
    if (step < 2) setStep(step + 1);
    else if (nextPart) pick(nextPart.id);
  };

  const conflicts = useMemo(() => {
    const by = new Map<string, Set<string>>();
    for (const p of pins) by.set(p.pin, (by.get(p.pin) ?? new Set()).add(p.module));
    return [...by.entries()].map(([pin, mods]) => ({ pin, mods: [...mods], clash: mods.size > 1 }));
  }, [pins]);
  const hasConflict = conflicts.some((c) => c.clash);

  const chip = (m: ModuleDef, i?: number) => (
    <button key={m.id} className={`part ${sel === m.id ? 'on' : ''}`} onClick={() => pick(m.id)} aria-pressed={sel === m.id}>
      {i !== undefined && <span className="num">{i + 1}</span>}
      <span className="ico" aria-hidden>{m.icon}</span>
      <span className="pname">{m.name[lang]}</span>
    </button>
  );

  const wireLegend = mod.kind === 'onboard' ? null : (
    <div className="legend" aria-label={u.legend}>
      <span className="lg"><i style={{ background: WIRE.S }}>●</i> S {u.S}</span>
      <span className="lg"><i style={{ background: WIRE.V, color: '#fff' }}>＋</i> V {u.V}</span>
      <span className="lg"><i style={{ background: WIRE.G, color: '#fff' }}>－</i> G {u.G}</span>
      {(mod.kind === 'iic' || mod.kind === 'i2cpins') && (
        <>
          <span className="lg"><i style={{ background: WIRE.SCL }}>⏱</i> SCL {u.SCL}</span>
          <span className="lg"><i style={{ background: WIRE.SDA }}>⇄</i> SDA {u.SDA}</span>
        </>
      )}
    </div>
  );

  return (
    <div className="panel wiring">
      {hasConflict && <div className="warn">{u.conflict}</div>}
      <p className="hint">{u.power}</p>

      <section>
        <h4>{u.plan}</h4>
        {plan.length > 0 ? <div className="parts">{plan.map((m, i) => chip(m, i))}</div> : <p className="hint">{u.noPlan}</p>}
        <details className="allmods" open={plan.length === 0}>
          <summary>{u.all} ({MODULES.length})</summary>
          {(['sensor', 'output', 'onboard'] as const).map((g) => (
            <div key={g}>
              <div className="grp">{u.groups[g]}</div>
              <div className="parts">{MODULES.filter((m) => m.group === g).map((m) => chip(m))}</div>
            </div>
          ))}
        </details>
      </section>

      <Diagram mod={mod} step={step} lang={lang} others={plan.filter((m) => m.id !== sel)} />
      {wireLegend}

      <div className="stepbox">
        <div className="step-head">
          <strong><span aria-hidden>{mod.icon} </span>{mod.name[lang]}</strong>
          <span className="dots" role="group" aria-label={u.step}>
            {[0, 1, 2].map((i) => (
              <button key={i} className={`dot ${step === i ? 'on' : i < step ? 'past' : ''}`} onClick={() => setStep(i)} aria-label={`${u.step} ${i + 1}`} aria-current={step === i} />
            ))}
          </span>
        </div>
        <div className="where-row">
          <div className="where">
            {step === 0 ? u.getReady : step === 2 ? u.check : mod.kind === 'onboard' ? u.onboard : `${u.plug} ${mod.kind === 'iic' ? 'IIC (G · V · SCL · SDA)' : mod.kind === 'i2cpins' ? '19 (CL) + 20 (DA)' : mod.ports.join(' + ')}`}
          </div>
          {planIdx >= 0 && plan.length > 1 && <span className="part-count">{u.partOf(planIdx + 1, plan.length)}</span>}
        </div>
        <p className="step-text">{mod.steps[step][lang]}</p>
        <div className="step-ctl">
          <button className="ctl" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} title={u.prev} aria-label={u.prev}>◀</button>
          <button className="ctl main" onClick={goNext} disabled={step === 2 && !nextPart} title={step === 2 && nextPart ? u.nextPart : u.next} aria-label={step === 2 && nextPart ? u.nextPart : u.next}>
            {step === 2 && nextPart ? '⏭' : '▶'}
          </button>
          <button className={`ctl ${play ? 'on' : ''}`} onClick={() => setPlay((p) => !p)} title={play ? u.pause : u.play} aria-label={play ? u.pause : u.play} aria-pressed={play}>
            {play ? '⏸' : '🔁'}
          </button>
        </div>
        {nextPart && (
          <button className="nextpart" onClick={() => pick(nextPart.id)}>
            <span>{u.nextPart}</span>
            <span aria-hidden>{nextPart.icon}</span>
            <strong>{nextPart.name[lang]}</strong> ›
          </button>
        )}
        {onBuild && step === 2 && planIdx >= 0 && !nextPart && (
          <button className="primary big tobuild" onClick={onBuild}>{u.toBuild}</button>
        )}
      </div>

      {mod.why && (
        <details className="why">
          <summary>{u.why}</summary>
          <p>{mod.why[lang]}</p>
        </details>
      )}

      <details className="why">
        <summary>{u.pins}</summary>
        {conflicts.length === 0 ? (
          <p className="hint">{u.none}</p>
        ) : (
          <>
            <div className={hasConflict ? 'warn' : 'okbox'}>{hasConflict ? u.conflict : u.ok}</div>
            <table className="pins">
              <tbody>
                {conflicts.map((c) => (
                  <tr key={c.pin} className={c.clash ? 'clash' : ''}>
                    <td>{c.pin}</td>
                    <td>{c.mods.map((m) => MODULES.find((x) => x.blocks.includes(m))?.name[lang] ?? m).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </details>
    </div>
  );
}
