import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  MapPin,
  MessageSquare,
  Phone,
  Printer,
  Share2,
  Snowflake,
  X
} from 'lucide-react';
import { BusinessInfo, CustomerRecord, SiteThemeId, WashOrder } from '../types';
import { FaroWolfBadge } from './BrandAssets';
import {
  buildReceiptText,
  normalizeWhatsappDigits,
  renderReceiptPngBlob
} from '../utils/receiptGenerator';
import { copyToClipboard, normalizePlate } from '../utils/storage';

interface ReceiptModalProps {
  order: WashOrder | null;
  business: BusinessInfo;
  logoUrl: string;
  theme: SiteThemeId;
  washStepTitle: string;
  loyaltyGoal: number;
  customers: CustomerRecord[];
  onClose: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function formatBrDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  order,
  business,
  logoUrl,
  theme,
  washStepTitle,
  loyaltyGoal,
  customers,
  onClose,
  onNotify
}) => {
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const matchedCustomer = useMemo(() => {
    if (!order) return null;
    const plate = normalizePlate(order.plate);
    return customers.find((c) => normalizePlate(c.plate) === plate) ?? null;
  }, [customers, order]);

  if (!order) return null;

  const receiptOptions = {
    order,
    business,
    logoUrl,
    theme,
    washStepTitle,
    loyaltyGoal,
    customer: matchedCustomer
  };

  const receiptText = buildReceiptText(receiptOptions);
  const totalWithTip = order.totalPrice + (order.tipAmount ?? 0);
  const customerWaDigits = normalizeWhatsappDigits(order.customerPhone);
  const whatsappShareUrl = customerWaDigits
    ? `https://wa.me/${customerWaDigits}?text=${encodeURIComponent(receiptText)}`
    : `https://wa.me/?text=${encodeURIComponent(receiptText)}`;

  const handleCopyText = async () => {
    const ok = await copyToClipboard(receiptText);
    if (ok) {
      setCopied(true);
      onNotify('Recibo copiado para a área de transferência!');
      setTimeout(() => setCopied(false), 2500);
    } else {
      onNotify('Não foi possível copiar automaticamente.', 'error');
    }
  };

  const handleDownloadPng = async () => {
    setIsGenerating(true);
    try {
      const blob = await renderReceiptPngBlob(receiptOptions);
      if (!blob) {
        onNotify('Erro ao gerar imagem do recibo.', 'error');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `recibo-${order.code}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      onNotify(`Imagem recibo-${order.code}.png baixada!`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNativeShare = async () => {
    setIsGenerating(true);
    try {
      const blob = await renderReceiptPngBlob(receiptOptions);
      const file = blob
        ? new File([blob], `recibo-${order.code}.png`, { type: 'image/png' })
        : null;

      const nav = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };

      if (file && nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
        await nav.share({
          title: `Recibo ${order.code} • ${business.nameFirst} ${business.nameHighlight}`,
          text: `Recibo do pedido ${order.code} — ${order.vehicleModel} (${order.plate})`,
          files: [file]
        });
        onNotify('Recibo compartilhado!');
        return;
      }

      if (nav.share) {
        await nav.share({
          title: `Recibo ${order.code} • ${business.nameFirst} ${business.nameHighlight}`,
          text: receiptText
        });
        onNotify('Recibo compartilhado!');
        return;
      }

      // Fallback para navegadores desktop sem Web Share API: baixa o PNG + copia o texto
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `recibo-${order.code}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }
      await copyToClipboard(receiptText);
      onNotify('Recibo baixado em PNG e resumo copiado para enviar ao cliente!');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        await copyToClipboard(receiptText);
        onNotify('Resumo do recibo copiado para enviar ao cliente!');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-start sm:items-center justify-center p-3 sm:p-6 overflow-y-auto pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-label={`Recibo do pedido ${order.code}`}
    >
      <div className="w-full max-w-xl space-y-4 my-auto">
        {/* Barra superior de fechar (oculta na impressão) */}
        <div className="no-print flex items-center justify-between px-1">
          <span className="text-xs font-extrabold uppercase tracking-widest text-red-400">
            Recibo Digital • {order.code}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#0D0507] hover:bg-red-950 border border-red-900/60 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Fechar recibo"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* RECIBO ESTILIZADO IGUAL AO SITE */}
        <div className="receipt-printable relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#220A0F]/95 via-[#0D0507] to-[#040203] p-6 sm:p-8 border-2 border-red-500/60 shadow-[0_0_50px_rgba(220,38,38,0.28)]">
          <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-red-500 via-amber-400 to-red-500" />

          {/* Cabeçalho com a Logo Oficial */}
          <div className="flex flex-col items-center text-center pb-5 border-b border-dashed border-red-900/70">
            <FaroWolfBadge src={logoUrl} size="sm" />
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-white mt-2">
              {business.nameFirst}{' '}
              <span className="text-red-400">{business.nameHighlight}</span>
            </h2>
            <p className="text-[11px] text-slate-400">{business.subtitle}</p>

            <div className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-red-500/20 border border-red-400/50 text-amber-200 text-xs font-extrabold uppercase tracking-widest">
              {order.paymentStatus === 'paid' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Snowflake className="w-3.5 h-3.5 text-red-400" />
              )}
              Recibo Digital •{' '}
              {order.paymentStatus === 'paid'
                ? 'Pago'
                : order.paymentStatus === 'on_pickup'
                ? 'Pagar na Retirada'
                : 'Aguardando'}
            </div>
          </div>

          {/* Código e Autenticação */}
          <div className="flex items-center justify-between gap-2 py-4 border-b border-dashed border-red-900/70">
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Pedido
              </span>
              <span className="font-mono text-lg font-black text-red-400">{order.code}</span>
            </div>
            <div className="text-right">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Autenticação
              </span>
              <span className="font-mono text-xs font-bold text-slate-200">
                #{order.code}-AUTH
              </span>
            </div>
          </div>

          {/* Detalhes do Atendimento */}
          <div className="py-5 space-y-2.5 text-xs sm:text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Cliente:</span>
              <span className="font-bold text-white text-right">{order.customerName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">WhatsApp:</span>
              <span className="font-semibold text-slate-200 text-right">{order.customerPhone}</span>
            </div>
            {order.customerCpf && (
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">CPF (Fidelidade):</span>
                <span className="font-mono text-slate-200 text-right">{order.customerCpf}</span>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">
                {order.category === 'moto' ? 'Moto:' : 'Veículo:'}
              </span>
              <span className="font-bold text-white text-right">
                {order.vehicleModel}{' '}
                <span className="font-mono text-red-400">({order.plate})</span>
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Serviço:</span>
              <span className="font-bold text-slate-100 text-right">{order.serviceName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Adicionais:</span>
              <span className="text-slate-300 text-right">
                {order.addons.length > 0 ? order.addons.join(', ') : 'Nenhum'}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Data &amp; Horário:</span>
              <span className="text-slate-200 text-right">
                {formatBrDate(order.date)} às {order.time}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Status no Box:</span>
              <span className="font-semibold text-amber-300 text-right">
                Etapa {order.currentStep}/5 • {washStepTitle}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-400">Forma de Pagamento:</span>
              <span className="font-bold text-red-400 text-right">{order.paymentMethod}</span>
            </div>
            {order.tipAmount && order.tipAmount > 0 ? (
              <div className="flex justify-between gap-4">
                <span className="text-slate-400">Gorjeta Equipe:</span>
                <span className="font-bold text-amber-300 text-right">
                  R$ {order.tipAmount},00
                </span>
              </div>
            ) : null}
          </div>

          {/* Clube VIP se cliente estiver cadastrado */}
          {matchedCustomer && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/40 text-xs text-emerald-300 font-bold flex items-center justify-center gap-2 text-center">
              <Award className="w-4 h-4 shrink-0" />
              {matchedCustomer.freeWashesAvailable > 0
                ? `Clube VIP: ${matchedCustomer.freeWashesAvailable} lavagem grátis disponível!`
                : `Clube VIP: ${Math.min(loyaltyGoal, matchedCustomer.loyaltyStamps)}/${loyaltyGoal} lavagens acumuladas`}
            </div>
          )}

          {/* Total em destaque */}
          <div className="p-4 rounded-2xl bg-[#040203]/90 border border-red-500/50 flex items-center justify-between">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-300">
              {order.paymentStatus === 'paid' ? 'Total Pago' : 'Total do Serviço'}
            </span>
            <span className="text-2xl font-black text-amber-300">R$ {totalWithTip},00</span>
          </div>

          {/* Rodapé do Recibo */}
          <div className="mt-5 pt-4 border-t border-dashed border-red-900/70 text-center space-y-1.5 text-[11px] text-slate-400">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
              {business.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-red-400" />
                  {business.address}
                </span>
              )}
              {business.phoneDisplay && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3 h-3 text-amber-300" />
                  {business.phoneDisplay}
                </span>
              )}
            </div>
            <p className="text-red-400 font-bold">
              Obrigado pela preferência! • {business.nameFirst} {business.nameHighlight}
            </p>
          </div>
        </div>

        {/* BOTÕES DE COMPARTILHAR & ENVIAR PARA O CLIENTE */}
        <div className="no-print bg-[#0D0507]/95 rounded-2xl p-4 border border-red-950 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleNativeShare}
            className="col-span-2 sm:col-span-2 py-3 px-4 rounded-xl font-extrabold text-xs bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_20px_rgba(220,38,38,0.4)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-4 h-4" />
            {isGenerating ? 'Gerando Recibo...' : 'Compartilhar Recibo (Imagem)'}
          </button>

          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 sm:col-span-2 py-3 px-4 rounded-xl font-extrabold text-xs bg-emerald-600 hover:bg-emerald-500 text-white transition flex items-center justify-center gap-2"
          >
            <MessageSquare className="w-4 h-4" />
            Enviar no WhatsApp do Cliente
          </a>

          <button
            type="button"
            disabled={isGenerating}
            onClick={handleDownloadPng}
            className="py-2.5 px-3 rounded-xl font-bold text-xs bg-[#1A080C] hover:bg-red-950 border border-red-900/60 text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5 text-red-400" />
            Baixar PNG
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="py-2.5 px-3 rounded-xl font-bold text-xs bg-[#1A080C] hover:bg-red-950 border border-red-900/60 text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-amber-300" />
            )}
            {copied ? 'Copiado!' : 'Copiar Texto'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="py-2.5 px-3 rounded-xl font-bold text-xs bg-[#1A080C] hover:bg-red-950 border border-red-900/60 text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-red-400" />
            Imprimir / PDF
          </button>

          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-3 rounded-xl font-bold text-xs bg-[#040203] hover:bg-red-950/60 border border-red-950 text-slate-400 hover:text-white cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
