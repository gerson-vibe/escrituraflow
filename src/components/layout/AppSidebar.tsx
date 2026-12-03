import {
  CalendarPlus,
  FileDown,
  FileSpreadsheet,
  Globe,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Upload,
} from 'lucide-react';
import { CompetencePeriod } from '../../types/fiscal';
import { ThemePreference } from '../../utils/sanitizers';
import { AppTab, NAV_ITEMS } from './navItems';

interface AppSidebarProps {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  competences: CompetencePeriod[];
  activeCompetence: CompetencePeriod;
  onSelectCompetence: (id: string) => void;
  onOpenCompetenceModal: () => void;
  onOpenImportModal: () => void;
  onExportExcel: () => void;
  onExportPDF: () => void;
  isDark: boolean;
  themePref: ThemePreference;
  onToggleTheme: () => void;
  onOpenLocalGuide: () => void;
}

export function AppSidebar({
  sidebarCollapsed,
  onToggleSidebar,
  activeTab,
  onSelectTab,
  competences,
  activeCompetence,
  onSelectCompetence,
  onOpenCompetenceModal,
  onOpenImportModal,
  onExportExcel,
  onExportPDF,
  isDark,
  themePref,
  onToggleTheme,
  onOpenLocalGuide,
}: AppSidebarProps) {
  return (
    <aside
      className={`hidden md:flex md:flex-col md:fixed md:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30 transition-[width] duration-200 ${
        sidebarCollapsed ? 'md:w-[72px]' : 'md:w-[248px]'
      }`}
    >
      {/* Sidebar Brand + Collapse Toggle */}
      <div
        className={`flex h-16 items-center border-b border-slate-200 dark:border-slate-800 ${
          sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        {!sidebarCollapsed && (
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
            EscrituraFlow
          </span>
        )}
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={
            sidebarCollapsed ? 'Expandir menu lateral' : 'Contrair menu lateral'
          }
          title={
            sidebarCollapsed
              ? 'Expandir menu lateral'
              : 'Contrair descrições do menu'
          }
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors shrink-0"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Sidebar Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4 fiscal-scroll">
        {/* 1. Compact Active Competence at Top of Sidebar */}
        {sidebarCollapsed ? (
          <div className="pb-2 border-b border-slate-200 dark:border-slate-800 flex flex-col items-center">
            <button
              type="button"
              onClick={onOpenCompetenceModal}
              title={`Competência ativa: ${activeCompetence.label} · Clique para virar competência`}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
            >
              <CalendarPlus className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800 space-y-1.5 px-0.5">
            <label
              htmlFor="desktop-comp-select"
              className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
            >
              Competência Ativa
            </label>
            <div className="flex items-center gap-1.5">
              <select
                id="desktop-comp-select"
                value={activeCompetence.id}
                onChange={(e) => onSelectCompetence(e.target.value)}
                className="h-8 flex-1 min-w-0 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
              >
                {[...competences].reverse().map((comp) => (
                  <option key={comp.id} value={comp.id}>
                    {comp.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onOpenCompetenceModal}
                title="Virar Competência"
                className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-800 dark:hover:text-blue-300 transition-colors whitespace-nowrap shrink-0"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Virar</span>
              </button>
            </div>
          </div>
        )}

        {/* 2. Primary Navigation */}
        <nav aria-label="Navegação principal" className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center rounded-lg py-2 text-[13px] font-medium transition-colors whitespace-nowrap ${
                  sidebarCollapsed
                    ? 'justify-center px-2'
                    : 'gap-2.5 px-2.5'
                } ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                {!sidebarCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* 3. Compact Horizontal Import / Export Bar in Sidebar */}
        <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
          {!sidebarCollapsed && (
            <div className="px-0.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Importar & Exportar
            </div>
          )}

          {sidebarCollapsed ? (
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenImportModal}
                title="Importar Excel / CSV"
                className="flex h-8 w-9 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-blue-700 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Upload className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onExportExcel}
                title={`Exportar Excel (${activeCompetence.label})`}
                className="flex h-8 w-9 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-emerald-700 dark:text-emerald-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onExportPDF}
                title={`Exportar PDF (${activeCompetence.label})`}
                className="flex h-8 w-9 items-center justify-center rounded-md bg-blue-700 text-white hover:bg-blue-800 transition-colors"
              >
                <FileDown className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={onOpenImportModal}
                title="Importar Planilha Excel ou CSV"
                className="flex flex-col items-center justify-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-1.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                <span>Importar</span>
              </button>

              <button
                type="button"
                onClick={onExportExcel}
                title={`Exportar Excel (${activeCompetence.label})`}
                className="flex flex-col items-center justify-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-1.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>Excel</span>
              </button>

              <button
                type="button"
                onClick={onExportPDF}
                title={`Exportar PDF (${activeCompetence.label})`}
                className="flex flex-col items-center justify-center gap-1 rounded-md bg-blue-700 px-1.5 py-1.5 text-[11px] font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <FileDown className="h-3.5 w-3.5 shrink-0" />
                <span>PDF</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sidebar Footer: Compact Theme Switcher + Local PC Guide */}
      <div className="border-t border-slate-200 dark:border-slate-800 p-2.5 space-y-1.5">
        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? 'Mudar para Tema Claro' : 'Mudar para Tema Escuro'}
          className={`flex w-full items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            )}
            {!sidebarCollapsed && (
              <span>{isDark ? 'Tema Claro' : 'Tema Escuro'}</span>
            )}
          </span>
          {!sidebarCollapsed && (
            <span className="text-[10px] text-slate-400 dark:text-slate-500">
              {themePref === 'system' ? 'Sistema' : isDark ? 'Escuro' : 'Claro'}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenLocalGuide}
          title="Uso online, Google Sites e privacidade"
          className={`flex w-full items-center rounded-lg py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap ${
            sidebarCollapsed ? 'justify-center px-2' : 'gap-2 px-2.5'
          }`}
        >
          <Globe className="h-3.5 w-3.5 shrink-0" />
          {!sidebarCollapsed && <span>Uso Online & Sites</span>}
        </button>
      </div>
    </aside>
  );
}
