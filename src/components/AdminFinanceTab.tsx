import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  DollarSign,
  Download,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { FinanceEntry, FinanceEntryType, WashOrder } from '../types';

interface AdminFinanceTabProps {
  orders: WashOrder[];
  entries: FinanceEntry[];
  onAddEntry: (data: {
    type: FinanceEntryType;
    description: string;
    category: string;
    amount: number;
    date: string;
    paymentMethod: string;
  }) => void;
  onDeleteEntry: (id: string) => void;
}

type PeriodFilter = 'hoje' | '7dias' | 'mes' | 'todos';

const CATEGORY_PRESETS: Record<FinanceEntryType, string[]> = {
  ganho: ['Serviço Avulso', 'Venda de Produtos', 'Gorjeta / Extra', 'Outros Ganhos'],
  despesa: [
    'Produtos & Insumos',
    'Água / Energia / Aluguel',
    'Equipe / Comissões',
    'Equipamentos & Manutenção',
    'Outros Custos'
  ],
  perda: ['Retrabalho / Cortesia', 'Avaria / Prejuízo', 'Desconto / Cancelamento', 'Material Perdido']
};

const PAYMENT_METHODS = ['PIX', 'Dinheiro', 'Cartão Débito', 'Cartão Crédito', 'Transferência'];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatBrCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function formatBrDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
  return isoDate;
}

