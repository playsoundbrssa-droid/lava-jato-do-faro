import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, AlertCircle, KeyRound } from 'lucide-react';
import { hasConfiguredAdminPassword, verifyAdminPassword } from '../utils/adminAuth';

interface AdminLockCardProps {
  onUnlock: () => void;
}

export const AdminLockCard: React.FC<AdminLockCardProps> = ({ onUnlock }) => {
  const isConfigured = hasConfiguredAdminPassword();
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isChecking, setIsChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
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
        onUnlock();
      } else {
        setErrorMsg('Senha incorreta. Tente novamente.');
      }
    } finally {
      setIsChecking(false);
    }
  };

  if (!isConfigured) {
    return (
      <div className="bg-[#060B14]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-amber-500/40 shadow-[0_0_40px_rgba(0,102,255,0.16)] max-w-xl mx-auto space-y-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
          <KeyRound className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-black text-white">
          Painel ADM Bloqueado • Senha Não Configurada
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Para manter o repositório público no GitHub seguro, nenhuma senha ou credencial fica salva no código ou na pasta <code className="text-[#00D4FF]">public/</code>.
        </p>
        <div className="p-4 rounded-2xl bg-[#020408] border border-blue-950 text-left text-xs text-slate-300 space-y-2">
          <p className="font-bold text-[#00D4FF]">Como ativar o acesso ADM:</p>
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
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#060B14]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-blue-900/60 shadow-[0_0_40px_rgba(0,102,255,0.18)] max-w-md mx-auto space-y-5"
    >
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-2xl bg-[#0066FF]/15 border border-[#00D4FF]/40 text-[#00D4FF] flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-[#00D4FF]">
          Área Restrita
        </span>
        <h3 className="text-2xl font-black text-white">Acesso do Administrador</h3>
        <p className="text-xs text-slate-400">
          Digite a senha de ADM para liberar o Painel do Editor, preços, horários e gestão de atendimentos.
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
            className="w-full pl-4 pr-11 py-3 rounded-xl bg-[#020408] border border-blue-900/60 focus:border-[#00D4FF] focus:outline-none text-sm text-white"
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
        className="w-full py-3.5 rounded-xl font-extrabold text-sm bg-gradient-to-r from-[#0066FF] to-[#00D4FF] text-[#020408] hover:brightness-110 transition shadow-[0_0_25px_rgba(0,180,255,0.4)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
      >
        <ShieldCheck className="w-4 h-4" />
        {isChecking ? 'Verificando...' : 'Desbloquear Painel ADM'}
      </button>
    </form>
  );
};
