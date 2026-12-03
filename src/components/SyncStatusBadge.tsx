import { AlertCircle, Check, HardDrive, Loader2 } from 'lucide-react';
import { SyncStatus } from '../hooks/useLocalFiscalStore';

interface SyncStatusBadgeProps {
  status: SyncStatus;
  error: string | null;
  onDismissError?: () => void;
}

export function SyncStatusBadge({
  status,
  error,
  onDismissError,
}: SyncStatusBadgeProps) {
  if (status === 'saving') {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
      >
        <Loader2 className="h-3 w-3 animate-spin text-blue-600 dark:text-blue-400" />
        <span>Salvando…</span>
      </span>
    );
  }

  if (status === 'saved') {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 whitespace-nowrap"
      >
        <Check className="h-3 w-3" />
        <span>Salvo</span>
      </span>
    );
  }

  if (status === 'error') {
    return (
      <button
        type="button"
        onClick={onDismissError}
        title={error || 'Erro ao salvar alterações localmente'}
        className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-2 py-1 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors whitespace-nowrap"
      >
        <AlertCircle className="h-3 w-3 shrink-0" />
        <span>Erro ao salvar</span>
      </button>
    );
  }

  return (
    <span
      title="Base local armazenada com segurança no navegador (IndexedDB)"
      className="hidden lg:inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap"
    >
      <HardDrive className="h-3 w-3" />
      <span>Local</span>
    </span>
  );
}
