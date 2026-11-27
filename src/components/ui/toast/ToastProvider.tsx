import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '../Icon';
import { ToastContext, type ToastApi, type ToastTone } from './toast-context';
import styles from './Toast.module.scss';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

const TONE_ICONS: Record<ToastTone, IconName> = { success: 'check', error: 'alert', info: 'check' };

/** Durée d'affichage d'un message. */
export const TOAST_DURATION_MS = 3500;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
    };
  }, []);

  const show = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = nextId.current++;
    setToasts((current) => [...current, { id, message, tone }]);
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, TOAST_DURATION_MS);
    timers.current.add(timer);
  }, []);

  const api = useMemo<ToastApi>(() => ({ show }), [show]);

  return (
    <ToastContext value={api}>
      {children}
      {/* Région annoncée par les lecteurs d'écran ; placée au-dessus de la barre inférieure. */}
      <div className={styles.viewport} role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`${styles.toast} ${styles[toast.tone]}`}>
            <Icon name={TONE_ICONS[toast.tone]} size={18} />
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
