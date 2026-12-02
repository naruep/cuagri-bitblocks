import { useEffect, useRef } from 'react';
import * as Blockly from 'blockly';
import * as ThMsg from 'blockly/msg/th';
import * as EnMsg from 'blockly/msg/en';
import { makeT, type Lang } from './i18n';
import { registerKitBlocks } from './blocks/kit';
import { makeToolbox } from './blocks/toolbox';
import { generateCode, type GenResult } from './blocks/generator';
import { markDuplicateHandlers } from './blocks/duplicates';

export const STORE = 'cuagri.workspace';

export interface LoadRequest {
  n: number;
  json: object;
}

interface Props {
  lang: Lang;
  onCode: (r: GenResult) => void;
  onWorkspace: (ws: Blockly.WorkspaceSvg | null) => void;
  /** incremented by the parent to request a cleared workspace */
  resetToken: number;
  /** replace the workspace with this serialized program */
  load: LoadRequest | null;
}

export default function Editor({ lang, onCode, onWorkspace, resetToken, load }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const cb = useRef({ onCode, onWorkspace });
  cb.current = { onCode, onWorkspace };
  // remember what was already handled so a remount (language switch) does not replay it
  const markRef = useRef<() => void>(() => undefined);
  const handledReset = useRef(resetToken);
  const handledLoad = useRef(load?.n ?? 0);

  useEffect(() => {
    const t = makeT(lang);
    Blockly.setLocale((lang === 'th' ? ThMsg : EnMsg) as unknown as Record<string, string>);
    registerKitBlocks(t);

    const ws = Blockly.inject(host.current!, {
      toolbox: makeToolbox(t) as Blockly.utils.toolbox.ToolboxDefinition,
      grid: { spacing: 24, length: 3, colour: '#d9ded9', snap: true },
      zoom: { controls: true, wheel: true, startScale: 0.95 },
      trashcan: true,
      sounds: false,
      renderer: 'thrasos',
    });
    wsRef.current = ws;
    cb.current.onWorkspace(ws);

    try {
      const saved = localStorage.getItem(STORE);
      if (saved) Blockly.serialization.workspaces.load(JSON.parse(saved), ws);
    } catch {
      /* ignore corrupt or unavailable storage */
    }
    markRef.current = () => markDuplicateHandlers(ws, (b) => t('dupHandler').replace('%s', b));
    markRef.current();
    cb.current.onCode(generateCode(ws));

    ws.addChangeListener((e: Blockly.Events.Abstract) => {
      if (e.isUiEvent) return;
      markRef.current();
      cb.current.onCode(generateCode(ws));
      try {
        localStorage.setItem(STORE, JSON.stringify(Blockly.serialization.workspaces.save(ws)));
      } catch {
        /* storage unavailable */
      }
    });

    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    ro.observe(host.current!);

    return () => {
      ro.disconnect();
      ws.dispose();
      wsRef.current = null;
      cb.current.onWorkspace(null);
    };
  }, [lang]);

  useEffect(() => {
    if (resetToken !== handledReset.current) {
      handledReset.current = resetToken;
      wsRef.current?.clear();
    }
  }, [resetToken]);

  useEffect(() => {
    const ws = wsRef.current;
    if (!load || load.n === handledLoad.current || !ws) return;
    handledLoad.current = load.n;
    Blockly.Events.disable();
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(load.json, ws);
    } finally {
      Blockly.Events.enable();
    }
    // events were disabled while loading: regenerate and persist explicitly
    markRef.current();
    cb.current.onCode(generateCode(ws));
    try {
      localStorage.setItem(STORE, JSON.stringify(Blockly.serialization.workspaces.save(ws)));
    } catch {
      /* ignore */
    }
    ws.scrollCenter();
  }, [load]);

  return <div ref={host} className="blockly-host" />;
}
