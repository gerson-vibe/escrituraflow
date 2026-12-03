import { Filter, Search } from 'lucide-react';
import {
  MUNICIPAL_STAGES,
  StageDefinition,
  StageKey,
  STATE_STAGES,
} from '../../types/fiscal';

export type TaxQuickPreset =
  | 'none'
  | 'irrf_tomado'
  | 'inss_ambos'
  | 'any_retention'
  | 'difal_active'
  | 'import_tomado';

const TAX_PRESETS: Array<{ id: TaxQuickPreset; label: string }> = [
  { id: 'irrf_tomado', label: 'IRRF Tomado' },
  { id: 'inss_ambos', label: 'INSS Ambos' },
  { id: 'any_retention', label: 'Com Retenções' },
  { id: 'difal_active', label: 'DIFAL / Antecipação' },
  { id: 'import_tomado', label: 'Importar Tomados' },
];

interface BookkeepingFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  movFilter: 'all' | 'Com Mov' | 'Sem Mov';
  onMovFilterChange: (val: 'all' | 'Com Mov' | 'Sem Mov') => void;
  sphereView: 'all' | 'municipal' | 'estadual';
  onSphereViewChange: (val: 'all' | 'municipal' | 'estadual') => void;
  taxPreset: TaxQuickPreset;
  onTaxPresetToggle: (preset: TaxQuickPreset) => void;
  stageFilterKey: StageKey | 'all';
  onStageFilterKeyChange: (key: StageKey | 'all') => void;
  stageFilterValue: string;
  onStageFilterValueChange: (val: string) => void;
  selectedStageDef: StageDefinition | null;
  stageFilterOptions: string[];
  statusFilter: 'all' | 'pending' | 'closed' | 'cert_alert';
  onStatusFilterChange: (
    val: 'all' | 'pending' | 'closed' | 'cert_alert'
  ) => void;
  regimeFilter: string;
  onRegimeFilterChange: (val: string) => void;
  uniqueRegimes: string[];
  ufFilter: string;
  onUfFilterChange: (val: string) => void;
  uniqueUfs: string[];
  hasAnyFilter: boolean;
  onClearAllFilters: () => void;
  filteredCount: number;
  totalCount: number;
}

export function BookkeepingFilters({
  search,
  onSearchChange,
  movFilter,
  onMovFilterChange,
  sphereView,
  onSphereViewChange,
  taxPreset,
  onTaxPresetToggle,
  stageFilterKey,
  onStageFilterKeyChange,
  stageFilterValue,
  onStageFilterValueChange,
  stageFilterOptions,
  statusFilter,
  onStatusFilterChange,
  regimeFilter,
  onRegimeFilterChange,
  uniqueRegimes,
  ufFilter,
  onUfFilterChange,
  uniqueUfs,
  hasAnyFilter,
  onClearAllFilters,
  filteredCount,
  totalCount,
}: BookkeepingFiltersProps) {
  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3">
      {/* Row 1: Search + Segmented Movement & Sphere Switches (All Left-Aligned) */}
      <div className="flex flex-wrap items-center justify-start gap-2.5">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar empresa, CNPJ, município ou login..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 py-1.5 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
          {(['all', 'Com Mov', 'Sem Mov'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onMovFilterChange(m)}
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
              { id: 'all', label: 'Completa' },
              { id: 'municipal', label: 'Municipal' },
              { id: 'estadual', label: 'Estadual' },
            ] as const
          ).map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => onSphereViewChange(sp.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                sphereView === sp.id
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {sp.label}
            </button>
          ))}
        </div>
      </div>

      {/* Row 2: Quick Tax / Retention Presets (Left-Aligned) */}
      <div className="flex flex-wrap items-center justify-start gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
          Atalhos fiscais:
        </span>
        {TAX_PRESETS.map((preset) => {
          const active = taxPreset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onTaxPresetToggle(preset.id)}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Row 3: Free Stage + Status Selector + General Filters + Counter (Left-Aligned) */}
      <div className="flex flex-wrap items-center justify-start gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <Filter className="h-3.5 w-3.5" />
          Etapa & Filtros:
        </span>

        <select
          aria-label="Filtrar por etapa específica"
          value={stageFilterKey}
          onChange={(e) => {
            const nextKey = e.target.value as StageKey | 'all';
            onStageFilterKeyChange(nextKey);
            onStageFilterValueChange('all');
          }}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:border-blue-600 focus:outline-none"
        >
          <option value="all">Qualquer etapa</option>
          <optgroup label="Municipal">
            {MUNICIPAL_STAGES.map((st) => (
              <option key={st.key} value={st.key}>
                {st.label} ({st.shortLabel})
              </option>
            ))}
          </optgroup>
          <optgroup label="Estadual">
            {STATE_STAGES.map((st) => (
              <option key={st.key} value={st.key}>
                {st.label} ({st.shortLabel})
              </option>
            ))}
          </optgroup>
        </select>

        {stageFilterKey !== 'all' && (
          <select
            aria-label="Status da etapa selecionada"
            value={stageFilterValue}
            onChange={(e) => onStageFilterValueChange(e.target.value)}
            className="rounded-lg border border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/40 px-2.5 py-1.5 text-xs font-medium text-blue-900 dark:text-blue-200 focus:border-blue-600 focus:outline-none"
          >
            <option value="all">Todos os status</option>
            {stageFilterOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filtrar por situação"
          value={statusFilter}
          onChange={(e) =>
            onStatusFilterChange(
              e.target.value as 'all' | 'pending' | 'closed' | 'cert_alert'
            )
          }
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:border-blue-600 focus:outline-none"
        >
          <option value="all">Todas as situações</option>
          <option value="pending">Com pendências / em aberto</option>
          <option value="closed">100% Concluídas e fechadas</option>
          <option value="cert_alert">Certificado vencido ou vencendo</option>
        </select>

        <select
          aria-label="Filtrar por regime"
          value={regimeFilter}
          onChange={(e) => onRegimeFilterChange(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:border-blue-600 focus:outline-none"
        >
          <option value="all">Todos os regimes</option>
          {uniqueRegimes.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por UF"
          value={ufFilter}
          onChange={(e) => onUfFilterChange(e.target.value)}
          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:border-blue-600 focus:outline-none"
        >
          <option value="all">Todas UFs</option>
          {uniqueUfs.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>

        {hasAnyFilter && (
          <button
            type="button"
            onClick={onClearAllFilters}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline px-1.5 whitespace-nowrap"
          >
            Limpar filtros
          </button>
        )}

        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums pl-1 whitespace-nowrap">
          · Exibindo{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {filteredCount}
          </strong>{' '}
          de {totalCount} empresas
        </span>
      </div>
    </section>
  );
}
