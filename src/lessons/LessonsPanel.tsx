import { askConfirm } from '../dialog';
import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../i18n';
import { CHALLENGES, LESSON_PREVIEWS, LESSONS, lessonById, loadLessonState, saveLessonState, type Lesson } from './lessons';
import { FAILS_TO_UNLOCK, checkCounts, failedChecks, passedChallenges, runLessonChecks, type CheckResult } from './runner';
import { CAT, type CatId } from '../blocks/categories';
import { moduleById, type ModuleId } from '../wiring/modules';
import AnswerSteps from './AnswerSteps';

/** colour-code block / category names written in "quotes" with the same colour as their toolbox category */
const CAT_RULES: [RegExp, CatId][] = [
  [/oled/i, 'oled'],
  [/wifi|smartiot|iot/i, 'iot'],
  [/ความชื้นดิน|ระดับน้ำ|ระดับเสียง|noise|แสง|pir|อัลตราโซนิก|bme280|เซนเซอร์|soil|water|light|ultrasonic|sensors/i, 'sensors'],
  [/ส่งเสียง|ดนตรี|tone|music/i, 'music'],
  [/เซอร์โว|servo/i, 'servo'],
  [/เงื่อนไข|logic|ถ้า|^และ$|if|and|เปรียบเทียบ|compare|นอกเหนือ|else|^ทำ$|^do$/i, 'logic'],
  [/ปุ่ม|อินพุต|button|input/i, 'input'],
  [/ขั้นสูง|advanced/i, 'advanced'],
  [/ตัวแปร|variable|count|เปลี่ยนค่า/i, 'variables'],
];
const catOf = (name: string): CatId => CAT_RULES.find(([re]) => re.test(name))?.[1] ?? 'basic';
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/"([^"]+)"/).map((seg, i) =>
        i % 2 === 1
          ? <span key={i} className="bk" style={{ ['--bk' as string]: CAT[catOf(seg)] }}>{seg}</span>
          : <span key={i}>{seg}</span>,
      )}
    </>
  );
}

