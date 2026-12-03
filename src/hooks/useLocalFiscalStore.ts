import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getDefaultCurrentCompetence } from '../data/seedData';
import {
  commitSpreadsheetImportBatch,
  deleteCompanyAndRecords,
  formatLocalDbError,
  loadAllLocalData,
  putCompanyWithRecords,
  putCompetenceWithRecords,
  putSettingsDoc,
  putSingleCompany,
  putSingleRecord,
  replaceEntireLocalDatabase,
} from '../lib/localDb';
import {
  Company,
  CompetencePeriod,
  FiscalStoreState,
  MonthlyRecord,
  MovementType,
  StageKey,
} from '../types/fiscal';
import {
  createDefaultMonthlyRecord,
  ParsedImportRow,
} from '../utils/exportUtils';
import {
  formatClosingDateShort,
  getCompetenceLabelFromId,
  normalizeCnpjDigits,
} from '../utils/fiscalHelpers';
import {
  applyCompanyPatch,
  clampMonthlyField,
  clampStr,
  LocalAppSettingsDoc,
  LocalCompanyDoc,
  LocalCompetenceDoc,
  LocalMonthlyRecordDoc,
  normalizeMovement,
  normalizeThemePref,
  sanitizeCompId,
  sanitizeId,
  ThemePreference,
  toLocalCompanyDoc,
  toLocalMonthlyRecordDoc,
} from '../utils/sanitizers';

const LEGACY_LOCAL_STORAGE_KEY = 'escrituraflow_fiscal_store_v1';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface CompetenceMeta {
  id: string;
  label: string;
  createdAt: string;
}

export interface AppSettingsState {
  activeCompetenceId: string;
  themePref: ThemePreference;
  sidebarCollapsed: boolean;
}

