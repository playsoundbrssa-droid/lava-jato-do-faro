import React, { useMemo, useState } from 'react';
import {
  Bike,
  Car,
  CheckCircle2,
  Clock,
  Phone,
  QrCode,
  Receipt,
  Search,
  Trash2,
  Eye
} from 'lucide-react';
import { PaymentStatus, ServiceCategory, WashOrder } from '../types';

export interface WashStepMeta {
  step: number;
  title: string;
  desc: string;
}

interface AdminOrdersBoardProps {
  orders: WashOrder[];
  washSteps: WashStepMeta[];
  onSetWashStep: (orderCode: string, step: number) => void;
  onUpdatePaymentStatus: (orderCode: string, status: PaymentStatus) => void;
  onDeleteOrder: (orderCode: string) => void;
  onTrackOrder: (orderCode: string) => void;
  onOpenPayment: (order: WashOrder) => void;
  onOpenReceipt: (order: WashOrder) => void;
}

const SHORT_STEP_LABELS: Record<number, string> = {
  1: '1. Check-in',
  2: '2. Snow Foam',
  3: '3. Lavagem',
  4: '4. Secagem',
  5: '5. Pronto!'
};

export const AdminOrdersBoard: React.FC<AdminOrdersBoardProps> = ({
  orders,
  washSteps,
  onSetWashStep,
  onUpdatePaymentStatus,
  onDeleteOrder,
  onTrackOrder,
  onOpenPayment,
  onOpenReceipt
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'all' | ServiceCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'done'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const stats = useMemo(() => {
    const active = orders.filter((o) => o.currentStep < 5).length;
    const done = orders.filter((o) => o.currentStep === 5).length;
    const cars = orders.filter((o) => o.category === 'carro').length;
    const motos = orders.filter((o) => o.category === 'moto').length;
    return { total: orders.length, active, done, cars, motos };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return orders.filter((order) => {
      if (categoryFilter !== 'all' && order.category !== categoryFilter) return false;
      if (statusFilter === 'active' && order.currentStep >= 5) return false;
      if (statusFilter === 'done' && order.currentStep < 5) return false;
      if (!q) return true;
      return (
        order.code.toLowerCase().includes(q) ||
        order.plate.toLowerCase().includes(q) ||
        order.vehicleModel.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q)
      );
    });
  }, [orders, categoryFilter, statusFilter, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Resumo de Carros & Motos no Box / Agendados */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total de Ordens', value: stats.total, accent: 'text-white' },
          { label: 'Lavando / Agendados', value: stats.active, accent: 'text-red-400' },
          { label: 'Carros', value: stats.cars, accent: 'text-amber-300' },
          { label: 'Motos', value: stats.motos, accent: 'text-amber-300' },
          { label: 'Prontos / Concluídos', value: stats.done, accent: 'text-emerald-400' }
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

      {/* Filtros e Busca */}
      <div className="bg-[#0D0507]/95 rounded-2xl p-4 border border-red-950 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all' as const, label: 'Todos Veículos' },
            { id: 'carro' as const, label: 'Carros' },
            { id: 'moto' as const, label: 'Motos' }
          ].map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                categoryFilter === cat.id
                  ? 'bg-red-600 border-red-400 text-white'
                  : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}

          <span className="h-4 w-px bg-red-950 mx-1 hidden sm:inline-block" />

          {[
            { id: 'all' as const, label: 'Todas Etapas' },
            { id: 'active' as const, label: 'Em Andamento' },
            { id: 'done' as const, label: 'Prontos' }
          ].map((st) => (
            <button
              type="button"
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                statusFilter === st.id
                  ? 'bg-[#220A0F] border-red-400 text-red-300'
                  : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar código, placa, modelo ou cliente"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
          />
        </div>
      </div>

      {/* Lista de Carros & Motos */}
      {filteredOrders.length === 0 ? (
        <div className="bg-[#0D0507]/95 rounded-2xl p-8 border border-red-950 text-center text-sm text-slate-400">
          {orders.length === 0
            ? 'Nenhum agendamento ou atendimento registrado ainda.'
            : 'Nenhum veículo encontrado com os filtros selecionados.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const currentStepMeta = washSteps[order.currentStep - 1] ?? washSteps[0];
            return (
              <div
                key={order.code}
                className="bg-[#0D0507]/95 rounded-2xl p-5 sm:p-6 border border-red-950 hover:border-red-900/80 transition space-y-4"
              >
                {/* Cabeçalho do Atendimento */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded bg-red-600/20 text-red-300 border border-red-500/40">
                        {order.code}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#040203] border border-red-900 text-slate-200">
                        {order.category === 'moto' ? (
                          <Bike className="w-3 h-3 text-red-400" />
                        ) : (
                          <Car className="w-3 h-3 text-red-400" />
                        )}
                        {order.category === 'moto' ? 'Moto' : 'Carro'}
                      </span>
                      <span className="font-bold text-white text-base">
                        {order.vehicleModel}{' '}
                        <span className="font-mono text-sm text-slate-400">({order.plate})</span>
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          order.currentStep === 5
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                            : 'bg-red-500/20 text-red-300 border border-red-500/40'
                        }`}
                      >
                        Etapa {order.currentStep}/5 • {currentStepMeta.title}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span>
                        Cliente: <strong className="text-slate-200">{order.customerName}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-red-400" />
                        {order.customerPhone}
                      </span>
                      <span>
                        Serviço: <strong className="text-slate-200">{order.serviceName}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-red-400" />
                        {order.date.split('-').reverse().join('/')} às {order.time}
                      </span>
                      <span>
                        Valor: <strong className="text-white">R$ {order.totalPrice},00</strong>
                      </span>
                      {order.tipAmount && order.tipAmount > 0 ? (
                        <span className="text-amber-300 font-bold">
                          Gorjeta: R$ {order.tipAmount},00
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {/* Ações Rápidas */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.code)}
                      className="px-3.5 py-2 rounded-xl bg-[#1A080C] hover:bg-red-950 border border-red-900/50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-red-400" />
                      Ver Acompanhamento
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenReceipt(order)}
                      className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      Recibo
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenPayment(order)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                        order.paymentStatus === 'paid'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
                          : 'bg-red-600 hover:bg-red-500 text-white'
                      }`}
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      {order.paymentStatus === 'paid' ? 'Pago' : 'PIX / Cobrança'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteOrder(order.code)}
                      title="Remover agendamento"
                      className="p-2 rounded-xl bg-[#040203] hover:bg-red-950/60 border border-red-950 hover:border-red-500/50 text-slate-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Controle Direto das 5 Etapas de Acompanhamento em Tempo Real */}
                <div className="p-3.5 rounded-2xl bg-[#040203]/90 border border-red-950/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-red-400">
                      Editar Etapa do Acompanhamento (clique para atualizar ao vivo)
                    </span>
                    <span className="text-slate-400">
                      Atual: <strong className="text-white">{currentStepMeta.title}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {washSteps.map((s) => {
                      const isCurrent = order.currentStep === s.step;
                      const isDone = order.currentStep > s.step;
                      const stepTime = order.timestamps[s.step];
                      return (
                        <button
                          type="button"
                          key={s.step}
                          onClick={() => onSetWashStep(order.code, s.step)}
                          className={`px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                            isCurrent
                              ? 'bg-gradient-to-r from-red-700 to-red-500 border-red-400 text-white shadow-[0_0_16px_rgba(220,38,38,0.45)]'
                              : isDone
                              ? 'bg-[#220A0F]/90 border-red-600/50 text-red-300 hover:border-red-400'
                              : 'bg-[#0D0507] border-red-950 text-slate-400 hover:text-white hover:border-red-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-extrabold truncate">
                              {SHORT_STEP_LABELS[s.step] ?? `${s.step}. ${s.title}`}
                            </span>
                            {(isDone || isCurrent) && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                          </div>
                          <span className="block text-[10px] font-mono opacity-80 mt-0.5">
                            {stepTime ? `às ${stepTime}` : 'Definir etapa'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Controle de Pagamento pelo ADM */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                  <span className="text-slate-400 font-semibold">Status do Pagamento:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { status: 'pending' as const, label: 'Pendente' },
                      { status: 'on_pickup' as const, label: 'Pagar na Retirada' },
                      { status: 'paid' as const, label: 'Pago' }
                    ].map((opt) => (
                      <button
                        type="button"
                        key={opt.status}
                        onClick={() => onUpdatePaymentStatus(order.code, opt.status)}
                        className={`px-3 py-1 rounded-lg border font-bold transition cursor-pointer ${
                          order.paymentStatus === opt.status
                            ? opt.status === 'paid'
                              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                              : 'bg-[#220A0F] border-red-400 text-red-300'
                            : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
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
