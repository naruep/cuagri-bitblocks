import * as Blockly from 'blockly';
import { makeT } from './i18n';
import { registerKitBlocks } from './blocks/kit';
import { generateCode } from './blocks/generator';
import { CHALLENGES, LESSONS } from './lessons/lessons';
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
    const solOk = sol.r.results.every(Boolean) && !sol.r.error;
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
