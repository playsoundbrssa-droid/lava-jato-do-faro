import React, { useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  Users
} from 'lucide-react';
import { PanelSession, StaffAccount } from '../types';
import {
  hasConfiguredAdminPassword,
  verifyAdminPassword,
  verifyStaffCredentials
} from '../utils/adminAuth';

interface AdminLockCardProps {
  staffAccounts: StaffAccount[];
  onUnlock: (session: PanelSession) => void;
}

export const AdminLockCard: React.FC<AdminLockCardProps> = ({ staffAccounts, onUnlock }) => {
  const isConfigured = hasConfiguredAdminPassword();
  const [loginMode, setLoginMode] = useState<'admin' | 'staff'>('admin');

  // Login Administrador
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Login Funcionário
  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const handleSwitchMode = (mode: 'admin' | 'staff') => {
    setLoginMode(mode);
    setErrorMsg('');
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setErrorMsg('Digite a senha de administrador.');
      return;
    }

    setIsChecking(true);
    setErrorMsg('');
    try {
      const valid = await verifyAdminPassword(password);
      if (valid) {
        setPassword('');
        onUnlock({ role: 'admin', displayName: 'Administrador' });
      } else {
        setErrorMsg('Senha incorreta. Tente novamente.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffUsername.trim() || !staffPassword) {
      setErrorMsg('Informe o login e a senha do funcionário.');
      return;
    }

    setIsChecking(true);
    setErrorMsg('');
    try {
      const result = await verifyStaffCredentials(staffAccounts, staffUsername, staffPassword);
      if (result.status === 'ok') {
        setStaffUsername('');
        setStaffPassword('');
        onUnlock({
          role: 'staff',
          staffId: result.account.id,
          displayName: result.account.name
        });
      } else if (result.status === 'blocked') {
        setErrorMsg('Este acesso de funcionário está bloqueado pelo administrador.');
      } else {
        setErrorMsg('Login ou senha de funcionário incorretos.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-4">
      {/* Seletor de Perfil de Acesso */}
      <div className="grid grid-cols-2 gap-2 bg-[#0D0507]/95 p-1.5 rounded-2xl border border-red-950">
        <button
          type="button"
          onClick={() => handleSwitchMode('admin')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            loginMode === 'admin'
              ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_16px_rgba(220,38,38,0.4)]'
              : 'text-slate-400 hover:text-white hover:bg-red-950/40'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Administrador
        </button>

        <button
          type="button"
          onClick={() => handleSwitchMode('staff')}
          className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            loginMode === 'staff'
              ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_16px_rgba(220,38,38,0.4)]'
              : 'text-slate-400 hover:text-white hover:bg-red-950/40'
          }`}
        >
          <Users className="w-4 h-4" />
          Funcionário
        </button>
      </div>

      {loginMode === 'admin' ? (
        !isConfigured ? (
          <div className="bg-[#0D0507]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-amber-500/40 shadow-[0_0_40px_rgba(220,38,38,0.16)] space-y-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
              <KeyRound className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-black text-white">
              Painel ADM Bloqueado • Senha Não Configurada
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Para manter o repositório público no GitHub seguro, nenhuma senha ou credencial fica salva no código ou na pasta{' '}
              <code className="text-red-400">public/</code>.
            </p>
            <div className="p-4 rounded-2xl bg-[#040203] border border-red-950 text-left text-xs text-slate-300 space-y-2">
              <p className="font-bold text-red-400">Como ativar o acesso ADM:</p>
              <p>
                1. No GitHub, abra <strong>Settings → Secrets and variables → Actions</strong> e crie o secret{' '}
                <code className="text-white font-mono">ADMIN_PASSWORD_HASH</code> com o hash SHA-256 da sua senha.
              </p>
              <p>
                2. Localmente, crie o arquivo <code className="text-white font-mono">.env.local</code> (ignorado pelo Git) com{' '}
                <code className="text-white font-mono">VITE_ADMIN_PASSWORD_HASH=...</code>.
              </p>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleAdminSubmit}
            className="bg-[#0D0507]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-red-900/60 shadow-[0_0_40px_rgba(220,38,38,0.2)] space-y-5"
          >
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-red-600/15 border border-red-500/40 text-red-400 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7" />
              </div>
              <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-red-400">
                Área Restrita
              </span>
              <h3 className="text-2xl font-black text-white">Acesso do Administrador</h3>
              <p className="text-xs text-slate-400">
                Digite a senha de ADM para liberar todas as configurações, funcionários, clientes e gestão de atendimentos.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                Senha do ADM
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Digite sua senha de administrador"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-4 pr-11 py-3 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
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

              {errorMsg && (
                <p className="mt-2 text-xs text-red-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errorMsg}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isChecking}
              className="w-full py-3.5 rounded-xl font-extrabold text-sm bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_25px_rgba(220,38,38,0.45)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              {isChecking ? 'Verificando...' : 'Desbloquear Painel ADM'}
            </button>
          </form>
        )
      ) : (
        <form
          onSubmit={handleStaffSubmit}
          className="bg-[#0D0507]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-red-900/60 shadow-[0_0_40px_rgba(220,38,38,0.2)] space-y-5"
        >
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-red-600/15 border border-red-500/40 text-red-400 flex items-center justify-center mx-auto">
              <UserCheck className="w-7 h-7" />
            </div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-amber-300">
              Acesso da Equipe
            </span>
            <h3 className="text-2xl font-black text-white">Login do Funcionário</h3>
            <p className="text-xs text-slate-400">
              Entre com o login e senha cadastrados pelo administrador para acessar{' '}
              <strong className="text-white">Atendimentos &amp; Box</strong> e{' '}
              <strong className="text-white">Clientes</strong>.
            </p>
          </div>

          {staffAccounts.length === 0 && (
            <div className="p-3.5 rounded-xl bg-[#040203] border border-amber-500/40 text-xs text-amber-200 text-center">
              Nenhum funcionário cadastrado ainda. Solicite ao administrador seu login e senha na aba{' '}
              <strong>Funcionários</strong>.
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Login do Funcionário
              </label>
              <input
                type="text"
                autoComplete="username"
                placeholder="Ex: carlos.box"
                value={staffUsername}
                onChange={(e) => setStaffUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
                className="w-full px-4 py-3 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Senha
              </label>
              <div className="relative">
                <input
                  type={showStaffPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  className="w-full pl-4 pr-11 py-3 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowStaffPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  aria-label={showStaffPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showStaffPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errorMsg}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isChecking || staffAccounts.length === 0}
            className="w-full py-3.5 rounded-xl font-extrabold text-sm bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_25px_rgba(220,38,38,0.45)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <UserCheck className="w-4 h-4" />
            {isChecking ? 'Entrando...' : 'Entrar como Funcionário'}
          </button>
        </form>
      )}
    </div>
  );
};