function readLegacyLocalStore(): FiscalStoreState | null {
  try {
    const raw = localStorage.getItem(LEGACY_LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FiscalStoreState;
    if (
      !parsed ||
      !Array.isArray(parsed.companies) ||
      !Array.isArray(parsed.competences)
    ) {
      return null;
    }
    if (parsed.companies.length === 0 && parsed.competences.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseBackupPayload(jsonText: string): FiscalStoreState | null {
  try {
    const parsed = JSON.parse(jsonText) as FiscalStoreState;
    if (
      !parsed ||
      !Array.isArray(parsed.companies) ||
      !Array.isArray(parsed.competences) ||
      parsed.competences.length === 0
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function normalizeLoadedRecord(raw: LocalMonthlyRecordDoc): MonthlyRecord {
  return {
    companyId: String(raw.companyId),
    movimento: normalizeMovement(raw.movimento),
    acesso: String(raw.acesso || 'Pendente'),
    damIss: String(raw.damIss || 'Pendente'),
    confPres: String(raw.confPres || 'Pendente'),
    confTom: String(raw.confTom || 'Pendente'),
    irrf: String(raw.irrf || 'Pendente'),
    inssRet: String(raw.inssRet || 'Pendente'),
    csrf: String(raw.csrf || 'Pendente'),
    acessoEstado: String(raw.acessoEstado || 'Pendente'),
    confEmit: String(raw.confEmit || 'Pendente'),
    confDest: String(raw.confDest || 'Pendente'),
    reclassificacao: String(raw.reclassificacao || 'Pendente'),
    difalAtpAtt: String(raw.difalAtpAtt || 'Pendente'),
    icmsNormal: String(raw.icmsNormal || 'Pendente'),
    dtFechamento: String(raw.dtFechamento || ''),
    observacaoMes: String(raw.observacaoMes || ''),
  };
}

function buildNormalizedDbPayload(
  sourceState: FiscalStoreState,
  prevSettings?: AppSettingsState | null
) {
  const nowIso = new Date().toISOString();
  const companyIdMap = new Map<string, string>();

  const companyDocs: LocalCompanyDoc[] = sourceState.companies.map(
    (comp, index) => {
      const safeId = sanitizeId(comp.id || `emp_${index}`, 'emp');
      companyIdMap.set(comp.id, safeId);
      return toLocalCompanyDoc({ ...comp, id: safeId }, nowIso);
    }
  );
  companyDocs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const sourceComps =
    sourceState.competences.length > 0
      ? sourceState.competences
      : [
          {
            ...getDefaultCurrentCompetence(),
            createdAt: nowIso,
            records: {},
          },
        ];

  const compDocs: LocalCompetenceDoc[] = [];
  const recordDocs: LocalMonthlyRecordDoc[] = [];

  sourceComps.forEach((comp) => {
    const safeCompId = sanitizeCompId(comp.id);
    compDocs.push({
      id: safeCompId,
      label: clampStr(
        comp.label || getCompetenceLabelFromId(safeCompId),
        32,
        safeCompId
      ),
      createdAt: comp.createdAt || nowIso,
      updatedAt: nowIso,
    });

    Object.entries(comp.records || {}).forEach(([origCompId, rec]) => {
      const mappedCompanyId =
        companyIdMap.get(origCompId) || sanitizeId(origCompId, 'emp');
      recordDocs.push(
        toLocalMonthlyRecordDoc(
          { ...rec, companyId: mappedCompanyId },
          safeCompId,
          nowIso
        )
      );
    });
  });

  compDocs.sort((a, b) => a.id.localeCompare(b.id));

  const activeCompId = sanitizeCompId(
    sourceState.activeCompetenceId || compDocs[compDocs.length - 1].id
  );

  const settingsDoc: LocalAppSettingsDoc = {
    id: 'app',
    activeCompetenceId: activeCompId,
    themePref: prevSettings?.themePref || 'system',
    sidebarCollapsed: Boolean(prevSettings?.sidebarCollapsed),
    updatedAt: nowIso,
  };

  return { companyDocs, compDocs, recordDocs, settingsDoc };
}

export function useLocalFiscalStore() {
  const [isLoading, setIsLoading] = useState(true);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [competenceMetas, setCompetenceMetas] = useState<CompetenceMeta[]>([]);
  const [recordsByComp, setRecordsByComp] = useState<
    Record<string, Record<string, MonthlyRecord>>
  >({});
  const [settings, setSettings] = useState<AppSettingsState>({
    activeCompetenceId: getDefaultCurrentCompetence().id,
    themePref: 'system',
    sidebarCollapsed: false,
  });

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [dataRevision, setDataRevision] = useState(0);

  const savedTimerRef = useRef<number | null>(null);
  const textDebounceTimersRef = useRef<Map<string, number>>(new Map());
  const recordsByCompRef = useRef<
    Record<string, Record<string, MonthlyRecord>>
  >({});
  recordsByCompRef.current = recordsByComp;

  const settingsRef = useRef<AppSettingsState>(settings);
  settingsRef.current = settings;

  const beginSave = useCallback(() => {
    if (savedTimerRef.current) {
      window.clearTimeout(savedTimerRef.current);
      savedTimerRef.current = null;
    }
    setSyncStatus('saving');
    setSyncError(null);
  }, []);

  const endSaveSuccess = useCallback(() => {
    setSyncStatus('saved');
    if (savedTimerRef.current) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setSyncStatus('idle');
    }, 2000);
  }, []);

  const reportSaveError = useCallback((err: unknown) => {
    const friendly = formatLocalDbError(err);
    setSyncStatus('error');
    setSyncError(friendly);
    return friendly;
  }, []);

  // Load initial data from IndexedDB (with automatic one-time legacy localStorage migration)
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const snap = await loadAllLocalData();
        if (!active) return;

        if (snap.companies.length === 0 && snap.competences.length === 0) {
          const legacy = readLegacyLocalStore();
          if (legacy) {
            const normalized = buildNormalizedDbPayload(legacy, snap.settings);
            await replaceEntireLocalDatabase({
              companies: normalized.companyDocs,
              competences: normalized.compDocs,
              records: normalized.recordDocs,
              settings: normalized.settingsDoc,
            });
            try {
              localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
            } catch {
              // ignore
            }
            if (!active) return;
            const recMap: Record<string, Record<string, MonthlyRecord>> = {};
            normalized.recordDocs.forEach((r) => {
              if (!recMap[r.competenceId]) recMap[r.competenceId] = {};
              recMap[r.competenceId][r.companyId] = normalizeLoadedRecord(r);
            });
            setCompanies(normalized.companyDocs);
            setCompetenceMetas(
              normalized.compDocs.map((c) => ({
                id: c.id,
                label: c.label,
                createdAt: c.createdAt,
              }))
            );
            setRecordsByComp(recMap);
            setSettings({
              activeCompetenceId: normalized.settingsDoc.activeCompetenceId,
              themePref: normalized.settingsDoc.themePref,
              sidebarCollapsed: normalized.settingsDoc.sidebarCollapsed,
            });
            setIsLoading(false);
            return;
          }

          // Brand-new empty portfolio: initialize only the current calendar competence
          const def = getDefaultCurrentCompetence();
          const nowIso = new Date().toISOString();
          const initialComp: LocalCompetenceDoc = {
            id: def.id,
            label: def.label,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          const initialSettings: LocalAppSettingsDoc = {
            id: 'app',
            activeCompetenceId: def.id,
            themePref: snap.settings
              ? normalizeThemePref(snap.settings.themePref)
              : 'system',
            sidebarCollapsed: Boolean(snap.settings?.sidebarCollapsed),
            updatedAt: nowIso,
          };
          await putCompetenceWithRecords(initialComp, [], initialSettings);
          if (!active) return;
          setCompanies([]);
          setCompetenceMetas([
            { id: initialComp.id, label: initialComp.label, createdAt: nowIso },
          ]);
          setRecordsByComp({ [initialComp.id]: {} });
          setSettings({
            activeCompetenceId: initialSettings.activeCompetenceId,
            themePref: initialSettings.themePref,
            sidebarCollapsed: initialSettings.sidebarCollapsed,
          });
          setIsLoading(false);
          return;
        }

        const loadedCompanies = [...snap.companies].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        const loadedMetas: CompetenceMeta[] = [...snap.competences]
          .map((c) => ({
            id: c.id,
            label: c.label || getCompetenceLabelFromId(c.id),
            createdAt: c.createdAt,
          }))
          .sort((a, b) => a.id.localeCompare(b.id));

        const recMap: Record<string, Record<string, MonthlyRecord>> = {};
        snap.records.forEach((r) => {
          if (!recMap[r.competenceId]) recMap[r.competenceId] = {};
          recMap[r.competenceId][r.companyId] = normalizeLoadedRecord(r);
        });

        const fallbackCompId =
          loadedMetas[loadedMetas.length - 1]?.id ||
          getDefaultCurrentCompetence().id;
        const resolvedActiveComp =
          snap.settings?.activeCompetenceId &&
          loadedMetas.some((c) => c.id === snap.settings?.activeCompetenceId)
            ? snap.settings.activeCompetenceId
            : fallbackCompId;

        setCompanies(loadedCompanies);
        setCompetenceMetas(loadedMetas);
        setRecordsByComp(recMap);
        setSettings({
          activeCompetenceId: resolvedActiveComp,
          themePref: normalizeThemePref(snap.settings?.themePref),
          sidebarCollapsed: Boolean(snap.settings?.sidebarCollapsed),
        });
      } catch (err) {
        if (!active) return;
        reportSaveError(err);
        const def = getDefaultCurrentCompetence();
        setCompetenceMetas([
          { id: def.id, label: def.label, createdAt: new Date().toISOString() },
        ]);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void bootstrap();

    return () => {
      active = false;
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
      textDebounceTimersRef.current.forEach((t) => window.clearTimeout(t));
      textDebounceTimersRef.current.clear();
    };
  }, [reportSaveError]);

  const competences: CompetencePeriod[] = useMemo(() => {
    if (competenceMetas.length === 0) {
      const def = getDefaultCurrentCompetence();
      return [
        {
          id: def.id,
          label: def.label,
          createdAt: new Date().toISOString(),
          records: {},
        },
      ];
    }
    return competenceMetas.map((meta) => ({
      id: meta.id,
      label: meta.label,
      createdAt: meta.createdAt,
      records: recordsByComp[meta.id] || {},
    }));
  }, [competenceMetas, recordsByComp]);

  const activeCompetence: CompetencePeriod = useMemo(
    () =>
      competences.find((c) => c.id === settings.activeCompetenceId) ||
      competences[competences.length - 1],
    [competences, settings.activeCompetenceId]
  );

  const updateSettings = useCallback(
    async (patch: Partial<AppSettingsState>) => {
      const next: AppSettingsState = {
        ...settingsRef.current,
        ...patch,
      };
      setSettings(next);
      try {
        await putSettingsDoc({
          id: 'app',
          ...next,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        reportSaveError(err);
      }
    },
    [reportSaveError]
  );

  const setActiveCompetence = useCallback(
    (id: string) => {
      const safe = sanitizeCompId(id);
      void updateSettings({ activeCompetenceId: safe });
    },
    [updateSettings]
  );

  const persistThemePref = useCallback(
    (themePref: ThemePreference) => {
      void updateSettings({ themePref });
    },
    [updateSettings]
  );

  const persistSidebarCollapsed = useCallback(
    (sidebarCollapsed: boolean) => {
      void updateSettings({ sidebarCollapsed });
    },
    [updateSettings]
  );

  const addCompany = useCallback(
    async (data: Omit<Company, 'id' | 'createdAt' | 'ativa'>) => {
      const id = sanitizeId(
        `emp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        'emp'
      );
      const nowIso = new Date().toISOString();
      const companyDoc = toLocalCompanyDoc(
        {
          ...data,
          id,
          ativa: true,
          createdAt: nowIso,
        },
        nowIso
      );

      const newRecordsByComp: Record<string, MonthlyRecord> = {};
      const recordDocs: LocalMonthlyRecordDoc[] = competenceMetas.map((comp) => {
        const rec = createDefaultMonthlyRecord(companyDoc, undefined, 'clean');
        newRecordsByComp[comp.id] = rec;
        return toLocalMonthlyRecordDoc(rec, comp.id, nowIso);
      });

      setCompanies((prev) => [companyDoc, ...prev]);
      setRecordsByComp((prev) => {
        const next = { ...prev };
        competenceMetas.forEach((comp) => {
          next[comp.id] = {
            ...(next[comp.id] || {}),
            [id]: newRecordsByComp[comp.id],
          };
        });
        return next;
      });
      setDataRevision((r) => r + 1);

      beginSave();
      try {
        await putCompanyWithRecords(companyDoc, recordDocs);
        endSaveSuccess();
        return companyDoc;
      } catch (err) {
        reportSaveError(err);
        return companyDoc;
      }
    },
    [competenceMetas, beginSave, endSaveSuccess, reportSaveError]
  );

  const updateCompany = useCallback(
    async (id: string, patch: Partial<Omit<Company, 'id' | 'createdAt'>>) => {
      const existing = companies.find((c) => c.id === id);
      if (!existing) return;

      const updatedDoc = applyCompanyPatch(existing, patch);
      setCompanies((prev) =>
        prev.map((c) => (c.id === id ? updatedDoc : c))
      );
      setDataRevision((r) => r + 1);

      beginSave();
      try {
        await putSingleCompany(updatedDoc);
        endSaveSuccess();
      } catch (err) {
        reportSaveError(err);
      }
    },
    [companies, beginSave, endSaveSuccess, reportSaveError]
  );

  const deleteCompany = useCallback(
    async (id: string) => {
      const compIds = competenceMetas.map((c) => c.id);

      setCompanies((prev) => prev.filter((c) => c.id !== id));
      setRecordsByComp((prev) => {
        const next: Record<string, Record<string, MonthlyRecord>> = {};
        Object.entries(prev).forEach(([compId, map]) => {
          const copy = { ...map };
          delete copy[id];
          next[compId] = copy;
        });
        return next;
      });
      setDataRevision((r) => r + 1);

      beginSave();
      try {
        await deleteCompanyAndRecords(id, compIds);
        endSaveSuccess();
      } catch (err) {
        reportSaveError(err);
      }
    },
    [competenceMetas, beginSave, endSaveSuccess, reportSaveError]
  );

  const persistSingleRecord = useCallback(
    async (competenceId: string, record: MonthlyRecord) => {
      beginSave();
      try {
        await putSingleRecord(toLocalMonthlyRecordDoc(record, competenceId));
        endSaveSuccess();
      } catch (err) {
        reportSaveError(err);
      }
    },
    [beginSave, endSaveSuccess, reportSaveError]
  );

  const updateMonthlyStage = useCallback(
    (
      competenceId: string,
      companyId: string,
      field: StageKey | 'movimento' | 'dtFechamento' | 'observacaoMes',
      value: string
    ) => {
      const company = companies.find((c) => c.id === companyId);
      const currentRecord =
        recordsByCompRef.current[competenceId]?.[companyId] ||
        (company ? createDefaultMonthlyRecord(company, undefined, 'clean') : null);
      if (!currentRecord) return;

      const clampedValue = clampMonthlyField(field, value);
      const updatedRecord: MonthlyRecord = {
        ...currentRecord,
        [field]:
          field === 'movimento' ? (clampedValue as MovementType) : clampedValue,
      };

      const nextRecordsForComp = {
        ...(recordsByCompRef.current[competenceId] || {}),
        [companyId]: updatedRecord,
      };
      recordsByCompRef.current = {
        ...recordsByCompRef.current,
        [competenceId]: nextRecordsForComp,
      };

      setRecordsByComp(recordsByCompRef.current);
      setDataRevision((r) => r + 1);

      const isTextField = field === 'dtFechamento' || field === 'observacaoMes';
      const timerKey = `${competenceId}::${companyId}::${field}`;
      const existingTimer = textDebounceTimersRef.current.get(timerKey);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        textDebounceTimersRef.current.delete(timerKey);
      }

      if (isTextField) {
        const timer = window.setTimeout(() => {
          textDebounceTimersRef.current.delete(timerKey);
          const latestRecord =
            recordsByCompRef.current[competenceId]?.[companyId] || updatedRecord;
          void persistSingleRecord(competenceId, latestRecord);
        }, 300);
        textDebounceTimersRef.current.set(timerKey, timer);
      } else {
        void persistSingleRecord(competenceId, updatedRecord);
      }
    },
    [companies, persistSingleRecord]
  );

  const markCompanyClosedToday = useCallback(
    (competenceId: string, companyId: string) => {
      const todayLabel = formatClosingDateShort(new Date());
      updateMonthlyStage(competenceId, companyId, 'dtFechamento', todayLabel);
    },
    [updateMonthlyStage]
  );

  const createNewCompetence = useCallback(
    async (
      newId: string,
      mode: 'clone_structural' | 'clean' = 'clone_structural'
    ): Promise<boolean> => {
      const safeId = sanitizeCompId(newId);
      const alreadyExists = competenceMetas.some((c) => c.id === safeId);
      if (alreadyExists) {
        setActiveCompetence(safeId);
        return false;
      }

      const sourceComp =
        competences.find((c) => c.id === settings.activeCompetenceId) ||
        competences[competences.length - 1];
      const nowIso = new Date().toISOString();
      const label = clampStr(getCompetenceLabelFromId(safeId), 32, safeId);

      const newMeta: LocalCompetenceDoc = {
        id: safeId,
        label,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const nextRecordMap: Record<string, MonthlyRecord> = {};
      const recordDocs: LocalMonthlyRecordDoc[] = [];

      companies
        .filter((c) => c.ativa)
        .forEach((company) => {
          const prevRec = sourceComp?.records[company.id];
          const nextRec = createDefaultMonthlyRecord(company, prevRec, mode);
          nextRecordMap[company.id] = nextRec;
          recordDocs.push(toLocalMonthlyRecordDoc(nextRec, safeId, nowIso));
        });

      const nextSettings: LocalAppSettingsDoc = {
        id: 'app',
        ...settingsRef.current,
        activeCompetenceId: safeId,
        updatedAt: nowIso,
      };

      setCompetenceMetas((prev) =>
        [...prev, { id: safeId, label, createdAt: nowIso }].sort((a, b) =>
          a.id.localeCompare(b.id)
        )
      );
      setRecordsByComp((prev) => ({ ...prev, [safeId]: nextRecordMap }));
      setSettings({
        activeCompetenceId: nextSettings.activeCompetenceId,
        themePref: nextSettings.themePref,
        sidebarCollapsed: nextSettings.sidebarCollapsed,
      });
      setDataRevision((r) => r + 1);

      beginSave();
      try {
        await putCompetenceWithRecords(newMeta, recordDocs, nextSettings);
        endSaveSuccess();
        return true;
      } catch (err) {
        reportSaveError(err);
        return true;
      }
    },
    [
      competenceMetas,
      competences,
      settings.activeCompetenceId,
      companies,
      setActiveCompetence,
      beginSave,
      endSaveSuccess,
      reportSaveError,
    ]
  );

  // Compute added / updated BEFORE updating state and committing IndexedDB batch
  const importSpreadsheetRows = useCallback(
    async (
      rows: ParsedImportRow[],
      targetCompetenceId: string,
      updateExistingCompanies: boolean
    ): Promise<{ added: number; updated: number }> => {
      const nowIso = new Date().toISOString();
      const safeCompId = sanitizeCompId(targetCompetenceId);
      const targetCompExists = competenceMetas.some((c) => c.id === safeCompId);

      const cnpjMap = new Map<string, Company>();
      const nextCompanies = [...companies];
      const companyIndexById = new Map<string, number>();

      nextCompanies.forEach((c, idx) => {
        companyIndexById.set(c.id, idx);
        const digits = normalizeCnpjDigits(c.cnpj);
        if (digits) cnpjMap.set(digits, c);
      });

      const companiesToPut: LocalCompanyDoc[] = [];
      const newCompaniesToPrepend: LocalCompanyDoc[] = [];
      const recordsToPut: LocalMonthlyRecordDoc[] = [];
      const nextCompRecords: Record<string, MonthlyRecord> = {
        ...(recordsByCompRef.current[safeCompId] || {}),
      };

      let added = 0;
      let updated = 0;

      rows.forEach((item, idx) => {
        const digits = normalizeCnpjDigits(item.company.cnpj);
        const existing = digits ? cnpjMap.get(digits) : undefined;

        let companyId: string;
        if (existing) {
          companyId = existing.id;
          if (updateExistingCompanies) {
            const updatedCompanyDoc = applyCompanyPatch(
              existing,
              {
                ...item.company,
                contatoNome: item.company.contatoNome || existing.contatoNome,
                contatoTelefone:
                  item.company.contatoTelefone || existing.contatoTelefone,
                contatoEmail: item.company.contatoEmail || existing.contatoEmail,
                aliquotaNota: item.company.aliquotaNota || existing.aliquotaNota,
              },
              nowIso
            );
            const pos = companyIndexById.get(companyId);
            if (pos !== undefined) {
              nextCompanies[pos] = updatedCompanyDoc;
            }
            cnpjMap.set(digits || companyId, updatedCompanyDoc);
            companiesToPut.push(updatedCompanyDoc);
          }
          updated += 1;
        } else {
          companyId = sanitizeId(
            `emp_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            'emp'
          );
          const newCompanyDoc = toLocalCompanyDoc(
            {
              ...item.company,
              id: companyId,
              ativa: true,
              createdAt: nowIso,
            },
            nowIso
          );
          newCompaniesToPrepend.unshift(newCompanyDoc);
          cnpjMap.set(digits || companyId, newCompanyDoc);
          companiesToPut.push(newCompanyDoc);
          added += 1;
        }

        const recordPayload: MonthlyRecord = {
          companyId,
          ...item.record,
        };
        nextCompRecords[companyId] = recordPayload;
        recordsToPut.push(
          toLocalMonthlyRecordDoc(recordPayload, safeCompId, nowIso)
        );
      });

      const newCompMeta: LocalCompetenceDoc | undefined = targetCompExists
        ? undefined
        : {
            id: safeCompId,
            label: clampStr(getCompetenceLabelFromId(safeCompId), 32, safeCompId),
            createdAt: nowIso,
            updatedAt: nowIso,
          };

      if (newCompMeta) {
        setCompetenceMetas((prev) =>
          [
            ...prev,
            {
              id: newCompMeta.id,
              label: newCompMeta.label,
              createdAt: newCompMeta.createdAt,
            },
          ].sort((a, b) => a.id.localeCompare(b.id))
        );
      }
      setCompanies([...newCompaniesToPrepend, ...nextCompanies]);
      setRecordsByComp((prev) => ({
        ...prev,
        [safeCompId]: nextCompRecords,
      }));
      setDataRevision((r) => r + 1);

      beginSave();
      try {
        await commitSpreadsheetImportBatch({
          newCompetence: newCompMeta,
          companies: companiesToPut,
          records: recordsToPut,
        });
        endSaveSuccess();
        return { added, updated };
      } catch (err) {
        reportSaveError(err);
        return { added, updated };
      }
    },
    [
      companies,
      competenceMetas,
      beginSave,
      endSaveSuccess,
      reportSaveError,
    ]
  );

  const exportBackupJson = useCallback(() => {
    const payload: FiscalStoreState = {
      version: 1,
      companies,
      competences,
      activeCompetenceId: activeCompetence.id,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `escrituraflow_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [companies, competences, activeCompetence.id]);

  const restoreBackupJson = useCallback(
    async (backupState: FiscalStoreState): Promise<boolean> => {
      const normalized = buildNormalizedDbPayload(
        backupState,
        settingsRef.current
      );

      const recMap: Record<string, Record<string, MonthlyRecord>> = {};
      normalized.recordDocs.forEach((r) => {
        if (!recMap[r.competenceId]) recMap[r.competenceId] = {};
        recMap[r.competenceId][r.companyId] = normalizeLoadedRecord(r);
      });

      beginSave();
      try {
        await replaceEntireLocalDatabase({
          companies: normalized.companyDocs,
          competences: normalized.compDocs,
          records: normalized.recordDocs,
          settings: normalized.settingsDoc,
        });

        setCompanies(normalized.companyDocs);
        setCompetenceMetas(
          normalized.compDocs.map((c) => ({
            id: c.id,
            label: c.label,
            createdAt: c.createdAt,
          }))
        );
        setRecordsByComp(recMap);
        setSettings({
          activeCompetenceId: normalized.settingsDoc.activeCompetenceId,
          themePref: normalized.settingsDoc.themePref,
          sidebarCollapsed: normalized.settingsDoc.sidebarCollapsed,
        });
        setDataRevision((r) => r + 1);

        endSaveSuccess();
        return true;
      } catch (err) {
        reportSaveError(err);
        return false;
      }
    },
    [beginSave, endSaveSuccess, reportSaveError]
  );

  const currentStoreState: FiscalStoreState = useMemo(
    () => ({
      version: 1,
      companies,
      competences,
      activeCompetenceId: activeCompetence.id,
    }),
    [companies, competences, activeCompetence.id]
  );

  return {
    isLoading,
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
    clearSyncError: () => {
      setSyncError(null);
      setSyncStatus('idle');
    },
  };
}
