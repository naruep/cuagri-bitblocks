import { useEffect, useMemo, useState } from 'react';
import type { Lang } from '../i18n';
import type { PinUse } from '../blocks/generator';
import { MODULES, moduleById, type ModuleDef, type ModuleId } from './modules';

const TOP = ['P0', 'P1', 'P2', 'P8', 'P9', 'P10'];
const BOTTOM = ['P12', 'P13', 'P14', 'P15', 'P16'];

interface Pt { x: number; y: number }
const portPos = (p: string): Pt | null => {
  const ti = TOP.indexOf(p);
  if (ti >= 0) return { x: 190 + ti * 55, y: 98 };
  const bi = BOTTOM.indexOf(p);
  if (bi >= 0) return { x: 190 + bi * 55, y: 302 };
  if (p === 'IIC') return { x: 156, y: 200 };
  return null;
};

const UI = {
  th: {
    title: 'ต่อสายเซนเซอร์เข้ากับ IoT:bit',
    pick: 'เลือกโมดูล',
    step: 'ขั้นที่',
    prev: 'ย้อนกลับ',
    next: 'ถัดไป',
    play: 'เล่นอัตโนมัติ',
    pause: 'หยุด',
    onboard: 'อยู่บนบอร์ดแล้ว',
    note: 'ภาพเป็นแผนผังอย่างง่าย ตำแหน่งจริงบนบอร์ดอาจต่างเล็กน้อย ให้ยึดป้ายตัวอักษรบนบอร์ดเป็นหลัก',
    pins: 'ขาที่โปรแกรมของคุณใช้',
    none: 'ยังไม่มีบล็อกที่ใช้ขา',
    conflict: 'ขาชนกัน! เซนเซอร์หลายตัวใช้ขาเดียวกัน เปลี่ยนขาของบล็อกหรือถอดตัวใดตัวหนึ่ง',
    ok: 'ไม่มีขาชนกัน',
    power: 'ก่อนเริ่ม: ใส่ micro:bit ให้แน่นในช่องของ IoT:bit และจ่ายไฟผ่าน USB ที่บอร์ด',
    usedBy: 'ใช้โดย',
  },
  en: {
    title: 'Wire the sensors to the IoT:bit',
    pick: 'Choose a module',
    step: 'Step',
    prev: 'Back',
    next: 'Next',
    play: 'Auto-play',
    pause: 'Pause',
    onboard: 'built into the board',
    note: 'Schematic only: real positions on the board may differ slightly. Always follow the silk-screen labels.',
    pins: 'Pins used by your program',
    none: 'No pin-using blocks yet',
    conflict: 'Pin conflict! Several sensors use the same pin. Change a block’s pin or remove one.',
    ok: 'No pin conflicts',
    power: 'Before you start: seat the micro:bit firmly in the IoT:bit and power the board over USB.',
    usedBy: 'used by',
  },
};

