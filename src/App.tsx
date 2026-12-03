import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { BookkeepingView } from './components/BookkeepingView';
import { CompaniesCentralView } from './components/CompaniesCentralView';
import { CompanyDetailDrawer } from './components/CompanyDetailDrawer';
import { CompanyFormModal } from './components/CompanyFormModal';
import { CompetenceModal } from './components/CompetenceModal';
import { DashboardView, QuickFilterPreset } from './components/DashboardView';
import { DriveSyncModal } from './components/DriveSyncModal';
import { ImportModal } from './components/ImportModal';
import { AppHeader } from './components/layout/AppHeader';
import { AppSidebar } from './components/layout/AppSidebar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { AppTab } from './components/layout/navItems';
import { LocalSetupGuideModal } from './components/LocalSetupGuideModal';
import { RestoreBackupModal } from './components/RestoreBackupModal';
import { Toast } from './components/Toast';
import { useGoogleDriveSync } from './hooks/useGoogleDriveSync';
import {
  parseBackupPayload,
  useLocalFiscalStore,
} from './hooks/useLocalFiscalStore';
import { useTheme } from './hooks/useTheme';
import { useToast } from './hooks/useToast';
import { Company, FiscalStoreState } from './types/fiscal';
import { exportToExcel, exportToPDF } from './utils/exportUtils';
import { getCompanyProgress } from './utils/fiscalHelpers';

const SIDEBAR_STORAGE_KEY = 'escrituraflow_sidebar_collapsed_v1';

function getInitialSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const {
    isLoading: dbLoading,
    companies,
    competences,
    activeCompetence,
    currentStoreState,
    dataRevision,
    settings,
    syncStatus,
    syncError,
    setActiveCompetence,
    persistThemePref,
    persistSidebarCollapsed,
    addCompany,
    updateCompany,
    deleteCompany,
    updateMonthlyStage,
    markCompanyClosedToday,
    createNewCompetence,
    importSpreadsheetRows,
    exportBackupJson,
    restoreBackupJson,
    clearSyncError,
  } = useLocalFiscalStore();

  const drive = useGoogleDriveSync();

  const { themePref, isDark, toggleTheme } = useTheme(
    settings.themePref,
    persistThemePref
  );
  const { toast, showToast, handleCopy } = useToast();

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [bookkeepingPreset, setBookkeepingPreset] =
    useState<QuickFilterPreset>('all');
  const [centralInitialTab, setCentralInitialTab] = useState<
    'registry' | 'certificates' | 'contacts'
  >('registry');

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(
    getInitialSidebarCollapsed
  );

  useEffect(() => {
    if (!dbLoading && typeof settings.sidebarCollapsed === 'boolean') {
      setSidebarCollapsed(settings.sidebarCollapsed);
    }
  }, [dbLoading, settings.sidebarCollapsed]);

  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      persistSidebarCollapsed(next);
      return next;
    });
  }, [persistSidebarCollapsed]);

  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(
    null
  );
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [competenceModalOpen, setCompetenceModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [localGuideModalOpen, setLocalGuideModalOpen] = useState(false);
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [pendingBackupRestore, setPendingBackupRestore] =
    useState<FiscalStoreState | null>(null);
  const [restoringBackup, setRestoringBackup] = useState(false);

  const selectedCompany = useMemo(
    () => companies.find((c) => c.id === selectedCompanyId) || null,
    [companies, selectedCompanyId]
  );

  const activeCompanies = useMemo(
    () => companies.filter((c) => c.ativa),
    [companies]
  );

  const overallProgress = useMemo(() => {
    if (activeCompanies.length === 0) return 0;
    const sum = activeCompanies.reduce(
      (acc, c) =>
        acc + getCompanyProgress(activeCompetence.records[c.id]).percentage,
      0
    );
    return Math.round(sum / activeCompanies.length);
  }, [activeCompanies, activeCompetence]);

  const handleExportExcel = () => {
    exportToExcel(activeCompetence, activeCompanies);
    showToast(`Planilha Excel (${activeCompetence.label}) exportada`, 'success');
  };

  const handleExportPDF = () => {
    exportToPDF(activeCompetence, activeCompanies);
    showToast(`Relatório PDF (${activeCompetence.label}) exportado`, 'success');
  };

  const handleSelectTab = (tab: AppTab) => {
    if (tab === 'bookkeeping') setBookkeepingPreset('all');
    setActiveTab(tab);
  };

  const openNewCompanyModal = () => {
    setEditingCompany(null);
    setFormModalOpen(true);
  };

  if (dbLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3 p-4">
        <Loader2 className="h-6 w-6 animate-spin text-blue-700 dark:text-blue-400" />
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Carregando base local...
        </span>
      </div>
    );
  }

  const activeNavTitle =
    activeTab === 'dashboard'
      ? 'Painel Geral'
      : activeTab === 'analytics'
        ? 'Gráficos de Desempenho'
        : activeTab === 'bookkeeping'
          ? 'Matriz de Escrituração'
          : 'Central de Empresas';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row">
      <AppSidebar
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={handleToggleSidebar}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        competences={competences}
        activeCompetence={activeCompetence}
        onSelectCompetence={setActiveCompetence}
        onOpenCompetenceModal={() => setCompetenceModalOpen(true)}
        onOpenImportModal={() => setImportModalOpen(true)}
        onExportExcel={handleExportExcel}
        onExportPDF={handleExportPDF}
        isDark={isDark}
        themePref={themePref}
        onToggleTheme={toggleTheme}
        onOpenLocalGuide={() => setLocalGuideModalOpen(true)}
      />

      <div
        className={`flex-1 flex flex-col min-h-screen pb-16 md:pb-0 transition-[padding] duration-200 ${
          sidebarCollapsed ? 'md:pl-[72px]' : 'md:pl-[248px]'
        }`}
      >
        <AppHeader
          activeNavTitle={activeNavTitle}
          activeCompetence={activeCompetence}
          competences={competences}
          activeCompaniesCount={activeCompanies.length}
          overallProgress={overallProgress}
          syncStatus={syncStatus}
          syncError={syncError}
          onDismissSyncError={clearSyncError}
          onSelectCompetence={setActiveCompetence}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onOpenImportModal={() => setImportModalOpen(true)}
          onExportExcel={handleExportExcel}
          onExportPDF={handleExportPDF}
          onOpenCompetenceModal={() => setCompetenceModalOpen(true)}
          onOpenLocalGuide={() => setLocalGuideModalOpen(true)}
          driveConnected={drive.isConnected}
          driveHasPendingChanges={
            drive.isConnected &&
            (drive.lastSyncedRevision === null
              ? companies.length > 0
              : drive.lastSyncedRevision !== dataRevision)
          }
          onOpenDriveSync={() => setDriveModalOpen(true)}
        />

        <main className="flex-1 p-4 md:p-6 max-w-[1640px] w-full mx-auto">
          {syncError && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-4 py-2.5 text-xs text-rose-800 dark:text-rose-300"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{syncError}</span>
              </div>
              <button
                type="button"
                onClick={clearSyncError}
                aria-label="Fechar aviso de erro"
                className="rounded p-1 hover:bg-rose-100 dark:hover:bg-rose-900/60"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              companies={companies}
              activeCompetence={activeCompetence}
              onNavigateToBookkeeping={(preset = 'all') => {
                setBookkeepingPreset(preset);
                setActiveTab('bookkeeping');
              }}
              onNavigateToAnalytics={() => setActiveTab('analytics')}
              onNavigateToCentral={(tab = 'registry') => {
                setCentralInitialTab(tab);
                setActiveTab('central');
              }}
              onOpenCompany={(company) => setSelectedCompanyId(company.id)}
              onCopy={handleCopy}
              onImportSpreadsheet={() => setImportModalOpen(true)}
              onAddCompany={openNewCompanyModal}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              companies={companies}
              activeCompetence={activeCompetence}
              competences={competences}
              onNavigateToBookkeeping={(preset = 'all') => {
                setBookkeepingPreset(preset);
                setActiveTab('bookkeeping');
              }}
              onImportSpreadsheet={() => setImportModalOpen(true)}
              onAddCompany={openNewCompanyModal}
            />
          )}

          {activeTab === 'bookkeeping' && (
            <BookkeepingView
              companies={companies}
              competence={activeCompetence}
              initialPreset={bookkeepingPreset}
              onUpdateStage={(companyId, field, value) => {
                updateMonthlyStage(activeCompetence.id, companyId, field, value);
              }}
              onCloseToday={(companyId) => {
                markCompanyClosedToday(activeCompetence.id, companyId);
                showToast('Data de fechamento registrada', 'success');
              }}
              onOpenCompany={(company) => setSelectedCompanyId(company.id)}
              onCopy={handleCopy}
              onImportSpreadsheet={() => setImportModalOpen(true)}
              onAddCompany={openNewCompanyModal}
            />
          )}

          {activeTab === 'central' && (
            <CompaniesCentralView
              companies={companies}
              initialTab={centralInitialTab}
              onAddCompany={openNewCompanyModal}
              onEditCompany={(company) => {
                setEditingCompany(company);
                setFormModalOpen(true);
              }}
              onDeleteCompany={async (company) => {
                await deleteCompany(company.id);
                if (selectedCompanyId === company.id) setSelectedCompanyId(null);
                showToast(`${company.razaoSocial} removida da central`, 'info');
              }}
              onExportBackup={() => {
                exportBackupJson();
                showToast('Backup JSON baixado com sucesso', 'success');
              }}
              onRequestRestoreBackup={(txt) => {
                const parsed = parseBackupPayload(txt);
                if (!parsed) {
                  showToast('Arquivo de backup inválido', 'warning');
                  return;
                }
                setPendingBackupRestore(parsed);
              }}
              onImportSpreadsheet={() => setImportModalOpen(true)}
              onCopy={handleCopy}
            />
          )}
        </main>
      </div>

      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      <CompanyDetailDrawer
        company={selectedCompany}
        record={
          selectedCompany
            ? activeCompetence.records[selectedCompany.id]
            : undefined
        }
        competenceLabel={activeCompetence.label}
        onClose={() => setSelectedCompanyId(null)}
        onCopy={handleCopy}
        onUpdateStage={(companyId, field, value) =>
          updateMonthlyStage(activeCompetence.id, companyId, field, value)
        }
        onCloseToday={(companyId) => {
          markCompanyClosedToday(activeCompetence.id, companyId);
          showToast('Data de fechamento registrada', 'success');
        }}
        onEditCompany={(company) => {
          setEditingCompany(company);
          setFormModalOpen(true);
        }}
      />

      <CompanyFormModal
        open={formModalOpen}
        editingCompany={editingCompany}
        onClose={() => setFormModalOpen(false)}
        onSave={async (data, editingId) => {
          if (editingId) {
            await updateCompany(editingId, data);
            showToast('Empresa atualizada', 'success');
          } else {
            const created = await addCompany(data);
            if (created) {
              showToast('Nova empresa cadastrada', 'success');
            }
          }
        }}
      />

      <CompetenceModal
        open={competenceModalOpen}
        currentCompetenceId={activeCompetence.id}
        existingIds={competences.map((c) => c.id)}
        companyCount={activeCompanies.length}
        onClose={() => setCompetenceModalOpen(false)}
        onCreate={async (newId, mode) => {
          const created = await createNewCompetence(newId, mode);
          showToast(
            created
              ? `Competência ${newId} criada e ativada`
              : `Competência ${newId} selecionada`,
            'success'
          );
        }}
      />

      <ImportModal
        open={importModalOpen}
        competenceLabel={activeCompetence.label}
        onClose={() => setImportModalOpen(false)}
        onConfirmImport={async (result, updateExisting) => {
          const { added, updated } = await importSpreadsheetRows(
            result.rows,
            activeCompetence.id,
            updateExisting
          );
          showToast(
            `Importação concluída: ${added} nova(s), ${updated} atualizada(s)`,
            'success'
          );
        }}
      />

      <RestoreBackupModal
        pendingBackup={pendingBackupRestore}
        restoring={restoringBackup}
        onCancel={() => setPendingBackupRestore(null)}
        onConfirm={async () => {
          if (!pendingBackupRestore) return;
          setRestoringBackup(true);
          try {
            const ok = await restoreBackupJson(pendingBackupRestore);
            if (ok) {
              showToast('Backup restaurado com sucesso', 'success');
            } else {
              showToast('Não foi possível restaurar o backup', 'warning');
            }
          } finally {
            setRestoringBackup(false);
            setPendingBackupRestore(null);
          }
        }}
      />

      <LocalSetupGuideModal
        open={localGuideModalOpen}
        companyCount={companies.length}
        onClose={() => setLocalGuideModalOpen(false)}
        onExportBackup={() => {
          exportBackupJson();
          showToast('Backup JSON baixado com sucesso', 'success');
        }}
        onOpenDriveSync={() => setDriveModalOpen(true)}
      />

      <DriveSyncModal
        open={driveModalOpen}
        isConnected={drive.isConnected}
        isConnecting={drive.isConnecting}
        isBusy={drive.isBusy}
        userEmail={drive.userEmail}
        driveFileMeta={drive.driveFileMeta}
        driveError={drive.driveError}
        hasUnsyncedChanges={
          drive.isConnected &&
          (drive.lastSyncedRevision === null
            ? companies.length > 0
            : drive.lastSyncedRevision !== dataRevision)
        }
        localState={currentStoreState}
        pendingConfirmation={drive.pendingConfirmation}
        onClose={() => {
          drive.cancelPendingConfirmation();
          setDriveModalOpen(false);
        }}
        onConnect={async () => {
          const ok = await drive.connectDrive();
          if (ok) {
            showToast('Google Drive conectado', 'success');
          }
        }}
        onDisconnect={async () => {
          await drive.disconnectDrive();
          showToast('Google Drive desconectado', 'info');
        }}
        onRequestUpload={() => {
          void drive.requestUploadToDrive();
        }}
        onConfirmUpload={async () => {
          const ok = await drive.confirmUploadToDrive(
            currentStoreState,
            dataRevision
          );
          if (ok) {
            showToast('Dados salvos no seu Google Drive', 'success');
          }
        }}
        onRequestDownload={() => {
          void drive.requestDownloadFromDrive();
        }}
        onConfirmDownload={async () => {
          const ok = await drive.confirmDownloadFromDrive(
            restoreBackupJson,
            dataRevision + 1
          );
          if (ok) {
            showToast('Dados carregados do Google Drive', 'success');
          }
        }}
        onCancelConfirmation={drive.cancelPendingConfirmation}
        onClearError={drive.clearDriveError}
      />

      <Toast toast={toast} />
    </div>
  );
}
