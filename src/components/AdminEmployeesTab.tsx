import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users
} from 'lucide-react';
import { StaffAccount } from '../types';
import { normalizeStaffUsername } from '../utils/storage';

interface AdminEmployeesTabProps {
  employees: StaffAccount[];
  onAddEmployee: (data: { name: string; username: string; password: string }) => Promise<boolean>;
  onToggleEmployeeActive: (id: string) => void;
  onResetEmployeePassword: (id: string, newPassword: string) => Promise<boolean>;
  onDeleteEmployee: (id: string) => void;
}

export const AdminEmployeesTab: React.FC<AdminEmployeesTabProps> = ({
  employees,
  onAddEmployee,
  onToggleEmployeeActive,
  onResetEmployeePassword,
  onDeleteEmployee
}) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const stats = useMemo(() => {
    const total = employees.length;
    const active = employees.filter((e) => e.active).length;
    const blocked = total - active;
    return { total, active, blocked };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) => e.name.toLowerCase().includes(q) || e.username.toLowerCase().includes(q)
    );
  }, [employees, searchTerm]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanUser = normalizeStaffUsername(username);

    if (!cleanName) {
      setFormError('Informe o nome do funcionário.');
      return;
    }
    if (cleanUser.length < 3) {
      setFormError('O login deve ter pelo menos 3 caracteres (sem espaços).');
      return;
    }
    if (employees.some((emp) => normalizeStaffUsername(emp.username) === cleanUser)) {
      setFormError('Já existe um funcionário cadastrado com este login.');
      return;
    }
    if (password.length < 4) {
      setFormError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }

    setFormError('');
    setIsSaving(true);
    try {
      const created = await onAddEmployee({
        name: cleanName,
        username: cleanUser,
        password
      });
      if (created) {
        setName('');
        setUsername('');
        setPassword('');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveNewPassword = async (id: string) => {
    if (newPasswordInput.length < 4) {
      return;
    }
    const updated = await onResetEmployeePassword(id, newPasswordInput);
    if (updated) {
      setResettingId(null);
      setNewPasswordInput('');
      setShowNewPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Resumo */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total de Funcionários', value: stats.total, accent: 'text-white' },
          { label: 'Acessos Ativos', value: stats.active, accent: 'text-emerald-400' },
          { label: 'Acessos Bloqueados', value: stats.blocked, accent: 'text-amber-300' }
        ].map((item) => (
          <div
            key={item.label}
            className="bg-[#0D0507]/95 rounded-2xl p-4 border border-red-950"
          >
            <span className="block text-[11px] font-semibold text-slate-400">{item.label}</span>
            <span className={`text-2xl font-black mt-1 block ${item.accent}`}>{item.value}</span>
          </div>
        ))}
      </div>

      {/* Formulário de Cadastro de Funcionário */}
      <form
        onSubmit={handleCreate}
        className="bg-[#0D0507]/95 rounded-3xl p-5 sm:p-6 border border-red-900/60 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-red-400" />
              Cadastrar Funcionário com Login e Senha
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Funcionários cadastrados acessam <strong className="text-white">somente</strong> as abas{' '}
              <span className="text-amber-300 font-semibold">Atendimentos &amp; Box</span> e{' '}
              <span className="text-amber-300 font-semibold">Clientes</span>.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-red-600/15 border border-red-500/40 text-red-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            Somente Atendimentos &amp; Clientes
          </span>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Nome do Funcionário *
            </label>
            <input
              type="text"
              placeholder="Ex: Carlos Silva"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Login de Acesso *
            </label>
            <input
              type="text"
              autoComplete="off"
              placeholder="Ex: carlos.box"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Senha de Acesso *
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Mínimo 4 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {formError && (
          <p className="text-xs text-amber-300 font-semibold flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {formError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl font-extrabold text-xs bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_20px_rgba(220,38,38,0.4)] flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" />
            {isSaving ? 'Salvando...' : 'Cadastrar Funcionário'}
          </button>
        </div>
      </form>

      {/* Busca */}
      <div className="bg-[#0D0507]/95 rounded-2xl p-4 border border-red-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
          <Users className="w-4 h-4 text-red-400" />
          Funcionários Cadastrados ({filteredEmployees.length})
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nome ou login"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
          />
        </div>
      </div>

      {/* Lista */}
      {filteredEmployees.length === 0 ? (
        <div className="bg-[#0D0507]/95 rounded-2xl p-8 border border-red-950 text-center text-sm text-slate-400">
          {employees.length === 0
            ? 'Nenhum funcionário cadastrado ainda. Use o formulário acima para criar login e senha.'
            : 'Nenhum funcionário encontrado para a busca informada.'}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEmployees.map((emp) => {
            const isResetting = resettingId === emp.id;
            return (
              <div
                key={emp.id}
                className="bg-[#0D0507]/95 rounded-2xl p-5 border border-red-950 hover:border-red-900/80 transition space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-base text-white">{emp.name}</span>
                      <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-red-600/20 text-red-300 border border-red-500/40">
                        @{emp.username}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                          emp.active
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                            : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                        }`}
                      >
                        {emp.active ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        {emp.active ? 'Ativo' : 'Bloqueado'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-amber-300" />
                      Permissão: <strong className="text-slate-200">Atendimentos &amp; Box</strong> e{' '}
                      <strong className="text-slate-200">Clientes</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isResetting) {
                          setResettingId(null);
                          setNewPasswordInput('');
                        } else {
                          setResettingId(emp.id);
                          setNewPasswordInput('');
                          setShowNewPassword(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#1A080C] hover:bg-red-950/60 border border-red-900/60 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-amber-300" />
                      {isResetting ? 'Cancelar Senha' : 'Alterar Senha'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleEmployeeActive(emp.id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        emp.active
                          ? 'bg-[#1A080C] hover:bg-amber-950/40 border-amber-500/40 text-amber-300'
                          : 'bg-emerald-600/20 hover:bg-emerald-600/30 border-emerald-400/40 text-emerald-300'
                      }`}
                    >
                      {emp.active ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Bloquear
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          Liberar
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteEmployee(emp.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1A080C] hover:bg-red-950/70 border border-red-900/60 text-slate-400 hover:text-red-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      aria-label={`Excluir ${emp.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Excluir
                    </button>
                  </div>
                </div>

                {isResetting && (
                  <div className="pt-3 border-t border-red-950 flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        placeholder="Nova senha (mín. 4 caracteres)"
                        value={newPasswordInput}
                        onChange={(e) => setNewPasswordInput(e.target.value)}
                        className="w-full pl-3.5 pr-10 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                        aria-label={showNewPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={newPasswordInput.length < 4}
                      onClick={() => handleSaveNewPassword(emp.id)}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Salvar Nova Senha
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
