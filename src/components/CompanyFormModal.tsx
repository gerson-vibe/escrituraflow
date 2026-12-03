import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  Company,
  MovementType,
  REGIME_OPTIONS,
  UF_OPTIONS,
} from '../types/fiscal';
import { formatCnpjInput } from '../utils/fiscalHelpers';

interface CompanyFormModalProps {
  open: boolean;
  editingCompany: Company | null;
  onClose: () => void;
  onSave: (data: Omit<Company, 'id' | 'createdAt' | 'ativa'>, editingId?: string) => void;
}

export function CompanyFormModal({
  open,
  editingCompany,
  onClose,
  onSave,
}: CompanyFormModalProps) {
  const [razaoSocial, setRazaoSocial] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [movimentoPadrao, setMovimentoPadrao] = useState<MovementType>('Com Mov');
  const [regime, setRegime] = useState('SN - III');
  const [certificadoValidade, setCertificadoValidade] = useState('');
  const [municipio, setMunicipio] = useState('Salvador');
  const [uf, setUf] = useState('BA');
  const [loginPrefeitura, setLoginPrefeitura] = useState('CNPJ');
  const [loginEstado, setLoginEstado] = useState('Não Tem');
  const [contatoNome, setContatoNome] = useState('');
  const [contatoTelefone, setContatoTelefone] = useState('');
  const [contatoEmail, setContatoEmail] = useState('');
  const [aliquotaNota, setAliquotaNota] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingCompany) {
      setRazaoSocial(editingCompany.razaoSocial);
      setCnpj(editingCompany.cnpj);
      setMovimentoPadrao(editingCompany.movimentoPadrao);
      setRegime(editingCompany.regime);
      setCertificadoValidade(editingCompany.certificadoValidade);
      setMunicipio(editingCompany.municipio);
      setUf(editingCompany.uf);
      setLoginPrefeitura(editingCompany.loginPrefeitura);
      setLoginEstado(editingCompany.loginEstado);
      setContatoNome(editingCompany.contatoNome || '');
      setContatoTelefone(editingCompany.contatoTelefone || '');
      setContatoEmail(editingCompany.contatoEmail || '');
      setAliquotaNota(editingCompany.aliquotaNota || '');
      setObservacoes(editingCompany.observacoes || '');
    } else {
      setRazaoSocial('');
      setCnpj('');
      setMovimentoPadrao('Com Mov');
      setRegime('SN - III');
      setCertificadoValidade('');
      setMunicipio('Salvador');
      setUf('BA');
      setLoginPrefeitura('CNPJ');
      setLoginEstado('Não Tem');
      setContatoNome('');
      setContatoTelefone('');
      setContatoEmail('');
      setAliquotaNota('');
      setObservacoes('');
    }
    setError('');
  }, [open, editingCompany]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!razaoSocial.trim()) {
      setError('Informe a razão social ou nome da empresa.');
      return;
    }
    if (!cnpj.trim()) {
      setError('Informe o CNPJ da empresa.');
      return;
    }

    onSave(
      {
        razaoSocial: razaoSocial.trim().toUpperCase(),
        cnpj: cnpj.trim(),
        movimentoPadrao,
        regime: regime.trim() || 'SN - III',
        certificadoValidade: certificadoValidade.trim() || '01/01/1900',
        municipio: municipio.trim() || 'Salvador',
        uf: uf.trim().toUpperCase() || 'BA',
        loginPrefeitura: loginPrefeitura.trim() || 'Não tem',
        loginEstado: loginEstado.trim() || 'Não Tem',
        contatoNome: contatoNome.trim(),
        contatoTelefone: contatoTelefone.trim(),
        contatoEmail: contatoEmail.trim(),
        aliquotaNota: aliquotaNota.trim(),
        observacoes: observacoes.trim(),
      },
      editingCompany?.id
    );
    onClose();
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingCompany ? 'Editar Empresa' : 'Nova Empresa'}
        className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {editingCompany ? 'Editar Empresa na Central' : 'Cadastrar Nova Empresa'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dados mestres compartilhados entre todas as competências mensais
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4 fiscal-scroll">
          {error && (
            <div className="rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 px-3 py-2 text-xs font-medium text-rose-800 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="sm:col-span-2 block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Razão Social / Nome da Empresa *
              </span>
              <input
                type="text"
                value={razaoSocial}
                onChange={(e) => setRazaoSocial(e.target.value)}
                placeholder="Ex: ALPHA SERVICOS MEDICOS LTDA"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                CNPJ *
              </span>
              <input
                type="text"
                value={cnpj}
                onChange={(e) => setCnpj(formatCnpjInput(e.target.value))}
                placeholder="00.000.000/0001-00"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Regime
              </span>
              <input
                list="regime-presets"
                value={regime}
                onChange={(e) => setRegime(e.target.value)}
                className={inputClass}
              />
              <datalist id="regime-presets">
                {REGIME_OPTIONS.map((r) => (
                  <option key={r} value={r} />
                ))}
              </datalist>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Mov. Padrão
              </span>
              <select
                value={movimentoPadrao}
                onChange={(e) =>
                  setMovimentoPadrao(e.target.value as MovementType)
                }
                className={inputClass}
              >
                <option value="Com Mov">Com Mov</option>
                <option value="Sem Mov">Sem Mov</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Validade Certificado
              </span>
              <input
                type="text"
                value={certificadoValidade}
                onChange={(e) => setCertificadoValidade(e.target.value)}
                placeholder="DD/MM/AAAA"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                UF
              </span>
              <select
                value={uf}
                onChange={(e) => setUf(e.target.value)}
                className={inputClass}
              >
                {UF_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Município
              </span>
              <input
                type="text"
                value={municipio}
                onChange={(e) => setMunicipio(e.target.value)}
                placeholder="Salvador"
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Login Prefeitura
              </span>
              <input
                type="text"
                value={loginPrefeitura}
                onChange={(e) => setLoginPrefeitura(e.target.value)}
                placeholder="CNPJ, código ou Certificado"
                className={`${inputClass} font-mono`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Login Estado
              </span>
              <input
                type="text"
                value={loginEstado}
                onChange={(e) => setLoginEstado(e.target.value)}
                placeholder="Inscrição / login ou Não Tem"
                className={`${inputClass} font-mono`}
              />
            </label>
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-3">
              Contatos do Cliente & Alíquotas (Opcional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Nome do Contato
                </span>
                <input
                  type="text"
                  value={contatoNome}
                  onChange={(e) => setContatoNome(e.target.value)}
                  placeholder="Responsável financeiro"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Telefone / WhatsApp
                </span>
                <input
                  type="text"
                  value={contatoTelefone}
                  onChange={(e) => setContatoTelefone(e.target.value)}
                  placeholder="(71) 99999-0000"
                  className={`${inputClass} font-mono`}
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  E-mail
                </span>
                <input
                  type="email"
                  value={contatoEmail}
                  onChange={(e) => setContatoEmail(e.target.value)}
                  placeholder="financeiro@empresa.com.br"
                  className={inputClass}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Alíquotas / Parametrização
                </span>
                <input
                  type="text"
                  value={aliquotaNota}
                  onChange={(e) => setAliquotaNota(e.target.value)}
                  placeholder="Ex: ISS 5% · Anexo III · Fator R"
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Observações Gerais
                </span>
                <input
                  type="text"
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  placeholder="Particularidades da escrituração..."
                  className={inputClass}
                />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-5 py-2 text-xs font-medium text-white hover:bg-blue-800 transition-colors"
            >
              {editingCompany ? 'Salvar Alterações' : 'Cadastrar Empresa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
