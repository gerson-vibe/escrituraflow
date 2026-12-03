import { useEffect, useMemo, useState } from 'react';
import {
  ALL_STAGES,
  Company,
  CompetencePeriod,
  MUNICIPAL_STAGES,
  StageKey,
  STATE_STAGES,
} from '../types/fiscal';
import { getCertificateInfo, getCompanyProgress } from '../utils/fiscalHelpers';
import {
  BookkeepingFilters,
  TaxQuickPreset,
} from './bookkeeping/BookkeepingFilters';
import { BookkeepingMobileList } from './bookkeeping/BookkeepingMobileList';
import { BookkeepingTable } from './bookkeeping/BookkeepingTable';
import { QuickFilterPreset } from './DashboardView';
import { EmptyCompaniesState } from './EmptyCompaniesState';

interface BookkeepingViewProps {
  companies: Company[];
  competence: CompetencePeriod;
  initialPreset?: QuickFilterPreset;
  onUpdateStage: (
    companyId: string,
    field: StageKey | 'movimento' | 'dtFechamento' | 'observacaoMes',
    value: string
  ) => void;
  onCloseToday: (companyId: string) => void;
  onOpenCompany: (company: Company) => void;
  onCopy: (text: string, label: string) => void;
  onImportSpreadsheet?: () => void;
  onAddCompany?: () => void;
}

const RETENTION_VALUES = new Set(['prestado', 'tomado', 'ambos']);

