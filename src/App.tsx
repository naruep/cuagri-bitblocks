import { useEffect, useMemo, useRef, useState } from 'react';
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

type Tab = 'code' | 'sim' | 'wiring' | 'lessons';
const EMPTY: GenResult = { code: '', simCode: '', provisional: [], pins: [], used: [] };

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [tab, setTab] = useState<Tab>('code');
  const [gen, setGen] = useState<GenResult>(EMPTY);
  const [reset, setReset] = useState(0);
  const [load, setLoad] = useState<LoadRequest | null>(null);
  const [copied, setCopied] = useState(false);
  const [wiringFocus, setWiringFocus] = useState<ModuleId | undefined>();
  const [installEv, setInstallEv] = useState<InstallEvent | null>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const sim = useMemo(() => new Sim(), []);
  const t = useMemo(() => makeT(lang), [lang]);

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

  const changeLang = (l: Lang) => {
    setLang(l);
    try {
      localStorage.setItem('cuagri.lang', l);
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

  const saveBlob = (text: string, name: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportProject = () => {
    if (wsRef.current) saveBlob(JSON.stringify(Blockly.serialization.workspaces.save(wsRef.current)), 'cuagri-project.json', 'application/json');
  };

  const importProject = async (file: File | undefined) => {
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      if (!json?.blocks) throw new Error('bad file');
      setLoad({ n: Date.now(), json });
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

  const tabs: [Tab, string][] = [
    ['lessons', 'tabLessons'],
    ['code', 'tabCode'],
    ['sim', 'tabSim'],
    ['wiring', 'tabWiring'],
  ];

  return (
    <div className="app">
      <header>
        <div className="brand">
          <strong>{t('appTitle')}</strong>
          <span>{t('appSubtitle')}</span>
        </div>
        <div className="actions">
          {installEv && (
            <button onClick={() => void installEv.prompt().then(() => setInstallEv(null))}>{t('installApp')}</button>
          )}
          <button onClick={exportProject}>{t('exportFile')}</button>
          <button onClick={() => fileRef.current?.click()}>{t('importFile')}</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => void importProject(e.target.files?.[0])} />
          <button onClick={() => window.confirm(t('confirmNew')) && setReset((n) => n + 1)}>{t('newProject')}</button>
          <div className="seg" role="group" aria-label={t('language')}>
            <button className={lang === 'th' ? 'on' : ''} onClick={() => changeLang('th')}>ไทย</button>
            <button className={lang === 'en' ? 'on' : ''} onClick={() => changeLang('en')}>EN</button>
          </div>
        </div>
      </header>

      <main className={tab === 'code' ? '' : 'wide'}>
        <section className="editor">
          <Editor lang={lang} onCode={setGen} onWorkspace={(w) => (wsRef.current = w)} resetToken={reset} load={load} />
        </section>

        <aside className="side">
          <nav className="tabs">
            {tabs.map(([k, label]) => (
              <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
                {t(label)}
              </button>
            ))}
          </nav>

          {tab === 'code' && (
            <div className="panel">
              {conflict && <div className="warn">{t('pinConflict')}</div>}
              {gen.provisional.length > 0 && (
                <div className="warn">
                  {t('provisional')} {gen.provisional.map((x) => blockLabel(x, t)).join(', ')}
                </div>
              )}
              <pre className="code">{gen.code || t('emptyCode')}</pre>
              <div className="row">
                <button onClick={copy} disabled={!gen.code}>{copied ? t('copied') : t('copy')}</button>
                <button onClick={() => saveBlob(gen.code, 'main.ts', 'text/plain')} disabled={!gen.code}>{t('download')}</button>
                <a className="btn" href="https://makecode.microbit.org/" target="_blank" rel="noreferrer">
                  {t('openMakeCode')}
                </a>
              </div>
              <details open>
                <summary>{t('exportHelpTitle')}</summary>
                <ol>
                  <li>{t('exportHelp1')}</li>
                  <li>{t('exportHelp2')}</li>
                  <li>{t('exportHelp3')}</li>
                  <li>{t('exportHelp4')}</li>
                </ol>
              </details>
            </div>
          )}
          {tab === 'sim' && <SimPanel sim={sim} lang={lang} simCode={gen.simCode} used={gen.used} />}
          {tab === 'wiring' && <WiringPanel lang={lang} pins={gen.pins} used={gen.used} focus={wiringFocus} />}
          {tab === 'lessons' && (
            <LessonsPanel
              lang={lang}
              simCode={gen.simCode}
              onLoad={(json) => setLoad({ n: Date.now(), json })}
              onWiring={(id) => {
                setWiringFocus(id);
                setTab('wiring');
              }}
            />
          )}
        </aside>
      </main>
    </div>
  );
}
