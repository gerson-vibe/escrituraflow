import { AlertTriangle, Loader2, X } from 'lucide-react';
import { FiscalStoreState } from '../types/fiscal';

interface RestoreBackupModalProps {
  pendingBackup: FiscalStoreState | null;
  restoring: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function RestoreBackupModal({
  pendingBackup,
  restoring,
  onCancel,
  onConfirm,
}: RestoreBackupModalProps) {
  if (!pendingBackup) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Confirmar restauração de backup"
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Substituir dados pelo backup?
            </h2>
          </div>
          <button
            type="button"
            disabled={restoring}
            onClick={onCancel}
            aria-label="Fechar"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            Esta ação substituirá todas as empresas e competências atualmente
            salvas localmente neste navegador pelo conteúdo deste arquivo de
            backup:
          </p>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 space-y-1 font-mono text-[11px] text-slate-800 dark:text-slate-200">
            <div>Empresas no backup: {pendingBackup.companies.length}</div>
            <div>Competências no backup: {pendingBackup.competences.length}</div>
          </div>
          <p className="text-rose-700 dark:text-rose-400 font-medium">
            Os dados locais atuais serão substituídos permanentemente.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 px-5 py-3.5">
          <button
            type="button"
            disabled={restoring}
            onClick={onCancel}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={restoring}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50 transition-colors"
          >
            {restoring && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{restoring ? 'Restaurando...' : 'Sim, substituir dados'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
