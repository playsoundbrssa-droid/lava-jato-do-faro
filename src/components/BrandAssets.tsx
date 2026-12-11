import React, { useState, useEffect } from 'react';
import { Snowflake, Sparkles, Zap } from 'lucide-react';
import { sanitizeImageSrc } from '../utils/storage';

export const FALLBACK_LOGO_DATA_URI = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <defs>
    <radialGradient id="bg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#0B1933"/>
      <stop offset="100%" stop-color="#020408"/>
    </radialGradient>
    <linearGradient id="neon" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0066FF"/>
      <stop offset="100%" stop-color="#00D4FF"/>
    </linearGradient>
  </defs>
  <polygon points="56,74 46,32 82,54" fill="#0F172A"/>
  <polygon points="144,74 154,32 118,54" fill="#0F172A"/>
  <path d="M46,82 L36,108 L56,124 L74,154 L100,164 L126,154 L144,124 L164,108 L154,82 L130,58 L70,58 Z" fill="#CBD5E1"/>
  <path d="M60,64 Q100,34 140,64 L148,76 Q100,60 52,76 Z" fill="#060B14"/>
  <path d="M52,76 Q100,64 154,80 Q108,88 52,76 Z" fill="url(#neon)"/>
  <polygon points="66,94 86,100 72,106" fill="#00D4FF"/>
  <polygon points="134,94 114,100 128,106" fill="#00D4FF"/>
  <polygon points="86,114 114,114 100,130" fill="#020408"/>
  <text x="100" y="184" font-family="Arial, sans-serif" font-weight="900" font-size="18" fill="#FFFFFF" text-anchor="middle">DO FARO</text>
</svg>
`)}`;

interface OfficialBrandImageProps {
  src: string;
  alt?: string;
  className?: string;
  imgClassName?: string;
}

export const OfficialBrandImage: React.FC<OfficialBrandImageProps> = ({
  src,
  alt = 'Lava Jato Do Faro',
  className = '',
  imgClassName = 'w-full h-full object-contain'
}) => {
  const safeSrc = sanitizeImageSrc(src, FALLBACK_LOGO_DATA_URI);
  const [imgSrc, setImgSrc] = useState(safeSrc);

  useEffect(() => {
    setImgSrc(safeSrc);
  }, [safeSrc]);

  return (
    <div className={className}>
      <img
        src={imgSrc}
        alt={alt}
        onError={() => {
          if (imgSrc !== FALLBACK_LOGO_DATA_URI) {
            setImgSrc(FALLBACK_LOGO_DATA_URI);
          }
        }}
        className={imgClassName}
      />
    </div>
  );
};

interface FaroWolfBadgeProps {
  src: string;
  size?: 'sm' | 'lg' | 'xl';
}

export const FaroWolfBadge: React.FC<FaroWolfBadgeProps> = ({ src, size = 'sm' }) => {
  const dimensions =
    size === 'xl'
      ? 'w-64 h-60 sm:w-72 sm:h-64'
      : size === 'lg'
      ? 'w-52 h-48 sm:w-60 sm:h-56'
      : 'w-14 h-12';

  return (
    <OfficialBrandImage
      src={src}
      alt="Logo Oficial Natalino Lava Jato Do Faro"
      className={`relative ${dimensions} flex items-center justify-center shrink-0 group rounded-2xl overflow-hidden`}
      imgClassName="w-full h-full object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.85)] group-hover:scale-105 transition-transform duration-300"
    />
  );
};

interface DarkBlueBackgroundProps {
  imageUrl: string;
  opacity: number;
}

export const DarkBlueBackground: React.FC<DarkBlueBackgroundProps> = ({
  imageUrl,
  opacity
}) => {
  const safeUrl = sanitizeImageSrc(imageUrl, FALLBACK_LOGO_DATA_URI);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#020408]">
      {/* Imagem oficial completa flutuando em fundo escuro + azul */}
      <div
        className="absolute inset-0 bg-center bg-no-repeat bg-contain scale-100 transition-opacity duration-700"
        style={{
          backgroundImage: `url("${safeUrl}")`,
          opacity,
          filter: 'saturate(1.2) contrast(1.06) blur(1.2px)'
        }}
      />
      {/* Brilhos ambientais azul cobalto, ciano e toque natalino */}
      <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[560px] rounded-full bg-[#0066FF]/15 blur-[140px]" />
      <div className="absolute top-1/4 -left-24 w-[360px] h-[360px] rounded-full bg-red-600/10 blur-[130px]" />
      <div className="absolute bottom-0 right-1/4 w-[420px] h-[420px] rounded-full bg-[#00C8FF]/10 blur-[130px]" />
      {/* Vinheta escura profunda azulada para leitura impecável */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(0, 85, 255, 0.14) 0%, rgba(2, 6, 15, 0.78) 55%, rgba(2, 4, 8, 0.96) 100%)'
        }}
      />
    </div>
  );
};

