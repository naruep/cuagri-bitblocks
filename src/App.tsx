import { askConfirm } from './dialog';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as Blockly from 'blockly';
import Editor, { STORE, type LoadRequest } from './Editor';
import { initialLang, makeT, type Lang } from './i18n';
import { blockLabel } from './blocks/kit';
import type { GenResult } from './blocks/generator';
import { Sim } from './sim/runtime';
import SimPanel from './sim/SimPanel';
import WiringPanel from './wiring/WiringPanel';
import LessonsPanel from './lessons/LessonsPanel';
import { CHALLENGES, LESSONS, lessonById, loadLessonState, saveLessonState, type Lesson } from './lessons/lessons';
import { forgetChecks } from './lessons/runner';
import type { ModuleId } from './wiring/modules';
import { Icon } from './icons';
import { buildMkcd } from './export/mkcd';
import IpadGuide, { PcGuide } from './guide/IpadGuide';
import { isIOSDevice } from './device';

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
  // open from the start so students find it (not remembered: lab computers are shared); phones are too small
  const [simOpen, setSimOpen] = useState(() => !window.matchMedia('(max-width: 600px)').matches);
  const [gen, setGen] = useState<GenResult>(EMPTY);
  const [reset, setReset] = useState(0);
  const [load, setLoad] = useState<LoadRequest | null>(null);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState(readName);
  const [wiringFocus, setWiringFocus] = useState<ModuleId | undefined>();
  const [wiringParts, setWiringParts] = useState<ModuleId[] | undefined>();
  const [wiringPins, setWiringPins] = useState<Lesson['pins']>();
  /** lesson the sensor guide was opened from (shows the way back to it) */
  const [returnTo, setReturnTo] = useState<string | undefined>();
  /** portrait tablets show the right dock as a bottom sheet; this makes it cover the screen */
  const [sheetFull, setSheetFull] = useState(false);
  /** phones are for looking things up; the note says so until it is dismissed (CSS shows it on phones only) */
  const [phoneNote, setPhoneNote] = useState(true);
  const [installEv, setInstallEv] = useState<InstallEvent | null>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const exportMenuRef = useRef<HTMLDetailsElement>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const refreshUndo = () => {
    const ws = wsRef.current;
    setCanUndo(!!ws && ws.getUndoStack().length > 0);
    setCanRedo(!!ws && ws.getRedoStack().length > 0);
  };
  const codeMenuRef = useRef<HTMLDetailsElement>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [platform, setPlatform] = useState<'pc' | 'ipad'>(() => (isIOSDevice() ? 'ipad' : 'pc'));
  const [theme, setTheme] = useState<'auto' | 'light' | 'dark'>(() => {
    try {
      const v = localStorage.getItem('cuagri.theme');
      return v === 'light' || v === 'dark' ? v : 'auto';
    } catch {
      return 'auto';
    }
  });
  const sim = useMemo(() => new Sim(), []);
  // only re-render the app when the simulation starts or stops, not on every simulator tick
  const running = useSyncExternalStore(sim.subscribe, () => sim.state.running);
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
        closeAllMenus();
        setExportOpen(false);
        setHelpOpen(false);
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

  /** one importable MakeCode project (main.ts + pxt.json with the extension dependency) */
  const downloadProject = () => saveBlob(buildMkcd(name.trim() || 'BitBlocks', gen.code), `${fileBase}.mkcd`, 'application/octet-stream');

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
  const closeAllMenus = () => {
    menuRef.current?.removeAttribute('open');
    codeMenuRef.current?.removeAttribute('open');
    exportMenuRef.current?.removeAttribute('open');
  };

  // <details> menus do not close by themselves: close them when the user clicks anywhere outside the open
  // menu (another button, the workspace, a panel) so they never stay stuck on top of other content
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      for (const d of [menuRef.current, codeMenuRef.current, exportMenuRef.current]) {
        if (d?.open && !d.contains(e.target as Node)) d.removeAttribute('open');
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, []);

  useEffect(() => {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);
  const changeTheme = (m: 'auto' | 'light' | 'dark') => {
    setTheme(m);
    try {
      localStorage.setItem('cuagri.theme', m);
    } catch {
      /* ignore */
    }
  };
  const resetProgress = () => {
    try {
      localStorage.removeItem('cuagri.done');
      localStorage.removeItem('cuagri.lesson');
      forgetChecks();
    } catch {
      /* ignore */
    }
    setDrawer(null); // the lessons panel re-reads its progress the next time it opens
  };
  /** shared classroom computers: wipe one person's work (language and theme are the machine's) */
  const startFresh = () => {
    try {
      for (const key of [STORE, 'cuagri.name', 'cuagri.done', 'cuagri.lesson']) localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
    location.reload(); // also drops undo history, the simulator and the check counts held in memory
  };
  useEffect(() => {
    if (!drawer) setSheetFull(false);
  }, [drawer]);
  // On narrow screens two docks would squeeze the blocks away, so only one dock is open at a time.
  const isNarrow = () => window.matchMedia('(max-width: 1100px)').matches;
  const toggleDrawer = (d: Exclude<Drawer, null>) => {
    const next = drawer === d ? null : d;
    setDrawer(next);
    if (next && isNarrow()) setSimOpen(false);
  };
  /** show the sensor guide; opened while a lesson is showing, it remembers that lesson and lists its parts */
  const showWiring = (focus?: ModuleId, parts?: ModuleId[]) => {
    const from = drawer === 'lessons' ? loadLessonState().id : undefined;
    setReturnTo(from);
    setWiringFocus(focus);
    const lesson = from ? lessonById(from) : undefined;
    setWiringParts(parts ?? lesson?.parts);
    setWiringPins(lesson?.pins);
    setDrawer('wiring');
    if (isNarrow()) setSimOpen(false);
  };
  const backLesson = returnTo ? lessonById(returnTo) : undefined;
  /** from the sensor guide on to the lesson's "Build" step */
  const goBuild = () => {
    if (returnTo) saveLessonState(returnTo, 1);
    setSheetFull(false); // the build steps are followed with the blocks in view
    setDrawer('lessons');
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
          {/* language dropdown like MakeCode's "JavaScript ▾": Python arrives in a later release */}
          <details className="menu codemenu" ref={codeMenuRef}>
            <summary aria-label={t('codeLanguage')}>▾</summary>
            <div className="menu-pop">
              <button onClick={() => { setView('js'); codeMenuRef.current?.removeAttribute('open'); }}>{'{ }'} JavaScript</button>
              <button disabled title={t('pythonSoon')}>🐍 Python <span className="muted small">· {t('pythonSoon')}</span></button>
            </div>
          </details>
        </div>

        <div className="top-actions">
          {/* only what is used all through a class: language, theme and installing live in the settings menu */}
          <button className={`nav ${simOpen ? 'on' : ''}`} onClick={toggleSim} aria-pressed={simOpen} aria-label={t('tabSimShort')}>
            <Icon name="play" size={17} /><span className="lbl lbl-th">{t('tabSimShort')}</span>
          </button>
          <span className="nav-sep" aria-hidden />
          <button className={`nav ${drawer === 'lessons' ? 'on' : ''}`} onClick={() => toggleDrawer('lessons')} aria-pressed={drawer === 'lessons'}>
            <Icon name="book" size={17} /><span className="lbl-th">{t('tabLessons')}</span>
          </button>
          <button className={`nav ${drawer === 'wiring' ? 'on' : ''}`} onClick={() => (drawer === 'wiring' ? setDrawer(null) : showWiring())} aria-pressed={drawer === 'wiring'}>
            <Icon name="plug" size={17} /><span className="lbl-th">{t('tabWiring')}</span>
          </button>
          <span className="nav-sep wide" aria-hidden />
          <button className="icon-nav" onClick={() => setHelpOpen(true)} title={t('helpBtn')} aria-label={t('helpBtn')}>?</button>
          <details className="menu" ref={menuRef}>
            <summary className="icon-nav" title={t('settingsBtn')} aria-label={t('settingsBtn')}>⚙</summary>
            <div className="menu-pop settings-pop">
              {/* both names, so the switch can be found from either language */}
              <div className="set-title">ภาษา · Language</div>
              <div className="seg theme-seg" role="group" aria-label={t('language')}>
                <button className={lang === 'th' ? 'on' : ''} aria-pressed={lang === 'th'} onClick={() => { changeLang('th'); closeMenu(); }}>ไทย</button>
                <button className={lang === 'en' ? 'on' : ''} aria-pressed={lang === 'en'} onClick={() => { changeLang('en'); closeMenu(); }}>English</button>
              </div>
              <div className="set-title">{t('theme')}</div>
              <div className="seg theme-seg" role="group" aria-label={t('theme')}>
                {(['auto', 'light', 'dark'] as const).map((m) => (
                  <button key={m} className={theme === m ? 'on' : ''} onClick={() => changeTheme(m)}>
                    {t(m === 'auto' ? 'themeAuto' : m === 'light' ? 'themeLight' : 'themeDark')}
                  </button>
                ))}
              </div>
              <hr />
              {installEv && (
                <button onClick={() => { void installEv.prompt().then(() => setInstallEv(null)); closeMenu(); }}>📲 {t('installApp')}</button>
              )}
              <button className="only-small" onClick={() => { setHelpOpen(true); closeMenu(); }}>❓ {t('helpBtn')}</button>
              <button onClick={() => { void askConfirm('new', t('confirmNew')).then((ok) => ok && setReset((n) => n + 1)); closeMenu(); }}>🆕 {t('newProject')}</button>
              <button onClick={() => { fileRef.current?.click(); closeMenu(); }}>📂 {t('importFile')}</button>
              <button onClick={() => { exportProject(); closeMenu(); }}>💾 {t('exportFile')}</button>
              <hr />
              <button onClick={() => { void askConfirm('reset', t('confirmResetProgress')).then((ok) => ok && resetProgress()); closeMenu(); }}>♻️ {t('resetProgress')}</button>
              <button onClick={() => { void askConfirm('handover', t('confirmHandover')).then((ok) => ok && startFresh()); closeMenu(); }}>👤 {t('handover')}</button>
            </div>
          </details>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => void importProject(e.target.files?.[0])} />
        </div>
      </header>

      {phoneNote && (
        <div className="phone-note" role="note">
          <span>{t('phoneNote')}</span>
          <button className="icon-btn" onClick={() => setPhoneNote(false)} aria-label={t('close')}>✕</button>
        </div>
      )}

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
            <Editor lang={lang} onCode={(g) => { setGen(g); refreshUndo(); }} onWorkspace={(w) => (wsRef.current = w)} resetToken={reset} load={load} />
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
          <aside className={`dock dock-right ${sheetFull ? 'full' : ''}`} aria-label={drawer}>
            <div className="drawer-head">
              <strong>{drawer === 'lessons' ? t('tabLessons') : t('tabWiring')}</strong>
              {drawer === 'wiring' && backLesson && (
                <button className="backbtn" onClick={() => setDrawer('lessons')} title={backLesson.title[lang].replace(/^\d+\.\s*/, '')}>
                  <span aria-hidden>‹</span>
                  <span>{backLesson.practice
                    ? `${t('backToPractice')} ${CHALLENGES.indexOf(backLesson) + 1}`
                    : `${t('backToLesson')} ${LESSONS.indexOf(backLesson) + 1}`}</span>
                </button>
              )}
              <button className="icon-btn sheet-toggle" onClick={() => setSheetFull((f) => !f)} aria-pressed={sheetFull}
                title={t(sheetFull ? 'shrinkPanel' : 'expandPanel')} aria-label={t(sheetFull ? 'shrinkPanel' : 'expandPanel')}>
                {sheetFull ? '▾' : '▴'}
              </button>
              <button className="icon-btn" onClick={() => setDrawer(null)} aria-label={t('close')}>✕</button>
            </div>
            {/* keyed so each panel has its own scroll position */}
            <div className="drawer-body" key={drawer}>
              {drawer === 'lessons' && (
                <LessonsPanel
                  lang={lang}
                  simCode={gen.simCode}
                  onLoad={(json, advanced) => { setLoad({ n: Date.now(), json, advanced }); setView('blocks'); }}
                  onWiring={showWiring}
                  onTest={testLesson}
                />
              )}
              {drawer === 'wiring' && <WiringPanel lang={lang} pins={gen.pins} used={gen.used} focus={wiringFocus} lessonParts={wiringParts} lessonPins={wiringPins} onBuild={backLesson ? goBuild : undefined} />}
            </div>
          </aside>
        )}
      </main>

      <footer className="bottombar">
        {/* like MakeCode: Download (+ more options) | project name + save | ... | undo redo zoom */}
        <div className="dl-group">
          <button className="export-btn" onClick={() => setExportOpen(true)} disabled={!gen.code} title={gen.code ? t('exportBtn') : t('exportNeed')}>
            <Icon name="download" size={20} /> <span className="lbl-th">{t('exportBtn')}</span>
          </button>
          <details className="menu export-more" ref={exportMenuRef}>
            <summary aria-label={t('moreExport')} title={t('moreExport')}><Icon name="dots" /></summary>
            <div className="menu-pop up">
              <button disabled={!gen.code} onClick={() => { downloadProject(); exportMenuRef.current?.removeAttribute('open'); }}>📦 {t('exportProject')}</button>
              <button disabled={!gen.code} onClick={() => { void copy(); exportMenuRef.current?.removeAttribute('open'); }}>📋 {copied ? t('copied') : t('copy')}</button>
              <button disabled={!gen.code} onClick={() => { saveBlob(gen.code, `${fileBase}.ts`, 'text/plain'); exportMenuRef.current?.removeAttribute('open'); }}>📄 {t('download')}</button>
              <a className="btn" href="https://makecode.microbit.org/" target="_blank" rel="noreferrer" onClick={() => exportMenuRef.current?.removeAttribute('open')}>🔗 {t('openMakeCode')}</a>
            </div>
          </details>
        </div>

        <div className="name-group">
          <input className="name-input" value={name} onChange={(e) => changeName(e.target.value)} placeholder={t('projectName')} aria-label={t('projectName')} maxLength={40} />
          <button className="bb-btn" onClick={exportProject} title={t('exportFile')} aria-label={t('exportFile')}><Icon name="save" /></button>
          <button className="bb-btn bb-open" onClick={() => fileRef.current?.click()} title={t('importFile')} aria-label={t('importFile')}><Icon name="folder" /></button>
        </div>

        <div className="bb-run">
          <button className={`round ${running ? 'stop' : 'go'}`} onClick={running ? () => sim.stop() : runSim} disabled={!gen.simCode && !running}
            title={running ? t('stopSim') : t('runSim')} aria-label={running ? t('stopSim') : t('runSim')}>
            {running ? '■' : '▶'}
          </button>
          <button className="round" onClick={runSim} disabled={!gen.simCode} title={t('restartSim')} aria-label={t('restartSim')}>↻</button>
          <span className={`run-dot ${running ? 'on' : ''}`} aria-hidden />
        </div>

        <div className="bb-right">
          <div className="bb-pair">
            <button className="bb-btn" onClick={() => { wsRef.current?.undo(false); refreshUndo(); }} disabled={!canUndo} title={t('undo')} aria-label={t('undo')}><Icon name="undo" /></button>
            <button className="bb-btn" onClick={() => { wsRef.current?.undo(true); refreshUndo(); }} disabled={!canRedo} title={t('redo')} aria-label={t('redo')}><Icon name="redo" /></button>
          </div>
          <div className="bb-pair bb-zoom">
            <button className="bb-btn" onClick={() => wsRef.current?.zoomCenter(-1)} title={t('zoomOut')} aria-label={t('zoomOut')}><Icon name="minus" /></button>
            <button className="bb-btn" onClick={() => wsRef.current?.zoomCenter(1)} title={t('zoomIn')} aria-label={t('zoomIn')}><Icon name="plus" /></button>
          </div>
        </div>
      </footer>

      {helpOpen && (
        <div className="modal-back" onClick={() => setHelpOpen(false)}>
          <div className="modal help-modal" role="dialog" aria-modal="true" aria-label={t('helpBtn')} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <strong>{t('helpTitle')}</strong>
              <button className="icon-btn" onClick={() => setHelpOpen(false)} aria-label={t('close')}>✕</button>
            </div>
            <h4>{t('helpStartTitle')}</h4>
            <ol className="steps">
              <li>{t('helpStep1')}</li>
              <li>{t('helpStep2')}</li>
              <li>{t('helpStep3')}</li>
              <li>{t('helpStep4')}</li>
            </ol>
            <h4>{t('helpTipsTitle')}</h4>
            <ul className="steps">
              <li>{t('helpTip1')}</li>
              <li>{t('helpTip2')}</li>
              <li>{t('helpTip3')}</li>
            </ul>
            <details className="manual" open={isIOSDevice()}>
              <summary>📱 {t('ipadTitle')}</summary>
              <IpadGuide lang={lang} compact={false} />
            </details>
            <h4>{t('helpLinksTitle')}</h4>
            <div className="row">
              <a className="btn" href="https://makecode.microbit.org/" target="_blank" rel="noreferrer">MakeCode</a>
              <a className="btn" href="https://wiki.elecfreaks.com/en/microbit/wisdom-life/microbit-smart-science-iot-kit/" target="_blank" rel="noreferrer">ELECFREAKS wiki</a>
              <a className="btn" href="https://www.smartiot.space/" target="_blank" rel="noreferrer">SmartIoT</a>
            </div>
          </div>
        </div>
      )}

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
            <div className="plat-tabs" role="tablist" aria-label="platform">
              <button role="tab" aria-selected={platform === 'pc'} className={platform === 'pc' ? 'on' : ''} onClick={() => setPlatform('pc')}>💻 {t('tabPc')}</button>
              <button role="tab" aria-selected={platform === 'ipad'} className={platform === 'ipad' ? 'on' : ''} onClick={() => setPlatform('ipad')}>📱 {t('tabIpad')}</button>
            </div>
            {platform === 'pc' ? <PcGuide lang={lang} /> : <IpadGuide lang={lang} compact />}
            <input className="name-input" value={name} onChange={(e) => changeName(e.target.value)} placeholder={t('projectName')} aria-label={t('projectName')} maxLength={40} />
            <div className="row">
              <button className="primary big" onClick={downloadProject} disabled={!gen.code}>
                <Icon name="download" size={18} /> {t('exportProject')}
              </button>
              <a className="btn" href="https://makecode.microbit.org/" target="_blank" rel="noreferrer">{t('openMakeCode')}</a>
            </div>
            <details className="manual">
              <summary>{t('exportManual')}</summary>
              <pre className="code">{gen.code || t('emptyCode')}</pre>
              <div className="row">
                <button onClick={copy} disabled={!gen.code}>{copied ? t('copied') : t('copy')}</button>
                <button onClick={() => saveBlob(gen.code, `${fileBase}.ts`, 'text/plain')} disabled={!gen.code}>{t('download')}</button>
              </div>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}
