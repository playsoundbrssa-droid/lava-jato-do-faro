import { SiteConfig } from '../types';

/**
 * CONFIGURAÇÃO CENTRAL EDITÁVEL DO SITE — LAVA JATO DO FARO
 * -------------------------------------------------------------------------
 * Contém as informações da empresa e os pacotes de Carros & Motos.
 * Pode ser editado aqui ou diretamente pelo usuário ADM no Painel & Editor.
 * Relatos de clientes (completedServices) continuam vazios até serem
 * publicados pelos próprios clientes após a conclusão do serviço.
 */
export const DEFAULT_SITE_CONFIG: SiteConfig = {
  business: {
    nameFirst: 'Lava Jato',
    nameHighlight: 'Do Faro',
    subtitle: 'Studio Automotivo & Moto Detailing',
    heroBadge: 'Especial de Natal • Carros & Motos',
    heroTitlePrefix: 'Brilho impecável e',
    heroTitleHighlight: 'cuidado de elite',
    heroTitleSuffix: 'para seu carro ou moto.',
    heroDescription:
      'Combinamos produtos de pH neutro, espuma Snow Foam de alta densidade e acompanhamento digital em tempo real para você agendar sem filas.',
    address: 'Av. Principal, São Cristóvão - Salvador/BA',
    phoneDisplay: '(71) 99999-FARO',
    whatsappDigits: '5571999990000',
    hours: 'Seg a Sáb: 08h às 18h',
    pixKey: 'lavajatodofaro@pix.com.br',
    pixMerchantName: 'LAVA JATO DO FARO',
    pixCity: 'SALVADOR',
    ratingScore: '4.9',
    carsServed: '+1.500',
    loyaltyGoal: 7,
    loyaltyReward: '1 Lavagem Simples 100% Grátis'
  },
  appearance: {
    logoPath: './logo-lava-jato-do-faro.png',
    backgroundOpacity: 0.28,
    showSplashOnLoad: true,
    splashDurationMs: 2600,
    theme: 'natal-vermelho'
  },
  vehicleTypes: [
    // Categoria: Carro
    {
      id: 'hatch',
      category: 'carro',
      name: 'Hatch / Compacto',
      multiplier: 1.0,
      desc: 'Ex: Onix, Polo, HB20, Argo'
    },
    {
      id: 'sedan',
      category: 'carro',
      name: 'Sedan',
      multiplier: 1.15,
      desc: 'Ex: Civic, Corolla, Virtus, Jetta'
    },
    {
      id: 'suv',
      category: 'carro',
      name: 'SUV',
      multiplier: 1.3,
      desc: 'Ex: Compass, HR-V, Tracker, T-Cross'
    },
    {
      id: 'pickup',
      category: 'carro',
      name: 'Picape / Utilitário',
      multiplier: 1.45,
      desc: 'Ex: Hilux, Toro, Ranger, S10'
    },
    // Categoria: Moto
    {
      id: 'moto-street',
      category: 'moto',
      name: 'Moto Urbana / Street',
      multiplier: 1.0,
      desc: 'Ex: CG 160, Factor, Fazer, Biz'
    },
    {
      id: 'moto-sport',
      category: 'moto',
      name: 'Esportiva / Carenada',
      multiplier: 1.2,
      desc: 'Ex: MT-03, CB 500, R3, Ninja'
    },
    {
      id: 'moto-bigtrail',
      category: 'moto',
      name: 'Big Trail / Custom',
      multiplier: 1.35,
      desc: 'Ex: Tiger, GS 1250, Africa Twin'
    }
  ],
  services: [
    // Serviços para Carro
    {
      id: 'simples',
      category: 'carro',
      name: 'Lavagem Simples',
      basePrice: 45,
      duration: '45 min',
      popular: false,
      description: 'Limpeza técnica externa e interna rápida sem agredir o verniz.',
      features: [
        'Pré-lavagem com Snow Foam',
        'Shampoo automotivo pH neutro',
        'Limpeza detalhada de rodas e caixas',
        'Aspiração interna completa',
        'Pretinho condicionador nos pneus'
      ]
    },
    {
      id: 'completa',
      category: 'carro',
      name: 'Lavagem Completa + Cera',
      basePrice: 85,
      duration: '1h 30m',
      popular: true,
      description: 'Nosso carro-chefe! Brilho intenso, proteção hidrofóbica e interior renovado.',
      features: [
        'Tudo da Lavagem Simples',
        'Cera líquida de Carnaúba premium',
        'Hidratação de plásticos internos (UV)',
        'Limpeza técnica de cantos de porta',
        'Aromatização exclusiva Do Faro'
      ]
    },
    {
      id: 'higienizacao',
      category: 'carro',
      name: 'Higienização Interna Profunda',
      basePrice: 180,
      duration: '3h 30m',
      popular: false,
      description: 'Remoção de manchas, ácaros e odores com extração a vapor.',
      features: [
        'Lavagem externa completa inclusa',
        'Extração profunda de bancos e carpetes',
        'Limpeza técnica de teto e colunas',
        'Sanitização interna contra fungos e ácaros',
        'Hidratação profunda de bancos em couro'
      ]
    },
    {
      id: 'vitrificacao',
      category: 'carro',
      name: 'Polimento & Vitrificação',
      basePrice: 450,
      duration: '6h 00m',
      popular: false,
      description: 'Estética automotiva de elite com proteção cerâmica de até 3 anos.',
      features: [
        'Descontaminação de pintura (Clay Bar)',
        'Polimento técnico de refino e lustro',
        'Remoção de micro-riscos (swirls)',
        'Aplicação de Vitrificador Cerâmico 9H',
        'Garantia e certificado de proteção'
      ]
    },
    // Serviços para Moto
    {
      id: 'moto-tecnica',
      category: 'moto',
      name: 'Lavagem Técnica de Moto',
      basePrice: 30,
      duration: '40 min',
      popular: false,
      description: 'Limpeza detalhada com pincéis macios, protegendo elétrica e painel.',
      features: [
        'Pré-lavagem com Snow Foam pH neutro',
        'Limpeza detalhada de motor, aros e raios',
        'Proteção de painel e comandos elétricos',
        'Secagem com soprador térmico sem marcas'
      ]
    },
    {
      id: 'moto-completa',
      category: 'moto',
      name: 'Lavagem Moto + Cera & Corrente',
      basePrice: 55,
      duration: '1h 10m',
      popular: true,
      description: 'Cuidado completo com proteção de tanque, plásticos e relação lubrificada.',
      features: [
        'Tudo da Lavagem Técnica de Moto',
        'Desengraxe e lubrificação da corrente',
        'Cera protetora de Carnaúba no tanque',
        'Revitalização de plásticos foscos (UV)'
      ]
    },
    {
      id: 'moto-detalhamento',
      category: 'moto',
      name: 'Detalhamento Premium Moto',
      basePrice: 120,
      duration: '2h 30m',
      popular: false,
      description: 'Restauração de brilho, polimento de metais/escapamento e selante cerâmico.',
      features: [
        'Descontaminação de pintura e carenagens',
        'Polimento leve de metais e escapamento',
        'Selante hidrofóbico de alta durabilidade',
        'Tratamento completo de relação e pneus'
      ]
    }
  ],
  addons: [],
  timeSlots: [
    { time: '08:00', busy: false },
    { time: '09:30', busy: false },
    { time: '11:00', busy: false },
    { time: '13:30', busy: false },
    { time: '15:00', busy: false },
    { time: '16:30', busy: false }
  ],
  reviews: [],
  completedServices: []
};
