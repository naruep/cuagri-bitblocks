import { askConfirm } from './dialog';
import { useEffect, useRef, useState } from 'react';
import * as Blockly from 'blockly';
import * as ThMsg from 'blockly/msg/th';
import * as EnMsg from 'blockly/msg/en';
import { makeT, type Lang } from './i18n';
import { registerKitBlocks } from './blocks/kit';
import { makeToolbox } from './blocks/toolbox';
import { cuagriTheme, installCategoryStyles } from './blocks/categories';
import { buildSearchIndex, searchBlocks } from './blocks/search';
import { Icon } from './icons';
import { generateCode, type GenResult } from './blocks/generator';
import { markDuplicateHandlers } from './blocks/duplicates';

export const STORE = 'cuagri.workspace';

export interface LoadRequest {
  n: number;
  json: object;
  /** open the collapsed "Advanced" group (the lesson needs RTC / IoT / text blocks) */
  advanced?: boolean;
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

  // ---- select mode: drag a rectangle (or click) to pick several blocks, then delete them together ----
  const t = makeT(lang);
  const [selectMode, setSelectMode] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [query, setQuery] = useState('');
  const [tbW, setTbW] = useState(150);
  const indexRef = useRef<ReturnType<typeof buildSearchIndex>>([]);
  const resultsRef = useRef<unknown[]>([]);
  const modeRef = useRef(false);
  const selRef = useRef<string[]>([]);
  modeRef.current = selectMode;
  selRef.current = sel;

