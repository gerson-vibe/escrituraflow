import {
  ALL_STAGES,
  Company,
  MonthlyRecord,
  StageCategory,
} from '../types/fiscal';

export function getStageCategory(value: string): StageCategory {
  const normalized = (value || '').trim().toLowerCase();
  if (!normalized || normalized === 'pendente') return 'pending';
  if (
    normalized === 'importar' ||
    normalized.includes('conferir') ||
    normalized === 'moacir' ||
    normalized === 'atenção' ||
    normalized === 'atencao'
  ) {
    return 'attention';
  }
  if (normalized === 'ok') return 'done';
  if (
    normalized === 'prestado' ||
    normalized === 'tomado' ||
    normalized === 'ambos'
  ) {
    return 'guide';
  }
  if (
    normalized === 'não houve' ||
    normalized === 'nao houve' ||
    normalized === 'sem acesso' ||
    normalized === 'não contribuinte' ||
    normalized === 'nao contribuinte' ||
    normalized === 'simples nacional'
  ) {
    return 'na';
  }
  // Custom text entries like a person's name or custom note -> attention
  return 'attention';
}

export function getStageStyle(value: string): {
  bg: string;
  text: string;
  border: string;
  label: string;
} {
  const category = getStageCategory(value);
  const display = value?.trim() || 'Pendente';

  switch (category) {
    case 'done':
      return {
        bg: 'bg-emerald-50 hover:bg-emerald-100/80 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70',
        text: 'text-emerald-800 dark:text-emerald-300',
        border: 'border-emerald-200 dark:border-emerald-800/80',
        label: display,
      };
    case 'guide':
      return {
        bg: 'bg-blue-50 hover:bg-blue-100/80 dark:bg-blue-950/60 dark:hover:bg-blue-900/70',
        text: 'text-blue-800 dark:text-blue-300',
        border: 'border-blue-200 dark:border-blue-800/80',
        label: display,
      };
    case 'attention':
      return {
        bg: 'bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-950/60 dark:hover:bg-amber-900/70',
        text: 'text-amber-900 dark:text-amber-300',
        border: 'border-amber-300 dark:border-amber-700/80',
        label: display,
      };
    case 'pending':
      return {
        bg: 'bg-rose-50 hover:bg-rose-100/80 dark:bg-rose-950/60 dark:hover:bg-rose-900/70',
        text: 'text-rose-800 dark:text-rose-300',
        border: 'border-rose-200 dark:border-rose-800/80',
        label: display,
      };
    case 'na':
    default:
      return {
        bg: 'bg-slate-100/80 hover:bg-slate-200/70 dark:bg-slate-800/80 dark:hover:bg-slate-700/80',
        text: 'text-slate-600 dark:text-slate-300',
        border: 'border-slate-200 dark:border-slate-700',
        label: display,
      };
  }
}

export interface CompanyProgress {
  resolved: number;
  total: number;
  percentage: number;
  pendingCount: number;
  attentionCount: number;
  guideCount: number;
  isClosed: boolean;
}

export function getCompanyProgress(record?: MonthlyRecord): CompanyProgress {
  if (!record) {
    return {
      resolved: 0,
      total: ALL_STAGES.length,
      percentage: 0,
      pendingCount: ALL_STAGES.length,
      attentionCount: 0,
      guideCount: 0,
      isClosed: false,
    };
  }

  let resolved = 0;
  let pendingCount = 0;
  let attentionCount = 0;
  let guideCount = 0;

  for (const stage of ALL_STAGES) {
    const val = record[stage.key];
    const cat = getStageCategory(val);
    if (cat === 'pending') {
      pendingCount++;
    } else if (cat === 'attention') {
      attentionCount++;
    } else {
      resolved++;
      if (cat === 'guide') guideCount++;
    }
  }

  const total = ALL_STAGES.length;
  const percentage = Math.round((resolved / total) * 100);
  const isClosed =
    Boolean(record.dtFechamento?.trim()) &&
    pendingCount === 0 &&
    attentionCount === 0;

  return {
    resolved,
    total,
    percentage,
    pendingCount,
    attentionCount,
    guideCount,
    isClosed,
  };
}

