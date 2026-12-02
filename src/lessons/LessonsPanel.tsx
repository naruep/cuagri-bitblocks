import { useState } from 'react';
import type { Lang } from '../i18n';
import { LESSONS, type Lesson } from './lessons';
import { runLessonChecks, type CheckResult } from './runner';
import type { ModuleId } from '../wiring/modules';

const T = {
  th: {
    title: 'บทเรียนโปรเจกต์เกษตร', start: 'เริ่มบทเรียนนี้ (โหลดบล็อกเริ่มต้น)', check: 'ตรวจงาน', hint: 'คำแนะนำ', solution: 'ดูเฉลย',
    wiring: 'ดูวิธีต่อสาย', goal: 'เป้าหมาย', pass: 'ผ่านทุกข้อ! ยอดเยี่ยม', notYet: 'ยังไม่ครบ ลองแก้บล็อกแล้วตรวจอีกครั้ง',
    confirmLoad: 'โหลดบทเรียนจะแทนที่บล็อกปัจจุบัน ต้องการต่อหรือไม่?', confirmSol: 'โหลดเฉลยจะแทนที่บล็อกปัจจุบัน ต้องการต่อหรือไม่?',
    done: 'ผ่านแล้ว', empty: 'ยังไม่มีโปรแกรมให้ตรวจ', err: 'เกิดข้อผิดพลาด',
  },
  en: {
    title: 'Agriculture project lessons', start: 'Start this lesson (load starter blocks)', check: 'Check my work', hint: 'Hint', solution: 'Show solution',
    wiring: 'Wiring guide', goal: 'Goal', pass: 'All checks passed! Great job', notYet: 'Not yet. Adjust your blocks and check again.',
    confirmLoad: 'Loading the lesson replaces your current blocks. Continue?', confirmSol: 'Loading the solution replaces your current blocks. Continue?',
    done: 'Done', empty: 'No program to check yet', err: 'Error',
  },
} as const;

const KEY = 'cuagri.done';
const loadDone = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
};

interface Props {
  lang: Lang;
  simCode: string;
  onLoad: (json: object) => void;
  onWiring: (id: ModuleId | undefined) => void;
}

export default function LessonsPanel({ lang, simCode, onLoad, onWiring }: Props) {
  const t = T[lang];
  const [sel, setSel] = useState<Lesson>(LESSONS[0]);
  const [res, setRes] = useState<CheckResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [done, setDone] = useState<string[]>(loadDone);

  const pick = (l: Lesson) => {
    setSel(l);
    setRes(null);
    setShowHint(false);
  };

  const check = async () => {
    const r = await runLessonChecks(sel, simCode);
    setRes(r);
    if (r.results.every(Boolean) && !r.error) {
      const next = [...new Set([...done, sel.id])];
      setDone(next);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    }
  };

  const passed = res && res.results.every(Boolean) && !res.error;

  return (
    <div className="panel lessons">
      <h3>{t.title}</h3>
      <ol className="lesson-list">
        {LESSONS.map((l) => (
          <li key={l.id}>
            <button className={`lesson-btn ${sel.id === l.id ? 'on' : ''}`} onClick={() => pick(l)}>
              <span>{l.title[lang]}</span>
              {done.includes(l.id) && <span className="badge">✓ {t.done}</span>}
            </button>
          </li>
        ))}
      </ol>

      <div className="card">
        <div className="card-title">{sel.title[lang]}</div>
        <p><strong>{t.goal}:</strong> {sel.goal[lang]}</p>
        <div className="row">
          <button className="primary" onClick={() => window.confirm(t.confirmLoad) && (onLoad(sel.starter), setRes(null))}>{t.start}</button>
          {sel.parts.length > 0 && <button onClick={() => onWiring(sel.parts[0])}>{t.wiring}</button>}
        </div>
        <div className="row">
          <button onClick={() => setShowHint((h) => !h)}>{t.hint}</button>
          <button onClick={() => window.confirm(t.confirmSol) && (onLoad(sel.solution), setRes(null))}>{t.solution}</button>
        </div>
        {showHint && <div className="hint">{sel.hint[lang]}</div>}

        <div className="row">
          <button className="primary" onClick={check} disabled={!simCode}>{t.check}</button>
          {!simCode && <span className="muted small">{t.empty}</span>}
        </div>
        <ul className="checks">
          {sel.checks.map((c, i) => (
            <li key={i} className={res ? (res.results[i] ? 'pass' : 'fail') : ''}>
              <span aria-hidden>{res ? (res.results[i] ? '✔' : '✘') : '○'}</span> {c[lang]}
            </li>
          ))}
        </ul>
        {res?.error && <div className="warn err">{t.err}: {res.error}</div>}
        {res && <div className={passed ? 'okbox' : 'warn'}>{passed ? t.pass : t.notYet}</div>}
      </div>
    </div>
  );
}
