import React, { useMemo, useState } from 'react';
import {
  Award,
  Bike,
  Car,
  Check,
  CheckCircle2,
  Edit3,
  Gift,
  Minus,
  Phone,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import { CustomerRecord, ServiceCategory } from '../types';
import { normalizePlate } from '../utils/storage';

interface AdminCustomersTabProps {
  customers: CustomerRecord[];
  loyaltyGoal: number;
  onAddCustomer: (data: {
    name: string;
    plate: string;
    phone: string;
    vehicleModel: string;
    category: ServiceCategory;
    initialWashes: number;
  }) => void;
  onUpdateCustomer: (id: string, patch: Partial<CustomerRecord>) => void;
  onIncrementWash: (id: string, delta: 1 | -1) => void;
  onRedeemFreeWash: (id: string) => void;
  onDeleteCustomer: (id: string) => void;
}

export const AdminCustomersTab: React.FC<AdminCustomersTabProps> = ({
  customers,
  loyaltyGoal,
  onAddCustomer,
  onUpdateCustomer,
  onIncrementWash,
  onRedeemFreeWash,
  onDeleteCustomer
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyFreeFilter, setOnlyFreeFilter] = useState(false);

  // Formulário de cadastro manual de cliente
  const [name, setName] = useState('');
  const [plate, setPlate] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('carro');
  const [initialWashes, setInitialWashes] = useState('0');
  const [formError, setFormError] = useState('');

  // Edição inline de um cliente
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    name: '',
    plate: '',
    phone: '',
    vehicleModel: '',
    category: 'carro' as ServiceCategory
  });

  const stats = useMemo(() => {
    const totalCustomers = customers.length;
    const totalWashes = customers.reduce((sum, c) => sum + c.totalWashes, 0);
    const withFree = customers.filter(
      (c) => c.freeWashesAvailable > 0 || c.loyaltyStamps >= loyaltyGoal
    ).length;
    const redeemed = customers.reduce((sum, c) => sum + c.freeWashesRedeemed, 0);
    return { totalCustomers, totalWashes, withFree, redeemed };
  }, [customers, loyaltyGoal]);

  const filteredCustomers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const qPlate = normalizePlate(searchTerm);
    return customers.filter((c) => {
      const hasFree = c.freeWashesAvailable > 0 || c.loyaltyStamps >= loyaltyGoal;
      if (onlyFreeFilter && !hasFree) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.plate.toLowerCase().includes(q) ||
        (qPlate.length > 0 && normalizePlate(c.plate).includes(qPlate)) ||
        c.vehicleModel.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [customers, searchTerm, onlyFreeFilter, loyaltyGoal]);

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPlate = normalizePlate(plate);
    if (!cleanName) {
      setFormError('Informe o nome do cliente.');
      return;
    }
    if (cleanPlate.length < 7) {
      setFormError('Informe uma placa válida (ex: ABC-1D23).');
      return;
    }

    setFormError('');
    onAddCustomer({
      name: cleanName,
      plate: plate.trim().toUpperCase(),
      phone: phone.trim(),
      vehicleModel: vehicleModel.trim() || (category === 'moto' ? 'Moto' : 'Veículo'),
      category,
      initialWashes: Math.max(0, Math.floor(Number(initialWashes) || 0))
    });

    setName('');
    setPlate('');
    setPhone('');
    setVehicleModel('');
    setInitialWashes('0');
  };

  const startEdit = (customer: CustomerRecord) => {
    setEditingId(customer.id);
    setEditDraft({
      name: customer.name,
      plate: customer.plate,
      phone: customer.phone,
      vehicleModel: customer.vehicleModel,
      category: customer.category
    });
  };

  const saveEdit = (id: string) => {
    if (!editDraft.name.trim() || normalizePlate(editDraft.plate).length < 7) return;
    onUpdateCustomer(id, {
      name: editDraft.name.trim(),
      plate: editDraft.plate.trim().toUpperCase(),
      phone: editDraft.phone.trim(),
      vehicleModel: editDraft.vehicleModel.trim(),
      category: editDraft.category
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Resumo Fidelidade */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Clientes Cadastrados', value: stats.totalCustomers, accent: 'text-white' },
          { label: 'Lavagens Computadas', value: stats.totalWashes, accent: 'text-[#00D4FF]' },
          { label: 'Com Lavagem Grátis', value: stats.withFree, accent: 'text-emerald-400' },
          { label: 'Cortesias Resgatadas', value: stats.redeemed, accent: 'text-amber-300' }
        ].map((card) => (
          <div
            key={card.label}
            className="bg-[#060B14]/95 rounded-2xl p-4 border border-blue-950"
          >
            <span className="block text-[11px] font-semibold text-slate-400">{card.label}</span>
            <span className={`text-2xl font-black mt-1 block ${card.accent}`}>{card.value}</span>
          </div>
        ))}
      </div>

      {/* Cadastro Manual de Cliente */}
      <form
        onSubmit={handleCreateCustomer}
        className="bg-[#060B14]/95 rounded-3xl p-5 sm:p-6 border border-blue-900/60 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-[#00D4FF]" />
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Cadastrar Cliente (Nome & Placa)
            </h3>
          </div>
          <span className="text-[11px] text-slate-400">
            Clientes que agendam online também entram automaticamente aqui.
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Nome do Cliente *
            </label>
            <input
              type="text"
              placeholder="Nome completo"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 focus:border-[#00D4FF] focus:outline-none text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">Placa *</label>
            <input
              type="text"
              maxLength={8}
              placeholder="ABC-1D23"
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 focus:border-[#00D4FF] focus:outline-none text-xs text-white font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">Modelo</label>
            <input
              type="text"
              placeholder="Ex: Onix, CG 160"
              value={vehicleModel}
              onChange={(e) => setVehicleModel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 focus:border-[#00D4FF] focus:outline-none text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">WhatsApp</label>
            <input
              type="tel"
              placeholder="(71) 99999-0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 focus:border-[#00D4FF] focus:outline-none text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Tipo</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full px-2 py-2 rounded-xl bg-[#020408] border border-blue-900/60 text-xs text-white focus:outline-none"
              >
                <option value="carro">Carro</option>
                <option value="moto">Moto</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Lavagens</label>
              <input
                type="number"
                min={0}
                value={initialWashes}
                onChange={(e) => setInitialWashes(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#020408] border border-blue-900/60 text-xs text-[#00D4FF] font-bold focus:outline-none"
              />
            </div>
          </div>
        </div>

        {formError && <p className="text-xs text-red-400">{formError}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0066FF] to-[#00D4FF] text-[#020408] text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Salvar Cliente na Lista
          </button>
        </div>
      </form>

      {/* Busca e Filtro */}
      <div className="bg-[#060B14]/95 rounded-2xl p-4 border border-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyFreeFilter(false)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
              !onlyFreeFilter
                ? 'bg-[#0066FF] border-[#00D4FF] text-white'
                : 'bg-[#020408] border-blue-950 text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Todos ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyFreeFilter(true)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
              onlyFreeFilter
                ? 'bg-emerald-600/30 border-emerald-400 text-emerald-300'
                : 'bg-[#020408] border-blue-950 text-slate-400 hover:text-white'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            Lavagem Grátis Liberada ({stats.withFree})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar cliente por nome ou placa"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 focus:border-[#00D4FF] focus:outline-none text-xs text-white"
          />
        </div>
      </div>

      {/* Lista de Clientes */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-[#060B14]/95 rounded-2xl p-8 border border-blue-950 text-center text-sm text-slate-400">
          {customers.length === 0
            ? 'Nenhum cliente cadastrado ainda. Cadastre acima ou aguarde o próximo agendamento/lavagem.'
            : 'Nenhum cliente encontrado com os filtros aplicados.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCustomers.map((customer) => {
            const hasFreeWash =
              customer.freeWashesAvailable > 0 || customer.loyaltyStamps >= loyaltyGoal;
            const isEditing = editingId === customer.id;
            const filledStamps = Math.min(loyaltyGoal, customer.loyaltyStamps);

            return (
              <div
                key={customer.id}
                className={`bg-[#060B14]/95 rounded-2xl p-5 border transition space-y-4 ${
                  hasFreeWash
                    ? 'border-emerald-400/60 shadow-[0_0_28px_rgba(16,185,129,0.16)]'
                    : 'border-blue-950'
                }`}
              >
                {isEditing ? (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Nome
                      </label>
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft((p) => ({ ...p, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Placa
                      </label>
                      <input
                        type="text"
                        maxLength={8}
                        value={editDraft.plate}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, plate: e.target.value.toUpperCase() }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 text-xs text-white font-mono uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Modelo
                      </label>
                      <input
                        type="text"
                        value={editDraft.vehicleModel}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, vehicleModel: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={editDraft.phone}
                        onChange={(e) => setEditDraft((p) => ({ ...p, phone: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#020408] border border-blue-900/60 text-xs text-white"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveEdit(customer.id)}
                        className="flex-1 py-2 px-3 rounded-xl bg-[#0066FF] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-2 rounded-xl bg-[#020408] border border-blue-950 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-white text-base sm:text-lg">
                          {customer.name}
                        </span>
                        <span className="font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-lg bg-[#0066FF]/20 text-[#00D4FF] border border-[#0088FF]/50">
                          {customer.plate}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#020408] border border-blue-900 text-slate-300">
                          {customer.category === 'moto' ? (
                            <Bike className="w-3 h-3 text-[#00D4FF]" />
                          ) : (
                            <Car className="w-3 h-3 text-[#00D4FF]" />
                          )}
                          {customer.vehicleModel || (customer.category === 'moto' ? 'Moto' : 'Carro')}
                        </span>
                        {hasFreeWash && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-300">
                            <Gift className="w-3.5 h-3.5" />
                            Lavagem Grátis Liberada!
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                        {customer.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-[#00D4FF]" />
                            {customer.phone}
                          </span>
                        )}
                        <span>
                          Total de lavagens:{' '}
                          <strong className="text-white">{customer.totalWashes}</strong>
                        </span>
                        <span>
                          Cortesias resgatadas:{' '}
                          <strong className="text-amber-300">{customer.freeWashesRedeemed}</strong>
                        </span>
                        {customer.lastWashDate && (
                          <span>
                            Última lavagem:{' '}
                            <strong className="text-slate-200">{customer.lastWashDate}</strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onIncrementWash(customer.id, -1)}
                        disabled={customer.loyaltyStamps <= 0 && customer.totalWashes <= 0}
                        title="Remover 1 lavagem"
                        className="p-2 rounded-xl bg-[#020408] hover:bg-blue-950 border border-blue-950 text-slate-300 cursor-pointer disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onIncrementWash(customer.id, 1)}
                        className="px-3.5 py-2 rounded-xl bg-[#0066FF] hover:bg-[#0088FF] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />1 Lavagem
                      </button>

                      {hasFreeWash && (
                        <button
                          type="button"
                          onClick={() => onRedeemFreeWash(customer.id)}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-[#00D4FF] text-[#020408] text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 cursor-pointer"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          Resgatar Grátis
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => startEdit(customer)}
                        title="Editar cliente"
                        className="p-2 rounded-xl bg-[#020408] hover:bg-blue-950 border border-blue-950 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteCustomer(customer.id)}
                        title="Excluir cliente"
                        className="p-2 rounded-xl bg-[#020408] hover:bg-red-950/60 border border-blue-950 hover:border-red-500/50 text-slate-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Barra Visual dos 7 Selos */}
                <div className="p-3 rounded-2xl bg-[#020408]/90 border border-blue-950/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-[#00D4FF]">
                      Progresso para Lavagem Grátis ({filledStamps}/{loyaltyGoal})
                    </span>
                    <span className="text-slate-400">
                      {hasFreeWash
                        ? 'Completou 7 lavagens — direito a 1 lavagem grátis!'
                        : `Faltam ${Math.max(0, loyaltyGoal - filledStamps)} lavagem(ns) para ganhar grátis`}
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                    {Array.from({ length: loyaltyGoal }, (_, idx) => idx + 1).map((num) => {
                      const earned = num <= filledStamps;
                      const isGoal = num === loyaltyGoal;
                      return (
                        <div
                          key={num}
                          className={`py-2 px-1 rounded-xl border flex flex-col items-center justify-center text-center transition ${
                            earned
                              ? isGoal
                                ? 'bg-gradient-to-b from-emerald-500 to-[#0088FF] border-emerald-300 text-[#020408] font-black'
                                : 'bg-gradient-to-b from-[#0066FF] to-[#0044AA] border-[#00D4FF] text-white'
                              : 'bg-[#060B14] border-blue-950 text-slate-600'
                          }`}
                        >
                          {isGoal ? (
                            <Award className="w-4 h-4" />
                          ) : earned ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <span className="text-xs font-black">{num}</span>
                          )}
                          <span className="text-[9px] font-bold uppercase mt-0.5">
                            {isGoal ? 'Grátis' : `${num}ª`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
