import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Lang } from '../i18n';
import { OLED_COLS, OLED_ROWS, SCENARIOS, SENSORS, type Sim, type SensorId } from './runtime';

const T = {
  th: {
    run: 'เริ่ม', stop: 'หยุด', restart: 'เริ่มใหม่', speed: 'ความเร็ว', scenario: 'สถานการณ์', sensors: 'เซนเซอร์จำลอง',
    oled: 'จอ OLED', servo: 'เซอร์โว', iot: 'SmartIoT (จำลอง)', charts: 'กราฟค่าเซนเซอร์', time: 'เวลาจำลอง',
    empty2: 'ลากบล็อกมาต่อกันก่อน แล้วกดเริ่ม', changed: 'โค้ดมีการเปลี่ยนแปลง กดเริ่มใหม่เพื่อดูผล',
    loop: 'โปรแกรมวนซ้ำโดยไม่มีการหยุดรอ ให้เพิ่มบล็อก "หยุดรอ" ในลูป', err: 'เกิดข้อผิดพลาด', tone: 'เสียง', noIot: 'ยังไม่มีการส่งข้อมูล',
    sc_manual: 'ปรับเอง', sc_dry: 'ดินแห้งลงเรื่อย ๆ', sc_wetting: 'รดน้ำ ดินเปียกขึ้น', sc_tank: 'น้ำในถังหมดลง',
    sc_intruder: 'มีผู้บุกรุกเดินเข้า-ออก', sc_hotday: 'วันที่อากาศร้อนขึ้น',
    soil: 'ความชื้นดิน', water: 'ระดับน้ำ', light: 'แสง', noise: 'เสียง', dust: 'ฝุ่น', distance: 'ระยะทาง', pir: 'PIR (เคลื่อนไหว)',
    temperature: 'อุณหภูมิ', humidity: 'ความชื้นอากาศ', pressure: 'ความกดอากาศ',
  },
  en: {
    run: 'Start', stop: 'Stop', restart: 'Restart', speed: 'Speed', scenario: 'Scenario', sensors: 'Virtual sensors',
    oled: 'OLED display', servo: 'Servo', iot: 'SmartIoT (simulated)', charts: 'Sensor charts', time: 'Sim time',
    empty2: 'Snap some blocks together, then press Start', changed: 'Code changed. Press Restart to see the result.',
    loop: 'The program loops without pausing. Add a "pause" block inside the loop.', err: 'Error', tone: 'Sound', noIot: 'Nothing uploaded yet',
    sc_manual: 'Manual', sc_dry: 'Soil keeps drying', sc_wetting: 'Watering: soil getting wet', sc_tank: 'Tank draining',
    sc_intruder: 'Intruder comes and goes', sc_hotday: 'A day getting hotter',
    soil: 'Soil moisture', water: 'Water level', light: 'Light', noise: 'Noise', dust: 'Dust', distance: 'Distance', pir: 'PIR (motion)',
    temperature: 'Temperature', humidity: 'Humidity', pressure: 'Pressure',
  },
} as const;

const USED_BY: Record<SensorId, string> = {
  soil: 's_soil', water: 's_water', light: 's_light', noise: 's_noise', dust: 's_dust', distance: 's_sonar',
  pir: 's_pir', temperature: 's_bme', humidity: 's_bme', pressure: 's_bme',
};