const SNOWFLAKES = [
  { left: '4%', size: 'w-2 h-2', duration: '11s', delay: '0s', opacity: 'opacity-45' },
  { left: '11%', size: 'w-1.5 h-1.5', duration: '14s', delay: '2s', opacity: 'opacity-35' },
  { left: '18%', size: 'w-2.5 h-2.5', duration: '12s', delay: '4s', opacity: 'opacity-50' },
  { left: '26%', size: 'w-1.5 h-1.5', duration: '16s', delay: '1s', opacity: 'opacity-30' },
  { left: '34%', size: 'w-2 h-2', duration: '13s', delay: '5s', opacity: 'opacity-40' },
  { left: '43%', size: 'w-1.5 h-1.5', duration: '15s', delay: '3s', opacity: 'opacity-35' },
  { left: '52%', size: 'w-2.5 h-2.5', duration: '11.5s', delay: '0.5s', opacity: 'opacity-45' },
  { left: '61%', size: 'w-1.5 h-1.5', duration: '14.5s', delay: '6s', opacity: 'opacity-30' },
  { left: '69%', size: 'w-2 h-2', duration: '12.5s', delay: '2.5s', opacity: 'opacity-45' },
  { left: '77%', size: 'w-1.5 h-1.5', duration: '15.5s', delay: '4.5s', opacity: 'opacity-35' },
  { left: '85%', size: 'w-2.5 h-2.5', duration: '13.5s', delay: '1.5s', opacity: 'opacity-50' },
  { left: '93%', size: 'w-2 h-2', duration: '12s', delay: '3.5s', opacity: 'opacity-40' }
];

export const ChristmasSnowOverlay: React.FC = () => (
  <div className="fixed inset-0 z-[5] pointer-events-none overflow-hidden" aria-hidden="true">
    {SNOWFLAKES.map((flake, idx) => (
      <span
        key={idx}
        className={`absolute -top-4 rounded-full bg-white/80 shadow-[0_0_8px_rgba(0,212,255,0.75)] animate-snowfall ${flake.size} ${flake.opacity}`}
        style={{
          left: flake.left,
          animationDuration: flake.duration,
          animationDelay: flake.delay
        }}
      />
    ))}
  </div>
);

const LIGHT_COLORS = [
  'bg-red-500 shadow-[0_0_8px_#ef4444]',
  'bg-[#00D4FF] shadow-[0_0_8px_#00D4FF]',
  'bg-amber-400 shadow-[0_0_8px_#fbbf24]',
  'bg-emerald-400 shadow-[0_0_8px_#34d399]'
];

export const ChristmasLightsBanner: React.FC = () => (
  <div className="relative bg-gradient-to-r from-red-950/70 via-[#081326] to-red-950/70 border-b border-red-500/30 py-1.5 px-4 text-center overflow-hidden">
    <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 text-[11px] sm:text-xs font-bold text-slate-100">
      <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
        {LIGHT_COLORS.map((cls, i) => (
          <span
            key={i}
            className={`w-2 h-2 rounded-full animate-pulse ${cls}`}
            style={{ animationDelay: `${i * 0.25}s` }}
          />
        ))}
      </div>
      <span className="inline-flex items-center gap-1.5 text-amber-200">
        <Snowflake className="w-3.5 h-3.5 text-[#00D4FF] shrink-0" />
        Especial de Natal Do Faro • Deixe seu carro ou moto brilhando para as festas!
      </span>
      <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
        {LIGHT_COLORS.slice()
          .reverse()
          .map((cls, i) => (
            <span
              key={i}
              className={`w-2 h-2 rounded-full animate-pulse ${cls}`}
              style={{ animationDelay: `${i * 0.25}s` }}
            />
          ))}
      </div>
    </div>
  </div>
);

