import { Sim } from '../sim/runtime';
import type { Lesson } from './lessons';

export interface CheckResult {
  results: boolean[];
  error: string | null;
}

/** Run a lesson's scripted scenario against the student's generated simulator code (virtual time, instant). */
export async function runLessonChecks(lesson: Lesson, simCode: string): Promise<CheckResult> {
  const sim = new Sim();
  try {
    await sim.start(simCode);
    const results = await lesson.plan(sim);
    const error = sim.state.error;
    return { results, error };
  } catch (e) {
    return { results: lesson.checks.map(() => false), error: e instanceof Error ? e.message : String(e) };
  } finally {
    sim.stop();
  }
}