const T = {
  th: {
    goal: 'เป้าหมาย', parts: 'ใช้อุปกรณ์',
    steps: ['ต่อเซนเซอร์', 'เขียนบล็อก', 'ทดสอบ', 'ตรวจงาน'],
    s1: 'ดูว่าต้องต่อเซนเซอร์ตัวไหนเข้ากับพอร์ตใดของ IoT:bit', s1btn: 'ดูวิธีต่อเซนเซอร์', s1none: 'บทนี้ยังไม่ใช้เซนเซอร์ ข้ามไปขั้นต่อไปได้เลย',
    prep: 'เตรียมบอร์ดก่อน: ใส่ micro:bit ลงใน IoT:bit แล้วต่อสาย USB เข้าคอมพิวเตอร์',
    s2: 'กด "เริ่มบทเรียน" ด้านบนเพื่อโหลดบล็อกตั้งต้น แล้วทำตามลำดับนี้', s2btn: 'เริ่มบทเรียน',
    s3: 'รันในตัวจำลอง ลองปรับค่าเซนเซอร์หรือเลือกสถานการณ์ดูว่าโปรแกรมตอบสนองถูกไหม', s3btn: 'ทดสอบในตัวจำลอง',
    s4: 'ระบบจะลองโปรแกรมของคุณกับสถานการณ์เหล่านี้', s4btn: 'ตรวจงาน', s4empty: 'ยังไม่มีบล็อกให้ตรวจ',
    next: 'ถัดไป', help: 'ต้องการคำแนะนำ?', hintLabel: 'คำแนะนำ', solution: 'ยังไม่เข้าใจ? ดูเฉลย',
    confirmLoad: 'โหลดบล็อกตั้งต้นจะแทนที่บล็อกปัจจุบัน ต้องการต่อหรือไม่?',
    checking: 'กำลังตรวจ…', pass: 'ผ่านทุกข้อ! ยอดเยี่ยม',
    score: (n: number, ok: number, all: number) => `ตรวจครั้งที่ ${n} · ผ่าน ${ok} จาก ${all} ข้อ`,
    notYet: 'ยังไม่ครบ ลองแก้บล็อกแล้วตรวจอีกครั้ง', err: 'เกิดข้อผิดพลาด', nextLesson: 'บทถัดไป', done: 'ผ่านแล้ว', lesson: 'บทที่',
    lessons: 'บทเรียน', practice: 'ฝึกเอง', level: 'ระดับ', after: 'ทำหลังเรียนบทที่', startPractice: 'เริ่มทำโจทย์',
    practiceSteps: ['ต่อเซนเซอร์', 'เขียนบล็อกเอง', 'ตรวจงาน'],
    p2: 'กด "เริ่มทำโจทย์" ด้านบนเพื่อเปิดพื้นที่ว่าง แล้วต่อบล็อกเองทั้งหมด ลองรันในตัวจำลองได้ตลอด',
    confirmEmpty: 'เริ่มทำโจทย์จะลบบล็อกปัจจุบันทั้งหมด ต้องการต่อหรือไม่?', moreHint: 'ยังติดอยู่? คำแนะนำเพิ่ม', nextPractice: 'โจทย์ถัดไป',
    locked: 'เฉลยจะเปิดได้เมื่อกดตรวจงานแล้วยังไม่ผ่านครบ', times: 'ครั้ง', answer: 'เฉลย (อ่านแล้วต่อบล็อกเอง)',
  },
  en: {
    goal: 'Goal', parts: 'Parts',
    steps: ['Sensors', 'Build', 'Test', 'Check'],
    s1: 'See which sensor goes into which port of the IoT:bit', s1btn: 'Sensor wiring guide', s1none: 'No sensors in this lesson yet. Skip to the next step.',
    prep: 'Prepare the board first: seat the micro:bit in the IoT:bit and plug the USB cable into your computer.',
    s2: 'Press "Start lesson" above to load the starter blocks, then follow these steps', s2btn: 'Start lesson',
    s3: 'Run it in the simulator; change sensor values or pick a scenario and watch the response', s3btn: 'Test in simulator',
    s4: 'The app tries your program against these situations', s4btn: 'Check my work', s4empty: 'No blocks to check yet',
    next: 'Next', help: 'Need help?', hintLabel: 'Hint', solution: 'Still stuck? Show solution',
    confirmLoad: 'Loading the starter replaces your current blocks. Continue?',
    checking: 'Checking…', pass: 'All checks passed! Great job',
    score: (n: number, ok: number, all: number) => `Check #${n} · ${ok} of ${all} passed`,
    notYet: 'Not yet. Adjust your blocks and check again.', err: 'Error', nextLesson: 'Next lesson', done: 'Done', lesson: 'Lesson',
    lessons: 'Lessons', practice: 'Practice', level: 'Level', after: 'Try after lesson', startPractice: 'Start challenge',
    practiceSteps: ['Sensors', 'Build it yourself', 'Check'],
    p2: 'Press "Start challenge" above for an empty workspace, then build the whole program yourself. Run it in the simulator any time',
    confirmEmpty: 'Starting the challenge removes all your current blocks. Continue?', moreHint: 'Still stuck? One more hint', nextPractice: 'Next challenge',
    locked: 'The answer unlocks after this many unsuccessful checks:', times: '', answer: 'Answer (read it, then build it yourself)',
  },
} as const;

const DONE_KEY = 'cuagri.done';
const loadDone = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(DONE_KEY) ?? '[]');
  } catch {
    return [];
  }
};
/** the solution uses RTC / IoT blocks, which live in the collapsed "Advanced" group (the text boxes inside
 *  other blocks do not count) */
const needsAdvanced = (l: Lesson) => /"type":"(i_|t_rtc)/.test(JSON.stringify(l.solution));
const stripNumber = (s: string) => s.replace(/^\d+\.\s*/, '');

