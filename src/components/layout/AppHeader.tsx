import { useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Cloud,
  FileDown,
  FileSpreadsheet,
  Globe,
  Moon,
  MoreVertical,
  Sun,
  Upload,
} from 'lucide-react';
import { SyncStatus } from '../../hooks/useLocalFiscalStore';
import { CompetencePeriod } from '../../types/fiscal';
import { SyncStatusBadge } from '../SyncStatusBadge';

interface AppHeaderProps {
  activeNavTitle: string;
  activeCompetence: CompetencePeriod;
  competences: CompetencePeriod[];
  activeCompaniesCount: number;
  overallProgress: number;
  syncStatus: SyncStatus;
  syncError: string | null;
  onDismissSyncError: () => void;
  onSelectCompetence: (id: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenImportModal: () => void;
  onExportExcel: () => void;
  onExportPDF: () => void;
  onOpenCompetenceModal: () => void;
  onOpenLocalGuide: () => void;
  driveConnected: boolean;
  driveHasPendingChanges: boolean;
  onOpenDriveSync: () => void;
}

export function AppHeader({
  activeNavTitle,
  activeCompetence,
  competences,
  activeCompaniesCount,
  overallProgress,
  syncStatus,
  syncError,
  onDismissSyncError,
  onSelectCompetence,
  isDark,
  onToggleTheme,
  onOpenImportModal,
  onExportExcel,
  onExportPDF,
  onOpenCompetenceModal,
  onOpenLocalGuide,
  driveConnected,
  driveHasPendingChanges,
  onOpenDriveSync,
}: AppHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (!mobileMenuRef.current?.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [mobileMenuOpen]);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs px-4 md:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <span className="md:hidden font-display text-base font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
          EscrituraFlow
        </span>

        <div className="hidden md:flex items-center gap-2.5 text-sm min-w-0">
          <span className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {activeNavTitle}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            /
          </span>
          <span className="font-mono text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
            Competência {activeCompetence.label}
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {activeCompaniesCount} empresas
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <span
                className="block h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${overallProgress}%` }}
              />
            </span>
            <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
              {overallProgress}% concluído
            </span>
          </span>
        </div>

        {/* Mobile Competence Select + Progress */}
        <select
          aria-label="Selecionar competência"
          value={activeCompetence.id}
          onChange={(e) => onSelectCompetence(e.target.value)}
          className="md:hidden rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100"
        >
          {[...competences].reverse().map((comp) => (
            <option key={comp.id} value={comp.id}>
              {comp.label}
            </option>
          ))}
        </select>
        <span className="md:hidden font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
          {overallProgress}%
        </span>
      </div>

      {/* Right side: Discreet Sync Indicator + Google Drive + Mobile Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <SyncStatusBadge
          status={syncStatus}
          error={syncError}
          onDismissError={onDismissSyncError}
        />

        <button
          type="button"
          onClick={onOpenDriveSync}
          title={
            driveConnected
              ? driveHasPendingChanges
                ? 'Alterações pendentes de envio ao Google Drive'
                : 'Google Drive conectado'
              : 'Conectar Google Drive pessoal'
          }
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            driveConnected
              ? driveHasPendingChanges
                ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
          }`}
        >
          <Cloud className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">
            {driveConnected
              ? driveHasPendingChanges
                ? 'Enviar ao Drive'
                : 'Drive'
              : 'Google Drive'}
          </span>
        </button>

        <div
          className="md:hidden flex items-center gap-1.5 relative shrink-0"
          ref={mobileMenuRef}
        >
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Tema Claro' : 'Tema Escuro'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mais ações"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
          >
            <MoreVertical className="h-4 w-4" />
          </button>

          {mobileMenuOpen && (
            <div className="absolute right-0 top-11 w-52 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-xl z-40 space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenImportModal();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Upload className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                Importar Excel / CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onExportExcel();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                Exportar Excel
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onExportPDF();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <FileDown className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                Exportar PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCompetenceModal();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 border-t border-slate-100 dark:border-slate-800 mt-1 pt-2"
              >
                <CalendarPlus className="h-4 w-4 text-slate-500" />
                Virar Competência
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLocalGuide();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 border-t border-slate-100 dark:border-slate-800 mt-1 pt-2"
              >
                <Globe className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                Uso Online & Sites
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
