import { Building2, Plus, Upload } from 'lucide-react';

interface EmptyCompaniesStateProps {
  onImportSpreadsheet?: () => void;
  onAddCompany?: () => void;
}

export function EmptyCompaniesState({
  onImportSpreadsheet,
  onAddCompany,
}: EmptyCompaniesStateProps) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
        <Building2 className="h-5 w-5" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
        Nenhuma empresa cadastrada — importe sua planilha ou cadastre manualmente
      </h3>
      <p className="mt-1 max-w-md mx-auto text-xs text-slate-500 dark:text-slate-400">
        Sua conta começa vazia e privada. Importe uma planilha Excel/CSV com
        sua carteira de clientes ou adicione a primeira empresa manualmente.
      </p>

      {(onImportSpreadsheet || onAddCompany) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {onImportSpreadsheet && (
            <button
              type="button"
              onClick={onImportSpreadsheet}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Upload className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
              Importar Planilha
            </button>
          )}
          {onAddCompany && (
            <button
              type="button"
              onClick={onAddCompany}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Cadastrar Empresa
            </button>
          )}
        </div>
      )}
    </div>
  );
}
