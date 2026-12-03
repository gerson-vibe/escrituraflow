import { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Edit3,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { Company } from '../types/fiscal';
import { EmptyCompaniesState } from './EmptyCompaniesState';
import {
  getCertificateInfo,
  isCopyableCredential,
  resolveCopyValue,
} from '../utils/fiscalHelpers';

interface CompaniesCentralViewProps {
  companies: Company[];
  initialTab?: 'registry' | 'certificates' | 'contacts';
  onAddCompany: () => void;
  onEditCompany: (company: Company) => void;
  onDeleteCompany: (company: Company) => void;
  onExportBackup: () => void;
  onRequestRestoreBackup: (jsonText: string) => void;
  onImportSpreadsheet: () => void;
  onCopy: (text: string, label: string) => void;
}

export function CompaniesCentralView({
  companies,
  initialTab = 'registry',
  onAddCompany,
  onEditCompany,
  onDeleteCompany,
  onExportBackup,
  onRequestRestoreBackup,
  onImportSpreadsheet,
  onCopy,
}: CompaniesCentralViewProps) {
  const [subTab, setSubTab] = useState<'registry' | 'certificates' | 'contacts'>(
    initialTab
  );
  const [search, setSearch] = useState('');
  const [regimeFilter, setRegimeFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const uniqueRegimes = useMemo(
    () => Array.from(new Set(companies.map((c) => c.regime))).sort(),
    [companies]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = companies.filter((c) => {
      if (regimeFilter !== 'all' && c.regime !== regimeFilter) return false;
      if (!q) return true;
      return [
        c.razaoSocial,
        c.cnpj,
        c.municipio,
        c.uf,
        c.loginPrefeitura,
        c.loginEstado,
        c.contatoNome || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    if (subTab === 'certificates') {
      return [...list].sort((a, b) => {
        const ca = getCertificateInfo(a.certificadoValidade);
        const cb = getCertificateInfo(b.certificadoValidade);
        const rank = (s: string) =>
          s === 'expired' ? 0 : s === 'missing' ? 1 : s === 'expiring' ? 2 : 3;
        const diff = rank(ca.state) - rank(cb.state);
        if (diff !== 0) return diff;
        return (ca.daysRemaining ?? 9999) - (cb.daysRemaining ?? 9999);
      });
    }

    return list;
  }, [companies, search, regimeFilter, subTab]);

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Central de Empresas & Acessos
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Repositório único de CNPJs, logins municipais/estaduais, certificados digitais, contatos e alíquotas
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              Backup JSON
            </button>

            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              <Upload className="h-4 w-4 text-slate-500 dark:text-slate-400" />
              Restaurar JSON
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const txt = await file.text();
                onRequestRestoreBackup(txt);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={onAddCompany}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap transition-colors"
            >
              <Plus className="h-4 w-4" />
              Nova Empresa
            </button>
          </div>
        </div>

        {/* Sub-Tabs & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 w-fit">
            {(
              [
                { id: 'registry', label: 'Cadastro & Logins' },
                { id: 'certificates', label: 'Certificados Digitais' },
                { id: 'contacts', label: 'Contatos & Alíquotas' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  subTab === t.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 md:max-w-lg justify-end">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar empresa, CNPJ, cidade ou login..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 py-1.5 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filtrar regime"
              value={regimeFilter}
              onChange={(e) => setRegimeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">Todos regimes</option>
              {uniqueRegimes.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Main Directory Table or Friendly Empty State */}
      {companies.length === 0 ? (
        <EmptyCompaniesState
          onImportSpreadsheet={onImportSpreadsheet}
          onAddCompany={onAddCompany}
        />
      ) : (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto fiscal-scroll">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Empresa</th>
                <th className="px-3 py-3 whitespace-nowrap">CNPJ</th>
                <th className="px-3 py-3 whitespace-nowrap">Regime</th>
                <th className="px-3 py-3 whitespace-nowrap">Município / UF</th>
                {subTab === 'registry' && (
                  <>
                    <th className="px-3 py-3 whitespace-nowrap">Login Prefeitura</th>
                    <th className="px-3 py-3 whitespace-nowrap">Login Estado</th>
                  </>
                )}
                {subTab === 'certificates' && (
                  <>
                    <th className="px-3 py-3 whitespace-nowrap">Validade Certificado</th>
                    <th className="px-3 py-3 whitespace-nowrap">Situação</th>
                  </>
                )}
                {subTab === 'contacts' && (
                  <>
                    <th className="px-3 py-3 whitespace-nowrap">Contato / Telefone</th>
                    <th className="px-3 py-3 whitespace-nowrap">Alíquotas & Notas</th>
                  </>
                )}
                <th className="px-4 py-3 text-right whitespace-nowrap">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((company) => {
                const cert = getCertificateInfo(company.certificadoValidade);
                return (
                  <tr
                    key={company.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100 max-w-[280px]">
                      <div className="truncate" title={company.razaoSocial}>
                        {company.razaoSocial}
                      </div>
                      <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-0.5">
                        {company.movimentoPadrao}
                      </div>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          onCopy(resolveCopyValue(company, 'cnpj'), 'CNPJ copiado')
                        }
                        className="inline-flex items-center gap-1.5 font-mono tabular-nums text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400"
                        title="Copiar CNPJ"
                      >
                        {company.cnpj}
                        <Copy className="h-3 w-3 opacity-50" />
                      </button>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {company.regime}
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {company.municipio} / {company.uf}
                    </td>

                    {subTab === 'registry' && (
                      <>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {isCopyableCredential(company.loginPrefeitura) ? (
                            <button
                              type="button"
                              onClick={() =>
                                onCopy(
                                  resolveCopyValue(company, 'prefeitura'),
                                  'Login da Prefeitura copiado'
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 font-mono text-[11px] font-medium text-slate-800 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-800 dark:hover:text-blue-300 tabular-nums"
                            >
                              {company.loginPrefeitura}
                              <Copy className="h-3 w-3 opacity-60" />
                            </button>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500">
                              {company.loginPrefeitura || 'Não tem'}
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3 whitespace-nowrap">
                          {isCopyableCredential(company.loginEstado) ? (
                            <button
                              type="button"
                              onClick={() =>
                                onCopy(
                                  resolveCopyValue(company, 'estado'),
                                  'Login Estadual copiado'
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 font-mono text-[11px] font-medium text-slate-800 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-800 dark:hover:text-blue-300 tabular-nums"
                            >
                              {company.loginEstado}
                              <Copy className="h-3 w-3 opacity-60" />
                            </button>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500">
                              {company.loginEstado || 'Não Tem'}
                            </span>
                          )}
                        </td>
                      </>
                    )}

                    {subTab === 'certificates' && (
                      <>
                        <td className="px-3 py-3 whitespace-nowrap font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {company.certificadoValidade}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${cert.badgeClass}`}
                          >
                            {(cert.state === 'expired' ||
                              cert.state === 'missing') && (
                              <ShieldAlert className="h-3 w-3" />
                            )}
                            {cert.state === 'valid'
                              ? 'Válido'
                              : cert.state === 'expiring'
                                ? `Vence em ${cert.daysRemaining}d`
                                : cert.state === 'expired'
                                  ? 'Vencido'
                                  : 'Sem Certificado'}
                          </span>
                        </td>
                      </>
                    )}

                    {subTab === 'contacts' && (
                      <>
                        <td className="px-3 py-3 text-slate-700 dark:text-slate-300">
                          {company.contatoNome ||
                          company.contatoTelefone ||
                          company.contatoEmail ? (
                            <div className="space-y-0.5">
                              {company.contatoNome && (
                                <div className="font-medium text-slate-800 dark:text-slate-200">
                                  {company.contatoNome}
                                </div>
                              )}
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {[company.contatoTelefone, company.contatoEmail]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500">
                              Não cadastrado
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-slate-700 dark:text-slate-300 max-w-[260px]">
                          <div className="truncate">
                            {company.aliquotaNota || '—'}
                          </div>
                          {company.observacoes && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {company.observacoes}
                            </div>
                          )}
                        </td>
                      </>
                    )}

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditCompany(company)}
                          className="rounded-md p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                          title="Editar empresa"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>

                        {confirmDeleteId === company.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCompany(company);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-700"
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(company.id)}
                            className="rounded-md p-1.5 text-slate-400 dark:text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 hover:text-rose-700 dark:hover:text-rose-400 transition-colors"
                            title="Remover empresa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            Total exibido:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {filtered.length}
            </strong>{' '}
            empresas cadastradas
          </span>
        </div>
      </section>
      )}
    </div>
  );
}
