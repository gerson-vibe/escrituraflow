export type MovementType = 'Com Mov' | 'Sem Mov';

export type MunicipalStageKey =
  | 'acesso'
  | 'damIss'
  | 'confPres'
  | 'confTom'
  | 'irrf'
  | 'inssRet'
  | 'csrf';

export type StateStageKey =
  | 'acessoEstado'
  | 'confEmit'
  | 'confDest'
  | 'reclassificacao'
  | 'difalAtpAtt'
  | 'icmsNormal';

export type StageKey = MunicipalStageKey | StateStageKey;

export interface Company {
  id: string;
  razaoSocial: string;
  cnpj: string;
  movimentoPadrao: MovementType;
  regime: string;
  certificadoValidade: string; // DD/MM/YYYY
  municipio: string;
  uf: string;
  loginPrefeitura: string;
  loginEstado: string;
  contatoNome?: string;
  contatoTelefone?: string;
  contatoEmail?: string;
  aliquotaNota?: string;
  observacoes?: string;
  destaque?: boolean;
  ativa: boolean;
  createdAt: string;
}

export interface MonthlyRecord {
  companyId: string;
  movimento: MovementType;
  // Municipal
  acesso: string;
  damIss: string;
  confPres: string;
  confTom: string;
  irrf: string;
  inssRet: string;
  csrf: string;
  // Estadual
  acessoEstado: string;
  confEmit: string;
  confDest: string;
  reclassificacao: string;
  difalAtpAtt: string;
  icmsNormal: string;
  // Apuração
  dtFechamento: string;
  observacaoMes?: string;
}

export interface CompetencePeriod {
  id: string; // e.g. '2026-10'
  label: string; // e.g. 'out/2026'
  createdAt: string;
  records: Record<string, MonthlyRecord>;
}

export interface FiscalStoreState {
  version: number;
  companies: Company[];
  competences: CompetencePeriod[];
  activeCompetenceId: string;
}

export type StageCategory = 'done' | 'guide' | 'attention' | 'pending' | 'na';

export interface StageDefinition {
  key: StageKey;
  label: string;
  shortLabel: string;
  sphere: 'municipal' | 'estadual';
  options: string[];
  allowCustom?: boolean;
}

export const MUNICIPAL_STAGES: StageDefinition[] = [
  {
    key: 'acesso',
    label: 'Acesso Prefeitura',
    shortLabel: 'ACESSO',
    sphere: 'municipal',
    options: ['OK', 'Sem Acesso', 'Pendente'],
  },
  {
    key: 'damIss',
    label: 'DAM ISS',
    shortLabel: 'DAM ISS',
    sphere: 'municipal',
    options: ['Não Houve', 'Prestado', 'Tomado', 'Ambos', 'Sem Acesso', 'OK', 'Pendente'],
  },
  {
    key: 'confPres',
    label: 'Conferência Prestados',
    shortLabel: 'Conf. Pres.',
    sphere: 'municipal',
    options: ['OK', 'Não Houve', 'Sem Acesso', 'Pendente'],
  },
  {
    key: 'confTom',
    label: 'Conferência Tomados',
    shortLabel: 'Conf. Tom.',
    sphere: 'municipal',
    options: ['OK', 'Não Houve', 'Sem Acesso', 'Importar', 'Pendente'],
  },
  {
    key: 'irrf',
    label: 'IRRF Retido',
    shortLabel: 'IRRF',
    sphere: 'municipal',
    options: ['Não Houve', 'Prestado', 'Tomado', 'Ambos', 'OK', 'Pendente'],
  },
  {
    key: 'inssRet',
    label: 'INSS Retido',
    shortLabel: 'INSS RET',
    sphere: 'municipal',
    options: ['Não Houve', 'Prestado', 'Tomado', 'Ambos', 'Sem Acesso', 'OK', 'Pendente'],
  },
  {
    key: 'csrf',
    label: 'CSRF (PIS/COFINS/CSLL)',
    shortLabel: 'CSRF',
    sphere: 'municipal',
    options: ['Não Houve', 'Tomado', 'Prestado', 'Ambos', 'OK', 'Pendente'],
  },
];

export const STATE_STAGES: StageDefinition[] = [
  {
    key: 'acessoEstado',
    label: 'Acesso SEFAZ',
    shortLabel: 'ACESSO 2',
    sphere: 'estadual',
    options: ['OK', 'Sem Acesso', 'Pendente'],
  },
  {
    key: 'confEmit',
    label: 'Conferência Emitidas',
    shortLabel: 'Conf. Emit.',
    sphere: 'estadual',
    options: ['OK', 'Não Houve', 'Sem Acesso', 'Pendente'],
  },
  {
    key: 'confDest',
    label: 'Conferência Destinadas',
    shortLabel: 'Conf. Dest.',
    sphere: 'estadual',
    options: ['OK', 'Não Houve', 'Sem Acesso', 'Pendente'],
  },
  {
    key: 'reclassificacao',
    label: 'Reclassificação',
    shortLabel: 'Reclassif.',
    sphere: 'estadual',
    options: ['OK', 'Não Houve', 'Sem Acesso', 'Pendente'],
  },
  {
    key: 'difalAtpAtt',
    label: 'DIFAL / ATP / ATT',
    shortLabel: 'DIFAL/ATP',
    sphere: 'estadual',
    options: ['Não Houve', 'OK', 'Conferir Antecipações', 'Pendente'],
    allowCustom: true,
  },
  {
    key: 'icmsNormal',
    label: 'ICMS Normal',
    shortLabel: 'ICMS NORMAL',
    sphere: 'estadual',
    options: ['Simples Nacional', 'Não Contribuinte', 'OK', 'Não Houve', 'Pendente'],
  },
];

export const ALL_STAGES: StageDefinition[] = [...MUNICIPAL_STAGES, ...STATE_STAGES];

export const REGIME_OPTIONS = [
  'SN - I',
  'SN - II',
  'SN - III',
  'SN - IV | V',
  'SN - I | III | IV | V',
  'SN - III | IV | V',
  'SN - V',
  'LP',
  'LR',
  'IS',
];

export const UF_OPTIONS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA',
  'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN',
  'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];
