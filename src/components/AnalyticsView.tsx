import { useMemo, useState } from 'react';
import { BarChart3, ArrowRight } from 'lucide-react';
import {
  ALL_STAGES,
  Company,
  CompetencePeriod,
  MUNICIPAL_STAGES,
  STATE_STAGES,
} from '../types/fiscal';
import {
  getCompanyProgress,
  getShortRegimeGroup,
  getStageCategory,
} from '../utils/fiscalHelpers';
import { QuickFilterPreset } from './DashboardView';
import { EmptyCompaniesState } from './EmptyCompaniesState';

interface AnalyticsViewProps {
  companies: Company[];
  activeCompetence: CompetencePeriod;
  competences: CompetencePeriod[];
  onNavigateToBookkeeping: (preset?: QuickFilterPreset) => void;
  onImportSpreadsheet?: () => void;
  onAddCompany?: () => void;
}

const REGIME_COLORS: Record<string, string> = {
  'Simples Nacional': '#2563eb',
  'Lucro Presumido': '#0d9488',
  'Lucro Real': '#d97706',
  'Isenta / Imune': '#64748b',
};

export function AnalyticsView({
  companies,
  activeCompetence,
  competences,
  onNavigateToBookkeeping,
  onImportSpreadsheet,
  onAddCompany,
}: AnalyticsViewProps) {
  const [sphereFilter, setSphereFilter] = useState<'all' | 'municipal' | 'estadual'>(
    'all'
  );
  const [movFilter, setMovFilter] = useState<'all' | 'Com Mov' | 'Sem Mov'>('all');
  const [hoveredStageKey, setHoveredStageKey] = useState<string | null>(null);

  const filteredCompanies = useMemo(() => {
    return companies.filter((c) => {
      if (!c.ativa) return false;
      if (movFilter === 'all') return true;
      const mov = activeCompetence.records[c.id]?.movimento || c.movimentoPadrao;
      return mov === movFilter;
    });
  }, [companies, activeCompetence, movFilter]);

  const analytics = useMemo(() => {
    const closingDatesMap = new Map<string, number>();
    const regimeMap = new Map<
      string,
      { total: number; closed: number; pctSum: number }
    >();
    const geoMap = new Map<
      string,
      { total: number; closed: number; pending: number }
    >();

    let totalClosed = 0;
    let totalPct = 0;

    filteredCompanies.forEach((company) => {
      const rec = activeCompetence.records[company.id];
      const prog = getCompanyProgress(rec);
      if (prog.isClosed) totalClosed++;
      totalPct += prog.percentage;

      const dtKey = rec?.dtFechamento?.trim() || 'Em aberto';
      closingDatesMap.set(dtKey, (closingDatesMap.get(dtKey) || 0) + 1);

      const rGroup = getShortRegimeGroup(company.regime);
      const currReg = regimeMap.get(rGroup) || { total: 0, closed: 0, pctSum: 0 };
      currReg.total++;
      if (prog.isClosed) currReg.closed++;
      currReg.pctSum += prog.percentage;
      regimeMap.set(rGroup, currReg);

      const geoKey = `${company.municipio} / ${company.uf}`;
      const currGeo = geoMap.get(geoKey) || { total: 0, closed: 0, pending: 0 };
      currGeo.total++;
      if (prog.isClosed) currGeo.closed++;
      if (prog.pendingCount > 0 || prog.attentionCount > 0) currGeo.pending++;
      geoMap.set(geoKey, currGeo);
    });

    const total = filteredCompanies.length;
    const avgPct = total > 0 ? Math.round(totalPct / total) : 0;

    const closingDates = Array.from(closingDatesMap.entries()).sort((a, b) => {
      if (a[0] === 'Em aberto') return 1;
      if (b[0] === 'Em aberto') return -1;
      return a[0].localeCompare(b[0]);
    });

    const regimes = Array.from(regimeMap.entries()).map(([name, data]) => ({
      name,
      total: data.total,
      closed: data.closed,
      avgPct: Math.round(data.pctSum / data.total),
      color: REGIME_COLORS[name] || '#475569',
    }));

    const locations = Array.from(geoMap.entries())
      .map(([name, data]) => ({
        name,
        ...data,
        closedPct: Math.round((data.closed / data.total) * 100),
      }))
      .sort((a, b) => b.total - a.total);

    return {
      total,
      totalClosed,
      avgPct,
      closingDates,
      regimes,
      locations,
    };
  }, [filteredCompanies, activeCompetence]);

  const stageStats = useMemo(() => {
    const targetStages =
      sphereFilter === 'municipal'
        ? MUNICIPAL_STAGES
        : sphereFilter === 'estadual'
          ? STATE_STAGES
          : ALL_STAGES;

    return targetStages.map((stage) => {
      let done = 0;
      let guide = 0;
      let na = 0;
      let attention = 0;
      let pending = 0;

      filteredCompanies.forEach((company) => {
        const val = activeCompetence.records[company.id]?.[stage.key] || 'Pendente';
        const cat = getStageCategory(val);
        if (cat === 'done') done++;
        else if (cat === 'guide') guide++;
        else if (cat === 'na') na++;
        else if (cat === 'attention') attention++;
        else pending++;
      });

      const total = Math.max(1, filteredCompanies.length);
      const completed = done + guide + na;
      return {
        stage,
        done,
        guide,
        na,
        attention,
        pending,
        completedPct: Math.round((completed / total) * 100),
      };
    });
  }, [filteredCompanies, activeCompetence, sphereFilter]);

  const competenceHistory = useMemo(() => {
    return competences.map((comp) => {
      let closed = 0;
      let pctSum = 0;
      filteredCompanies.forEach((c) => {
        const p = getCompanyProgress(comp.records[c.id]);
        if (p.isClosed) closed++;
        pctSum += p.percentage;
      });
      const total = Math.max(1, filteredCompanies.length);
      return {
        id: comp.id,
        label: comp.label,
        avgPct: Math.round(pctSum / total),
        closed,
        total: filteredCompanies.length,
        isActive: comp.id === activeCompetence.id,
      };
    });
  }, [competences, filteredCompanies, activeCompetence.id]);

  const donutSegments = useMemo(() => {
    const total = Math.max(1, analytics.total);
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let accumulated = 0;

    return analytics.regimes.map((reg) => {
      const fraction = reg.total / total;
      const strokeLength = fraction * circumference;
      const offset = -accumulated;
      accumulated += strokeLength;
      return {
        ...reg,
        circumference,
        strokeLength,
        offset,
      };
    });
  }, [analytics.regimes, analytics.total]);

  const maxClosingCount = Math.max(
    1,
    ...analytics.closingDates.map(([, count]) => count)
  );

  if (!companies.some((c) => c.ativa)) {
    return (
      <EmptyCompaniesState
        onImportSpreadsheet={onImportSpreadsheet}
        onAddCompany={onAddCompany}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Analytics Filter Header */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-400 shrink-0">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Gráficos de Desempenho · {activeCompetence.label}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Analisando {analytics.total} empresas · {analytics.totalClosed} fechadas ·{' '}
              {analytics.avgPct}% de conclusão média
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {(['all', 'Com Mov', 'Sem Mov'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMovFilter(m)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  movFilter === m
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {m === 'all' ? 'Todos Mov.' : m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
            {(
              [
                { id: 'all', label: 'Todas Esferas' },
                { id: 'municipal', label: 'Municipal' },
                { id: 'estadual', label: 'Estadual' },
              ] as const
            ).map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setSphereFilter(sp.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  sphereFilter === sp.id
                    ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Primary Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stage Breakdown Chart */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Desempenho por Etapa da Escrituração
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Percentual tratado em cada etapa municipal e estadual
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateToBookkeeping('pending')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Tratar pendências
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400 mb-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              OK
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-blue-600" />
              Guias (Prestado/Tomado)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
              Não Houve / N/A
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" />
              Atenção / Importar
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
              Pendente
            </span>
          </div>

          <div className="space-y-3">
            {stageStats.map((item) => {
              const total = Math.max(1, analytics.total);
              const wDone = (item.done / total) * 100;
              const wGuide = (item.guide / total) * 100;
              const wNa = (item.na / total) * 100;
              const wAtt = (item.attention / total) * 100;
              const wPend = (item.pending / total) * 100;
              const isHovered = hoveredStageKey === item.stage.key;

              return (
                <div
                  key={item.stage.key}
                  onMouseEnter={() => setHoveredStageKey(item.stage.key)}
                  onMouseLeave={() => setHoveredStageKey(null)}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {item.stage.label}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500">
                        {item.stage.sphere === 'municipal' ? 'Mun.' : 'Est.'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                      {isHovered && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                          OK: {item.done} · Guias: {item.guide} · Pend:{' '}
                          {item.pending + item.attention}
                        </span>
                      )}
                      <span className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 w-10 text-right">
                        {item.completedPct}%
                      </span>
                    </div>
                  </div>

                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    {wDone > 0 && (
                      <div
                        className="bg-emerald-500 transition-all duration-200"
                        style={{ width: `${wDone}%` }}
                        title={`OK: ${item.done}`}
                      />
                    )}
                    {wGuide > 0 && (
                      <div
                        className="bg-blue-600 transition-all duration-200"
                        style={{ width: `${wGuide}%` }}
                        title={`Guias: ${item.guide}`}
                      />
                    )}
                    {wNa > 0 && (
                      <div
                        className="bg-slate-300 dark:bg-slate-600 transition-all duration-200"
                        style={{ width: `${wNa}%` }}
                        title={`N/A / Não Houve: ${item.na}`}
                      />
                    )}
                    {wAtt > 0 && (
                      <div
                        className="bg-amber-400 transition-all duration-200"
                        style={{ width: `${wAtt}%` }}
                        title={`Atenção: ${item.attention}`}
                      />
                    )}
                    {wPend > 0 && (
                      <div
                        className="bg-rose-500 transition-all duration-200"
                        style={{ width: `${wPend}%` }}
                        title={`Pendente: ${item.pending}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Analytics Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Regime Distribution Donut */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Carteira & Fechamento por Regime
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Proporção de empresas e conclusão por enquadramento
            </p>

            <div className="mt-4 flex flex-col sm:flex-row items-center gap-6">
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                  <circle
                    cx="70"
                    cy="70"
                    r="52"
                    fill="none"
                    className="stroke-slate-100 dark:stroke-slate-800"
                    strokeWidth="16"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.name}
                      cx="70"
                      cy="70"
                      r="52"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="16"
                      strokeDasharray={`${seg.strokeLength} ${seg.circumference}`}
                      strokeDashoffset={seg.offset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {analytics.total}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    empresas
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2.5">
                {analytics.regimes.map((reg) => (
                  <div
                    key={reg.name}
                    className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-1.5 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: reg.color }}
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {reg.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        {reg.closed}/{reg.total}
                      </span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 w-9 text-right">
                        {reg.avgPct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Closing Date Rhythm */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Ritmo por Data de Fechamento (Dt. Fech)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Volume de empresas apuradas por data de entrega
            </p>

            <div className="mt-4 space-y-2">
              {analytics.closingDates.map(([dateLabel, count]) => {
                const isOpen = dateLabel === 'Em aberto';
                const pct = Math.round((count / maxClosingCount) * 100);
                return (
                  <div key={dateLabel} className="flex items-center gap-3 text-xs">
                    <span
                      className={`w-20 font-mono tabular-nums truncate shrink-0 ${
                        isOpen
                          ? 'font-semibold text-rose-700 dark:text-rose-400'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {dateLabel}
                    </span>
                    <div className="flex-1 h-5 rounded-md bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-md transition-all duration-200 ${
                          isOpen ? 'bg-rose-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                    <span className="w-8 text-right font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Analytics Row: Competence Trend + Geographic Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Competence Trend */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Evolução entre Competências
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Comparativo mensal do percentual médio de escrituração
          </p>

          <div className="mt-4 space-y-3">
            {competenceHistory.map((item) => (
              <div key={item.id} className="flex items-center gap-3 text-xs">
                <span
                  className={`w-16 font-mono tabular-nums shrink-0 ${
                    item.isActive
                      ? 'font-semibold text-blue-700 dark:text-blue-400'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
                <div className="flex-1 h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${
                      item.isActive
                        ? 'bg-blue-600'
                        : 'bg-slate-400 dark:bg-slate-600'
                    }`}
                    style={{ width: `${item.avgPct}%` }}
                  />
                </div>
                <span className="w-28 text-right font-mono text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
                  {item.avgPct}% ({item.closed}/{item.total})
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Geographic Distribution by Municipality/UF */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Distribuição por Município / UF
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Concentração das empresas por praça municipal e taxa de fechamento
          </p>

          <div className="mt-4 space-y-2.5">
            {analytics.locations.slice(0, 7).map((loc) => (
              <div key={loc.name} className="flex items-center gap-3 text-xs">
                <span className="w-36 font-medium text-slate-800 dark:text-slate-200 truncate shrink-0">
                  {loc.name}
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${loc.closedPct}%` }}
                  />
                </div>
                <span className="w-24 text-right font-mono text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                  {loc.closed}/{loc.total} ({loc.closedPct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
