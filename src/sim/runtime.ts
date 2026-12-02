/**
 * Virtual micro:bit + IoT:bit kit. Programs are async JS generated from the blocks.
 * Time is virtual (a priority queue of timers) so the UI can run at 1x..100x and lessons can be
 * checked instantly and deterministically.
 */

export type SensorId =
  | 'soil' | 'water' | 'light' | 'noise' | 'dust' | 'distance' | 'pir' | 'temperature' | 'humidity' | 'pressure';

export interface SensorDef {
  id: SensorId;
  min: number;
  max: number;
  step: number;
  dflt: number;
  unit: string;
}

export const SENSORS: SensorDef[] = [
  { id: 'soil', min: 0, max: 100, step: 1, dflt: 60, unit: '%' },
  { id: 'water', min: 0, max: 100, step: 1, dflt: 80, unit: '%' },
  { id: 'light', min: 0, max: 100, step: 1, dflt: 50, unit: '%' },
  { id: 'noise', min: 30, max: 110, step: 1, dflt: 40, unit: 'dB' },
  { id: 'dust', min: 0, max: 300, step: 1, dflt: 20, unit: 'µg/m³' },
  { id: 'distance', min: 2, max: 400, step: 1, dflt: 150, unit: 'cm' },
  { id: 'pir', min: 0, max: 1, step: 1, dflt: 0, unit: '' },
  { id: 'temperature', min: 0, max: 50, step: 0.5, dflt: 28, unit: '°C' },
  { id: 'humidity', min: 0, max: 100, step: 1, dflt: 65, unit: '%' },
  { id: 'pressure', min: 950, max: 1050, step: 1, dflt: 1008, unit: 'hPa' },
];

export const OLED_COLS = 16;
export const OLED_ROWS = 8;

export interface SimState {
  running: boolean;
  error: string | null;
  time: number; // virtual ms since start
  leds: boolean[][];
  text: string; // what the 5x5 display is scrolling
  oled: string[];
  oledOn: boolean;
  servos: Record<string, number>;
  tone: number; // Hz, 0 = silent
  wifi: boolean;
  connected: boolean;
  iotLog: string[];
  uploads: number[][];
  sensors: Record<SensorId, number>;
  beeps: number; // count of tones played (for lesson checks)
}

class StopError extends Error {}

const flush = async () => {
  for (let i = 0; i < 40; i++) await Promise.resolve();
};

const emptyLeds = () => Array.from({ length: 5 }, () => Array<boolean>(5).fill(false));

