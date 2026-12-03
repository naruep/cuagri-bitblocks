import * as Blockly from 'blockly';
import { makeT } from './i18n';
import { registerKitBlocks } from './blocks/kit';
import { generateCode } from './blocks/generator';
import { CHALLENGES, LESSON_PREVIEWS, LESSONS } from './lessons/lessons';
import { runLessonChecks } from './lessons/runner';

/** Open the app with ?selftest to verify every lesson and challenge: solution must pass all checks, starter must not. */
export async function selfTest() {
  registerKitBlocks(makeT('en'));
  const rows: string[] = [];
  let failed = 0;
  for (const l of [...LESSONS, ...CHALLENGES]) {
    const run = async (json: object) => {
      const ws = new Blockly.Workspace();
      try {
        Blockly.serialization.workspaces.load(json, ws);
        const g = generateCode(ws);
        return { g, r: await runLessonChecks(l, g.simCode) };
      } finally {
        ws.dispose();
      }
    };
    const sol = await run(l.solution);
    const start = await run(l.starter);
    let solOk = sol.r.results.every(Boolean) && !sol.r.error;
    // a picture answer must have one state per step and end in a program that passes
    if (l.practice) {
      const { preview, answer } = l.practice;
      const last = await run(preview[preview.length - 1]);
      const ok = preview.length === answer.length && last.r.results.every(Boolean) && !last.r.error;
      if (!ok) rows.push(`FAIL ${l.id} preview: ${JSON.stringify(last.r.results)}`);
      solOk &&= ok;
    } else {
      // lessons: one picture per build step, from the starter to exactly the solution
      const states = LESSON_PREVIEWS[l.id] ?? [];
      const ok = states.length === l.build.length
        && (await run(states[0])).g.simCode === start.g.simCode
        && (await run(states[states.length - 1])).g.simCode === sol.g.simCode;
      if (!ok) rows.push(`FAIL ${l.id} preview does not go from the starter to the solution`);
      solOk &&= ok;
    }
    const startOk = start.r.results.every(Boolean);
    if (!solOk || startOk) failed++;
    rows.push(
      `${solOk && !startOk ? 'PASS' : 'FAIL'} ${l.id}: solution=${JSON.stringify(sol.r.results)} err=${sol.r.error} | starter=${JSON.stringify(start.r.results)}`,
    );
    if (l.id === 'irrigation') rows.push('--- irrigation TS ---\n' + sol.g.code + '--- irrigation sim ---\n' + sol.g.simCode);
  }
  rows.push(failed === 0 ? 'ALL LESSONS OK' : `${failed} LESSON(S) FAILED`);
  const out = rows.join('\n');
  console.log(out);
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = out;
  document.body.prepend(pre);
}