interface SplashScreenProps {
  logoUrl: string;
  nameFirst: string;
  nameHighlight: string;
  badgeText: string;
  progress: number;
  exiting: boolean;
  onDismiss: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  logoUrl,
  nameFirst,
  nameHighlight,
  badgeText,
  progress,
  exiting,
  onDismiss
}) => {
  const safeUrl = sanitizeImageSrc(logoUrl, FALLBACK_LOGO_DATA_URI);

  return (
    <div
      className={`fixed inset-0 z-50 min-h-[100dvh] flex flex-col items-center justify-center bg-[#020408] px-6 py-8 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] overflow-y-auto overflow-x-hidden transition-all duration-500 ${
        exiting ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Imagem oficial no fundo da abertura com desfoque azulado */}
      <div
        className="absolute inset-0 bg-center bg-no-repeat bg-contain opacity-20 scale-105 pointer-events-none"
        style={{
          backgroundImage: `url("${safeUrl}")`,
          filter: 'blur(6px) saturate(1.25)'
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(0, 102, 255, 0.22) 0%, rgba(2, 4, 8, 0.92) 65%, rgba(2, 4, 8, 0.99) 100%)'
        }}
      />

      {/* Glows suaves no fundo */}
      <div className="absolute w-[340px] h-[340px] sm:w-[500px] sm:h-[500px] rounded-full bg-[#0066FF]/20 blur-[120px] animate-pulse pointer-events-none" />
      <div className="absolute w-[240px] h-[240px] sm:w-[360px] sm:h-[360px] rounded-full bg-red-600/15 blur-[100px] pointer-events-none" />
      <div className="absolute w-[240px] h-[240px] sm:w-[360px] sm:h-[360px] rounded-full bg-[#00D4FF]/15 blur-[95px] pointer-events-none" />

      {/* Gotas d'água flutuantes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <span className="absolute top-1/4 left-1/4 w-2 h-2 rounded-full bg-[#00D4FF] animate-ping" />
        <span className="absolute top-1/3 right-1/4 w-2.5 h-2.5 rounded-full bg-[#0066FF] animate-bounce" />
        <span className="absolute bottom-1/3 left-1/3 w-2 h-2 rounded-full bg-sky-200/80 animate-ping" />
        <span className="absolute bottom-1/4 right-1/3 w-3 h-3 rounded-full bg-[#00D4FF]/70 animate-bounce" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full">
        {/* Imagem Oficial Completa Flutuando Sem Bordas */}
        <div className="relative flex items-center justify-center mb-5">
          <OfficialBrandImage
            src={logoUrl}
            alt={`${nameFirst} ${nameHighlight} - Edição de Natal`}
            className="relative w-64 h-60 sm:w-80 sm:h-72 flex items-center justify-center rounded-3xl overflow-hidden"
            imgClassName="w-full h-full object-contain drop-shadow-[0_18px_36px_rgba(0,0,0,0.9)]"
          />
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#060B14] border border-red-500/45 text-amber-200 text-xs font-extrabold uppercase tracking-widest mb-2">
          <Snowflake className="w-3.5 h-3.5 text-[#00D4FF] animate-spin" />
          {badgeText}
        </div>

        <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-wider text-white">
          {nameFirst} <span className="text-[#00D4FF]">{nameHighlight}</span>
        </h1>

        {/* Barra de Progresso */}
        <div className="w-full mt-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span className="flex items-center gap-1.5 text-[#00D4FF]">
              <Sparkles className="w-3.5 h-3.5" />
              Preparando os jatos de alta pressão...
            </span>
            <span className="font-mono text-white">{progress}%</span>
          </div>
          <div className="w-full h-2.5 bg-[#060B14] rounded-full overflow-hidden border border-blue-950 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0055FF] via-[#0088FF] to-[#00D4FF] transition-all duration-100 shadow-[0_0_12px_#00D4FF]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Botão para Entrar Imediatamente */}
        <button
          type="button"
          onClick={onDismiss}
          className="mt-7 px-8 py-3.5 rounded-full font-extrabold text-sm uppercase tracking-wider bg-gradient-to-r from-[#0066FF] to-[#00D4FF] text-[#020408] hover:brightness-110 transition-all shadow-[0_0_30px_rgba(0,180,255,0.5)] flex items-center gap-2 cursor-pointer"
        >
          <Zap className="w-4 h-4 fill-current" />
          Entrar no Lava Jato
        </button>
      </div>
    </div>
  );
};