// 5x5 digit font (rows of 5 chars)
const FONT: Record<string, string[]> = {
  '0': ['01110', '10001', '10001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '01110'],
  '2': ['11110', '00001', '01110', '10000', '11111'],
  '3': ['11110', '00001', '00110', '00001', '11110'],
  '4': ['10010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '11110'],
  '6': ['01110', '10000', '11110', '10001', '01110'],
  '7': ['11111', '00010', '00100', '01000', '01000'],
  '8': ['01110', '10001', '01110', '10001', '01110'],
  '9': ['01110', '10001', '01111', '00001', '01110'],
  '-': ['00000', '00000', '01110', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00100'],
};

export interface Scenario {
  id: string;
  /** called as virtual time advances; may change sensor values */
  step: (s: Sim, tSec: number) => void;
}

export const SCENARIOS: Scenario[] = [
  { id: 'manual', step: () => undefined },
  { id: 'dry', step: (s, t) => s.setSensor('soil', Math.max(5, 70 - t * 2)) },
  { id: 'wetting', step: (s, t) => s.setSensor('soil', Math.min(90, 10 + t * 4)) },
  { id: 'tank', step: (s, t) => s.setSensor('water', Math.max(0, 90 - t * 3)) },
  {
    id: 'intruder',
    step: (s, t) => {
      const near = Math.floor(t / 6) % 2 === 1;
      s.setSensor('pir', near ? 1 : 0);
      s.setSensor('distance', near ? 20 : 180);
    },
  },
  {
    id: 'hotday',
    step: (s, t) => {
      s.setSensor('temperature', 26 + Math.min(12, t * 0.4));
      s.setSensor('light', Math.min(100, 40 + t * 2));
    },
  },
];

export class Sim {
  state!: SimState;
  version = 0;
  private listeners = new Set<() => void>();
  private runId = 0;
  private timers: { t: number; seq: number; res: () => void }[] = [];
  private seq = 0;
  private lastTickTime = -1;
  private tickCount = 0;
  private buttonHandlers: Record<string, (() => Promise<void>)[]> = {};
  private rtcBase = 0; // minutes at time rtcSetAt
  private rtcSetAt = 0;
  private rng = 12345;
  scenario: Scenario = SCENARIOS[0];
  /** code of the current run (UI shows a hint when the blocks changed afterwards) */
  ranCode: string | null = null;
  runs = 0;
  private driver: ReturnType<typeof setInterval> | null = null;
  speed = 1;

  constructor() {
    this.resetState();
  }

  /* ---------- state ---------- */
  private resetState(keepSensors?: Record<SensorId, number>) {
    const sensors = keepSensors ?? (Object.fromEntries(SENSORS.map((d) => [d.id, d.dflt])) as Record<SensorId, number>);
    this.state = {
      running: false, error: null, time: 0, leds: emptyLeds(), text: '', oled: [''], oledOn: false,
      servos: {}, tone: 0, wifi: false, connected: false, iotLog: [], uploads: [], sensors, beeps: 0,
    };
    this.timers = [];
    this.buttonHandlers = {};
    this.rtcBase = 0;
    this.rtcSetAt = 0;
    this.lastTickTime = -1;
    this.tickCount = 0;
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getVersion = () => this.version;
  private notify() {
    this.version++;
    this.listeners.forEach((l) => l());
  }

  setSensor(id: SensorId, value: number) {
    this.state.sensors[id] = value;
    this.notify();
  }

  /* ---------- scheduler ---------- */
  private sleepVirtual(ms: number) {
    return new Promise<void>((res) => {
      this.timers.push({ t: this.state.time + Math.max(0, ms), seq: this.seq++, res });
    });
  }

  async advance(dt: number) {
    const target = this.state.time + dt;
    for (;;) {
      await flush();
      let idx = -1;
      for (let i = 0; i < this.timers.length; i++) {
        const c = this.timers[i];
        if (idx < 0 || c.t < this.timers[idx].t || (c.t === this.timers[idx].t && c.seq < this.timers[idx].seq)) idx = i;
      }
      if (idx < 0 || this.timers[idx].t > target) break;
      const [tm] = this.timers.splice(idx, 1);
      this.state.time = tm.t;
      tm.res();
    }
    await flush();
    this.state.time = target;
    this.scenario.step(this, target / 1000);
    this.notify();
  }

  /* ---------- program lifecycle ---------- */
  async start(simCode: string) {
    this.stop();
    this.ranCode = simCode;
    this.runs++;
    const keep = { ...this.state.sensors };
    this.resetState(keep);
    this.state.running = true;
    const id = ++this.runId;
    this.notify();
    let fn: (rt: Sim) => Promise<void>;
    try {
      const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (a: string, b: string) => (rt: Sim) => Promise<void>;
      fn = new AsyncFunction('rt', simCode);
    } catch (e) {
      this.fail(e);
      return;
    }
    void this.task(id, () => fn(this));
  }

  /** run `body` as a concurrent task of run `id`; errors stop the program */
  private async task(id: number, body: () => Promise<void>) {
    try {
      await body();
    } catch (e) {
      if (e instanceof StopError || id !== this.runId) return;
      this.fail(e);
    }
  }

  private fail(e: unknown) {
    this.state.error = e instanceof Error ? e.message : String(e);
    this.state.running = false;
    this.runId++;
    this.stopDriver();
    this.notify();
  }

  stop() {
    this.runId++;
    this.state.running = false;
    this.state.tone = 0;
    this.timers = [];
    this.stopDriver();
    this.notify();
  }

  /** real-time driver for the UI */
  startDriver() {
    if (this.driver) return;
    let last = performance.now();
    let busy = false;
    this.driver = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) * this.speed;
      last = now;
      if (busy) return;
      busy = true;
      void this.advance(dt).finally(() => (busy = false));
    }, 50);
  }
  stopDriver() {
    if (this.driver) clearInterval(this.driver);
    this.driver = null;
  }

  /** deterministic run for lessons: returns after `ms` of virtual time */
  async runHeadless(simCode: string, plan: (sim: Sim) => Promise<void>) {
    await this.start(simCode);
    this.stopDriver();
    await plan(this);
    const result = { ...this.state, oled: [...this.state.oled] };
    this.stop();
    return result;
  }

  /* ---------- API used by generated code ---------- */
  async tick() {
    if (this.state.time !== this.lastTickTime) {
      this.lastTickTime = this.state.time;
      this.tickCount = 0;
    }
    if (++this.tickCount > 20000) throw new Error('loop-without-pause');
    await Promise.resolve();
  }

  async pause(ms: number) {
    const id = this.runId;
    await this.sleepVirtual(Number(ms) || 0);
    if (id !== this.runId) throw new StopError();
  }

  forever(fn: () => Promise<void>) {
    const id = this.runId;
    void this.task(id, async () => {
      while (id === this.runId) {
        await fn();
        await this.pause(20);
      }
    });
  }

  onButton(btn: string, fn: () => Promise<void>) {
    (this.buttonHandlers[btn] ??= []).push(fn);
  }

  pressButton(btn: 'A' | 'B' | 'AB') {
    if (!this.state.running) return;
    const id = this.runId;
    for (const fn of this.buttonHandlers[btn] ?? []) void this.task(id, fn);
  }

  randint(a: number, b: number) {
    this.rng = (this.rng * 1664525 + 1013904223) % 4294967296;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    return lo + Math.floor((this.rng / 4294967296) * (hi - lo + 1));
  }

  async show(text: string) {
    const id = this.runId;
    this.state.text = text;
    this.notify();
    for (const ch of text) {
      const glyph = FONT[ch];
      this.state.leds = glyph ? glyph.map((r) => [...r].map((c) => c === '1')) : emptyLeds();
      this.notify();
      await this.pause(400);
      if (id !== this.runId) return;
    }
    this.state.leds = emptyLeds();
    this.notify();
  }
  showLeds(bits: string) {
    this.state.leds = Array.from({ length: 5 }, (_, y) => Array.from({ length: 5 }, (_, x) => bits[y * 5 + x] === '1'));
    this.state.text = '';
    this.notify();
  }
  clearLeds() {
    this.state.leds = emptyLeds();
    this.state.text = '';
    this.notify();
  }

  async beep(freq: number, ms: number) {
    this.state.tone = freq;
    this.state.beeps++;
    this.notify();
    await this.pause(ms);
    this.state.tone = 0;
    this.notify();
  }

  read(id: SensorId): number | boolean {
    const v = this.state.sensors[id];
    return id === 'pir' ? v >= 1 : v;
  }

  /* OLED: 16 columns x 8 rows text model */
  oledInit() {
    this.state.oledOn = true;
    this.oledClear();
  }
  oledClear() {
    this.state.oled = [''];
    this.notify();
  }
  oledString(s: string) {
    this.state.oledOn = true;
    const lines = this.state.oled;
    for (const ch of String(s)) {
      if (lines[lines.length - 1].length >= OLED_COLS) lines.push('');
      lines[lines.length - 1] += ch;
    }
    while (lines.length > OLED_ROWS) lines.shift();
    this.notify();
  }
  oledNumber(n: number) {
    this.oledString(String(Math.round(n * 100) / 100));
  }
  oledNewLine() {
    this.state.oled.push('');
    while (this.state.oled.length > OLED_ROWS) this.state.oled.shift();
    this.notify();
  }

  servo(pin: string, deg: number) {
    this.state.servos[pin] = Math.max(0, Math.min(180, Number(deg) || 0));
    this.notify();
  }

  rtcSet(h: number, m: number) {
    this.rtcBase = (((Number(h) || 0) * 60 + (Number(m) || 0)) % 1440 + 1440) % 1440;
    this.rtcSetAt = this.state.time;
  }
  private rtcMinutes() {
    return Math.floor(this.rtcBase + (this.state.time - this.rtcSetAt) / 60000) % 1440;
  }
  rtcHour() {
    return Math.floor(this.rtcMinutes() / 60);
  }
  rtcMinute() {
    return this.rtcMinutes() % 60;
  }

  /* IoT (simulated) */
  private log(line: string) {
    this.state.iotLog = [...this.state.iotLog.slice(-49), `[${(this.state.time / 1000).toFixed(1)}s] ${line}`];
    this.notify();
  }
  async wifi(ssid: string, _pass: string) {
    this.log(`WiFi: connecting to "${ssid}" ...`);
    await this.pause(1500);
    this.state.wifi = true;
    this.log('WiFi: connected');
  }
  async smartiot(token: string, topic: string) {
    if (!this.state.wifi) {
      this.log('SmartIoT: error - WiFi is not connected');
      return;
    }
    this.log(`SmartIoT: connecting topic "${topic}" (token ${token ? token.slice(0, 4) + '…' : 'empty'})`);
    await this.pause(1000);
    this.state.connected = true;
    this.log('SmartIoT: connected');
  }
  async upload(d: number[]) {
    if (!this.state.connected) {
      this.log('SmartIoT: upload failed - not connected');
      return;
    }
    this.state.uploads = [...this.state.uploads, d];
    this.log(`SmartIoT: upload ${d.map((x, i) => `d${i + 1}=${Math.round(x * 100) / 100}`).join(' ')}`);
    await this.pause(300);
  }
  iotConnected() {
    return this.state.connected;
  }
}
