import { useCallback, useRef, useState } from 'react';
import { ToastMessage } from '../components/Toast';
import { copyToClipboard } from '../utils/fiscalHelpers';

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      timerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2600);
    },
    []
  );

  const handleCopy = useCallback(
    async (text: string, label: string) => {
      const ok = await copyToClipboard(text);
      if (ok) {
        showToast(label, 'success');
      } else {
        showToast('Não foi possível copiar automaticamente', 'warning');
      }
    },
    [showToast]
  );

  return { toast, showToast, handleCopy };
}