export function BookkeepingView({
  companies,
  competence,
  initialPreset = 'all',
  onUpdateStage,
  onCloseToday,
  onOpenCompany,
  onCopy,
  onImportSpreadsheet,
  onAddCompany,
}: BookkeepingViewProps) {
  const [search, setSearch] = useState('');
  const [movFilter, setMovFilter] = useState<'all' | 'Com Mov' | 'Sem Mov'>(
    'all'
  );
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'pending' | 'closed' | 'cert_alert'
  >('all');
  const [regimeFilter, setRegimeFilter] = useState('all');
  const [ufFilter, setUfFilter] = useState('all');
  const [sphereView, setSphereView] = useState<'all' | 'municipal' | 'estadual'>(
    'all'
  );
  const [taxPreset, setTaxPreset] = useState<TaxQuickPreset>('none');
  const [stageFilterKey, setStageFilterKey] = useState<StageKey | 'all'>('all');
  const [stageFilterValue, setStageFilterValue] = useState<string>('all');

  useEffect(() => {
    if (initialPreset === 'com_mov') {
      setMovFilter('Com Mov');
      setStatusFilter('all');
    } else if (initialPreset === 'sem_mov') {
      setMovFilter('Sem Mov');
      setStatusFilter('all');
    } else if (initialPreset === 'pending') {
      setStatusFilter('pending');
      setMovFilter('all');
    } else if (initialPreset === 'closed') {
      setStatusFilter('closed');
      setMovFilter('all');
    } else if (initialPreset === 'cert_alert') {
      setStatusFilter('cert_alert');
      setMovFilter('all');
    } else {
      setStatusFilter('all');
      setMovFilter('all');
    }
  }, [initialPreset]);

  const activeCompanies = useMemo(
    () => companies.filter((c) => c.ativa),
    [companies]
  );

  const uniqueRegimes = useMemo(
    () => Array.from(new Set(activeCompanies.map((c) => c.regime))).sort(),
    [activeCompanies]
  );

  const uniqueUfs = useMemo(
    () => Array.from(new Set(activeCompanies.map((c) => c.uf))).sort(),
    [activeCompanies]
  );

  const selectedStageDef = useMemo(
    () => ALL_STAGES.find((s) => s.key === stageFilterKey) || null,
    [stageFilterKey]
  );

  const stageFilterOptions = useMemo(() => {
    if (!selectedStageDef) return [];
    const set = new Set<string>(selectedStageDef.options);
    activeCompanies.forEach((c) => {
      const val = competence.records[c.id]?.[selectedStageDef.key];
      if (val && val.trim()) set.add(val.trim());
    });
    return Array.from(set);
  }, [selectedStageDef, activeCompanies, competence.records]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeCompanies.filter((company) => {
      const rec = competence.records[company.id];
      const mov = rec?.movimento || company.movimentoPadrao;
      const prog = getCompanyProgress(rec);
      const cert = getCertificateInfo(company.certificadoValidade);

      if (q) {
        const hay = [
          company.razaoSocial,
          company.cnpj,
          company.municipio,
          company.loginPrefeitura,
          company.loginEstado,
          company.regime,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (movFilter !== 'all' && mov !== movFilter) return false;
      if (regimeFilter !== 'all' && company.regime !== regimeFilter) return false;
      if (ufFilter !== 'all' && company.uf !== ufFilter) return false;

      if (statusFilter === 'pending') {
        if (
          prog.pendingCount === 0 &&
          prog.attentionCount === 0 &&
          rec?.dtFechamento
        ) {
          return false;
        }
        if (prog.isClosed) return false;
      } else if (statusFilter === 'closed') {
        if (!prog.isClosed) return false;
      } else if (statusFilter === 'cert_alert') {
        if (cert.state === 'valid') return false;
      }

      if (taxPreset === 'irrf_tomado') {
        const val = (rec?.irrf || '').trim().toLowerCase();
        if (val !== 'tomado' && val !== 'ambos') return false;
      } else if (taxPreset === 'inss_ambos') {
        const val = (rec?.inssRet || '').trim().toLowerCase();
        if (val !== 'ambos') return false;
      } else if (taxPreset === 'any_retention') {
        const checks = [rec?.damIss, rec?.irrf, rec?.inssRet, rec?.csrf].map(
          (v) => (v || '').trim().toLowerCase()
        );
        if (!checks.some((v) => RETENTION_VALUES.has(v))) return false;
      } else if (taxPreset === 'difal_active') {
        const val = (rec?.difalAtpAtt || '').trim().toLowerCase();
        if (!val || val === 'não houve' || val === 'nao houve') return false;
      } else if (taxPreset === 'import_tomado') {
        const val = (rec?.confTom || '').trim().toLowerCase();
        if (val !== 'importar') return false;
      }

      if (stageFilterKey !== 'all' && stageFilterValue !== 'all') {
        const val = (rec?.[stageFilterKey] || 'Pendente').trim().toLowerCase();
        if (val !== stageFilterValue.trim().toLowerCase()) return false;
      }

      return true;
    });
  }, [
    activeCompanies,
    competence.records,
    search,
    movFilter,
    regimeFilter,
    ufFilter,
    statusFilter,
    taxPreset,
    stageFilterKey,
    stageFilterValue,
  ]);

  const showMunicipal = sphereView === 'all' || sphereView === 'municipal';
  const showEstadual = sphereView === 'all' || sphereView === 'estadual';

  const visibleStages = useMemo(() => {
    if (sphereView === 'municipal') return MUNICIPAL_STAGES;
    if (sphereView === 'estadual') return STATE_STAGES;
    return ALL_STAGES;
  }, [sphereView]);

  const hasAnyFilter =
    Boolean(search) ||
    movFilter !== 'all' ||
    statusFilter !== 'all' ||
    regimeFilter !== 'all' ||
    ufFilter !== 'all' ||
    taxPreset !== 'none' ||
    stageFilterKey !== 'all';

  const clearAllFilters = () => {
    setSearch('');
    setMovFilter('all');
    setStatusFilter('all');
    setRegimeFilter('all');
    setUfFilter('all');
    setTaxPreset('none');
    setStageFilterKey('all');
    setStageFilterValue('all');
  };

  if (activeCompanies.length === 0) {
    return (
      <EmptyCompaniesState
        onImportSpreadsheet={onImportSpreadsheet}
        onAddCompany={onAddCompany}
      />
    );
  }

  return (
    <div className="space-y-4">
      <BookkeepingFilters
        search={search}
        onSearchChange={setSearch}
        movFilter={movFilter}
        onMovFilterChange={setMovFilter}
        sphereView={sphereView}
        onSphereViewChange={setSphereView}
        taxPreset={taxPreset}
        onTaxPresetToggle={(preset) =>
          setTaxPreset((prev) => (prev === preset ? 'none' : preset))
        }
        stageFilterKey={stageFilterKey}
        onStageFilterKeyChange={setStageFilterKey}
        stageFilterValue={stageFilterValue}
        onStageFilterValueChange={setStageFilterValue}
        selectedStageDef={selectedStageDef}
        stageFilterOptions={stageFilterOptions}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        regimeFilter={regimeFilter}
        onRegimeFilterChange={setRegimeFilter}
        uniqueRegimes={uniqueRegimes}
        ufFilter={ufFilter}
        onUfFilterChange={setUfFilter}
        uniqueUfs={uniqueUfs}
        hasAnyFilter={hasAnyFilter}
        onClearAllFilters={clearAllFilters}
        filteredCount={filteredCompanies.length}
        totalCount={activeCompanies.length}
      />

      <BookkeepingTable
        companies={filteredCompanies}
        competence={competence}
        showMunicipal={showMunicipal}
        showEstadual={showEstadual}
        visibleStages={visibleStages}
        stageFilterKey={stageFilterKey}
        onUpdateStage={onUpdateStage}
        onCloseToday={onCloseToday}
        onOpenCompany={onOpenCompany}
        onCopy={onCopy}
      />

      <BookkeepingMobileList
        companies={filteredCompanies}
        competence={competence}
        onUpdateStage={onUpdateStage}
        onCloseToday={onCloseToday}
        onOpenCompany={onOpenCompany}
        onCopy={onCopy}
      />
    </div>
  );
}
