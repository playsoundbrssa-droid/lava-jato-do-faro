import React, { useMemo, useState } from 'react';
import { Award, Calendar, CheckCircle2, Gift, Search, Snowflake, Trophy } from 'lucide-react';
import { CustomerRecord } from '../types';
import { normalizePlate } from '../utils/storage';

interface VipLoyaltyCardProps {
  customers: CustomerRecord[];
  fallbackStamps: number;
  loyaltyGoal: number;
  loyaltyReward: string;
  businessNameFirst: string;
  businessNameHighlight: string;
  badgeLabel?: string;
  title?: string;
  onBookNow?: () => void;
  onRedeemFallback?: () => void;
}

export const VipLoyaltyCard: React.FC<VipLoyaltyCardProps> = ({
  customers,
  fallbackStamps,
  loyaltyGoal,
  loyaltyReward,
  businessNameFirst,
  businessNameHighlight,
  badgeLabel = 'Consulta VIP Do Faro • Clube Fidelidade',
  title = 'Consulta VIP Do Faro',
  onBookNow,
  onRedeemFallback
}) => {
  const [plateInput, setPlateInput] = useState('');

  const normalizedQuery = normalizePlate(plateInput);
  const hasPlateQuery = normalizedQuery.length >= 7;

  const matchedCustomer = useMemo(() => {
    if (!hasPlateQuery) return null;
    return customers.find((c) => normalizePlate(c.plate) === normalizedQuery) ?? null;
  }, [customers, hasPlateQuery, normalizedQuery]);

  const activeStamps = matchedCustomer
    ? Math.min(loyaltyGoal, matchedCustomer.loyaltyStamps)
    : hasPlateQuery
    ? 0
    : Math.min(loyaltyGoal, fallbackStamps);

  const hasFreeWash = matchedCustomer
    ? matchedCustomer.freeWashesAvailable > 0 || matchedCustomer.loyaltyStamps >= loyaltyGoal
    : !hasPlateQuery && fallbackStamps >= loyaltyGoal;

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#220A0F]/95 via-[#0D0507]/95 to-[#090305]/95 p-6 sm:p-8 border border-red-500/50 shadow-[0_0_40px_rgba(220,38,38,0.22)]">
      <div className="grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/20 border border-red-400/40 text-amber-200 text-xs font-bold uppercase">
            <Trophy className="w-4 h-4 text-amber-300" />
            {badgeLabel}
          </div>

          <h2 className="text-2xl sm:text-3xl font-black text-white flex flex-wrap items-center gap-2">
            {title}
            <Snowflake className="w-5 h-5 text-red-400" />
          </h2>

          <p className="text-sm text-slate-300">
            Complete <strong>{loyaltyGoal} lavagens</strong> no {businessNameFirst}{' '}
            {businessNameHighlight} e ganhe{' '}
            <span className="text-amber-300 font-bold">{loyaltyReward}!</span>
          </p>

          {/* Consulta rápida pela placa do veículo */}
          <div className="pt-1 max-w-sm">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Consulte suas lavagens pela placa
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                maxLength={8}
                placeholder="Digite sua placa (ex: ABC-1D23)"
                value={plateInput}
                onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white font-mono uppercase"
              />
            </div>
          </div>

          {matchedCustomer && (
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-2 rounded-xl bg-[#040203]/90 border border-red-500/40 text-xs">
              <span className="text-slate-300">
                Veículo:{' '}
                <strong className="text-white">
                  {matchedCustomer.vehicleModel || matchedCustomer.plate}
                </strong>
              </span>
              <span className="font-mono text-red-400 font-bold">({matchedCustomer.plate})</span>
              <span className="text-slate-400">
                • Total: <strong className="text-white">{matchedCustomer.totalWashes}</strong>{' '}
                lavagem(ns)
              </span>
            </div>
          )}

          <p className="text-xs text-slate-400">
            {hasPlateQuery && !matchedCustomer ? (
              'Nenhuma lavagem concluída encontrada ainda para esta placa.'
            ) : hasFreeWash ? (
              <span className="text-emerald-300 font-bold inline-flex items-center gap-1.5">
                <Gift className="w-4 h-4" />
                Parabéns! Completou {loyaltyGoal} lavagens e já tem 1 lavagem grátis liberada!
              </span>
            ) : (
              `Acumulado: ${activeStamps} de ${loyaltyGoal} lavagens (faltam ${
                loyaltyGoal - activeStamps
              } para ganhar grátis).`
            )}
          </p>

          {onBookNow && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onBookNow}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_20px_rgba(220,38,38,0.4)] cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                Agendar Lavagem Agora
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 bg-[#040203]/90 p-4 rounded-2xl border border-red-950">
            {Array.from({ length: loyaltyGoal }, (_, idx) => idx + 1).map((num) => {
              const earned = num <= activeStamps;
              const isGoal = num === loyaltyGoal;
              return (
                <div
                  key={num}
                  className={`aspect-square rounded-xl flex flex-col items-center justify-center border transition-all ${
                    earned
                      ? isGoal
                        ? 'bg-gradient-to-b from-emerald-500 to-amber-400 border-emerald-300 text-[#040203] shadow-[0_0_18px_rgba(16,185,129,0.4)]'
                        : 'bg-gradient-to-b from-red-600 to-red-800 border-red-400 text-white shadow-[0_0_15px_rgba(220,38,38,0.35)]'
                      : 'bg-[#0D0507] border-red-950 text-slate-600'
                  }`}
                >
                  {isGoal ? (
                    <Award className="w-5 h-5" />
                  ) : earned ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <span className="font-black text-sm">{num}</span>
                  )}
                  <span className="text-[9px] font-bold uppercase mt-1">
                    {isGoal ? 'Grátis' : `${num}ª`}
                  </span>
                </div>
              );
            })}
          </div>

          {onRedeemFallback && !matchedCustomer && !hasPlateQuery && fallbackStamps >= loyaltyGoal && (
            <button
              type="button"
              onClick={onRedeemFallback}
              className="w-full mt-3 py-2.5 rounded-xl font-extrabold text-xs bg-gradient-to-r from-emerald-500 to-amber-400 text-[#040203] cursor-pointer"
            >
              Resgatar Lavagem Grátis Agora
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
