import React, { useState, useEffect } from 'react';
import {
  Save,
  RotateCcw,
  Download,
  Sliders,
  CheckCircle2,
  Plus,
  Trash2,
  Car,
  Bike,
  Clock,
  Palette,
  Snowflake,
  Zap
} from 'lucide-react';
import { ServiceCategory, ServiceItem, SiteConfig, SiteThemeId } from '../types';

interface SiteEditorPanelProps {
  config: SiteConfig;
  onSave: (updated: SiteConfig) => void;
  onReset: () => void;
}

export const SiteEditorPanel: React.FC<SiteEditorPanelProps> = ({
  config,
  onSave,
  onReset
}) => {
  const [draft, setDraft] = useState<SiteConfig>(config);
  const [savedNotice, setSavedNotice] = useState(false);

  // Formulário para adicionar novo serviço (Carro ou Moto)
  const [newSvcCategory, setNewSvcCategory] = useState<ServiceCategory>('carro');
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcPrice, setNewSvcPrice] = useState('50');
  const [newSvcDuration, setNewSvcDuration] = useState('45 min');
  const [newSvcDesc, setNewSvcDesc] = useState('');
  const [newSvcFeatures, setNewSvcFeatures] = useState('');
  const [newSvcPopular, setNewSvcPopular] = useState(false);

  // Novo horário
  const [newSlotTime, setNewSlotTime] = useState('');

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const updateBusiness = <K extends keyof SiteConfig['business']>(
    field: K,
    value: SiteConfig['business'][K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      business: { ...prev.business, [field]: value }
    }));
  };

  const updateService = (
    index: number,
    field: 'name' | 'basePrice' | 'duration' | 'description' | 'popular',
    value: string | number | boolean
  ) => {
    setDraft((prev) => ({
      ...prev,
      services: prev.services.map((s, idx) =>
        idx === index ? { ...s, [field]: value } : s
      )
    }));
  };

  const handleAddService = () => {
    if (!newSvcName.trim()) return;
    const features = newSvcFeatures
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    const newItem: ServiceItem = {
      id: `svc-${Date.now()}`,
      category: newSvcCategory,
      name: newSvcName.trim(),
      basePrice: Math.max(1, Number(newSvcPrice) || 50),
      duration: newSvcDuration.trim() || '45 min',
      popular: newSvcPopular,
      description: newSvcDesc.trim() || 'Serviço automotivo personalizado.',
      features: features.length > 0 ? features : ['Limpeza técnica completa']
    };

    const updated = {
      ...draft,
      services: [...draft.services, newItem]
    };
    setDraft(updated);
    onSave(updated);
    setNewSvcName('');
    setNewSvcDesc('');
    setNewSvcFeatures('');
    setNewSvcPopular(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleRemoveService = (id: string) => {
    const updated = {
      ...draft,
      services: draft.services.filter((s) => s.id !== id)
    };
    setDraft(updated);
    onSave(updated);
  };

  const handleToggleSlotBusy = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      timeSlots: prev.timeSlots.map((slot, idx) =>
        idx === index ? { ...slot, busy: !slot.busy } : slot
      )
    }));
  };

  const handleAddTimeSlot = () => {
    const formatted = newSlotTime.trim();
    if (!formatted) return;
    if (draft.timeSlots.some((t) => t.time === formatted)) return;
    setDraft((prev) => ({
      ...prev,
      timeSlots: [...prev.timeSlots, { time: formatted, busy: false }]
    }));
    setNewSlotTime('');
  };

  const handleRemoveTimeSlot = (time: string) => {
    setDraft((prev) => ({
      ...prev,
      timeSlots: prev.timeSlots.filter((t) => t.time !== time)
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized: SiteConfig = {
      ...draft,
      services: draft.services.map((s) => ({
        ...s,
        basePrice: Math.max(1, Number(s.basePrice) || 1)
      }))
    };
    setDraft(normalized);
    onSave(normalized);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'site-config-lava-jato-do-faro.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-[#0D0507]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-red-900/60 shadow-[0_0_40px_rgba(220,38,38,0.16)] space-y-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-red-950">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-red-400">
            <Sliders className="w-4 h-4" />
            Painel ADM • Cadastro & Edição
          </span>
          <h3 className="text-2xl font-black text-white mt-1">
            Gerenciar Dados da Empresa, Serviços & Horários
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Adicione suas informações reais, pacotes para Carros/Motos e horários disponíveis.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3.5 py-2 rounded-xl bg-[#1A080C] hover:bg-red-950/80 border border-red-900/60 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-red-400" />
            Exportar JSON
          </button>
          <button
            type="button"
            onClick={onReset}
            className="px-3.5 py-2 rounded-xl bg-[#1A080C] hover:bg-red-950/80 border border-red-900/60 text-xs font-bold text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            Limpar Tudo
          </button>
        </div>
      </div>

      {/* 1. Dados da Empresa */}
      <div className="space-y-4">
        <h4 className="text-sm font-extrabold uppercase tracking-wider text-red-400">
          1. Identidade, Endereço, Contato & PIX
        </h4>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Nome Principal</label>
            <input
              type="text"
              value={draft.business.nameFirst}
              onChange={(e) => updateBusiness('nameFirst', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Destaque da Marca</label>
            <input
              type="text"
              value={draft.business.nameHighlight}
              onChange={(e) => updateBusiness('nameHighlight', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Horário de Atendimento</label>
            <input
              type="text"
              placeholder="Ex: Seg a Sáb: 08h às 18h"
              value={draft.business.hours}
              onChange={(e) => updateBusiness('hours', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-400 mb-1">Endereço Completo</label>
            <input
              type="text"
              placeholder="Rua, número, bairro e cidade"
              value={draft.business.address}
              onChange={(e) => updateBusiness('address', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Telefone Exibido</label>
            <input
              type="text"
              placeholder="(00) 00000-0000"
              value={draft.business.phoneDisplay}
              onChange={(e) => updateBusiness('phoneDisplay', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">
              WhatsApp (somente números c/ DDI)
            </label>
            <input
              type="text"
              value={draft.business.whatsappDigits}
              onChange={(e) =>
                updateBusiness('whatsappDigits', e.target.value.replace(/\D/g, ''))
              }
              placeholder="5500900000000"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Chave PIX Oficial</label>
            <input
              type="text"
              placeholder="CPF, CNPJ, E-mail ou Chave Aleatória"
              value={draft.business.pixKey}
              onChange={(e) => updateBusiness('pixKey', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Cidade do PIX</label>
            <input
              type="text"
              placeholder="Sua cidade"
              value={draft.business.pixCity}
              onChange={(e) => updateBusiness('pixCity', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Avaliação Média</label>
            <input
              type="text"
              placeholder="4.9"
              value={draft.business.ratingScore}
              onChange={(e) => updateBusiness('ratingScore', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">Veículos Atendidos</label>
            <input
              type="text"
              placeholder="+1.500"
              value={draft.business.carsServed}
              onChange={(e) => updateBusiness('carsServed', e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white"
            />
          </div>
        </div>
      </div>

      {/* 2. Cadastro de Serviços (Carros & Motos) */}
      <div className="space-y-4">
        <h4 className="text-sm font-extrabold uppercase tracking-wider text-red-400">
          2. Cadastrar Serviços (Carros & Motos)
        </h4>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#040203]/95 border border-red-500/40 space-y-4">
          <div className="grid sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Categoria</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setNewSvcCategory('carro')}
                  className={`py-2 px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    newSvcCategory === 'carro'
                      ? 'bg-[#220A0F] border-red-400 text-white'
                      : 'bg-[#0D0507] border-red-950 text-slate-400'
                  }`}
                >
                  <Car className="w-3.5 h-3.5" />
                  Carro
                </button>
                <button
                  type="button"
                  onClick={() => setNewSvcCategory('moto')}
                  className={`py-2 px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    newSvcCategory === 'moto'
                      ? 'bg-[#220A0F] border-red-400 text-white'
                      : 'bg-[#0D0507] border-red-950 text-slate-400'
                  }`}
                >
                  <Bike className="w-3.5 h-3.5" />
                  Moto
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Nome do Serviço *
              </label>
              <input
                type="text"
                placeholder={
                  newSvcCategory === 'moto'
                    ? 'Ex: Lavagem Completa Moto'
                    : 'Ex: Lavagem Completa + Cera'
                }
                value={newSvcName}
                onChange={(e) => setNewSvcName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  Valor Base (R$)
                </label>
                <input
                  type="number"
                  min={1}
                  value={newSvcPrice}
                  onChange={(e) => setNewSvcPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-amber-300 font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Duração</label>
                <input
                  type="text"
                  placeholder="45 min"
                  value={newSvcDuration}
                  onChange={(e) => setNewSvcDuration(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-white"
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Descrição</label>
              <input
                type="text"
                placeholder="Breve descrição do que está incluso"
                value={newSvcDesc}
                onChange={(e) => setNewSvcDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                Itens Inclusos (1 por linha)
              </label>
              <textarea
                rows={2}
                placeholder={'Pré-lavagem Snow Foam\nAspiração completa'}
                value={newSvcFeatures}
                onChange={(e) => setNewSvcFeatures(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newSvcPopular}
                onChange={(e) => setNewSvcPopular(e.target.checked)}
                className="accent-red-500"
              />
              Marcar como "Mais Pedido"
            </label>
            <button
              type="button"
              onClick={handleAddService}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Adicionar Serviço
            </button>
          </div>
        </div>

        {draft.services.length > 0 && (
          <div className="grid md:grid-cols-2 gap-4">
            {draft.services.map((service, idx) => (
              <div
                key={service.id}
                className="p-4 rounded-2xl bg-[#040203]/90 border border-red-950 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-red-600/20 text-red-300 border border-red-500/40">
                    {service.category === 'moto' ? 'Categoria: Moto' : 'Categoria: Carro'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveService(service.id)}
                    className="text-slate-500 hover:text-red-400 transition cursor-pointer"
                    title="Remover serviço"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Nome do Serviço
                    </label>
                    <input
                      type="text"
                      value={service.name}
                      onChange={(e) => updateService(idx, 'name', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Preço (R$)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={service.basePrice === 0 ? '' : service.basePrice}
                      onChange={(e) =>
                        updateService(idx, 'basePrice', Math.max(0, Number(e.target.value) || 0))
                      }
                      onBlur={() => {
                        if (service.basePrice < 1) {
                          updateService(idx, 'basePrice', 1);
                        }
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-amber-300 font-bold"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Descrição
                    </label>
                    <input
                      type="text"
                      value={service.description}
                      onChange={(e) => updateService(idx, 'description', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Duração
                    </label>
                    <input
                      type="text"
                      value={service.duration}
                      onChange={(e) => updateService(idx, 'duration', e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#0D0507] border border-red-900/50 text-xs text-slate-200"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Horários de Atendimento */}
      <div className="space-y-3">
        <h4 className="text-sm font-extrabold uppercase tracking-wider text-red-400">
          3. Horários Disponíveis na Agenda
        </h4>
        <div className="flex flex-wrap gap-2">
          {draft.timeSlots.map((slot, idx) => (
            <div
              key={slot.time}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                slot.busy
                  ? 'bg-[#040203] border-red-950 text-slate-500'
                  : 'bg-[#220A0F] border-red-500/60 text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-red-400" />
              <span>{slot.time}</span>
              <button
                type="button"
                onClick={() => handleToggleSlotBusy(idx)}
                className="text-[10px] px-2 py-0.5 rounded bg-[#040203] text-red-300 cursor-pointer"
              >
                {slot.busy ? 'Ocupado' : 'Livre'}
              </button>
              <button
                type="button"
                onClick={() => handleRemoveTimeSlot(slot.time)}
                className="text-slate-500 hover:text-red-400 cursor-pointer"
                title="Remover horário"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 max-w-xs">
          <input
            type="text"
            placeholder="Novo horário (ex: 17:30)"
            value={newSlotTime}
            onChange={(e) => setNewSlotTime(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl bg-[#040203] border border-red-900/60 text-xs text-white"
          />
          <button
            type="button"
            onClick={handleAddTimeSlot}
            className="px-3 py-2 rounded-xl bg-[#1A080C] hover:bg-red-600 border border-red-900/60 text-xs font-bold text-white cursor-pointer"
          >
            + Horário
          </button>
        </div>
      </div>

      {/* 4. Fundo, Tema & Tela de Abertura */}
      <div className="space-y-4">
        <h4 className="text-sm font-extrabold uppercase tracking-wider text-red-400">
          4. Tema do Site, Fundo & Tela de Abertura
        </h4>

        <div className="bg-[#040203]/80 p-4 rounded-2xl border border-red-950 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Palette className="w-4 h-4 text-red-400" />
            <span>Tema Visual do Site</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {(
              [
                {
                  id: 'natal-vermelho' as SiteThemeId,
                  label: 'Natal Vermelho & Dourado',
                  desc: 'Cores natalinas em vermelho, dourado e neve (Padrão)',
                  icon: Snowflake
                },
                {
                  id: 'azul-eletrico' as SiteThemeId,
                  label: 'Azul Elétrico Original',
                  desc: 'Visual clássico azul cobalto e ciano neon',
                  icon: Zap
                }
              ] as const
            ).map((option) => {
              const Icon = option.icon;
              const selected = (draft.appearance.theme ?? 'natal-vermelho') === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    const updated: SiteConfig = {
                      ...draft,
                      appearance: {
                        ...draft.appearance,
                        theme: option.id
                      }
                    };
                    setDraft(updated);
                    onSave(updated);
                  }}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-start gap-3 ${
                    selected
                      ? 'bg-[#220A0F] border-red-400 text-white shadow-[0_0_18px_rgba(220,38,38,0.25)]'
                      : 'bg-[#0D0507] border-red-950 text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${selected ? 'text-red-400' : 'text-slate-500'}`} />
                  <div>
                    <p className="text-xs font-extrabold text-white">{option.label}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{option.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 items-center bg-[#040203]/80 p-4 rounded-2xl border border-red-950">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-2">
              <span>Visibilidade da Imagem de Fundo</span>
              <span className="text-red-400 font-mono">
                {Math.round(draft.appearance.backgroundOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={0.5}
              step={0.02}
              value={draft.appearance.backgroundOpacity}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  appearance: {
                    ...prev.appearance,
                    backgroundOpacity: Number(e.target.value)
                  }
                }))
              }
              className="w-full accent-red-500"
            />
          </div>

          <label className="flex items-center gap-3 cursor-pointer text-sm text-slate-200 font-semibold">
            <input
              type="checkbox"
              checked={draft.appearance.showSplashOnLoad}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  appearance: {
                    ...prev.appearance,
                    showSplashOnLoad: e.target.checked
                  }
                }))
              }
              className="w-4 h-4 accent-red-500"
            />
            Exibir tela de abertura animada ao carregar o site
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-red-950">
        {savedNotice ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-400">
            <CheckCircle2 className="w-4 h-4" />
            Alterações salvas e aplicadas ao site!
          </span>
        ) : (
          <span className="text-xs text-slate-500">
            Todas as mudanças são refletidas imediatamente no site.
          </span>
        )}

        <button
          type="submit"
          className="px-6 py-3 rounded-xl font-extrabold text-sm bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_25px_rgba(220,38,38,0.45)] flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          Salvar Alterações do Site
        </button>
      </div>
    </form>
  );
};
