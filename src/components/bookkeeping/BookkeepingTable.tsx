import { Check, Copy, ShieldAlert } from 'lucide-react';
import {
  Company,
  CompetencePeriod,
  MUNICIPAL_STAGES,
  StageDefinition,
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

interface BookkeepingTableProps {
  companies: Company[];
  competence: CompetencePeriod;
  showMunicipal: boolean;
  showEstadual: boolean;
  visibleStages: StageDefinition[];
  stageFilterKey: StageKey | 'all';
  onUpdateStage: (
    companyId: string,
    field: StageKey | 'movimento' | 'dtFechamento' | 'observacaoMes',
    value: string
  ) => void;
  onCloseToday: (companyId: string) => void;
  onOpenCompany: (company: Company) => void;
  onCopy: (text: string, label: string) => void;
}

export function BookkeepingTable({
  companies,
  competence,
  showMunicipal,
  showEstadual,
  visibleStages,
  stageFilterKey,
  onUpdateStage,
  onCloseToday,
  onOpenCompany,
  onCopy,
}: BookkeepingTableProps) {
  return (
    <section className="hidden md:block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <div className="overflow-x-auto fiscal-scroll max-h-[calc(100vh-265px)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-20 bg-slate-50 dark:bg-slate-900">
            {/* Group Header Row */}
            <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th
                colSpan={3}
                className="sticky left-0 z-30 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 border-r border-slate-200 dark:border-slate-700"
              >
                Cliente & Credenciais Rápidas
              </th>
              {showMunicipal && (
                <th
                  colSpan={MUNICIPAL_STAGES.length}
                  className="bg-blue-50/70 dark:bg-blue-950/50 px-3 py-1.5 text-center text-blue-900 dark:text-blue-300 border-r border-slate-200 dark:border-slate-800"
                >
                  Municipal
                </th>
              )}
              {showEstadual && (
                <th
                  colSpan={STATE_STAGES.length}
                  className="bg-slate-100/80 dark:bg-slate-800/70 px-3 py-1.5 text-center text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800"
                >
                  Estadual
                </th>
              )}
              <th className="bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-center text-slate-700 dark:text-slate-300">
                Apuração
              </th>
            </tr>

            {/* Column Header Row */}
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <th className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-900 px-3 py-2 min-w-[270px] border-r border-slate-200 dark:border-slate-800">
                Empresa · CNPJ · Município
              </th>
              <th className="px-2.5 py-2 min-w-[140px] border-r border-slate-200 dark:border-slate-800">
                Logins (Copiar)
              </th>
              <th className="px-2.5 py-2 min-w-[96px] border-r border-slate-200 dark:border-slate-800">
                Mov / Prog.
              </th>

              {visibleStages.map((stage) => (
                <th
                  key={stage.key}
                  className={`px-2 py-2 text-center whitespace-nowrap border-r border-slate-100 dark:border-slate-800 ${
                    stageFilterKey === stage.key
                      ? 'bg-blue-50/80 dark:bg-blue-950/50 text-blue-800 dark:text-blue-300'
                      : ''
                  }`}
                  title={stage.label}
                >
                  {stage.shortLabel}
                </th>
              ))}

              <th className="px-3 py-2 text-center whitespace-nowrap min-w-[110px]">
                Dt. Fech
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {companies.length === 0 ? (
              <tr>
                <td
                  colSpan={4 + visibleStages.length}
                  className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                >
                  Nenhuma empresa corresponde aos filtros selecionados.
                </td>
              </tr>
            ) : (
              companies.map((company) => {
                const rec = competence.records[company.id];
                const mov = rec?.movimento || company.movimentoPadrao;
                const prog = getCompanyProgress(rec);
                const cert = getCertificateInfo(company.certificadoValidade);

                return (
                  <tr
                    key={company.id}
                    className="group hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    {/* Sticky Company Cell */}
                    <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 group-hover:bg-slate-50 dark:group-hover:bg-slate-800/80 px-3 py-2 border-r border-slate-200 dark:border-slate-800 align-middle">
                      <div className="flex items-start justify-between gap-2 max-w-[260px]">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenCompany(company)}
                            className="text-left text-xs font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 truncate block w-full"
                            title={company.razaoSocial}
                          >
                            {company.razaoSocial}
                          </button>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <button
                              type="button"
                              onClick={() =>
                                onCopy(
                                  resolveCopyValue(company, 'cnpj'),
                                  'CNPJ copiado'
                                )
                              }
                              className="inline-flex items-center gap-1 font-mono tabular-nums hover:text-blue-700 dark:hover:text-blue-400"
                              title="Copiar CNPJ"
                            >
                              {company.cnpj}
                              <Copy className="h-2.5 w-2.5 opacity-60" />
                            </button>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{company.regime}</span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="truncate">
                              {company.municipio}/{company.uf}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                                cert.state === 'expired' ||
                                cert.state === 'missing'
                                  ? 'text-rose-700 dark:text-rose-400 font-medium'
                                  : cert.state === 'expiring'
                                    ? 'text-amber-700 dark:text-amber-400 font-medium'
                                    : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {(cert.state === 'expired' ||
                                cert.state === 'missing') && (
                                <ShieldAlert className="h-3 w-3 shrink-0" />
                              )}
                              {cert.state === 'missing'
                                ? 'Sem cert.'
                                : company.certificadoValidade}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Logins Copy Cell */}
                    <td className="px-2.5 py-2 border-r border-slate-200 dark:border-slate-800 align-middle">
                      <div className="space-y-1 max-w-[140px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
                            Pref:
                          </span>
                          {isCopyableCredential(company.loginPrefeitura) ? (
                            <button
                              type="button"
                              onClick={() =>
                                onCopy(
                                  resolveCopyValue(company, 'prefeitura'),
                                  'Login da Prefeitura copiado'
                                )
                              }
                              title={`Copiar login Prefeitura (${company.loginPrefeitura})`}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-800 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-800 dark:hover:text-blue-300 truncate max-w-[104px] tabular-nums"
                            >
                              <span className="truncate">
                                {company.loginPrefeitura}
                              </span>
                              <Copy className="h-2.5 w-2.5 shrink-0 opacity-70" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                              {company.loginPrefeitura || 'Não tem'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
                            Est:
                          </span>
                          {isCopyableCredential(company.loginEstado) ? (
                            <button
                              type="button"
                              onClick={() =>
                                onCopy(
                                  resolveCopyValue(company, 'estado'),
                                  'Login Estadual copiado'
                                )
                              }
                              title={`Copiar login Estadual (${company.loginEstado})`}
                              className="inline-flex items-center gap-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-800 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-800 dark:hover:text-blue-300 truncate max-w-[104px] tabular-nums"
                            >
                              <span className="truncate">
                                {company.loginEstado}
                              </span>
                              <Copy className="h-2.5 w-2.5 shrink-0 opacity-70" />
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                              {company.loginEstado || 'Não Tem'}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Movement & Progress */}
                    <td className="px-2.5 py-2 border-r border-slate-200 dark:border-slate-800 align-middle">
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStage(
                              company.id,
                              'movimento',
                              mov === 'Com Mov' ? 'Sem Mov' : 'Com Mov'
                            )
                          }
                          title="Clique para alternar Com Mov / Sem Mov"
                          className={`w-full rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors whitespace-nowrap ${
                            mov === 'Com Mov'
                              ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900/60'
                              : 'bg-rose-50 text-rose-800 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60'
                          }`}
                        >
                          {mov}
                        </button>

                        <div className="flex items-center gap-1.5">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full transition-all duration-200 ${
                                prog.percentage === 100
                                  ? 'bg-emerald-600'
                                  : prog.attentionCount > 0
                                    ? 'bg-amber-500'
                                    : 'bg-blue-600'
                              }`}
                              style={{ width: `${prog.percentage}%` }}
                            />
                          </div>
                          <span className="font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                            {prog.percentage}%
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Stages */}
                    {visibleStages.map((stage) => (
                      <td
                        key={stage.key}
                        className={`px-1.5 py-2 text-center border-r border-slate-100 dark:border-slate-800 align-middle ${
                          stageFilterKey === stage.key
                            ? 'bg-blue-50/30 dark:bg-blue-950/20'
                            : ''
                        }`}
                      >
                        <StatusPillSelect
                          value={rec?.[stage.key] || 'Pendente'}
                          stage={stage}
                          onChange={(val) =>
                            onUpdateStage(company.id, stage.key, val)
                          }
                        />
                      </td>
                    ))}

                    {/* Closing Date */}
                    <td className="px-2 py-2 text-center align-middle">
                      {rec?.dtFechamento ? (
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="text"
                            aria-label={`Data de fechamento de ${company.razaoSocial}`}
                            value={rec.dtFechamento}
                            onChange={(e) =>
                              onUpdateStage(
                                company.id,
                                'dtFechamento',
                                e.target.value
                              )
                            }
                            className="w-16 rounded border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/60 px-1.5 py-1 text-center font-mono text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 tabular-nums focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onCloseToday(company.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap transition-colors"
                          title="Registrar data de fechamento de hoje"
                        >
                          <Check className="h-3 w-3" />
                          Fechar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
