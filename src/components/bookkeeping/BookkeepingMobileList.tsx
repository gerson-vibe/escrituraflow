import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import {
  Company,
  CompetencePeriod,
  MUNICIPAL_STAGES,
  StageKey,
  STATE_STAGES,
} from '../../types/fiscal';
import {
  getCertificateInfo,
  getCompanyProgress,
  isCopyableCredential,
  resolveCopyValue,
} from '../../utils/fiscalHelpers';
import { StatusPillSelect } from '../StatusPillSelect';

interface BookkeepingMobileListProps {
  companies: Company[];
  competence: CompetencePeriod;
  onUpdateStage: (
    companyId: string,
    field: StageKey | 'movimento' | 'dtFechamento' | 'observacaoMes',
    value: string
  ) => void;
  onCloseToday: (companyId: string) => void;
  onOpenCompany: (company: Company) => void;
  onCopy: (text: string, label: string) => void;
}

export function BookkeepingMobileList({
  companies,
  competence,
  onUpdateStage,
  onCloseToday,
  onOpenCompany,
  onCopy,
}: BookkeepingMobileListProps) {
  const [expandedMobileIds, setExpandedMobileIds] = useState<
    Record<string, boolean>
  >({});

  const toggleMobileCard = (id: string) => {
    setExpandedMobileIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section className="md:hidden space-y-3">
      {companies.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Nenhuma empresa corresponde aos filtros selecionados.
        </div>
      ) : (
        companies.map((company) => {
          const rec = competence.records[company.id];
          const mov = rec?.movimento || company.movimentoPadrao;
          const prog = getCompanyProgress(rec);
          const cert = getCertificateInfo(company.certificadoValidade);
          const isExpanded = Boolean(expandedMobileIds[company.id]);

          return (
            <article
              key={company.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
            >
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenCompany(company)}
                      className="text-left text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 leading-snug"
                    >
                      {company.razaoSocial}
                    </button>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono tabular-nums">{company.cnpj}</span>
                      <span aria-hidden="true">·</span>
                      <span>{company.regime}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {company.municipio}/{company.uf}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold ${
                      mov === 'Com Mov'
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                    }`}
                  >
                    {mov}
                  </span>
                </div>

                {/* Quick Copy Row on Mobile */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!isCopyableCredential(company.loginPrefeitura)}
                    onClick={() =>
                      onCopy(
                        resolveCopyValue(company, 'prefeitura'),
                        'Login da Prefeitura copiado'
                      )
                    }
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-left min-h-[44px] disabled:opacity-50"
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Login Pref.
                      </div>
                      <div className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {company.loginPrefeitura || 'Não tem'}
                      </div>
                    </div>
                    {isCopyableCredential(company.loginPrefeitura) && (
                      <Copy className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={!isCopyableCredential(company.loginEstado)}
                    onClick={() =>
                      onCopy(
                        resolveCopyValue(company, 'estado'),
                        'Login Estadual copiado'
                      )
                    }
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-left min-h-[44px] disabled:opacity-50"
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Login Est.
                      </div>
                      <div className="font-mono text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                        {company.loginEstado || 'Não Tem'}
                      </div>
                    </div>
                    {isCopyableCredential(company.loginEstado) && (
                      <Copy className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
                    )}
                  </button>
                </div>

                {/* Progress & Expand Toggle */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600 dark:text-slate-400">
                        Cert:{' '}
                        {cert.state === 'missing'
                          ? 'Sem cert.'
                          : company.certificadoValidade}
                      </span>
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                        {prog.percentage}%
                        {rec?.dtFechamento ? ` · Fech. ${rec.dtFechamento}` : ''}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full ${
                          prog.percentage === 100
                            ? 'bg-emerald-600'
                            : prog.attentionCount > 0
                              ? 'bg-amber-500'
                              : 'bg-blue-600'
                        }`}
                        style={{ width: `${prog.percentage}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleMobileCard(company.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 min-h-[44px] shrink-0"
                  >
                    Etapas
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-4 space-y-4">
                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Municipal
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {MUNICIPAL_STAGES.map((stage) => (
                        <div
                          key={stage.key}
                          className="flex items-center justify-between gap-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2"
                        >
                          <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            {stage.label}
                          </span>
                          <StatusPillSelect
                            value={rec?.[stage.key] || 'Pendente'}
                            stage={stage}
                            compact={false}
                            onChange={(val) =>
                              onUpdateStage(company.id, stage.key, val)
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Estadual
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {STATE_STAGES.map((stage) => (
                        <div
                          key={stage.key}
                          className="flex items-center justify-between gap-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2"
                        >
                          <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            {stage.label}
                          </span>
                          <StatusPillSelect
                            value={rec?.[stage.key] || 'Pendente'}
                            stage={stage}
                            compact={false}
                            onChange={(val) =>
                              onUpdateStage(company.id, stage.key, val)
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onOpenCompany(company)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 min-h-[44px]"
                    >
                      Abrir Cadastro
                    </button>
                    <button
                      type="button"
                      onClick={() => onCloseToday(company.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-medium text-white min-h-[44px]"
                    >
                      <Check className="h-4 w-4" />
                      {rec?.dtFechamento
                        ? `Fechada (${rec.dtFechamento})`
                        : 'Fechar Hoje'}
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })
      )}
    </section>
  );
}
