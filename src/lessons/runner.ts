import { Sim } from '../sim/runtime';
import type { Lesson } from './lessons';

/** failed checks per challenge, to unlock its answer. Memory only, so a reload starts over (shared computers). */
export const failedChecks = new Map<string, number>();
export const FAILS_TO_UNLOCK = 3;
/** how many times each lesson / challenge was checked, shown with the result */
export const checkCounts = new Map<string, number>();
/** challenges passed since the page was loaded. Memory only, for the same reason. */
export const passedChallenges = new Set<string>();
export const forgetChecks = () => {
  failedChecks.clear();
  checkCounts.clear();
  passedChallenges.clear();
};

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