function isWithinPeriod(isoDate: string, period: PeriodFilter): boolean {
  if (period === 'todos') return true;
  const today = getTodayIso();
  if (period === 'hoje') return isoDate === today;
  if (period === 'mes') return isoDate.slice(0, 7) === today.slice(0, 7);

  // 7dias
  const target = new Date(`${isoDate}T12:00:00`);
  const now = new Date(`${today}T12:00:00`);
  const diffDays = (now.getTime() - target.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= -1 && diffDays <= 6;
}

export const AdminFinanceTab: React.FC<AdminFinanceTabProps> = ({
  orders,
  entries,
  onAddEntry,
  onDeleteEntry
}) => {
  const [period, setPeriod] = useState<PeriodFilter>('todos');
  const [typeFilter, setTypeFilter] = useState<'all' | FinanceEntryType>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Formulário de lançamento financeiro
  const [entryType, setEntryType] = useState<FinanceEntryType>('despesa');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORY_PRESETS.despesa[0]);
  const [amountInput, setAmountInput] = useState('');
  const [dateInput, setDateInput] = useState(() => getTodayIso());
  const [paymentMethod, setPaymentMethod] = useState('PIX');
  const [formError, setFormError] = useState('');

  const handleSelectEntryType = (nextType: FinanceEntryType) => {
    setEntryType(nextType);
    setCategory(CATEGORY_PRESETS[nextType][0]);
  };

  const filteredOrders = useMemo(
    () => orders.filter((o) => isWithinPeriod(o.date, period)),
    [orders, period]
  );

  const filteredEntries = useMemo(
    () => entries.filter((e) => isWithinPeriod(e.date, period)),
    [entries, period]
  );

  const summary = useMemo(() => {
    const paidOrders = filteredOrders.filter((o) => o.paymentStatus === 'paid');
    const pendingOrders = filteredOrders.filter((o) => o.paymentStatus !== 'paid');

    const ordersPaidTotal = paidOrders.reduce(
      (sum, o) => sum + o.totalPrice + (o.tipAmount ?? 0),
      0
    );
    const ordersPendingTotal = pendingOrders.reduce(
      (sum, o) => sum + o.totalPrice + (o.tipAmount ?? 0),
      0
    );
    const tipsTotal = paidOrders.reduce((sum, o) => sum + (o.tipAmount ?? 0), 0);

    const carsRevenue = paidOrders
      .filter((o) => o.category === 'carro')
      .reduce((sum, o) => sum + o.totalPrice + (o.tipAmount ?? 0), 0);
    const motosRevenue = paidOrders
      .filter((o) => o.category === 'moto')
      .reduce((sum, o) => sum + o.totalPrice + (o.tipAmount ?? 0), 0);

    const manualGains = filteredEntries
      .filter((e) => e.type === 'ganho')
      .reduce((sum, e) => sum + e.amount, 0);
    const expenses = filteredEntries
      .filter((e) => e.type === 'despesa')
      .reduce((sum, e) => sum + e.amount, 0);
    const losses = filteredEntries
      .filter((e) => e.type === 'perda')
      .reduce((sum, e) => sum + e.amount, 0);

    const totalGains = ordersPaidTotal + manualGains;
    const totalOutflow = expenses + losses;
    const netBalance = totalGains - totalOutflow;
    const grossFlow = Math.max(1, totalGains + totalOutflow);

    return {
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount: pendingOrders.length,
      ordersPaidTotal,
      ordersPendingTotal,
      tipsTotal,
      carsRevenue,
      motosRevenue,
      manualGains,
      expenses,
      losses,
      totalGains,
      totalOutflow,
      netBalance,
      gainsPct: Math.round((totalGains / grossFlow) * 100),
      expensesPct: Math.round((expenses / grossFlow) * 100),
      lossesPct: Math.round((losses / grossFlow) * 100)
    };
  }, [filteredOrders, filteredEntries]);

  // Extrato unificado (ordens pagas + lançamentos manuais)
  const unifiedItems = useMemo(() => {
    const manualRows = filteredEntries.map((entry) => ({
      id: entry.id,
      source: 'manual' as const,
      type: entry.type,
      description: entry.description,
      category: entry.category,
      amount: entry.amount,
      date: entry.date,
      paymentMethod: entry.paymentMethod,
      subtitle: ''
    }));

    const orderRows = filteredOrders
      .filter((o) => o.paymentStatus === 'paid')
      .map((order) => ({
        id: `order-${order.code}`,
        source: 'order' as const,
        type: 'ganho' as FinanceEntryType,
        description: `${order.serviceName} • ${order.vehicleModel} (${order.plate})`,
        category: order.category === 'moto' ? 'Lavagem Moto' : 'Lavagem Carro',
        amount: order.totalPrice + (order.tipAmount ?? 0),
        date: order.date,
        paymentMethod: order.paymentMethod,
        subtitle: `Pedido ${order.code} • Cliente: ${order.customerName}`
      }));

    const q = searchTerm.trim().toLowerCase();
    return [...manualRows, ...orderRows]
      .filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (!q) return true;
        return (
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.paymentMethod.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredEntries, filteredOrders, typeFilter, searchTerm]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDesc = description.trim();
    const parsedAmount = Number(amountInput.replace(',', '.'));

    if (!cleanDesc) {
      setFormError('Informe a descrição do lançamento.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Informe um valor válido maior que zero.');
      return;
    }

    setFormError('');
    onAddEntry({
      type: entryType,
      description: cleanDesc,
      category,
      amount: Math.round(parsedAmount * 100) / 100,
      date: dateInput || getTodayIso(),
      paymentMethod
    });

    setDescription('');
    setAmountInput('');
  };

  const handleExportCsv = () => {
    const header = ['Data', 'Tipo', 'Origem', 'Categoria', 'Descrição', 'Pagamento', 'Valor (R$)'];
    const rows = unifiedItems.map((item) => [
      formatBrDate(item.date),
      item.type === 'ganho' ? 'Ganho' : item.type === 'despesa' ? 'Despesa' : 'Perda',
      item.source === 'order' ? 'Atendimento Pago' : 'Lançamento Manual',
      item.category,
      `${item.description}${item.subtitle ? ` (${item.subtitle})` : ''}`,
      item.paymentMethod,
      item.amount.toFixed(2).replace('.', ',')
    ]);

    const csvContent = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
      .join('\n');

    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `financeiro-lava-jato-do-faro-${getTodayIso()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Filtro de Período & Exportação */}
      <div className="bg-[#0D0507]/95 rounded-2xl p-4 border border-red-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-red-400 mr-1">
            <Calendar className="w-4 h-4" />
            Período:
          </span>
          {(
            [
              { id: 'hoje', label: 'Hoje' },
              { id: '7dias', label: 'Últimos 7 dias' },
              { id: 'mes', label: 'Este mês' },
              { id: 'todos', label: 'Tudo' }
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPeriod(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                period === item.id
                  ? 'bg-red-600 border-red-400 text-white'
                  : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-3.5 py-2 rounded-xl bg-[#1A080C] hover:bg-red-950 border border-red-900/60 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-red-400" />
          Exportar Planilha (CSV)
        </button>
      </div>

      {/* Cards Principais do Balanço */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0D0507]/95 rounded-2xl p-5 border border-emerald-500/35 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
            <span>Total de Ganhos</span>
            <TrendingUp className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-white">
            {formatBrCurrency(summary.totalGains)}
          </p>
          <p className="text-[11px] text-slate-400">
            {summary.paidOrdersCount} lavagem(ns) paga(s) ({formatBrCurrency(summary.ordersPaidTotal)}) +{' '}
            {formatBrCurrency(summary.manualGains)} extras
          </p>
        </div>

        <div className="bg-[#0D0507]/95 rounded-2xl p-5 border border-amber-500/35 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-amber-300">
            <span>Total de Despesas</span>
            <ArrowDownCircle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-white">
            {formatBrCurrency(summary.expenses)}
          </p>
          <p className="text-[11px] text-slate-400">
            Produtos, água, energia, equipe e custos operacionais
          </p>
        </div>

        <div className="bg-[#0D0507]/95 rounded-2xl p-5 border border-red-500/40 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-red-400">
            <span>Total de Perdas</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-white">
            {formatBrCurrency(summary.losses)}
          </p>
          <p className="text-[11px] text-slate-400">
            Retrabalhos, avarias, cancelamentos e descontos
          </p>
        </div>

        <div
          className={`rounded-2xl p-5 border space-y-1.5 ${
            summary.netBalance >= 0
              ? 'bg-gradient-to-br from-emerald-950/50 to-[#0D0507] border-emerald-400/50'
              : 'bg-gradient-to-br from-red-950/70 to-[#0D0507] border-red-500/60'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-200">
            <span>Saldo / Lucro Líquido</span>
            <Wallet
              className={`w-4 h-4 ${
                summary.netBalance >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            />
          </div>
          <p
            className={`text-2xl font-black ${
              summary.netBalance >= 0 ? 'text-emerald-300' : 'text-red-400'
            }`}
          >
            {formatBrCurrency(summary.netBalance)}
          </p>
          <p className="text-[11px] text-slate-400">
            A receber ({summary.pendingOrdersCount}):{' '}
            <strong className="text-amber-300">{formatBrCurrency(summary.ordersPendingTotal)}</strong>
          </p>
        </div>
      </div>

      {/* Gráfico / Barra Proporcional do Balanço + Segmento Carro vs Moto */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-[#0D0507]/95 rounded-2xl p-5 border border-red-950 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-red-400" />
              Balanço Visual: Ganhos × Despesas × Perdas
            </h3>
            <span className="text-xs text-slate-400 font-semibold">
              Saídas totais: {formatBrCurrency(summary.totalOutflow)}
            </span>
          </div>

          <div className="w-full h-4 rounded-full bg-[#040203] border border-red-950 overflow-hidden flex">
            {summary.gainsPct > 0 && (
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${summary.gainsPct}%` }}
                title={`Ganhos: ${summary.gainsPct}%`}
              />
            )}
            {summary.expensesPct > 0 && (
              <div
                className="bg-amber-400 h-full transition-all duration-500"
                style={{ width: `${summary.expensesPct}%` }}
                title={`Despesas: ${summary.expensesPct}%`}
              />
            )}
            {summary.lossesPct > 0 && (
              <div
                className="bg-red-500 h-full transition-all duration-500"
                style={{ width: `${summary.lossesPct}%` }}
                title={`Perdas: ${summary.lossesPct}%`}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Ganhos ({summary.gainsPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              Despesas ({summary.expensesPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
              Perdas ({summary.lossesPct}%)
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0D0507]/95 rounded-2xl p-5 border border-red-950 space-y-3">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Car className="w-4 h-4 text-red-400" />
            Origem da Receita de Lavagens (Pagas)
          </h3>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="p-3 rounded-xl bg-[#040203] border border-red-950">
              <span className="block text-[10px] text-slate-400 uppercase font-bold">Carros</span>
              <span className="text-sm font-black text-white mt-1 block">
                {formatBrCurrency(summary.carsRevenue)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#040203] border border-red-950">
              <span className="block text-[10px] text-slate-400 uppercase font-bold">Motos</span>
              <span className="text-sm font-black text-white mt-1 block">
                {formatBrCurrency(summary.motosRevenue)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#040203] border border-red-950">
              <span className="block text-[10px] text-slate-400 uppercase font-bold">Gorjetas</span>
              <span className="text-sm font-black text-amber-300 mt-1 block">
                {formatBrCurrency(summary.tipsTotal)}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            Pedidos marcados como &quot;Pago&quot; em Atendimentos &amp; Box entram automaticamente nos Ganhos.
          </p>
        </div>
      </div>

      {/* Formulário de Novo Lançamento Financeiro */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#0D0507]/95 rounded-3xl p-5 sm:p-6 border border-red-900/60 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Plus className="w-5 h-5 text-red-400" />
            Registrar Ganho, Despesa ou Perda
          </h3>

          <div className="flex flex-wrap gap-2">
            {(
              [
                {
                  id: 'ganho' as FinanceEntryType,
                  label: 'Ganho Extra',
                  icon: ArrowUpCircle,
                  activeCls: 'bg-emerald-600 border-emerald-400 text-white'
                },
                {
                  id: 'despesa' as FinanceEntryType,
                  label: 'Despesa',
                  icon: ArrowDownCircle,
                  activeCls: 'bg-amber-600 border-amber-400 text-white'
                },
                {
                  id: 'perda' as FinanceEntryType,
                  label: 'Perda / Prejuízo',
                  icon: TrendingDown,
                  activeCls: 'bg-red-600 border-red-400 text-white'
                }
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectEntryType(opt.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition flex items-center gap-1.5 cursor-pointer ${
                    entryType === opt.id
                      ? opt.activeCls
                      : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-400 mb-1">
              Descrição *
            </label>
            <input
              type="text"
              placeholder={
                entryType === 'despesa'
                  ? 'Ex: Compra Snow Foam 5L / Conta de Água'
                  : entryType === 'perda'
                  ? 'Ex: Retrabalho / Produto danificado'
                  : 'Ex: Venda de cera / Serviço extra avulso'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">Categoria</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
            >
              {CATEGORY_PRESETS[entryType].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-400 mb-1">Valor (R$) *</label>
            <input
              type="text"
              inputMode="decimal"
              placeholder="Ex: 120,00"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Data</label>
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full px-2.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Pagamento</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-2.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {formError && <p className="text-xs text-amber-300 font-semibold">{formError}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl font-extrabold text-xs bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_20px_rgba(220,38,38,0.4)] flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Adicionar ao Fluxo Financeiro
          </button>
        </div>
      </form>

      {/* Filtros do Extrato */}
      <div className="bg-[#0D0507]/95 rounded-2xl p-4 border border-red-950 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'Todas Movimentações' },
              { id: 'ganho', label: 'Ganhos' },
              { id: 'despesa', label: 'Despesas' },
              { id: 'perda', label: 'Perdas' }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                typeFilter === tab.id
                  ? 'bg-[#220A0F] border-red-400 text-red-300'
                  : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar descrição, categoria ou pedido"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-xs text-white"
          />
        </div>
      </div>

      {/* Extrato Financeiro Consolidado */}
      {unifiedItems.length === 0 ? (
        <div className="bg-[#0D0507]/95 rounded-2xl p-8 border border-red-950 text-center text-sm text-slate-400">
          Nenhuma movimentação financeira registrada para este filtro.
        </div>
      ) : (
        <div className="space-y-2.5">
          {unifiedItems.map((item) => (
            <div
              key={item.id}
              className="bg-[#0D0507]/95 rounded-2xl p-4 sm:p-5 border border-red-950 hover:border-red-900/80 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                      item.type === 'ganho'
                        ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                        : item.type === 'despesa'
                        ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                        : 'bg-red-500/20 border-red-400/40 text-red-300'
                    }`}
                  >
                    {item.type === 'ganho' ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : item.type === 'despesa' ? (
                      <ArrowDownCircle className="w-3 h-3" />
                    ) : (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                    {item.type === 'ganho'
                      ? 'Ganho'
                      : item.type === 'despesa'
                      ? 'Despesa'
                      : 'Perda'}
                  </span>

                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#040203] border border-red-950 text-slate-300">
                    {item.category}
                  </span>

                  <span className="text-[11px] text-slate-400 font-mono">
                    {formatBrDate(item.date)}
                  </span>

                  <span className="text-[11px] text-slate-400">• {item.paymentMethod}</span>
                </div>

                <p className="text-sm font-bold text-white">{item.description}</p>
                {item.subtitle && <p className="text-xs text-slate-400">{item.subtitle}</p>}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span
                  className={`text-lg font-black ${
                    item.type === 'ganho'
                      ? 'text-emerald-300'
                      : item.type === 'despesa'
                      ? 'text-amber-300'
                      : 'text-red-400'
                  }`}
                >
                  {item.type === 'ganho' ? '+' : '-'} {formatBrCurrency(item.amount)}
                </span>

                {item.source === 'manual' && (
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(item.id)}
                    className="p-2 rounded-lg bg-[#040203] hover:bg-red-950/70 border border-red-950 hover:border-red-500/50 text-slate-400 hover:text-red-300 cursor-pointer"
                    aria-label="Excluir lançamento"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
