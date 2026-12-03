import { Download, Globe, ShieldCheck, X } from 'lucide-react';

interface LocalSetupGuideModalProps {
  open: boolean;
  companyCount: number;
  onClose: () => void;
  onExportBackup: () => void;
  onOpenDriveSync: () => void;
}

export function LocalSetupGuideModal({
  open,
  companyCount,
  onClose,
  onExportBackup,
  onOpenDriveSync,
}: LocalSetupGuideModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Uso online, Google Sites e privacidade"
        className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Globe className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Acesso Online, Google Sites e Privacidade
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sem instalar aplicativos no computador da empresa
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto px-5 py-4 space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed fiscal-scroll">
          <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
            <ShieldCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-700 dark:text-slate-300">
              <strong>Privacidade garantida:</strong> o EscrituraFlow não possui
              chamadas para inteligência artificial nem servidores próprios de
              banco de dados. Todas as informações permanecem apenas no seu
              navegador e, se você conectar sua conta, em um arquivo exclusivo no
              seu <strong>Google Drive pessoal</strong>.
            </p>
          </div>

          <ol className="space-y-3">
            <li className="flex gap-3">
              <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400 tabular-nums pt-0.5 shrink-0">
                01.
              </span>
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Sobre o bloco "Incorporar código" no Google Sites
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                  Colar todo o código compilado (~1,5 MB com Excel e PDF) direto
                  na caixa de código do Google Sites pode exceder o limite do
                  editor, e o quadro isolado (<em>sandbox</em>) do Google Sites
                  bloqueia a janela de autenticação do Google Drive.
                </p>
              </div>
            </li>

            <li className="flex gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
              <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400 tabular-nums pt-0.5 shrink-0">
                02.
              </span>
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Como usar com seu Google Sites privado (recomendado)
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                  Publique os arquivos estáticos em uma URL HTTPS gratuita
                  (Cloudflare Pages, Vercel, GitHub Pages ou o link compartilhado)
                  e coloque um <strong>botão ou link abrindo em nova aba</strong>{' '}
                  dentro do seu Google Sites restrito somente ao seu e-mail. Assim
                  o login do Google Drive, o IndexedDB e os downloads funcionam
                  sem bloqueios.
                </p>
              </div>
            </li>

            <li className="flex gap-3 border-t border-slate-100 dark:border-slate-800 pt-3">
              <span className="font-mono text-[11px] font-semibold text-blue-700 dark:text-blue-400 tabular-nums pt-0.5 shrink-0">
                03.
              </span>
              <div>
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Sincronizar entre computador do trabalho e casa
                </div>
                <p className="mt-0.5 text-slate-600 dark:text-slate-400">
                  Conecte seu <strong>Google Drive pessoal</strong> no topo da
                  tela. Antes de gravar ou substituir dados, o sistema sempre
                  exibe uma confirmação com a quantidade de empresas e
                  competências.
                </p>
              </div>
            </li>
          </ol>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDriveSync();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors"
            >
              Abrir Sincronização Google Drive
            </button>

            {companyCount > 0 && (
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                <Download className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
                <span>Baixar Backup JSON</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-slate-200 dark:border-slate-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