function Spark({ data, min, max }: { data: number[]; min: number; max: number }) {
  if (data.length < 2) return <svg viewBox="0 0 120 30" className="spark" />;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * 118 + 1},${28 - ((v - min) / (max - min || 1)) * 26}`)
    .join(' ');
  return (
    <svg viewBox="0 0 120 30" className="spark" preserveAspectRatio="none">
      <polyline points={pts} fill="none" stroke="var(--brand)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Section({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="sec" open={open}>
      <summary>{title}</summary>
      <div className="sec-body">{children}</div>
    </details>
  );
}

interface Props {
  sim: Sim;
  lang: Lang;
  simCode: string;
  used: string[];
}

/** MakeCode-style simulator column: board + start/stop on top, collapsible parts below. */
export default function SimPanel({ sim, lang, simCode, used }: Props) {
  const t = T[lang];
  useSyncExternalStore(sim.subscribe, sim.getVersion);
  const s = sim.state;
  const [speed, setSpeed] = useState(1);
  const [hist, setHist] = useState<Record<string, number[]>>({});
  // a new run (from this panel or the bottom bar) starts with empty charts
  useEffect(() => {
    setHist({});
  }, [sim.runs]);
  const [scenarioId, setScenarioId] = useState('manual');

  useEffect(() => {
    sim.speed = speed;
  }, [sim, speed]);

  useEffect(() => {
    if (!s.running) return;
    const id = setInterval(() => {
      setHist((h) => {
        const n: Record<string, number[]> = {};
        for (const d of SENSORS) n[d.id] = [...(h[d.id] ?? []), sim.state.sensors[d.id]].slice(-60);
        return n;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [s.running, sim]);

  const run = () => {
    void sim.start(simCode);
    sim.speed = speed;
    sim.startDriver();
  };
  const stop = () => sim.stop();

  const servoPins = Object.keys(s.servos);
  const oled = s.oled.slice(-OLED_ROWS);
  const errText = s.error === 'loop-without-pause' ? t.loop : s.error;
  const usesOled = used.some((u) => u.startsWith('o_oled'));
  const usesIot = used.some((u) => u.startsWith('i_'));
  const usedSensors = SENSORS.filter((d) => used.includes(USED_BY[d.id]));

  return (
    <div className="simcol">
      <div className={`board-card ${!simCode && !s.running ? "is-empty" : ""}`} aria-disabled={!simCode && !s.running}>
        <svg viewBox="0 0 220 170" className="mb-svg" role="img" aria-label="micro:bit">
          <rect x="4" y="4" width="212" height="162" rx="14" className="mb-body" />
          {s.leds.map((row, y) =>
            row.map((on, x) => (
              <rect key={`${x}-${y}`} x={56 + x * 22} y={22 + y * 22} width="14" height="14" rx="3" className={on ? 'led on' : 'led'} />
            )),
          )}
          <g className="btn-g" onClick={() => sim.pressButton('A')} role="button" aria-label="Button A" tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && sim.pressButton('A')}>
            <circle cx="26" cy="86" r="14" className="mb-btn" />
            <text x="26" y="91" textAnchor="middle" className="mb-t">A</text>
          </g>
          <g className="btn-g" onClick={() => sim.pressButton('B')} role="button" aria-label="Button B" tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && sim.pressButton('B')}>
            <circle cx="194" cy="86" r="14" className="mb-btn" />
            <text x="194" y="91" textAnchor="middle" className="mb-t">B</text>
          </g>
          <text x="110" y="150" textAnchor="middle" className="mb-t">{s.text || ' '}</text>
        </svg>

        <div className="sim-controls">
          <button className={`round ${s.running ? 'stop' : 'go'}`} onClick={s.running ? stop : run}
            disabled={!simCode && !s.running} title={s.running ? t.stop : t.run} aria-label={s.running ? t.stop : t.run}>
            {s.running ? '■' : '▶'}
          </button>
          <button className="round" onClick={run} disabled={!simCode} title={t.restart} aria-label={t.restart}>↻</button>
          <label className="inline">
            <span className="sr">{t.speed}</span>
            <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label={t.speed}>
              {[1, 5, 20, 100].map((x) => <option key={x} value={x}>{x}×</option>)}
            </select>
          </label>
          <span className="muted small time">{(s.time / 1000).toFixed(1)} s</span>
        </div>
        <div className="muted small center">{t.tone}: {s.tone ? `♪ ${s.tone} Hz` : '—'}</div>
        {!simCode && <div className="hint center">{t.empty2}</div>}
        {s.running && sim.ranCode !== null && sim.ranCode !== simCode && <div className="warn">{t.changed}</div>}
        {errText && <div className="warn err">{t.err}: {errText}</div>}
      </div>

      <div className="sim-sections">
        {(usesOled || s.oledOn) && (
          <Section title={t.oled} open>
            <pre className="oled" aria-label="OLED">
              {s.oledOn ? Array.from({ length: OLED_ROWS }, (_, i) => (oled[i] ?? '').padEnd(OLED_COLS, ' ')).join('\n') : ''}
            </pre>
          </Section>
        )}

        {(servoPins.length > 0 || used.includes('o_servo')) && (
          <Section title={t.servo} open>
            <div className="servos">
              {(servoPins.length ? servoPins : ['P10']).map((p) => {
                const deg = s.servos[p] ?? 0;
                return (
                  <div key={p} className="servo">
                    <svg viewBox="0 0 100 60" className="servo-svg">
                      <path d="M 10 55 A 40 40 0 0 1 90 55" className="dial" />
                      <line x1="50" y1="55" x2={50 - 38 * Math.cos((deg * Math.PI) / 180)} y2={55 - 38 * Math.sin((deg * Math.PI) / 180)} className="needle" />
                    </svg>
                    <div className="small">{p}: {Math.round(deg)}°</div>
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {(usesIot || s.iotLog.length > 0) && (
          <Section title={t.iot} open>
            <pre className="log">{s.iotLog.length ? s.iotLog.join('\n') : t.noIot}</pre>
          </Section>
        )}

        <Section title={t.sensors} open>
          <select
            className="wide-select"
            value={scenarioId}
            onChange={(e) => {
              setScenarioId(e.target.value);
              sim.scenario = SCENARIOS.find((x) => x.id === e.target.value) ?? SCENARIOS[0];
            }}
            aria-label={t.scenario}
          >
            {SCENARIOS.map((x) => <option key={x.id} value={x.id}>{t.scenario}: {t[`sc_${x.id}` as keyof typeof t]}</option>)}
          </select>
          {SENSORS.map((d) => (
            <label key={d.id} className={`sensor ${used.includes(USED_BY[d.id]) ? 'used' : ''}`}>
              <span>{t[d.id as keyof typeof t]}</span>
              {d.id === 'pir' ? (
                <input type="checkbox" checked={s.sensors.pir >= 1} onChange={(e) => sim.setSensor('pir', e.target.checked ? 1 : 0)} />
              ) : (
                <input type="range" min={d.min} max={d.max} step={d.step} value={s.sensors[d.id]} onChange={(e) => sim.setSensor(d.id, Number(e.target.value))} />
              )}
              <output>{d.id === 'pir' ? (s.sensors.pir >= 1 ? 'ON' : 'OFF') : `${Math.round(s.sensors[d.id] * 10) / 10} ${d.unit}`}</output>
            </label>
          ))}
        </Section>

        {usedSensors.length > 0 && (
          <Section title={t.charts}>
            <div className="charts">
              {usedSensors.map((d) => (
                <div key={d.id} className="chart">
                  <span className="small">{t[d.id as keyof typeof t]}</span>
                  <Spark data={hist[d.id] ?? []} min={d.min} max={d.max} />
                </div>
              ))}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}
