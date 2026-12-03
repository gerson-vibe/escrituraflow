import { Company, MonthlyRecord, MovementType } from '../types/fiscal';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface LocalCompanyDoc extends Company {
  updatedAt: string;
}

export interface LocalCompetenceDoc {
  id: string;
  label: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocalMonthlyRecordDoc extends MonthlyRecord {
  key: string; // `${competenceId}::${companyId}`
  competenceId: string;
  updatedAt: string;
}

export interface LocalAppSettingsDoc {
  id: 'app';
  activeCompetenceId: string;
  themePref: ThemePreference;
  sidebarCollapsed: boolean;
  updatedAt: string;
}

export function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return (
    cleaned ||
    `${fallbackPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
  );
}

export function sanitizeCompId(raw: string): string {
  return (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 32) || '2026-01';
}

export function clampStr(val: unknown, max: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : String(val ?? '').trim();
  const resolved = s || fallback;
  return resolved.slice(0, max);
}

export function normalizeMovement(val: unknown): MovementType {
  return val === 'Sem Mov' ? 'Sem Mov' : 'Com Mov';
}

export function normalizeThemePref(val: unknown): ThemePreference {
  if (val === 'light' || val === 'dark') return val;
  return 'system';
}

export function toLocalCompanyDoc(
  company: Omit<Company, 'id' | 'createdAt'> & {
    id: string;
    createdAt?: string;
  },
  nowIso: string = new Date().toISOString()
): LocalCompanyDoc {
  return {
    id: sanitizeId(company.id, 'emp'),
    razaoSocial: clampStr(company.razaoSocial, 200, 'EMPRESA SEM NOME'),
    cnpj: clampStr(company.cnpj, 32, '00.000.000/0000-00'),
    movimentoPadrao: normalizeMovement(company.movimentoPadrao),
    regime: clampStr(company.regime, 60, 'SN - III'),
    certificadoValidade: clampStr(company.certificadoValidade, 32, '01/01/1900'),
    municipio: clampStr(company.municipio, 100, 'Salvador'),
    uf: clampStr(company.uf, 8, 'BA').toUpperCase(),
    loginPrefeitura: clampStr(company.loginPrefeitura, 120, 'Não tem'),
    loginEstado: clampStr(company.loginEstado, 120, 'Não Tem'),
    contatoNome: clampStr(company.contatoNome, 120, ''),
    contatoTelefone: clampStr(company.contatoTelefone, 40, ''),
    contatoEmail: clampStr(company.contatoEmail, 160, ''),
    aliquotaNota: clampStr(company.aliquotaNota, 300, ''),
    observacoes: clampStr(company.observacoes, 1000, ''),
    destaque: Boolean(company.destaque),
    ativa: company.ativa !== false,
    createdAt: company.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

export function applyCompanyPatch(
  existing: Company,
  patch: Partial<Omit<Company, 'id' | 'createdAt'>>,
  nowIso: string = new Date().toISOString()
): LocalCompanyDoc {
  const merged: Company = {
    ...existing,
    ...(patch.razaoSocial !== undefined
      ? { razaoSocial: clampStr(patch.razaoSocial, 200, 'EMPRESA SEM NOME') }
      : {}),
    ...(patch.cnpj !== undefined
      ? { cnpj: clampStr(patch.cnpj, 32, '00.000.000/0000-00') }
      : {}),
    ...(patch.movimentoPadrao !== undefined
      ? { movimentoPadrao: normalizeMovement(patch.movimentoPadrao) }
      : {}),
    ...(patch.regime !== undefined
      ? { regime: clampStr(patch.regime, 60, 'SN - III') }
      : {}),
    ...(patch.certificadoValidade !== undefined
      ? {
          certificadoValidade: clampStr(
            patch.certificadoValidade,
            32,
            '01/01/1900'
          ),
        }
      : {}),
    ...(patch.municipio !== undefined
      ? { municipio: clampStr(patch.municipio, 100, 'Salvador') }
      : {}),
    ...(patch.uf !== undefined
      ? { uf: clampStr(patch.uf, 8, 'BA').toUpperCase() }
      : {}),
    ...(patch.loginPrefeitura !== undefined
      ? { loginPrefeitura: clampStr(patch.loginPrefeitura, 120, 'Não tem') }
      : {}),
    ...(patch.loginEstado !== undefined
      ? { loginEstado: clampStr(patch.loginEstado, 120, 'Não Tem') }
      : {}),
    ...(patch.contatoNome !== undefined
      ? { contatoNome: clampStr(patch.contatoNome, 120, '') }
      : {}),
    ...(patch.contatoTelefone !== undefined
      ? { contatoTelefone: clampStr(patch.contatoTelefone, 40, '') }
      : {}),
    ...(patch.contatoEmail !== undefined
      ? { contatoEmail: clampStr(patch.contatoEmail, 160, '') }
      : {}),
    ...(patch.aliquotaNota !== undefined
      ? { aliquotaNota: clampStr(patch.aliquotaNota, 300, '') }
      : {}),
    ...(patch.observacoes !== undefined
      ? { observacoes: clampStr(patch.observacoes, 1000, '') }
      : {}),
    ...(patch.destaque !== undefined
      ? { destaque: Boolean(patch.destaque) }
      : {}),
    ...(patch.ativa !== undefined ? { ativa: Boolean(patch.ativa) } : {}),
  };

  return {
    ...merged,
    updatedAt: nowIso,
  };
}

export function toLocalMonthlyRecordDoc(
  record: MonthlyRecord,
  competenceId: string,
  nowIso: string = new Date().toISOString()
): LocalMonthlyRecordDoc {
  const safeCompId = sanitizeCompId(competenceId);
  const safeCompanyId = sanitizeId(record.companyId, 'emp');
  return {
    key: `${safeCompId}::${safeCompanyId}`,
    competenceId: safeCompId,
    companyId: safeCompanyId,
    movimento: normalizeMovement(record.movimento),
    acesso: clampStr(record.acesso, 80, 'Pendente'),
    damIss: clampStr(record.damIss, 80, 'Pendente'),
    confPres: clampStr(record.confPres, 80, 'Pendente'),
    confTom: clampStr(record.confTom, 80, 'Pendente'),
    irrf: clampStr(record.irrf, 80, 'Pendente'),
    inssRet: clampStr(record.inssRet, 80, 'Pendente'),
    csrf: clampStr(record.csrf, 80, 'Pendente'),
    acessoEstado: clampStr(record.acessoEstado, 80, 'Pendente'),
    confEmit: clampStr(record.confEmit, 80, 'Pendente'),
    confDest: clampStr(record.confDest, 80, 'Pendente'),
    reclassificacao: clampStr(record.reclassificacao, 80, 'Pendente'),
    difalAtpAtt: clampStr(record.difalAtpAtt, 120, 'Pendente'),
    icmsNormal: clampStr(record.icmsNormal, 80, 'Pendente'),
    dtFechamento: clampStr(record.dtFechamento, 32, ''),
    observacaoMes: clampStr(record.observacaoMes, 500, ''),
    updatedAt: nowIso,
  };
}

export function clampMonthlyField(field: string, value: string): string {
  if (field === 'movimento') return normalizeMovement(value);
  if (field === 'difalAtpAtt') return clampStr(value, 120, 'Pendente');
  if (field === 'dtFechamento') return clampStr(value, 32, '');
  if (field === 'observacaoMes') return clampStr(value, 500, '');
  return clampStr(value, 80, 'Pendente');
}