function Diagram({ mod, step }: { mod: ModuleDef; step: number }) {
  const ports = mod.onboard ? [] : mod.ports;
  const first = ports[0] ? portPos(ports[0]) : null;
  const side = first ? (first.y < 200 ? 'top' : first.y > 200 && first.x > 156 ? 'bottom' : 'left') : null;
  const boxX = first ? (side === 'left' ? 16 : Math.min(520, Math.max(10, first.x - 40 + (ports.length > 1 ? 30 : 60)))) : 0;
  const boxY = side === 'top' ? 14 : side === 'bottom' ? 352 : 172;
  const boxW = 84;
  const boxH = 34;
  const boxCx = boxX + boxW / 2;
  const boxCy = boxY + boxH / 2;

  const cablePath = (p: Pt) => {
    if (side === 'top') return `M ${boxCx} ${boxY + boxH} C ${boxCx} ${p.y - 24}, ${p.x} ${boxY + boxH + 6}, ${p.x} ${p.y - 8}`;
    if (side === 'bottom') return `M ${boxCx} ${boxY} C ${boxCx} ${p.y + 30}, ${p.x} ${boxY - 6}, ${p.x} ${p.y + 8}`;
    return `M ${boxX + boxW} ${boxCy} C ${boxX + boxW + 30} ${boxCy}, ${p.x - 40} ${p.y}, ${p.x - 8} ${p.y}`;
  };

  const onboardSpot: Record<string, Pt> = { rtc: { x: 172, y: 268 }, buzzer: { x: 468, y: 150 }, esp8266: { x: 380, y: 275 } };
  const spot = mod.onboard ? onboardSpot[mod.id] : null;

  return (
    <svg viewBox="0 0 640 400" className="wire-svg" role="img" aria-label="IoT:bit wiring diagram">
      <rect x="140" y="80" width="360" height="240" rx="14" className="w-board" />
      <rect x="200" y="140" width="240" height="110" rx="8" className="w-mb" />
      <text x="320" y="200" textAnchor="middle" className="w-label">micro:bit</text>
      <rect x="494" y="176" width="24" height="48" rx="4" className="w-part" />
      <text x="506" y="244" textAnchor="middle" className="w-small">USB</text>
      <rect x="142" y="170" width="28" height="60" rx="4" className="w-part" />
      <text x="156" y="254" textAnchor="middle" className="w-small">IIC</text>
      <circle cx="172" cy="268" r="16" className={`w-part ${mod.id === 'rtc' ? 'w-hot' : ''}`} />
      <text x="172" y="272" textAnchor="middle" className="w-small">RTC</text>
      <circle cx="468" cy="150" r="14" className={`w-part ${mod.id === 'buzzer' ? 'w-hot' : ''}`} />
      <text x="468" y="154" textAnchor="middle" className="w-small">P0</text>
      <rect x="330" y="262" width="100" height="26" rx="4" className={`w-part ${mod.id === 'esp8266' ? 'w-hot' : ''}`} />
      <text x="380" y="279" textAnchor="middle" className="w-small">WiFi</text>

      {[...TOP, ...BOTTOM].map((p) => {
        const pos = portPos(p)!;
        const active = ports.includes(p);
        return (
          <g key={p}>
            <rect x={pos.x - 20} y={pos.y - 9} width="40" height="18" rx="3" className={`w-port ${active ? 'w-active' : ''} ${active && step >= 2 ? 'w-done' : ''}`} />
            <text x={pos.x} y={pos.y + 4} textAnchor="middle" className="w-small">{p}</text>
          </g>
        );
      })}

      {first && (
        <g>
          <rect x={boxX} y={boxY} width={boxW} height={boxH} rx="8" className="w-module" />
          <text x={boxCx} y={boxCy + 4} textAnchor="middle" className="w-small">{mod.id}</text>
          {step >= 1 &&
            ports.map((p) => {
              const pos = portPos(p);
              return pos ? <path key={`${mod.id}-${p}-${step}`} d={cablePath(pos)} pathLength="100" className="w-cable" /> : null;
            })}
        </g>
      )}
      {spot && step >= 1 && <circle cx={spot.x} cy={spot.y} r="26" className="w-ring" />}
    </svg>
  );
}

interface Props {
  lang: Lang;
  pins: PinUse[];
  used: string[];
  focus?: ModuleId;
}

export default function WiringPanel({ lang, pins, used, focus }: Props) {
  const u = UI[lang];
  const [sel, setSel] = useState<ModuleId>(focus ?? 'soil');
  const [step, setStep] = useState(0);
  const [play, setPlay] = useState(false);
  const mod = moduleById(sel);

  useEffect(() => {
    if (focus) {
      setSel(focus);
      setStep(0);
    }
  }, [focus]);

  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => setStep((s) => (s >= 2 ? 0 : s + 1)), 2600);
    return () => clearInterval(id);
  }, [play]);

  const conflicts = useMemo(() => {
    const by = new Map<string, Set<string>>();
    for (const p of pins) {
      // modules sharing one port are conflicting unless they are the same block type
      const set = by.get(p.pin) ?? new Set<string>();
      set.add(p.module);
      by.set(p.pin, set);
    }
    return [...by.entries()].map(([pin, mods]) => ({ pin, mods: [...mods], clash: mods.size > 1 }));
  }, [pins]);
  const hasConflict = conflicts.some((c) => c.clash);

  const usedMods = new Set(MODULES.filter((m) => m.blocks.some((b) => used.includes(b))).map((m) => m.id));

  return (
    <div className="panel wiring">
      <h3>{u.title}</h3>
      <p className="hint">{u.power}</p>
      <div className="chips" role="group" aria-label={u.pick}>
        {MODULES.map((m) => (
          <button key={m.id} className={`chip ${sel === m.id ? 'on' : ''} ${usedMods.has(m.id) ? 'used' : ''}`} onClick={() => { setSel(m.id); setStep(0); }}>
            {m.name[lang]}
          </button>
        ))}
      </div>

      <Diagram mod={mod} step={step} />

      <div className="stepbox">
        <div className="step-head">
          <strong>{mod.name[lang]}</strong>
          <span>
            {u.step} {step + 1}/3 {mod.onboard ? `· ${u.onboard}` : `· ${mod.ports.join(' + ')}`}
          </span>
        </div>
        <p>{mod.steps[step][lang]}</p>
        <div className="row">
          <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>{u.prev}</button>
          <button onClick={() => setStep((s) => Math.min(2, s + 1))} disabled={step === 2}>{u.next}</button>
          <button onClick={() => setPlay((p) => !p)}>{play ? u.pause : u.play}</button>
        </div>
      </div>
      <p className="hint">{u.note}</p>

      <h4>{u.pins}</h4>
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
    </div>
  );
}
