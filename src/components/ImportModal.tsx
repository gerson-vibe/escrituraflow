import { useRef, useState } from 'react';
import { FileSpreadsheet, Upload, X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  ParsedImportResult,
  parseSpreadsheetImport,
} from '../utils/exportUtils';

interface ImportModalProps {
  open: boolean;
  competenceLabel: string;
  onClose: () => void;
  onConfirmImport: (
    result: ParsedImportResult,
    updateExisting: boolean
  ) => void;
}

export function ImportModal({
  open,
  competenceLabel,
  onClose,
  onConfirmImport,
}: ImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<ParsedImportResult | null>(null);
  const [updateExisting, setUpdateExisting] = useState(true);

  if (!open) return null;

  const handleFile = async (file: File) => {
    setLoading(true);
    setError('');
    setFileName(file.name);
    try {
      const result = await parseSpreadsheetImport(file);
      setParsed(result);
    } catch (err) {
      setParsed(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível ler a planilha selecionada.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setParsed(null);
    setError('');
    setFileName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Importar Planilha Excel ou CSV"
        className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-blue-700 dark:text-blue-400" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Importar Planilha Excel / CSV
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reconhece automaticamente colunas de CNPJ, Empresas, Logins e Etapas ({competenceLabel})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-4 fiscal-scroll">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 p-6 text-center hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition-colors"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <Upload className="mx-auto h-7 w-7 text-slate-400" />
            <div className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
              {loading
                ? 'Lendo planilha...'
                : fileName
                  ? fileName
                  : 'Clique ou arraste sua planilha (.xlsx, .xls, .csv)'}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Compatível com o layout atual de Controle Fiscal (Principal / Central)
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {parsed && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 px-4 py-2.5 text-xs text-emerald-900 dark:text-emerald-300">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <span className="tabular-nums">
                    {parsed.rows.length} empresas identificadas com sucesso
                  </span>
                </div>
                <span className="text-emerald-700 dark:text-emerald-400">
                  {parsed.detectedColumns.length} colunas mapeadas
                </span>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={updateExisting}
                  onChange={(e) => setUpdateExisting(e.target.checked)}
                  className="accent-blue-700 rounded"
                />
                <span>
                  Atualizar dados cadastrais (logins, certificado, regime) quando o CNPJ já existir
                </span>
              </label>

              {parsed.rows.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-3 py-2 font-semibold">CNPJ</th>
                        <th className="px-3 py-2 font-semibold">Empresa</th>
                        <th className="px-3 py-2 font-semibold">Regime</th>
                        <th className="px-3 py-2 font-semibold">Município/UF</th>
                        <th className="px-3 py-2 font-semibold">Login Pref.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {parsed.rows.slice(0, 6).map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {r.company.cnpj}
                          </td>
                          <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100 max-w-[200px] truncate">
                            {r.company.razaoSocial}
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {r.company.regime}
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {r.company.municipio}/{r.company.uf}
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                            {r.company.loginPrefeitura}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {parsed.rows.length > 6 && (
                    <div className="bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
                      Mostrando 6 de {parsed.rows.length} linhas detectadas.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!parsed || parsed.rows.length === 0}
            onClick={() => {
              if (!parsed) return;
              onConfirmImport(parsed, updateExisting);
              handleClose();
            }}
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            Confirmar Importação
          </button>
        </div>
      </div>
    </div>
  );
}
