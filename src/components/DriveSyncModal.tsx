import {
  AlertCircle,
  AlertTriangle,
  Check,
  CloudDownload,
  CloudUpload,
  Loader2,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react';
import { PendingDriveConfirmation } from '../hooks/useGoogleDriveSync';
import { DRIVE_BACKUP_FILENAME, DriveFileMeta } from '../lib/googleDriveSync';
import { FiscalStoreState } from '../types/fiscal';

interface DriveSyncModalProps {
  open: boolean;
  isConnected: boolean;
  isConnecting: boolean;
  isBusy: boolean;
  userEmail: string | null;
  driveFileMeta: DriveFileMeta | null;
  driveError: string | null;
  hasUnsyncedChanges: boolean;
  localState: FiscalStoreState;
  pendingConfirmation: PendingDriveConfirmation | null;
  onClose: () => void;
  onConnect: () => void;
  onDisconnect: () => void;
  onRequestUpload: () => void;
  onConfirmUpload: () => void;
  onRequestDownload: () => void;
  onConfirmDownload: () => void;
  onCancelConfirmation: () => void;
  onClearError: () => void;
}

function formatDriveDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

export function DriveSyncModal({
  open,
  isConnected,
  isConnecting,
  isBusy,
  userEmail,
  driveFileMeta,
  driveError,
  hasUnsyncedChanges,
  localState,
  pendingConfirmation,
  onClose,
  onConnect,
  onDisconnect,
  onRequestUpload,
  onConfirmUpload,
  onRequestDownload,
  onConfirmDownload,
  onCancelConfirmation,
  onClearError,
}: DriveSyncModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sincronização com Google Drive Pessoal"
        className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sincronização no Google Drive Pessoal
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Seus dados ficam salvos apenas neste navegador e no seu próprio
                Google Drive
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isBusy || isConnecting}
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {driveError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-3 py-2.5 text-rose-800 dark:text-rose-300"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{driveError}</span>
              </div>
              <button
                type="button"
                onClick={onClearError}
                aria-label="Fechar erro"
                className="rounded p-0.5 hover:bg-rose-100 dark:hover:bg-rose-900/60"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {!isConnected ? (
            <div className="space-y-4">
              <p>
                Conecte sua conta Google pessoal para salvar e carregar o
                arquivo exclusivo{' '}
                <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                  {DRIVE_BACKUP_FILENAME}
                </span>{' '}
                diretamente no seu Google Drive, sem passar por servidores de
                terceiros ou modelos de IA.
              </p>

              <ul className="space-y-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <li>
                  • Acesso restrito somente ao arquivo criado pelo
                  EscrituraFlow (não enxerga outros arquivos do seu Drive).
                </li>
                <li>
                  • A autorização fica apenas na memória da aba aberta e é
                  apagada ao sair.
                </li>
                <li>
                  • Nenhuma gravação ou substituição ocorre sem sua confirmação
                  explícita.
                </li>
              </ul>

              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  disabled={isConnecting}
                  onClick={onConnect}
                  className="inline-flex h-10 items-center gap-3 rounded-full border border-[#747775] bg-white dark:bg-[#131314] px-4 text-sm font-medium text-[#1f1f1f] dark:text-[#e3e3e3] hover:shadow-sm transition-shadow disabled:opacity-60"
                >
                  {isConnecting ? (
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  ) : (
                    <svg
                      className="h-[18px] w-[18px] shrink-0"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  )}
                  <span>
                    {isConnecting
                      ? 'Conectando...'
                      : 'Sign in with Google'}
                  </span>
                </button>
              </div>
            </div>
          ) : pendingConfirmation ? (
            /* Explicit Confirmation Step before mutating Drive or Local DB */
            <div className="space-y-3">
              <div className="flex items-start gap-2.5 text-amber-700 dark:text-amber-400">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {pendingConfirmation.type === 'upload'
                      ? pendingConfirmation.targetFile
                        ? 'Substituir arquivo no Google Drive?'
                        : 'Criar arquivo no Google Drive?'
                      : 'Substituir dados deste navegador pelos do Drive?'}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {pendingConfirmation.type === 'upload'
                      ? pendingConfirmation.targetFile
                        ? `Esta ação atualizará o arquivo '${DRIVE_BACKUP_FILENAME}' (modificado em ${formatDriveDate(
                            pendingConfirmation.targetFile.modifiedTime
                          )}) no seu Google Drive com os dados atuais deste navegador.`
                        : `Será criado o arquivo privado '${DRIVE_BACKUP_FILENAME}' no seu Google Drive pessoal.`
                      : `Esta ação substituirá os dados atuais deste navegador pelos dados salvos no arquivo '${DRIVE_BACKUP_FILENAME}' do seu Google Drive (modificado em ${formatDriveDate(
                          pendingConfirmation.fileMeta.modifiedTime
                        )}).`}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 font-mono text-[11px] text-slate-800 dark:text-slate-200 space-y-1 tabular-nums">
                {pendingConfirmation.type === 'upload' ? (
                  <>
                    <div>
                      Empresas a enviar: {localState.companies.length}
                    </div>
                    <div>
                      Competências a enviar: {localState.competences.length}
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      Empresas no Drive:{' '}
                      {pendingConfirmation.payload.companies.length}
                    </div>
                    <div>
                      Competências no Drive:{' '}
                      {pendingConfirmation.payload.competences.length}
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onCancelConfirmation}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={
                    pendingConfirmation.type === 'upload'
                      ? onConfirmUpload
                      : onConfirmDownload
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60 transition-colors"
                >
                  {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {pendingConfirmation.type === 'upload'
                      ? 'Confirmar envio ao Drive'
                      : 'Confirmar restauração'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* Connected Overview */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Conta conectada
                  </div>
                  <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {userEmail || 'Conta Google conectada'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onDisconnect}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-400 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Desconectar</span>
                </button>
              </div>

              <div className="space-y-1.5 text-[11px] border-t border-slate-100 dark:border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Arquivo no Google Drive
                  </span>
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                    {DRIVE_BACKUP_FILENAME}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Última gravação no Drive
                  </span>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {driveFileMeta
                      ? formatDriveDate(driveFileMeta.modifiedTime)
                      : 'Ainda não criado'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Dados atuais neste navegador
                  </span>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {localState.companies.length} empresas ·{' '}
                    {localState.competences.length} competências
                  </span>
                </div>
              </div>

              {hasUnsyncedChanges && (
                <div className="flex items-center gap-2 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Você fez alterações locais que ainda não foram enviadas ao
                    Google Drive.
                  </span>
                </div>
              )}

              {!hasUnsyncedChanges && driveFileMeta && (
                <div className="flex items-center gap-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>Base local sincronizada com o Google Drive.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={onRequestUpload}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CloudUpload className="h-4 w-4" />
                  )}
                  <span>Salvar no Google Drive</span>
                </button>

                <button
                  type="button"
                  disabled={isBusy || !driveFileMeta}
                  onClick={onRequestDownload}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors whitespace-nowrap"
                >
                  <CloudDownload className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                  <span>Carregar do Google Drive</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