interface Props {
  lang: Lang;
  simCode: string;
  onLoad: (json: object, advanced?: boolean) => void;
  onWiring: (id: ModuleId | undefined, parts?: ModuleId[]) => void;
  /** open the simulator and run the current program */
  onTest: () => void;
}

export default function LessonsPanel({ lang, simCode, onLoad, onWiring, onTest }: Props) {
  const t = T[lang];
  const init = loadLessonState();
  const [id, setId] = useState(init.id);
  const [step, setStep] = useState(init.step);
  const [res, setRes] = useState<CheckResult | null>(null);
  /** 0 = closed, 1 = hint, 2 = second hint, 3 = answer (2 and 3: challenges only) */
  const [hints, setHints] = useState(0);
  const [done, setDone] = useState<string[]>(loadDone);
  const [checking, setChecking] = useState(false);
  /** bumped to drop a check that is still running */
  const runRef = useRef(0);
  const lesson: Lesson = lessonById(id) ?? LESSONS[0];
  const practice = lesson.practice;
  const group = practice ? CHALLENGES : LESSONS;
  const idx = group.indexOf(lesson);
  const nextLesson = group[idx + 1];
  // challenges have no separate "test" step: testing is part of building
  const stepIds = practice ? [0, 1, 3] : [0, 1, 2, 3];
  const stepLabels: readonly string[] = practice ? t.practiceSteps : t.steps;

  useEffect(() => saveLessonState(id, step), [id, step]);

  const clearResult = () => {
    runRef.current++;
    setRes(null);
    setChecking(false);
  };
  // an old result must not look like the verdict on blocks that have changed since
  useEffect(clearResult, [simCode]);

  const pick = (l: Lesson, at = 0) => {
    setId(l.id);
    setStep(at);
    clearResult();
    setHints(0);
  };

  /** where the other tab was left, so that a look at it and back does not lose the step */
  const left = useRef<{ lessons?: { id: string; step: number }; practice?: { id: string; step: number } }>({});
  const showGroup = (toPractice: boolean) => {
    if (toPractice === !!practice) return;
    left.current[practice ? 'practice' : 'lessons'] = { id, step };
    const back = left.current[toPractice ? 'practice' : 'lessons'];
    pick((back && lessonById(back.id)) || (toPractice ? CHALLENGES : LESSONS)[0], back?.step ?? 0);
  };
  const doneCount = LESSONS.filter((l) => done.includes(l.id)).length;
  const practiceCount = CHALLENGES.filter((l) => passedChallenges.has(l.id)).length;

  const check = async () => {
    const run = ++runRef.current;
    setRes(null);
    setChecking(true);
    // the simulator answers instantly: wait a moment so that checking the same blocks again is visible
    const [r] = await Promise.all([runLessonChecks(lesson, simCode), new Promise((ok) => setTimeout(ok, 500))]);
    if (run !== runRef.current) return;
    setChecking(false);
    checkCounts.set(lesson.id, (checkCounts.get(lesson.id) ?? 0) + 1);
    if (practice && (r.error || !r.results.every(Boolean))) failedChecks.set(lesson.id, (failedChecks.get(lesson.id) ?? 0) + 1);
    if (practice && !r.error && r.results.every(Boolean)) passedChallenges.add(lesson.id);
    setRes(r);
    // challenge passes last only until the page is reloaded: classroom computers are shared
    if (!practice && r.results.every(Boolean) && !r.error) {
      const next = [...new Set([...done, lesson.id])];
      setDone(next);
      try {
        localStorage.setItem(DONE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
    }
  };
  const passed = !!res && res.results.every(Boolean) && !res.error;
  // an old result is cleared when the blocks change, so simCode is the program that was checked
  const tip = res && !res.error ? lesson.tip?.(res.results, simCode) : null;
  const fails = failedChecks.get(lesson.id) ?? 0;

  // a plain function returning JSX (not a nested component): a nested component is a new type on every render,
  // so React would replace the button each time and swallow clicks while the simulator keeps re-rendering the app
  const startLesson = () => {
    void askConfirm('replace', practice ? t.confirmEmpty : t.confirmLoad).then((ok) => {
      if (ok) { onLoad(lesson.starter, needsAdvanced(lesson)); clearResult(); setStep(1); }
    });
  };

  const nextBtn = (to: number, filled = false) => (
    <button className={`stepnext ${filled ? 'filled' : ''}`} onClick={() => setStep(to)}>{t.next} ›</button>
  );

  const body = (i: number) => {
    switch (i) {
      case 0:
        return (
          <>
            {lesson.id === 'hello' && <p className="prep">🔌 {t.prep}</p>}
            <p>{lesson.parts.length ? t.s1 : t.s1none}</p>
            <div className="row">
              {lesson.parts.length > 0 && (
                <button className="primary" onClick={() => onWiring(lesson.parts[0], lesson.parts)}>🔌 {t.s1btn}</button>
              )}
              {/* filled only when the step has no action of its own, here or in its header */}
              {nextBtn(1, lesson.parts.length === 0)}
            </div>
          </>
        );
      case 1:
        if (practice) {
          return (
            <>
              <p><Rich text={t.p2} /></p>
              <div className="row">
                <button className="primary" onClick={() => { onTest(); }} disabled={!simCode}>▶ {t.s3btn}</button>
                {nextBtn(3)}
              </div>
            </>
          );
        }
        return (
          <>
            <p><Rich text={t.s2} /></p>
            <ol className="cstep">
              {lesson.build.map((b, k) => (
                <li key={k}><span className="cnum">{k + 1}</span><span><Rich text={b[lang]} /></span></li>
              ))}
            </ol>
            <div className="row">
              {nextBtn(2)}
            </div>
          </>
        );
      case 2:
        return (
          <>
            <p>{t.s3}</p>
            <div className="row">
              <button className="primary" onClick={() => { onTest(); }} disabled={!simCode}>▶ {t.s3btn}</button>
              {nextBtn(3)}
            </div>
          </>
        );
      default:
        return (
          <>
            <p>{t.s4}</p>
            <ul className="checks big">
              {lesson.checks.map((c, k) => (
                <li key={k} className={res ? (res.results[k] ? 'pass' : 'fail') : ''}>
                  <span className="mark" aria-hidden>{res ? (res.results[k] ? '✔' : '✘') : '○'}</span>
                  <span>{c[lang]}</span>
                </li>
              ))}
            </ul>
            <div className="row">
              <button className="primary" onClick={check} disabled={!simCode || checking}>✔ {checking ? t.checking : t.s4btn}</button>
              {!simCode && <span className="muted small">{t.s4empty}</span>}
            </div>
            {res && (
              <div className="small" role="status">
                <strong>{t.score(checkCounts.get(lesson.id) ?? 1, res.results.filter(Boolean).length, res.results.length)}</strong>
              </div>
            )}
            {res?.error && <div className="warn err">{t.err}: {res.error}</div>}
            {res && !passed && !res.error && <div className="warn">{tip ? <>💡 <Rich text={tip[lang]} /></> : t.notYet}</div>}
            {passed && (
              <div className="okbox cheer">
                <strong>🎉 {t.pass}</strong>
                {nextLesson && (
                  <button className="primary" onClick={() => pick(nextLesson)}>{practice ? t.nextPractice : t.nextLesson}: {stripNumber(nextLesson.title[lang])} →</button>
                )}
              </div>
            )}
          </>
        );
    }
  };

  return (
    <div className="panel lessons">
      <div className="lesson-tabs" role="group" aria-label={`${t.lessons} / ${t.practice}`}>
        <button className={practice ? '' : 'on'} aria-pressed={!practice} onClick={() => showGroup(false)}>
          {t.lessons} <span className="count">{doneCount}/{LESSONS.length}</span>
        </button>
        <button className={practice ? 'on' : ''} aria-pressed={!!practice} onClick={() => showGroup(true)}>
          {t.practice} <span className="count">{practiceCount}/{CHALLENGES.length}</span>
        </button>
      </div>
      <nav className="lesson-strip" aria-label={practice ? t.practice : t.lessons}>
        {group.map((l, k) => {
          const passedBefore = practice ? passedChallenges.has(l.id) : done.includes(l.id);
          const name = practice ? l.title[lang] : stripNumber(l.title[lang]);
          return (
            <button key={l.id} className={`lnum ${l.id === id ? 'on' : ''} ${passedBefore ? 'done' : ''}`} onClick={() => pick(l)}
              title={name} aria-label={`${practice ? t.practice : t.lesson} ${k + 1}: ${name}${passedBefore ? ` (${t.done})` : ''}`} aria-current={l.id === id}>
              {passedBefore ? '✓' : k + 1}
            </button>
          );
        })}
      </nav>

      <h3 className="lesson-title">{practice ? t.practice : t.lesson} {idx + 1} · {stripNumber(lesson.title[lang])}</h3>
      {practice && <div className="muted small">{t.level}: {practice.level[lang]} · {t.after} {practice.after}</div>}

      <div className="goal-box">
        <div><strong>🎯 {t.goal}</strong></div>
        <p>{lesson.goal[lang]}</p>
        {lesson.parts.length > 0 && (
          <div className="part-chips" aria-label={t.parts}>
            {lesson.parts.map((p) => {
              const m = moduleById(p);
              return (
                <button key={p} className="part" onClick={() => onWiring(p, lesson.parts)} title={t.s1btn}>
                  <span className="ico" aria-hidden>{m.icon}</span>
                  <span className="pname">{m.name[lang]}</span>
                  {m.kind !== 'onboard' && <span className="port">{m.kind === 'iic' ? 'IIC' : lesson.pins?.[p] ?? m.ports.join('+')}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <ol className="steps4">
        {stepIds.map((i, n) => (
          <li key={i} className={`s4 ${step === i ? 'active' : ''} ${i < step ? 'past' : ''}`}>
            <div className="s4-row">
              <button className="s4-head" onClick={() => setStep(i)} aria-expanded={step === i}>
                <span className="s4-num">{i < step ? '✓' : n + 1}</span>
                <span className="s4-label">{stepLabels[n]}</span>
              </button>
              {i === 1 && step === 1 && (
                <button className="primary s4-go" onClick={startLesson}>🧩 {practice ? t.startPractice : t.s2btn}</button>
              )}
            </div>
            {step === i && <div className="s4-body">{body(i)}</div>}
          </li>
        ))}
      </ol>

      <div className="help">
        <button className="linkbtn" onClick={() => setHints((h) => (h ? 0 : 1))} aria-expanded={hints > 0}>💡 {t.help}</button>
        {hints > 0 && (
          <div className="hint-box">
            <p><strong>{t.hintLabel}:</strong> <Rich text={lesson.hint[lang]} /></p>
            {practice ? (
              <>
                {hints > 1
                  ? <p><strong>{t.hintLabel} 2:</strong> <Rich text={practice.hint2[lang]} /></p>
                  : <button className="linkbtn" onClick={() => setHints(2)}>{t.moreHint}</button>}
                {hints === 2 && (fails >= FAILS_TO_UNLOCK
                  ? <button className="linkbtn" onClick={() => setHints(3)}>{t.solution}</button>
                  : <p className="muted small">{t.locked} {FAILS_TO_UNLOCK} {t.times} ({fails}/{FAILS_TO_UNLOCK})</p>)}
                {hints === 3 && (
                  <>
                    <p><strong>{t.answer}</strong></p>
                    <AnswerSteps key={lesson.id} lang={lang} states={practice.preview} renderText={(k) => <Rich text={practice.answer[k][lang]} />} />
                  </>
                )}
              </>
            ) : hints === 3 ? (
              <>
                <p><strong>{t.answer}</strong></p>
                <AnswerSteps key={lesson.id} lang={lang} states={LESSON_PREVIEWS[lesson.id]} renderText={(k) => <Rich text={lesson.build[k][lang]} />} />
              </>
            ) : (
              <button className="linkbtn" onClick={() => setHints(3)}>{t.solution}</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