  useEffect(() => {
    const t = makeT(lang);
    Blockly.setLocale((lang === 'th' ? ThMsg : EnMsg) as unknown as Record<string, string>);
    registerKitBlocks(t);
    installCategoryStyles();

    const tbDef = makeToolbox(t);
    const ws = Blockly.inject(host.current!, {
      toolbox: tbDef as Blockly.utils.toolbox.ToolboxDefinition,
      grid: { spacing: 24, length: 3, colour: '#d9ded9', snap: true },
      zoom: { controls: false, wheel: true, startScale: 0.95 }, // zoom buttons live in the bottom bar
      trashcan: true,
      sounds: false,
      renderer: 'thrasos',
      theme: cuagriTheme,
    });
    wsRef.current = ws;
    if (import.meta.env.DEV) (window as unknown as { __ws?: unknown }).__ws = ws; // handy for debugging in the dev server
    // toolbox search: a hidden category whose flyout shows the matching blocks
    indexRef.current = buildSearchIndex(tbDef);
    // the built-in variables drawer plus a title like the other categories
    ws.registerToolboxCategoryCallback('CUAGRI_VARIABLES', (w) => [{ kind: 'label', text: t('catVariables') }, ...(Blockly.Variables.flyoutCategory(w) as unknown as Blockly.utils.toolbox.FlyoutItemInfo[])] as Blockly.utils.toolbox.FlyoutItemInfoArray);
    ws.registerToolboxCategoryCallback('CUAGRI_SEARCH', () => resultsRef.current as Blockly.utils.toolbox.FlyoutItemInfoArray);
    setQuery('');
    setTbW(150);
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

    const ro = new ResizeObserver(() => {
      Blockly.svgResize(ws);
      const tbEl = host.current?.querySelector('.blocklyToolbox') as HTMLElement | null;
      setTbW(tbEl ? tbEl.clientWidth : (ws.getToolbox()?.getWidth() ?? 150)); // excludes the toolbox scrollbar
    });
    ro.observe(host.current!);
    // the toolbox itself resizes when its scrollbar appears (e.g. after opening "Advanced")
    const tbElement = host.current!.querySelector('.blocklyToolbox');
    if (tbElement) ro.observe(tbElement);

    // --- select mode: intercept pointer input on the workspace (not the toolbox / flyout / controls) ---
    setSel([]);
    const hostEl = host.current!;
    const SKIP =
      '.blocklyToolbox, .blocklyToolboxDiv, .blocklyFlyout, .blocklyZoom, .blocklyTrash, .blocklyScrollbarHandle, .blocklyScrollbarBackground, .blocklyWidgetDiv, .blocklyDropDownDiv';
    const ownRect = (b: Blockly.BlockSvg) => b.pathObject.svgPath.getBoundingClientRect();
    const pickable = () => ws.getAllBlocks(false).filter((b) => !b.isShadow() && b.isDeletable());
    const onDown = (e: PointerEvent) => {
      // select mode (button) or a held Shift / Ctrl / Cmd key turns a drag on the workspace into a selection box
      const modifier = e.shiftKey || e.ctrlKey || e.metaKey;
      if ((!modeRef.current && !modifier) || e.button !== 0) return;
      const target = e.target as Element;
      if (target.closest(SKIP)) return;
      e.stopPropagation();
      e.preventDefault();
      const sx = e.clientX;
      const sy = e.clientY;
      let moved = false;
      const move = (ev: PointerEvent) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
        moved = true;
        setMarquee({ x: Math.min(sx, ev.clientX), y: Math.min(sy, ev.clientY), w: Math.abs(ev.clientX - sx), h: Math.abs(ev.clientY - sy) });
      };
      const up = (ev: PointerEvent) => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        setMarquee(null);
        setSelectMode(true); // shows the Delete / Cancel bar even when the drag started with a modifier key
        if (moved) {
          const l = Math.min(sx, ev.clientX);
          const r = Math.max(sx, ev.clientX);
          const tp = Math.min(sy, ev.clientY);
          const bt = Math.max(sy, ev.clientY);
          // a block is picked when most of its own outline (not its children) is inside the rectangle
          const hits = pickable()
            .filter((b) => {
              const pr = ownRect(b as Blockly.BlockSvg);
              const w = Math.min(r, pr.right) - Math.max(l, pr.left);
              const h = Math.min(bt, pr.bottom) - Math.max(tp, pr.top);
              return w > 0 && h > 0 && (w * h) / (pr.width * pr.height || 1) >= 0.6;
            })
            .map((b) => b.id);
          setSel((prev) => (ev.shiftKey ? [...new Set([...prev, ...hits])] : hits));
        } else {
          // a plain click toggles the block under the pointer (clicking empty space clears the selection)
          const id = target.closest('.blocklyBlock')?.getAttribute('data-id');
          let b = id ? ws.getBlockById(id) : null;
          while (b && b.isShadow()) b = b.getParent();
          if (b) setSel((prev) => (prev.includes(b!.id) ? prev.filter((x) => x !== b!.id) : [...prev, b!.id]));
          else setSel([]);
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    };
    hostEl.addEventListener('pointerdown', onDown, true);

    return () => {
      hostEl.removeEventListener('pointerdown', onDown, true);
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
    // centring a program wider (or taller) than the workspace hides its start behind the toolbox:
    // along that side, show it from the start instead
    const box = ws.getBlocksBoundingBox();
    const view = ws.getMetricsManager().getViewMetrics();
    const wide = (box.right - box.left) * ws.scale > view.width;
    const tall = (box.bottom - box.top) * ws.scale > view.height;
    if (wide || tall) ws.scroll(wide ? 16 - box.left * ws.scale : ws.scrollX, tall ? 16 - box.top * ws.scale : ws.scrollY);
    if (load.advanced) {
      // the lesson uses RTC / IoT / text blocks: open the collapsed "Advanced" group
      const adv = (ws.getToolbox() as Blockly.Toolbox | null)?.getToolboxItems().find((i) => (i as unknown as { getName(): string }).getName() === t('catAdvanced')) as { setExpanded?: (v: boolean) => void } | undefined;
      adv?.setExpanded?.(true);
    }
  }, [load]);

  // toolbox search: show the matching blocks in the flyout (like MakeCode's search box)
  useEffect(() => {
    const tb = wsRef.current?.getToolbox() as Blockly.Toolbox | null | undefined;
    if (!tb) return;
    const item = tb.getToolboxItemById('cuagri-search') as Blockly.ISelectableToolboxItem | null;
    const row = item as unknown as { show(): void; hide(): void } | null;
    if (!query.trim()) {
      if (item && tb.getSelectedItem() === item) tb.clearSelection();
      row?.hide();
      return;
    }
    const found = searchBlocks(indexRef.current, query);
    resultsRef.current = [{ kind: 'label', text: t('searchTitle') }, ...(found.length ? found : [{ kind: 'label', text: t('searchNone') }])];
    if (item) {
      row?.show(); // the "Search results" row is only visible while there is a query
      tb.clearSelection();
      tb.setSelectedItem(item);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // outline the picked blocks
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    for (const b of ws.getAllBlocks(false)) (b as Blockly.BlockSvg).pathObject.svgPath.classList.remove('cuagri-sel');
    for (const id of sel) {
      const b = ws.getBlockById(id) as Blockly.BlockSvg | null;
      b?.pathObject.svgPath.classList.add('cuagri-sel');
    }
  }, [sel]);

  const leaveSelectMode = () => {
    setSelectMode(false);
    setSel([]);
    setMarquee(null);
  };

  const selectAll = () => {
    const ws = wsRef.current;
    if (ws) setSel(ws.getAllBlocks(false).filter((b) => !b.isShadow() && b.isDeletable()).map((b) => b.id));
  };

  const deleteSelected = async () => {
    const ws = wsRef.current;
    const ids = selRef.current;
    if (!ws || ids.length === 0) return;
    if (ids.length >= 5 && !(await askConfirm('delete', t('confirmDelSel').replace('%n', String(ids.length))))) return;
    // one undo group: Ctrl+Z brings every deleted block back at once
    Blockly.Events.setGroup(true);
    try {
      for (const id of ids) {
        const b = ws.getBlockById(id);
        if (b) b.dispose(true);
      }
    } finally {
      Blockly.Events.setGroup(false);
    }
    leaveSelectMode();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape' && (modeRef.current || selRef.current.length)) {
        leaveSelectMode();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && modeRef.current && selRef.current.length) {
        e.preventDefault();
        void deleteSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  return (
    <>
      <div ref={host} className={`blockly-host ${selectMode ? 'select-mode' : ''}`} />
      <div className="tb-search" style={{ width: Math.max(tbW, 100) - 12 }}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
          onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
        />
        <span className="tb-search-ico" aria-hidden><Icon name="search" size={16} /></span>
      </div>
      <button
        className={`sel-toggle ${selectMode ? 'on' : ''}`}
        onClick={() => (selectMode ? leaveSelectMode() : setSelectMode(true))}
        aria-pressed={selectMode}
        title={t('selectTip')}
        aria-label={t('selectMode')}
      >
        <Icon name="select" size={18} /> <span className="lbl lbl-th">{t('selectMode')}</span>
      </button>
      {selectMode && (
        <div className="sel-bar" role="status">
          <span>{sel.length > 0 ? t('selCount').replace('%n', String(sel.length)) : t('selectHint')}</span>
          <button onClick={selectAll}>{t('selectAll')}</button>
          <button className="danger" onClick={deleteSelected} disabled={sel.length === 0}>🗑 {t('delSel')}</button>
          <button onClick={leaveSelectMode}>{t('cancel')}</button>
        </div>
      )}
      {marquee && <div className="marquee" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }} />}
    </>
  );
}
