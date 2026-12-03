import { useEffect } from 'react';
import {
  Check,
  Copy,
  Edit3,
  FileCheck2,
  MapPin,
  Phone,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  Company,
  MonthlyRecord,
  MUNICIPAL_STAGES,
  StageKey,
  STATE_STAGES,
} from '../types/fiscal';
import {
  getCertificateInfo,
  getCompanyProgress,
  isCopyableCredential,
  resolveCopyValue,
} from '../utils/fiscalHelpers';
import { StatusPillSelect } from './StatusPillSelect';

interface CompanyDetailDrawerProps {
  company: Company | null;
  record: MonthlyRecord | undefined;
  competenceLabel: string;
  onClose: () => void;
  onCopy: (text: string, label: string) => void;
  onUpdateStage: (
    companyId: string,
    field: StageKey | 'movimento' | 'dtFechamento' | 'observacaoMes',
    value: string
  ) => void;
  onCloseToday: (companyId: string) => void;
  onEditCompany: (company: Company) => void;
}

export function CompanyDetailDrawer({
  company,
  record,
  competenceLabel,
  onClose,
  onCopy,
  onUpdateStage,
  onCloseToday,
  onEditCompany,
}: CompanyDetailDrawerProps) {
  useEffect(() => {
    if (!company) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [company, onClose]);

  if (!company) return null;

  const progress = getCompanyProgress(record);
  const certInfo = getCertificateInfo(company.certificadoValidade);
  const mov = record?.movimento || company.movimentoPadrao;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Detalhes de ${company.razaoSocial}`}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-6 py-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                Competência {competenceLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>{company.regime}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  mov === 'Com Mov'
                    ? 'font-medium text-emerald-700 dark:text-emerald-400'
                    : 'font-medium text-rose-700 dark:text-rose-400'
                }
              >
                {mov}
              </span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              {company.razaoSocial}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
              <button
                type="button"
                onClick={() =>
                  onCopy(resolveCopyValue(company, 'cnpj'), 'CNPJ copiado')
                }
                className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                title="Copiar CNPJ"
              >
                <span>{company.cnpj}</span>
                <Copy className="h-3.5 w-3.5 text-slate-400" />
              </button>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                |
              </span>
              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {company.municipio} / {company.uf}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onEditCompany(company)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Editar Cadastro
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel"
              className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 fiscal-scroll">
          {/* Quick Logins & Certificate */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Login Prefeitura
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate tabular-nums">
                  {company.loginPrefeitura || 'Não informado'}
                </span>
                {isCopyableCredential(company.loginPrefeitura) && (
                  <button
                    type="button"
                    onClick={() =>
                      onCopy(
                        resolveCopyValue(company, 'prefeitura'),
                        'Login da Prefeitura copiado'
                      )
                    }
                    className="rounded p-1 text-blue-700 dark:text-blue-400 hover:bg-blue-100/70 dark:hover:bg-blue-950/70 transition-colors shrink-0"
                    title="Copiar login da Prefeitura"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Login Estado
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate tabular-nums">
                  {company.loginEstado || 'Não informado'}
                </span>
                {isCopyableCredential(company.loginEstado) && (
                  <button
                    type="button"
                    onClick={() =>
                      onCopy(
                        resolveCopyValue(company, 'estado'),
                        'Login Estadual copiado'
                      )
                    }
                    className="rounded p-1 text-blue-700 dark:text-blue-400 hover:bg-blue-100/70 dark:hover:bg-blue-950/70 transition-colors shrink-0"
                    title="Copiar login Estadual"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 p-3">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Certificado Digital
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                {certInfo.state === 'expired' || certInfo.state === 'missing' ? (
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                ) : (
                  <FileCheck2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
                <span className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 tabular-nums truncate">
                  {certInfo.label}
                </span>
              </div>
            </div>
          </section>

          {/* Progress & Closing Bar */}
          <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Progresso da Escrituração ({competenceLabel})
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-xl font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {progress.percentage}%
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {progress.resolved} de {progress.total} etapas concluídas
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Movimento do mês"
                  value={mov}
                  onChange={(e) =>
                    onUpdateStage(company.id, 'movimento', e.target.value)
                  }
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-blue-600 focus:outline-none"
                >
                  <option value="Com Mov">Com Mov</option>
                  <option value="Sem Mov">Sem Mov</option>
                </select>

                <button
                  type="button"
                  onClick={() => onCloseToday(company.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5" />
                  {record?.dtFechamento
                    ? `Fechada (${record.dtFechamento})`
                    : 'Fechar Hoje'}
                </button>
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full transition-all duration-200 ${
                  progress.percentage === 100
                    ? 'bg-emerald-600'
                    : progress.attentionCount > 0
                      ? 'bg-amber-500'
                      : 'bg-blue-600'
                }`}
                style={{ width: `${progress.percentage}%` }}
              />
            </div>

            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <label className="block">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Data de Fechamento (Dt. Fech)
                </span>
                <input
                  type="text"
                  value={record?.dtFechamento || ''}
                  placeholder="Ex: 23/nov"
                  onChange={(e) =>
                    onUpdateStage(company.id, 'dtFechamento', e.target.value)
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-slate-800 dark:text-slate-100 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Observação da Competência
                </span>
                <input
                  type="text"
                  value={record?.observacaoMes || ''}
                  placeholder="Anotação rápida do mês..."
                  onChange={(e) =>
                    onUpdateStage(company.id, 'observacaoMes', e.target.value)
                  }
                  className="mt-1 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>
          </section>

          {/* Municipal Stages */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Esfera Municipal
              </h3>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                7 etapas
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {MUNICIPAL_STAGES.map((stage) => (
                <div
                  key={stage.key}
                  className="flex items-center justify-between gap-4 px-4 py-2.5"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {stage.label}
                    </div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                      Coluna: {stage.shortLabel}
                    </div>
                  </div>
                  <StatusPillSelect
                    value={record?.[stage.key] || 'Pendente'}
                    stage={stage}
                    compact={false}
                    onChange={(val) => onUpdateStage(company.id, stage.key, val)}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* State Stages */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Esfera Estadual
              </h3>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                6 etapas
              </span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {STATE_STAGES.map((stage) => (
                <div
                  key={stage.key}
                  className="flex items-center justify-between gap-4 px-4 py-2.5"
                >
                  <div>
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {stage.label}
                    </div>
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                      Coluna: {stage.shortLabel}
                    </div>
                  </div>
                  <StatusPillSelect
                    value={record?.[stage.key] || 'Pendente'}
                    stage={stage}
                    compact={false}
                    onChange={(val) => onUpdateStage(company.id, stage.key, val)}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Contacts & Aliquot Reference */}
          {(company.contatoNome ||
            company.contatoTelefone ||
            company.contatoEmail ||
            company.aliquotaNota ||
            company.observacoes) && (
            <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 p-4 space-y-2 text-xs">
              <div className="font-semibold text-slate-700 dark:text-slate-200">
                Contatos & Referência Fiscal
              </div>
              {(company.contatoNome ||
                company.contatoTelefone ||
                company.contatoEmail) && (
                <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-400">
                  {company.contatoNome && <span>{company.contatoNome}</span>}
                  {company.contatoTelefone && (
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Phone className="h-3 w-3 text-slate-400" />
                      {company.contatoTelefone}
                    </span>
                  )}
                  {company.contatoEmail && <span>{company.contatoEmail}</span>}
                </div>
              )}
              {company.aliquotaNota && (
                <div className="text-slate-600 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    Alíquotas:{' '}
                  </span>
                  {company.aliquotaNota}
                </div>
              )}
              {company.observacoes && (
                <div className="text-slate-600 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    Obs.:{' '}
                  </span>
                  {company.observacoes}
                </div>
              )}
            </section>
          )}
        </div>
      </aside>
    </div>
  );
}
