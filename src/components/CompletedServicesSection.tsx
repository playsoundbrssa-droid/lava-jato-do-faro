import React, { useState } from 'react';
import {
  Camera,
  Car,
  Bike,
  Star,
  Trash2,
  MessageSquareQuote,
  HeartHandshake,
  CheckCircle2
} from 'lucide-react';
import {
  BusinessInfo,
  CompletedServicePost,
  ServiceCategory,
  WashOrder
} from '../types';
import { sanitizeImageSrc } from '../utils/storage';
import { PostServiceReviewForm } from './PostServiceReviewForm';

interface CompletedServicesSectionProps {
  posts: CompletedServicePost[];
  eligibleOrders: WashOrder[];
  business: BusinessInfo;
  fallbackImageUrl: string;
  canDeletePosts?: boolean;
  onSubmitClientReview: (post: CompletedServicePost) => void;
  onDeletePost: (id: string) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const CompletedServicesSection: React.FC<CompletedServicesSectionProps> = ({
  posts,
  eligibleOrders,
  business,
  fallbackImageUrl,
  canDeletePosts = false,
  onSubmitClientReview,
  onDeletePost,
  onNotify
}) => {
  const [filterCategory, setFilterCategory] = useState<'all' | ServiceCategory>('all');
  const [selectedOrderCode, setSelectedOrderCode] = useState<string>(
    eligibleOrders[0]?.code ?? ''
  );

  const activeEligibleOrder =
    eligibleOrders.find((o) => o.code === selectedOrderCode) ?? eligibleOrders[0] ?? null;

  const filteredPosts =
    filterCategory === 'all'
      ? posts
      : posts.filter((post) => post.category === filterCategory);

  return (
    <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#00D4FF]">
          <Camera className="w-4 h-4" />
          Relatos Pós-Serviço & Fotos Reais
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-white mt-1">Serviços Feitos</h1>
        <p className="text-slate-300 text-sm sm:text-base mt-1.5 max-w-2xl">
          Após a conclusão da lavagem, o próprio cliente pode registrar seu relato em texto, enviar uma foto do resultado e adicionar uma gorjeta opcional sem precisar do ADM.
        </p>
      </div>

      {/* Área de Relato Pós-Serviço para o Cliente (somente quando houver serviço concluído) */}
      {activeEligibleOrder ? (
        <div className="space-y-4">
          {eligibleOrders.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-300">
                Selecione seu serviço concluído para avaliar:
              </span>
              {eligibleOrders.map((order) => (
                <button
                  type="button"
                  key={order.code}
                  onClick={() => setSelectedOrderCode(order.code)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    activeEligibleOrder.code === order.code
                      ? 'bg-[#0A1730] border-[#00D4FF] text-[#00D4FF]'
                      : 'bg-[#060B14] border-blue-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {order.code} • {order.vehicleModel}
                </button>
              ))}
            </div>
          )}

          <PostServiceReviewForm
            key={activeEligibleOrder.code}
            order={activeEligibleOrder}
            business={business}
            fallbackImageUrl={fallbackImageUrl}
            onSubmitReview={onSubmitClientReview}
            onNotify={onNotify}
          />
        </div>
      ) : (
        <div className="bg-[#060B14]/90 rounded-2xl p-5 border border-blue-950 flex items-center gap-3 text-xs sm:text-sm text-slate-300">
          <CheckCircle2 className="w-5 h-5 text-[#00D4FF] shrink-0" />
          <span>
            A opção de relato e gorjeta é liberada automaticamente para o cliente assim que o serviço atingir a etapa{' '}
            <strong className="text-white">5. Pronto para Retirada!</strong> na aba{' '}
            <strong className="text-[#00D4FF]">Acompanhar</strong>.
          </span>
        </div>
      )}

      {/* Filtros por Categoria */}
      <div className="flex flex-wrap items-center gap-2.5">
        {[
          { id: 'all' as const, label: 'Todos', icon: Camera },
          { id: 'carro' as const, label: 'Carros', icon: Car },
          { id: 'moto' as const, label: 'Motos', icon: Bike }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = filterCategory === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setFilterCategory(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-bold border flex items-center gap-2 transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#0055FF] to-[#0088FF] border-[#00D4FF] text-white shadow-[0_0_16px_rgba(0,119,255,0.45)]'
                  : 'bg-[#060B14] border-blue-950 text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Grid de Relatos Reais */}
      {filteredPosts.length === 0 ? (
        <div className="bg-[#060B14]/90 rounded-3xl p-10 border border-blue-950 text-center text-slate-400 text-sm">
          Ainda não há relatos publicados. Assim que um cliente finalizar o serviço e enviar sua avaliação, ela aparecerá aqui.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map((post) => (
            <article
              key={post.id}
              className="group bg-[#060B14]/95 backdrop-blur-md rounded-3xl border border-blue-950 hover:border-[#0088FF]/70 overflow-hidden flex flex-col justify-between transition-all shadow-[0_0_30px_rgba(0,102,255,0.12)]"
            >
              <div>
                <div className="relative aspect-[16/10] bg-[#020408] overflow-hidden">
                  <img
                    src={sanitizeImageSrc(post.imageUrl, fallbackImageUrl)}
                    alt={`${post.vehicleModel} - ${post.serviceName}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060B14] via-transparent to-transparent opacity-80" />

                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#020408]/90 border border-[#00D4FF]/50 text-[#00D4FF] text-[11px] font-extrabold uppercase">
                    {post.category === 'moto' ? (
                      <Bike className="w-3.5 h-3.5" />
                    ) : (
                      <Car className="w-3.5 h-3.5" />
                    )}
                    {post.category === 'moto' ? 'Moto' : 'Carro'}
                  </span>

                  {canDeletePosts && (
                    <button
                      type="button"
                      onClick={() => onDeletePost(post.id)}
                      title="Remover registro"
                      className="absolute top-3 right-3 p-2 rounded-full bg-[#020408]/85 border border-blue-950 text-slate-400 hover:text-red-400 hover:border-red-500/50 transition opacity-80 hover:opacity-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#00D4FF]">
                      {post.serviceName}
                    </span>
                    <span className="text-[11px] text-slate-500">{post.dateLabel}</span>
                  </div>

                  <h3 className="text-lg font-black text-white">{post.vehicleModel}</h3>

                  <div className="p-3.5 rounded-2xl bg-[#020408]/90 border border-blue-950/90 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-[#00D4FF]">
                        {Array.from({ length: post.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                      {post.tipAmount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#00D4FF]/15 text-[#00D4FF] border border-[#00D4FF]/30">
                          <HeartHandshake className="w-3 h-3" />
                          Gorjeta R$ {post.tipAmount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed flex items-start gap-2">
                      <MessageSquareQuote className="w-4 h-4 text-[#0088FF] shrink-0 mt-0.5" />
                      <span>"{post.testimonial}"</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 pb-5 pt-2 flex items-center justify-between text-xs border-t border-blue-950/60">
                <span className="text-slate-400">Cliente:</span>
                <span className="font-bold text-white">{post.customerName}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
