import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export type SheetState = { kind: 'detail'; id: string } | { kind: 'form'; id?: string } | null;

interface ToastState {
  msg: string;
  undo?: () => void;
}

interface ConfirmState {
  msg: string;
  yes: string;
  resolve: (ok: boolean) => void;
}

interface UI {
  sheet: SheetState;
  openDetail: (id: string) => void;
  openForm: (id?: string) => void;
  closeSheet: () => void;
  toast: (msg: string, undo?: () => void) => void;
  confirm: (msg: string, yes?: string) => Promise<boolean>;
}

const Ctx = createContext<UI | null>(null);

export function useUI(): UI {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUI outside UIProvider');
  return v;
}

export function UIProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetState>(null);
  const [toastState, setToast] = useState<ToastState | null>(null);
  const [ask, setAsk] = useState<ConfirmState | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();

  const toast = useCallback((msg: string, undo?: () => void) => {
    setToast({ msg, undo });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), undo ? 6000 : 3000);
  }, []);

  const confirm = useCallback(
    (msg: string, yes = 'Delete') => new Promise<boolean>((resolve) => setAsk({ msg, yes, resolve })),
    [],
  );

  const answer = (ok: boolean) => {
    ask?.resolve(ok);
    setAsk(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (ask) answer(false);
      else setSheet(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    document.body.style.overflow = sheet ? 'hidden' : '';
  }, [sheet]);

  const value = useMemo<UI>(
    () => ({
      sheet,
      openDetail: (id) => setSheet({ kind: 'detail', id }),
      openForm: (id) => setSheet({ kind: 'form', id }),
      closeSheet: () => setSheet(null),
      toast,
      confirm,
    }),
    [sheet, toast, confirm],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {ask && (
        <div className="dialog" role="presentation">
          <div className="box" role="alertdialog" aria-modal="true" aria-labelledby="ask-msg">
            <p id="ask-msg" style={{ margin: '0 0 16px', fontWeight: 600 }}>
              {ask.msg}
            </p>
            <div className="btnrow" style={{ justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => answer(false)}>
                Cancel
              </button>
              <button className="btn primary" autoFocus onClick={() => answer(true)}>
                {ask.yes}
              </button>
            </div>
          </div>
        </div>
      )}
      {toastState && (
        <div className="toast" role="status">
          <span>{toastState.msg}</span>
          {toastState.undo && (
            <button
              onClick={() => {
                toastState.undo?.();
                setToast(null);
              }}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </Ctx.Provider>
  );
}
