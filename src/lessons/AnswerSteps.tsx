import { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly';
import type { Lang } from '../i18n';
import { cuagriTheme } from '../blocks/categories';

/** ids written in a preview state (blocks without one, such as number shadows, are never highlighted) */
function blockIds(node: unknown, out: string[] = []): string[] {
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (key === 'id' && typeof value === 'string') out.push(value);
      else blockIds(value, out);
    }
  }
  return out;
}

const T = {
  th: { prev: '‹ ก่อนหน้า', next: 'ถัดไป ›', of: (k: number, n: number) => `ขั้นที่ ${k} จาก ${n}`, alt: 'ภาพบล็อกของขั้นนี้' },
  en: { prev: '‹ Back', next: 'Next ›', of: (k: number, n: number) => `Step ${k} of ${n}`, alt: 'Blocks at this step' },
} as const;

interface Props {
  lang: Lang;
  /** the program after each step */
  states: object[];
  /** the text of each step */
  renderText: (step: number) => React.ReactNode;
}

/**
 * The answer of a lesson or challenge, one step at a time: a read-only picture of the program with the newly added
 * blocks highlighted. Nothing is loaded into the student's workspace.
 */
export default function AnswerSteps({ lang, states, renderText }: Props) {
  const t = T[lang];
  const [step, setStep] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);

  useEffect(() => {
    // Blockly makes the newest workspace the "main" one: hand that back to the editor
    const editor = Blockly.getMainWorkspace();
    const ws = Blockly.inject(host.current!, {
      readOnly: true,
      renderer: 'thrasos',
      theme: cuagriTheme,
      sounds: false,
      scrollbars: false,
    });
    wsRef.current = ws;
    if (editor) Blockly.common.setMainWorkspace(editor);
    return () => {
      wsRef.current = null;
      ws.dispose();
      if (editor) Blockly.common.setMainWorkspace(editor);
    };
  }, [lang]);

  useEffect(() => {
    const ws = wsRef.current;
    const box = host.current;
    if (!ws || !box) return;
    let cancelled = false;
    const load = async (state: object) => {
      Blockly.Events.disable();
      try {
        ws.clear();
        Blockly.serialization.workspaces.load(state, ws);
      } finally {
        Blockly.Events.enable();
      }
      await Blockly.renderManagement.finishQueuedRenders();
      // stack the top blocks so that they never overlap, whatever their height in this language
      let y = 0;
      for (const block of ws.getTopBlocks(true)) {
        block.moveTo(new Blockly.utils.Coordinate(0, y));
        y += block.getHeightWidth().height + 16;
      }
      return ws.getBlocksBoundingBox();
    };
    void (async () => {
      // one scale for all steps (from the finished program) so the picture does not jump in size
      const full = await load(states[states.length - 1]);
      if (cancelled) return;
      const scale = Math.min(0.8, (box.clientWidth - 16) / (full.right - full.left));
      const area = await load(states[step]);
      if (cancelled) return;
      // a step without blocks (creating a variable) has no picture
      box.style.height = ws.getTopBlocks(false).length ? `${(area.bottom - area.top) * scale + 20}px` : '0';
      Blockly.svgResize(ws);
      ws.setScale(scale);
      ws.translate(8 - area.left * scale, 10 - area.top * scale);
      const old = new Set(step > 0 ? blockIds(states[step - 1]) : []);
      for (const id of blockIds(states[step])) {
        if (!old.has(id)) ws.getBlockById(id)?.getSvgRoot().classList.add('bk-new');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [step, states, lang]);

  return (
    <div className="answer-steps">
      <div className="answer-text">
        <span className="cnum">{step + 1}</span>
        <span>{renderText(step)}</span>
      </div>
      {/* inert: a picture only, so swiping over it still scrolls the panel */}
      <div ref={host} className="answer-blocks" role="img" aria-label={t.alt} inert />
      <div className="answer-nav">
        <button onClick={() => setStep(step - 1)} disabled={step === 0}>{t.prev}</button>
        <span className="small muted" role="status">{t.of(step + 1, states.length)}</span>
        <button className="primary" onClick={() => setStep(step + 1)} disabled={step === states.length - 1}>{t.next}</button>
      </div>
    </div>
  );
}
