import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as Blockly from 'blockly';
import Editor, { type LoadRequest } from './Editor';
import { initialLang, makeT, type Lang } from './i18n';
import { blockLabel } from './blocks/kit';
import type { GenResult } from './blocks/generator';
import { Sim } from './sim/runtime';
import SimPanel from './sim/SimPanel';
import WiringPanel from './wiring/WiringPanel';
import LessonsPanel from './lessons/LessonsPanel';
import type { ModuleId } from './wiring/modules';

type View = 'blocks' | 'js';
type Drawer = 'lessons' | 'wiring' | null;
const EMPTY: GenResult = { code: '', simCode: '', provisional: [], pins: [], used: [] };

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}

const readName = () => {
  try {
    return localStorage.getItem('cuagri.name') ?? '';
  } catch {
    return '';
  }
};

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [view, setView] = useState<View>('blocks');
  const [drawer, setDrawer] = useState<Drawer>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [simOpen, setSimOpen] = useState(false);
  const [gen, setGen] = useState<GenResult>(EMPTY);
  const [reset, setReset] = useState(0);
  const [load, setLoad] = useState<LoadRequest | null>(null);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState(readName);
  const [wiringFocus, setWiringFocus] = useState<ModuleId | undefined>();
  const [installEv, setInstallEv] = useState<InstallEvent | null>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const sim = useMemo(() => new Sim(), []);
  useSyncExternalStore(sim.subscribe, sim.getVersion);
  const running = sim.state.running;
  const runSim = () => {
    void sim.start(gen.simCode);
    sim.startDriver();
  };
  const t = useMemo(() => makeT(lang), [lang]);
  const fileBase = name.trim().replace(/[^\w฀-๿-]+/g, '_') || 'cuagri-project';

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstallEv(e as InstallEvent);
    };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportOpen(false);
        setDrawer(null);
        setSimOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const changeLang = (l: Lang) => {
    setLang(l);
    try {
      localStorage.setItem('cuagri.lang', l);
    } catch {
      /* ignore */
    }
  };

  const changeName = (v: string) => {
    setName(v);
    try {
      localStorage.setItem('cuagri.name', v);
    } catch {
      /* ignore */
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(gen.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };

  const saveBlob = (text: string, file: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = file;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportProject = () => {
    if (wsRef.current) saveBlob(JSON.stringify(Blockly.serialization.workspaces.save(wsRef.current)), `${fileBase}.json`, 'application/json');
  };

  const importProject = async (file: File | undefined) => {
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      if (!json?.blocks) throw new Error('bad file');
      setLoad({ n: Date.now(), json });
      setView('blocks');
    } catch {
      window.alert(t('importError'));
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const conflict = useMemo(() => {
    const by = new Map<string, Set<string>>();
    for (const p of gen.pins) by.set(p.pin, (by.get(p.pin) ?? new Set()).add(p.module));
    return [...by.values()].some((s) => s.size > 1);
  }, [gen.pins]);

  const closeMenu = () => menuRef.current?.removeAttribute('open');
  // On narrow screens two docks would squeeze the blocks away, so only one dock is open at a time.
  const isNarrow = () => window.matchMedia('(max-width: 1100px)').matches;
  const toggleDrawer = (d: Exclude<Drawer, null>) => {
    const next = drawer === d ? null : d;
    setDrawer(next);
    if (next && isNarrow()) setSimOpen(false);
  };
  /** lesson step "Test": show the simulator and run the current program */
  const testLesson = () => {
    setSimOpen(true);
    if (isNarrow()) setDrawer(null);
    runSim();
  };
  const toggleSim = () => {
    const next = !simOpen;
    setSimOpen(next);
    if (next && isNarrow()) setDrawer(null);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo-chip">
            <img className="logo-emblem" src="logo-emblem.png" alt="Chulalongkorn University · Faculty of Integrated Agriculture" />
          </span>
          <span className="app-name">
            BitBlocks <span className="faculty">{t('facultyName')}</span>
          </span>
        </div>

        <div className="seg modes" role="tablist" aria-label="view">
          <button role="tab" aria-selected={view === 'blocks'} className={view === 'blocks' ? 'on' : ''} onClick={() => setView('blocks')}>
            ▦<span className="lbl"> {t('tabBlocks')}</span>
          </button>
          <button role="tab" aria-selected={view === 'js'} className={view === 'js' ? 'on' : ''} onClick={() => setView('js')}>
            {'{ }'}<span className="lbl"> {t('tabJs')}</span>
          </button>
        </div>

        <div className="top-actions">
          <button className={`nav ${simOpen ? 'on' : ''}`} onClick={toggleSim} aria-pressed={simOpen}>
            ▶<span className="lbl"> {t('tabSimShort')}</span>
          </button>
          <button className={`nav ${drawer === 'lessons' ? 'on' : ''}`} onClick={() => toggleDrawer('lessons')}>{t('tabLessons')}</button>
          <button className={`nav ${drawer === 'wiring' ? 'on' : ''}`} onClick={() => toggleDrawer('wiring')}>{t('tabWiring')}</button>
          {installEv && (
            <button className="nav" onClick={() => void installEv.prompt().then(() => setInstallEv(null))}>{t('installApp')}</button>
          )}
          <div className="seg lang" role="group" aria-label={t('language')}>
            <button className={lang === 'th' ? 'on' : ''} onClick={() => changeLang('th')}>ไทย</button>
            <button className={lang === 'en' ? 'on' : ''} onClick={() => changeLang('en')}>EN</button>
          </div>
          <details className="menu" ref={menuRef}>
            <summary aria-label={t('menu')}>⋯</summary>
            <div className="menu-pop">
              <input className="name-input" value={name} onChange={(e) => changeName(e.target.value)} placeholder={t('projectName')} aria-label={t('projectName')} maxLength={40} />
              <button onClick={() => { window.confirm(t('confirmNew')) && setReset((n) => n + 1); closeMenu(); }}>{t('newProject')}</button>
              <button onClick={() => { fileRef.current?.click(); closeMenu(); }}>{t('importFile')}</button>
              <button onClick={() => { exportProject(); closeMenu(); }}>{t('exportFile')}</button>
            </div>
          </details>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => void importProject(e.target.files?.[0])} />
        </div>
      </header>

      <main className="ide">
        {/* Simulator dock: shares the screen with the blocks (side by side on wide screens, stacked on phones).
            It stays mounted so the simulation keeps running while the dock is closed. */}
        <aside className={`dock dock-left ${simOpen ? '' : 'hidden'}`} aria-label={t('tabSim')}>
          <div className="drawer-head">
            <strong>{t('tabSim')}</strong>
            <button className="icon-btn" onClick={() => setSimOpen(false)} aria-label={t('close')}>✕</button>
          </div>
          <div className="drawer-body">
            <SimPanel sim={sim} lang={lang} simCode={gen.simCode} used={gen.used} />
          </div>
        </aside>

        <section className="work">
          <div className={`pane ${view === 'blocks' ? '' : 'hidden'}`}>
            <Editor lang={lang} onCode={setGen} onWorkspace={(w) => (wsRef.current = w)} resetToken={reset} load={load} />
          </div>
          {view === 'js' && (
            <div className="pane js-view">
              {conflict && <div className="warn">{t('pinConflict')}</div>}
              <pre className="code js">{gen.code || t('emptyCode')}</pre>
            </div>
          )}

          {/* simulator drawer stays mounted (so it keeps running) and is only hidden when closed */}
        </section>

        {/* Lessons / wiring dock (right). Each dock has its own header row so ✕ never covers the scrollbar. */}
        {drawer && (
          <aside className="dock dock-right" aria-label={drawer}>
            <div className="drawer-head">
              <strong>{drawer === 'lessons' ? t('tabLessons') : t('tabWiring')}</strong>
              <button className="icon-btn" onClick={() => setDrawer(null)} aria-label={t('close')}>✕</button>
            </div>
            <div className="drawer-body">
              {drawer === 'lessons' && (
                <LessonsPanel
                  lang={lang}
                  simCode={gen.simCode}
                  onLoad={(json) => { setLoad({ n: Date.now(), json }); setView('blocks'); }}
                  onWiring={(id) => { setWiringFocus(id); setDrawer('wiring'); }}
                  onTest={testLesson}
                />
              )}
              {drawer === 'wiring' && <WiringPanel lang={lang} pins={gen.pins} used={gen.used} focus={wiringFocus} />}
            </div>
          </aside>
        )}
      </main>

      <footer className="bottombar">
        <div className="bb-run">
          <button className={`round ${running ? 'stop' : 'go'}`} onClick={running ? () => sim.stop() : runSim} disabled={!gen.simCode && !running}
            title={running ? t('stopSim') : t('runSim')} aria-label={running ? t('stopSim') : t('runSim')}>
            {running ? '■' : '▶'}
          </button>
          <button className="round" onClick={runSim} disabled={!gen.simCode} title={t('restartSim')} aria-label={t('restartSim')}>↻</button>
          <span className={`run-dot ${running ? 'on' : ''}`} aria-hidden />
        </div>
        <input className="name-input" value={name} onChange={(e) => changeName(e.target.value)} placeholder={t('projectName')} aria-label={t('projectName')} maxLength={40} />
        <button className="export-btn" onClick={() => setExportOpen(true)} disabled={!gen.code} title={gen.code ? t('exportBtn') : t('exportNeed')}>
          ⬇ {t('exportBtn')}
        </button>
      </footer>

      {exportOpen && (
        <div className="modal-back" onClick={() => setExportOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label={t('exportHelpTitle')} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <strong>{t('exportHelpTitle')}</strong>
              <button className="icon-btn" onClick={() => setExportOpen(false)} aria-label={t('close')}>✕</button>
            </div>
            {conflict && <div className="warn">{t('pinConflict')}</div>}
            {gen.provisional.length > 0 && (
              <div className="warn">{t('provisional')} {gen.provisional.map((x) => blockLabel(x, t)).join(', ')}</div>
            )}
            <ol className="steps">
              <li>{t('exportHelp1')}</li>
              <li>{t('exportHelp2')}</li>
              <li>{t('exportHelp3')}</li>
              <li>{t('exportHelp4')}</li>
            </ol>
            <pre className="code">{gen.code || t('emptyCode')}</pre>
            <div className="row">
              <button className="primary" onClick={copy} disabled={!gen.code}>{copied ? t('copied') : t('copy')}</button>
              <button onClick={() => saveBlob(gen.code, `${fileBase}.ts`, 'text/plain')} disabled={!gen.code}>{t('download')}</button>
              <a className="btn" href="https://makecode.microbit.org/" target="_blank" rel="noreferrer">{t('openMakeCode')}</a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
