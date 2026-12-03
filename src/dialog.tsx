import { useEffect, useRef, useSyncExternalStore } from 'react';

/** Friendly confirm popup that replaces window.confirm. `await askConfirm(...)` resolves true / false. */
export type ConfirmKind = 'replace' | 'new' | 'delete' | 'reset' | 'handover';

type Req = { kind: ConfirmKind; message: string; resolve: (ok: boolean) => void };

let current: Req | null = null;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function askConfirm(kind: ConfirmKind, message: string): Promise<boolean> {
  current?.resolve(false);
  return new Promise((resolve) => {
    current = { kind, message, resolve };
    emit();
  });
}

function close(ok: boolean) {
  const r = current;
  current = null;
  emit();
  r?.resolve(ok);
}

const TEXT = {
  th: {
    cancel: 'ยกเลิก',
    replace: { icon: '🔄', title: 'แทนที่บล็อกปัจจุบัน?', ok: 'ใช่ โหลดเลย', tone: 'warn' },
    new: { icon: '🆕', title: 'เริ่มโปรเจกต์ใหม่?', ok: 'ใช่ เริ่มใหม่', tone: 'warn' },
    delete: { icon: '🗑️', title: 'ลบบล็อกที่เลือก?', ok: 'ลบเลย', tone: 'danger' },
    reset: { icon: '♻️', title: 'ล้างความคืบหน้า?', ok: 'ล้างเลย', tone: 'danger' },
    handover: { icon: '👤', title: 'เริ่มใหม่สำหรับคนถัดไป?', ok: 'ล้างทั้งหมด', tone: 'danger' },
    hint: 'งานที่ทำไว้จะหายไป',
  },
  en: {
    cancel: 'Cancel',
    replace: { icon: '🔄', title: 'Replace your current blocks?', ok: 'Yes, load it', tone: 'warn' },
    new: { icon: '🆕', title: 'Start a new project?', ok: 'Yes, start over', tone: 'warn' },
    delete: { icon: '🗑️', title: 'Delete the selected blocks?', ok: 'Delete', tone: 'danger' },
    reset: { icon: '♻️', title: 'Clear your progress?', ok: 'Clear', tone: 'danger' },
    handover: { icon: '👤', title: 'Start fresh for the next person?', ok: 'Clear everything', tone: 'danger' },
    hint: 'Your current work will be lost',
  },
} as const;

export default function DialogHost() {
  const req = useSyncExternalStore(
    (f) => { subs.add(f); return () => { subs.delete(f); }; },
    () => current,
  );
  const okRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!req) return;
    okRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [req]);

  if (!req) return null;
  const L = document.documentElement.lang === 'en' ? TEXT.en : TEXT.th;
  const k = L[req.kind];
  return (
    <div className="modal-back cd-back" onPointerDown={(e) => { if (e.target === e.currentTarget) close(false); }}>
      <div className={`cd-box tone-${k.tone}`} role="alertdialog" aria-modal="true" aria-labelledby="cd-title" aria-describedby="cd-msg">
        <div className="cd-icon" aria-hidden>{k.icon}</div>
        <h3 id="cd-title">{k.title}</h3>
        <p id="cd-msg">{req.message}</p>
        {req.kind !== 'delete' && <p className="cd-hint">{L.hint}</p>}
        <div className="cd-actions">
          <button className="cd-cancel" onClick={() => close(false)}>{L.cancel}</button>
          <button ref={okRef} className="cd-ok" onClick={() => close(true)}>{k.ok}</button>
        </div>
      </div>
    </div>
  );
}
