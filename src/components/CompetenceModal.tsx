import { useEffect, useState } from 'react';
import { CalendarPlus, X } from 'lucide-react';
import {
  getCompetenceLabelFromId,
  getNextCompetenceIdAndLabel,
} from '../utils/fiscalHelpers';

interface CompetenceModalProps {
  open: boolean;
  currentCompetenceId: string;
  existingIds: string[];
  companyCount: number;
  onClose: () => void;
  onCreate: (newId: string, mode: 'clone_structural' | 'clean') => void;
}

export function CompetenceModal({
  open,
  currentCompetenceId,
  existingIds,
  companyCount,
  onClose,
  onCreate,
}: CompetenceModalProps) {
  const suggested = getNextCompetenceIdAndLabel(currentCompetenceId);
  const [monthInput, setMonthInput] = useState(suggested.id);
  const [mode, setMode] = useState<'clone_structural' | 'clean'>('clone_structural');

  useEffect(() => {
    if (open) {
      setMonthInput(getNextCompetenceIdAndLabel(currentCompetenceId).id);
      setMode('clone_structural');
    }
  }, [open, currentCompetenceId]);

  if (!open) return null;

  const alreadyExists = existingIds.includes(monthInput);
  const previewLabel = getCompetenceLabelFromId(monthInput);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!monthInput) return;
    onCreate(monthInput, mode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Virada de Competência"
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <CalendarPlus className="h-5 w-5 text-blue-700 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Nova Competência Mensal
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            A virada de competência preserva todo o histórico de meses anteriores e
            prepara a matriz mensal para as{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {companyCount} empresas
            </span>{' '}
            cadastradas.
          </p>

          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Mês / Ano de Referência
            </span>
            <input
              type="month"
              value={monthInput}
              onChange={(e) => setMonthInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
            />
            <span className="mt-1 block text-[11px] text-slate-500 dark:text-slate-400">
              Exibição no painel:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {previewLabel}
              </strong>
            </span>
          </label>

          {alreadyExists ? (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-3 py-2.5 text-xs text-amber-900 dark:text-amber-300">
              A competência <strong>{previewLabel}</strong> já existe no histórico.
              Ao confirmar, você será direcionado para ela sem sobrescrever seus dados.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Modelo de Inicialização das Etapas
              </div>
              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <input
                  type="radio"
                  name="compMode"
                  checked={mode === 'clone_structural'}
                  onChange={() => setMode('clone_structural')}
                  className="mt-0.5 accent-blue-700"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Inteligente (Recomendado)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Mantém regras estruturais (Simples Nacional, Não Contribuinte,
                    Sem Acesso) e reinicia as conferências mensais como Pendente.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 p-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60">
                <input
                  type="radio"
                  name="compMode"
                  checked={mode === 'clean'}
                  onChange={() => setMode('clean')}
                  className="mt-0.5 accent-blue-700"
                />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Zerar todas as conferências
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Inicia todas as etapas mensais em branco/Pendente, aplicando apenas
                    o regime tributário de cada empresa.
                  </div>
                </div>
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
            >
              {alreadyExists ? `Abrir ${previewLabel}` : `Criar ${previewLabel}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
