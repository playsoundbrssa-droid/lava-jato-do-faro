import React, { useMemo, useState } from 'react';
import {
  Award,
  Bike,
  Car,
  Check,
  CheckCircle2,
  Edit3,
  Gift,
  IdCard,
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
import { formatCpf, normalizePlate } from '../utils/storage';

interface AdminCustomersTabProps {
  customers: CustomerRecord[];
  loyaltyGoal: number;
  onAddCustomer: (data: {
    name: string;
    cpf: string;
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
  const [cpf, setCpf] = useState('');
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
    cpf: '',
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
    const qDigits = searchTerm.replace(/\D/g, '');
    const qPlate = normalizePlate(searchTerm);
    return customers.filter((c) => {
      const hasFree = c.freeWashesAvailable > 0 || c.loyaltyStamps >= loyaltyGoal;
      if (onlyFreeFilter && !hasFree) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.cpf.toLowerCase().includes(q) ||
        (qDigits.length > 0 && c.cpf.replace(/\D/g, '').includes(qDigits)) ||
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
    const cleanCpfDigits = cpf.replace(/\D/g, '');
    const cleanPlate = normalizePlate(plate);
    if (!cleanName) {
      setFormError('Informe o nome do cliente.');
      return;
    }
    if (cleanCpfDigits.length !== 11) {
      setFormError('Informe um CPF válido com 11 dígitos.');
      return;
    }
    if (cleanPlate.length < 7) {
      setFormError('Informe uma placa válida (ex: ABC-1D23).');
      return;
    }

    setFormError('');
    onAddCustomer({
      name: cleanName,
      cpf: formatCpf(cleanCpfDigits),
      plate: plate.trim().toUpperCase(),
      phone: phone.trim(),
      vehicleModel: vehicleModel.trim() || (category === 'moto' ? 'Moto' : 'Veículo'),
      category,
      initialWashes: Math.max(0, Math.floor(Number(initialWashes) || 0))
    });

    setName('');
    setCpf('');
    setPlate('');
    setPhone('');
    setVehicleModel('');
    setInitialWashes('0');
  };

  const startEdit = (customer: CustomerRecord) => {
    setEditingId(customer.id);
    setEditDraft({
      name: customer.name,
      cpf: customer.cpf,
      plate: customer.plate,
      phone: customer.phone,
      vehicleModel: customer.vehicleModel,
      category: customer.category
    });
  };

  const saveEdit = (id: string) => {
    if (!editDraft.name.trim() || normalizePlate(editDraft.plate).length < 7) return;
    const cpfDigits = editDraft.cpf.replace(/\D/g, '');
    if (editDraft.cpf.trim() && cpfDigits.length !== 11) return;

    onUpdateCustomer(id, {
      name: editDraft.name.trim(),
      cpf: cpfDigits.length === 11 ? formatCpf(cpfDigits) : '',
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
          { label: 'Lavagens Computadas', value: stats.totalWashes, accent: 'text-red-400' },
          { label: 'Com Lavagem Grátis', value: stats.withFree, accent: 'text-emerald-400' },
          { label: 'Cortesias Resgatadas', value: stats.redeemed, accent: 'text-amber-300' }
        ].map((card) => (
          <div
            key={card.label}
            className="bg-[#0D0507]/95 rounded-2xl p-4 border border-red-950"
          >
            <span className="block text-[11px] font-semibold text-slate-400">{card.label}</span>
            <span className={`text-2xl font-black mt-1 block ${card.accent}`}>{card.value}</span>
          </div>
        ))}
      </div>

      {/* Cadastro Manual de Cliente */}
      <form
        onSubmit={handleCreateCustomer}
        className="bg-[#0D0507]/95 rounded-3xl p-5 sm:p-6 border border-red-900/60 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-red-400" />
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Cadastrar Cliente (Nome, CPF & Placa)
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
              className="w-full px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">CPF *</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={14}
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCpf(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Placa do Veículo *
            </label>
            <input
              type="text"
              maxLength={8}
              placeholder="ABC-1D23"
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">Modelo / WhatsApp</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                placeholder="Ex: Onix"
                value={vehicleModel}
                onChange={(e) => setVehicleModel(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
              />
              <input
                type="tel"
                placeholder="WhatsApp"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Tipo</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
                className="w-full px-2 py-2 rounded-xl bg-[#040203] border border-red-900/60 text-xs text-white focus:outline-none"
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
                className="w-full px-2.5 py-2 rounded-xl bg-[#040203] border border-red-900/60 text-xs text-amber-300 font-bold focus:outline-none"
              />
            </div>
          </div>
        </div>

        {formError && <p className="text-xs text-red-400">{formError}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 shadow-[0_0_20px_rgba(220,38,38,0.45)] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Cliente
          </button>
        </div>
      </form>

      {/* Busca e Filtro */}
      <div className="bg-[#0D0507]/95 rounded-2xl p-4 border border-red-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyFreeFilter(false)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
              !onlyFreeFilter
                ? 'bg-red-600 border-red-400 text-white'
                : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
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
                : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            Lavagem Grátis Liberada ({stats.withFree})
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar cliente por nome, CPF ou placa"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
          />
        </div>
      </div>

      {/* Lista de Clientes */}
      {filteredCustomers.length === 0 ? (
        <div className="bg-[#0D0507]/95 rounded-2xl p-8 border border-red-950 text-center text-sm text-slate-400">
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
                className={`bg-[#0D0507]/95 rounded-2xl p-5 border transition space-y-4 ${
                  hasFreeWash
                    ? 'border-emerald-400/60 shadow-[0_0_28px_rgba(16,185,129,0.16)]'
                    : 'border-red-950'
                }`}
              >
                {isEditing ? (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Nome
                      </label>
                      <input
                        type="text"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft((p) => ({ ...p, name: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        CPF
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={14}
                        value={editDraft.cpf}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, cpf: formatCpf(e.target.value) }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 text-xs text-white font-mono"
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
                        className="w-full px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 text-xs text-white font-mono uppercase"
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
                        className="w-full px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 text-xs text-white"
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
                        className="w-full px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 text-xs text-white"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveEdit(customer.id)}
                        className="flex-1 py-2 px-3 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Salvar
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-2 rounded-xl bg-[#040203] border border-red-950 text-slate-400 hover:text-white cursor-pointer"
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
                        <span className="font-mono font-extrabold text-xs px-2.5 py-0.5 rounded-lg bg-red-600/20 text-red-300 border border-red-500/50">
                          {customer.plate}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#040203] border border-red-900 text-slate-300">
                          {customer.category === 'moto' ? (
                            <Bike className="w-3 h-3 text-red-400" />
                          ) : (
                            <Car className="w-3 h-3 text-red-400" />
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
                        <span className="inline-flex items-center gap-1">
                          <IdCard className="w-3 h-3 text-amber-300" />
                          CPF:{' '}
                          <strong className="text-slate-200 font-mono">
                            {customer.cpf || 'Não informado'}
                          </strong>
                        </span>
                        {customer.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3 text-red-400" />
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
                        className="p-2 rounded-xl bg-[#040203] hover:bg-red-950 border border-red-950 text-slate-300 cursor-pointer disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onIncrementWash(customer.id, 1)}
                        className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />1 Lavagem
                      </button>

                      {hasFreeWash && (
                        <button
                          type="button"
                          onClick={() => onRedeemFreeWash(customer.id)}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-amber-400 text-[#040203] text-xs font-extrabold flex items-center gap-1.5 hover:brightness-110 cursor-pointer"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          Resgatar Grátis
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => startEdit(customer)}
                        title="Editar cliente"
                        className="p-2 rounded-xl bg-[#040203] hover:bg-red-950 border border-red-950 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteCustomer(customer.id)}
                        title="Excluir cliente"
                        className="p-2 rounded-xl bg-[#040203] hover:bg-red-950/80 border border-red-950 hover:border-red-500/60 text-slate-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Barra Visual dos 7 Selos */}
                <div className="p-3 rounded-2xl bg-[#040203]/90 border border-red-950/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-red-400">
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
                                ? 'bg-gradient-to-b from-emerald-500 to-amber-400 border-emerald-300 text-[#040203] font-black'
                                : 'bg-gradient-to-b from-red-600 to-red-800 border-red-400 text-white'
                              : 'bg-[#0D0507] border-red-950 text-slate-600'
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