export type CertificateState = 'valid' | 'expiring' | 'expired' | 'missing';

export interface CertificateInfo {
  state: CertificateState;
  label: string;
  daysRemaining: number | null;
  badgeClass: string;
}

export function parseBrDate(dateStr: string): Date | null {
  const clean = (dateStr || '').trim();
  const match = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  const d = new Date(year, month, day);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

export function getCertificateInfo(
  certDateStr: string,
  refDate: Date = new Date()
): CertificateInfo {
  const clean = (certDateStr || '').trim();
  if (!clean || clean === '01/01/1900') {
    return {
      state: 'missing',
      label: clean === '01/01/1900' ? 'Sem Certificado' : 'Não informado',
      daysRemaining: null,
      badgeClass:
        'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80',
    };
  }

  const parsed = parseBrDate(clean);
  if (!parsed) {
    return {
      state: 'missing',
      label: clean,
      daysRemaining: null,
      badgeClass:
        'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    };
  }

  const today = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate()
  );
  const diffMs = parsed.getTime() - today.getTime();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (days < 0) {
    return {
      state: 'expired',
      label: `${clean} · Vencido`,
      daysRemaining: days,
      badgeClass:
        'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80',
    };
  }
  if (days <= 30) {
    return {
      state: 'expiring',
      label: `${clean} · ${days}d`,
      daysRemaining: days,
      badgeClass:
        'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/80',
    };
  }
  return {
    state: 'valid',
    label: clean,
    daysRemaining: days,
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
  };
}

export function formatCnpjInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length <= 8)
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
  if (digits.length <= 12)
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
  return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
}

export function normalizeCnpjDigits(cnpj: string): string {
  return (cnpj || '').replace(/\D/g, '');
}

const MONTHS_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];

export function formatClosingDateShort(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0');
  const mon = MONTHS_PT[date.getMonth()];
  return `${day}/${mon}`;
}

export function getNextCompetenceIdAndLabel(currentId: string): {
  id: string;
  label: string;
} {
  const match = currentId.match(/^(\d{4})-(\d{2})$/);
  if (!match) {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    return {
      id: `${y}-${String(m).padStart(2, '0')}`,
      label: `${MONTHS_PT[m - 1]}/${y}`,
    };
  }
  let year = Number(match[1]);
  let month = Number(match[2]) + 1;
  if (month > 12) {
    month = 1;
    year += 1;
  }
  return {
    id: `${year}-${String(month).padStart(2, '0')}`,
    label: `${MONTHS_PT[month - 1]}/${year}`,
  };
}

export function getCompetenceLabelFromId(id: string): string {
  const match = id.match(/^(\d{4})-(\d{2})$/);
  if (!match) return id;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  return `${MONTHS_PT[monthIdx] || match[2]}/${year}`;
}

export function getShortRegimeGroup(regime: string): string {
  const r = (regime || '').toUpperCase();
  if (r.startsWith('SN')) return 'Simples Nacional';
  if (r === 'LP') return 'Lucro Presumido';
  if (r === 'LR') return 'Lucro Real';
  if (r === 'IS') return 'Isenta / Imune';
  return regime || 'Outros';
}

export function isCopyableCredential(val: string): boolean {
  const clean = (val || '').trim().toLowerCase();
  return (
    Boolean(clean) &&
    clean !== 'não tem' &&
    clean !== 'nao tem' &&
    clean !== 'sem acesso' &&
    clean !== '-'
  );
}

export function resolveCopyValue(company: Company, field: 'cnpj' | 'prefeitura' | 'estado'): string {
  if (field === 'cnpj') return company.cnpj;
  if (field === 'prefeitura') {
    if (company.loginPrefeitura.trim().toUpperCase() === 'CNPJ') {
      return normalizeCnpjDigits(company.cnpj);
    }
    return company.loginPrefeitura;
  }
  return company.loginEstado;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
