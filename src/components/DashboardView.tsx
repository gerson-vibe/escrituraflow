import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  ShieldAlert,
} from 'lucide-react';
import {
  ALL_STAGES,
  Company,
  CompetencePeriod,
  MUNICIPAL_STAGES,
  STATE_STAGES,
} from '../types/fiscal';
import {
  getCertificateInfo,
  getCompanyProgress,
  getStageCategory,
  isCopyableCredential,
  resolveCopyValue,
} from '../utils/fiscalHelpers';
import { EmptyCompaniesState } from './EmptyCompaniesState';

export type QuickFilterPreset =
  | 'all'
  | 'pending'
  | 'closed'
  | 'cert_alert'
  | 'com_mov'
  | 'sem_mov';

interface DashboardViewProps {
  companies: Company[];
  activeCompetence: CompetencePeriod;
  onNavigateToBookkeeping: (preset?: QuickFilterPreset) => void;
  onNavigateToAnalytics: () => void;
  onNavigateToCentral: (tab?: 'registry' | 'certificates' | 'contacts') => void;
  onOpenCompany: (company: Company) => void;
  onCopy: (text: string, label: string) => void;
  onImportSpreadsheet?: () => void;
  onAddCompany?: () => void;
}

export function DashboardView({
  companies,
  activeCompetence,
  onNavigateToBookkeeping,
  onNavigateToAnalytics,
  onNavigateToCentral,
  onOpenCompany,
  onCopy,
  onImportSpreadsheet,
  onAddCompany,
}: DashboardViewProps) {
  const activeCompanies = useMemo(
    () => companies.filter((c) => c.ativa),
    [companies]
  );

  const summary = useMemo(() => {
    let closedCount = 0;
    let totalPctSum = 0;
    let comMovCount = 0;
    let semMovCount = 0;
    let companiesWithPending = 0;
    let totalPendingCells = 0;
    let totalAttentionCells = 0;
    let certExpiredOrMissing = 0;
    let certExpiringSoon = 0;

    let municipalDone = 0;
    let municipalTotal = 0;
    let stateDone = 0;
    let stateTotal = 0;

    const attentionQueue: Array<{
      company: Company;
      percentage: number;
      pendingCount: number;
      attentionCount: number;
      issues: string[];
    }> = [];

    activeCompanies.forEach((company) => {
      const rec = activeCompetence.records[company.id];
      const prog = getCompanyProgress(rec);
      const mov = rec?.movimento || company.movimentoPadrao;
      const cert = getCertificateInfo(company.certificadoValidade);

      if (mov === 'Com Mov') comMovCount++;
      else semMovCount++;

      if (prog.isClosed) closedCount++;
      totalPctSum += prog.percentage;

      MUNICIPAL_STAGES.forEach((st) => {
        municipalTotal++;
        const cat = getStageCategory(rec?.[st.key] || 'Pendente');
        if (cat !== 'pending' && cat !== 'attention') municipalDone++;
      });

      STATE_STAGES.forEach((st) => {
        stateTotal++;
        const cat = getStageCategory(rec?.[st.key] || 'Pendente');
        if (cat !== 'pending' && cat !== 'attention') stateDone++;
      });

      if (prog.pendingCount > 0 || prog.attentionCount > 0) {
        companiesWithPending++;
        totalPendingCells += prog.pendingCount;
        totalAttentionCells += prog.attentionCount;

        const issues: string[] = [];
        ALL_STAGES.forEach((st) => {
          const val = rec?.[st.key] || 'Pendente';
          const cat = getStageCategory(val);
          if (cat === 'attention') issues.push(`${st.shortLabel}: ${val}`);
        });
        if (prog.pendingCount > 0) {
          issues.push(`${prog.pendingCount} pendente(s)`);
        }

        attentionQueue.push({
          company,
          percentage: prog.percentage,
          pendingCount: prog.pendingCount,
          attentionCount: prog.attentionCount,
          issues,
        });
      }

      if (cert.state === 'expired' || cert.state === 'missing') {
        certExpiredOrMissing++;
      } else if (cert.state === 'expiring') {
        certExpiringSoon++;
      }
    });

    const total = activeCompanies.length;
    const avgProgress = total > 0 ? Math.round(totalPctSum / total) : 0;
    const municipalPct =
      municipalTotal > 0 ? Math.round((municipalDone / municipalTotal) * 100) : 0;
    const statePct =
      stateTotal > 0 ? Math.round((stateDone / stateTotal) * 100) : 0;

    attentionQueue.sort(
      (a, b) =>
        b.attentionCount - a.attentionCount ||
        b.pendingCount - a.pendingCount ||
        a.percentage - b.percentage
    );

    return {
      total,
      closedCount,
      avgProgress,
      comMovCount,
      semMovCount,
      companiesWithPending,
      totalPendingCells,
      totalAttentionCells,
      certExpiredOrMissing,
      certExpiringSoon,
      municipalPct,
      statePct,
      attentionQueue,
    };
  }, [activeCompanies, activeCompetence]);

  if (activeCompanies.length === 0) {
    return (
      <EmptyCompaniesState
        onImportSpreadsheet={onImportSpreadsheet}
        onAddCompany={onAddCompany}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip (4 columns, single elevation) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateToBookkeeping('closed')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Progresso Geral ({activeCompetence.label})
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {summary.avgProgress}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {summary.closedCount} de {summary.total} fechadas
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${summary.avgProgress}%` }}
            />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToBookkeeping('com_mov')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Carteira na Competência
            </span>
            <Building2 className="h-4 w-4 text-blue-700 dark:text-blue-400 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {summary.total}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              empresas ativas
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="font-medium text-emerald-700 dark:text-emerald-400">
              {summary.comMovCount} Com Mov
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-rose-700 dark:text-rose-400">
              {summary.semMovCount} Sem Mov
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToBookkeeping('pending')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pendências & Atenção
            </span>
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {summary.companiesWithPending}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              empresas em aberto
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="font-medium text-rose-700 dark:text-rose-400">
              {summary.totalPendingCells} pendentes
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-amber-700 dark:text-amber-400">
              {summary.totalAttentionCells} alertas
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateToCentral('certificates')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Certificados Digitais
            </span>
            <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
              {summary.certExpiredOrMissing}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              vencidos / sem cert.
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            <span className="font-medium text-amber-700 dark:text-amber-400">
              {summary.certExpiringSoon} vencendo em 30d
            </span>
            <span aria-hidden="true">·</span>
            <span>Ver Central</span>
          </div>
        </button>
      </section>

      {/* Quick Sphere Summary + Direct Link to Analytics */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 flex-1">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Esfera Municipal (ISS, Retenções, Acessos)
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {summary.municipalPct}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-blue-600 transition-all duration-300"
                  style={{ width: `${summary.municipalPct}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Esfera Estadual (SEFAZ, DIFAL, ICMS)
                </span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {summary.statePct}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${summary.statePct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onNavigateToAnalytics}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-800 dark:hover:text-blue-300 transition-colors whitespace-nowrap"
            >
              <BarChart3 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
              Ver Gráficos de Desempenho
            </button>
          </div>
        </div>
      </section>

      {/* Priority Attention Queue */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Fila de Atenção Prioritária
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Empresas com etapas pendentes, importações pendentes ou conferências abertas em {activeCompetence.label}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToBookkeeping('pending')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap"
          >
            Ver todas na Escrituração
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {summary.attentionQueue.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600 dark:text-emerald-400" />
            <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Todas as etapas estão concluídas em {activeCompetence.label}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Nenhuma pendência ou alerta aberto nesta competência.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {summary.attentionQueue.map((item) => (
              <div
                key={item.company.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenCompany(item.company)}
                    className="text-left text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 truncate block max-w-full"
                  >
                    {item.company.razaoSocial}
                  </button>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono tabular-nums">{item.company.cnpj}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.company.municipio}/{item.company.uf}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-amber-800 dark:text-amber-300">
                      {item.issues.join(' · ')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {isCopyableCredential(item.company.loginPrefeitura) && (
                    <button
                      type="button"
                      onClick={() =>
                        onCopy(
                          resolveCopyValue(item.company, 'prefeitura'),
                          'Login da Prefeitura copiado'
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      <Copy className="h-3 w-3 text-slate-400" />
                      Login Pref.
                    </button>
                  )}

                  <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums w-10 text-right">
                    {item.percentage}%
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenCompany(item.company)}
                    className="rounded-md bg-slate-900 dark:bg-blue-600 px-3 py-1 text-[11px] font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-700 whitespace-nowrap"
                  >
                    Atualizar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
