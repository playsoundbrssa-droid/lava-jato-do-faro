import React, { useState, useMemo } from 'react';
import {
  Camera,
  Check,
  Copy,
  HeartHandshake,
  QrCode,
  Star,
  Upload,
  CheckCircle2
} from 'lucide-react';
import { BusinessInfo, CompletedServicePost, WashOrder } from '../types';
import { buildPixPayload } from '../utils/pix';
import { compressImageFileToDataUri, sanitizeImageSrc } from '../utils/storage';

interface PostServiceReviewFormProps {
  order: WashOrder;
  business: BusinessInfo;
  fallbackImageUrl: string;
  onSubmitReview: (post: CompletedServicePost) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const PRESET_TIPS = [0, 5, 10, 20];

export const PostServiceReviewForm: React.FC<PostServiceReviewFormProps> = ({
  order,
  business,
  fallbackImageUrl,
  onSubmitReview,
  onNotify
}) => {
  const [rating, setRating] = useState(5);
  const [testimonial, setTestimonial] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const [selectedTipMode, setSelectedTipMode] = useState<'preset' | 'custom'>('preset');
  const [presetTip, setPresetTip] = useState<number>(0);
  const [customTipText, setCustomTipText] = useState<string>('');
  const [copiedTipPix, setCopiedTipPix] = useState(false);

  const tipAmount =
    selectedTipMode === 'custom'
      ? Math.max(0, Math.round(Number(customTipText.replace(',', '.')) || 0))
      : presetTip;

  const tipPixPayload = useMemo(() => {
    if (tipAmount <= 0 || !business.pixKey.trim()) return '';
    return buildPixPayload({
      pixKey: business.pixKey,
      merchantName: business.pixMerchantName,
      city: business.pixCity || 'BRASIL',
      amount: tipAmount,
      txId: `GORJ${order.code.replace(/[^A-Za-z0-9]/g, '')}`
    });
  }, [tipAmount, business, order.code]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingImage(true);
    try {
      const dataUri = await compressImageFileToDataUri(file, 960);
      setImagePreview(dataUri);
      onNotify('Foto da lavagem carregada com sucesso!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao carregar foto.', 'error');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleCopyTipPix = () => {
    if (!tipPixPayload) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(tipPixPayload).catch(() => {});
    }
    setCopiedTipPix(true);
    onNotify(`PIX da gorjeta (R$ ${tipAmount},00) copiado!`);
    setTimeout(() => setCopiedTipPix(false), 3000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testimonial.trim()) {
      onNotify('Escreva seu relato sobre o serviço realizado.', 'error');
      return;
    }

    const now = new Date();
    const dateLabel = `Em ${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;

    const newPost: CompletedServicePost = {
      id: `srv-${Date.now()}`,
      orderCode: order.code,
      category: order.category,
      vehicleModel: order.vehicleModel,
      serviceName: order.serviceName,
      customerName: order.customerName,
      rating,
      testimonial: testimonial.trim(),
      tipAmount,
      imageUrl: sanitizeImageSrc(imagePreview || fallbackImageUrl, fallbackImageUrl),
      dateLabel
    };

    onSubmitReview(newPost);
    setTestimonial('');
    setImagePreview('');
    setPresetTip(0);
    setCustomTipText('');
    setSelectedTipMode('preset');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#060B14]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-[#00D4FF]/50 shadow-[0_0_40px_rgba(0,119,255,0.2)] space-y-6"
    >
      <div className="pb-4 border-b border-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#00D4FF]">
            <CheckCircle2 className="w-4 h-4" />
            Serviço Concluído • Relato do Cliente
          </span>
          <h3 className="text-xl font-black text-white mt-1">
            Como ficou seu veículo? Deixe seu relato!
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Pedido <span className="font-mono text-[#00D4FF]">{order.code}</span> •{' '}
            <strong className="text-slate-200">{order.vehicleModel}</strong> ({order.serviceName})
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Foto Opcional do Resultado */}
        <div className="lg:col-span-5 space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
            Foto do Resultado (Opcional)
          </label>
          <div className="relative rounded-2xl overflow-hidden bg-[#020408] border-2 border-dashed border-blue-900/70 aspect-[16/10] flex flex-col items-center justify-center text-center p-4">
            {imagePreview ? (
              <>
                <img
                  src={imagePreview}
                  alt="Foto do serviço concluído"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImagePreview('')}
                  className="relative z-10 px-3 py-1.5 rounded-lg bg-[#020408]/90 border border-blue-800 text-xs font-bold text-white hover:bg-blue-950 cursor-pointer"
                >
                  Trocar Foto
                </button>
              </>
            ) : (
              <label className="cursor-pointer flex flex-col items-center gap-2 text-slate-400 hover:text-white transition">
                <Camera className="w-7 h-7 text-[#00D4FF]" />
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  {isProcessingImage ? 'Otimizando foto...' : 'Enviar foto do carro ou moto'}
                </span>
                <span className="text-[11px] text-slate-500">JPG, PNG ou WebP (máx. 8 MB)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Nota e Relato em Texto */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
              Sua Nota *
            </label>
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#020408] border border-blue-950">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className="cursor-pointer transition-transform hover:scale-110"
                  aria-label={`${star} estrelas`}
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= rating ? 'text-[#00D4FF] fill-[#00D4FF]' : 'text-slate-700'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-xs font-bold text-[#00D4FF]">{rating}/5</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
              Seu Relato sobre o Serviço (Texto) *
            </label>
            <textarea
              rows={4}
              placeholder="Conte como foi o atendimento e o resultado da lavagem..."
              value={testimonial}
              onChange={(e) => setTestimonial(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#020408] border border-blue-900/60 focus:border-[#00D4FF] focus:outline-none text-sm text-white resize-y"
            />
          </div>
        </div>
      </div>

      {/* Opção de Gorjeta no Final da Avaliação */}
      <div className="p-5 rounded-2xl bg-[#020408]/95 border border-[#0088FF]/40 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-[#00D4FF]" />
            <div>
              <h4 className="text-sm font-extrabold text-white">
                Gorjeta para a Equipe (Opcional)
              </h4>
              <p className="text-xs text-slate-400">
                Gostou muito do resultado? Se desejar, adicione uma gorjeta de reconhecimento.
              </p>
            </div>
          </div>
          {tipAmount > 0 && (
            <span className="px-3 py-1 rounded-full bg-[#00D4FF]/15 border border-[#00D4FF]/40 text-xs font-black text-[#00D4FF] self-start sm:self-auto">
              Gorjeta: R$ {tipAmount},00
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_TIPS.map((val) => {
            const active = selectedTipMode === 'preset' && presetTip === val;
            return (
              <button
                type="button"
                key={val}
                onClick={() => {
                  setSelectedTipMode('preset');
                  setPresetTip(val);
                }}
                className={`px-4 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#0066FF] to-[#0088FF] border-[#00D4FF] text-white'
                    : 'bg-[#060B14] border-blue-950 text-slate-300 hover:border-blue-800'
                }`}
              >
                {val === 0 ? 'Sem gorjeta' : `R$ ${val}`}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setSelectedTipMode('custom')}
            className={`px-4 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
              selectedTipMode === 'custom'
                ? 'bg-gradient-to-r from-[#0066FF] to-[#0088FF] border-[#00D4FF] text-white'
                : 'bg-[#060B14] border-blue-950 text-slate-300 hover:border-blue-800'
            }`}
          >
            Outro valor
          </button>

          {selectedTipMode === 'custom' && (
            <div className="flex items-center gap-1.5 bg-[#060B14] border border-[#00D4FF]/60 rounded-xl px-3 py-1.5">
              <span className="text-xs font-bold text-[#00D4FF]">R$</span>
              <input
                type="number"
                min={1}
                placeholder="Ex: 15"
                value={customTipText}
                onChange={(e) => setCustomTipText(e.target.value)}
                className="w-20 bg-transparent text-xs font-bold text-white focus:outline-none"
              />
            </div>
          )}
        </div>

        {tipAmount > 0 && (
          <div className="pt-3 border-t border-blue-950">
            {tipPixPayload ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-300 flex items-center gap-1.5">
                  <QrCode className="w-4 h-4 text-[#00D4FF]" />
                  PIX Copia e Cola da Gorjeta (Chave: <strong>{business.pixKey}</strong>):
                </p>
                <div className="flex items-center gap-2 bg-[#060B14] p-2 rounded-xl border border-blue-950">
                  <input
                    type="text"
                    readOnly
                    value={tipPixPayload}
                    className="bg-transparent text-xs text-slate-400 flex-1 focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleCopyTipPix}
                    className="px-3 py-1.5 rounded-lg bg-[#0066FF] hover:bg-[#0088FF] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedTipPix ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar PIX
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Sua gorjeta de <strong className="text-[#00D4FF]">R$ {tipAmount},00</strong> será registrada na avaliação e poderá ser entregue diretamente à equipe na retirada.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isProcessingImage}
          className="px-7 py-3.5 rounded-xl font-extrabold text-sm bg-gradient-to-r from-[#0066FF] to-[#00D4FF] text-[#020408] hover:brightness-110 transition shadow-[0_0_25px_rgba(0,212,255,0.4)] cursor-pointer"
        >
          {tipAmount > 0
            ? `Enviar Avaliação + Gorjeta (R$ ${tipAmount})`
            : 'Publicar Relato do Serviço'}
        </button>
      </div>
    </form>
  );
};
