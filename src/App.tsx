import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Car,
  Bike,
  Sparkles,
  Calendar,
  Clock,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Search,
  MapPin,
  Phone,
  Star,
  ChevronRight,
  ChevronLeft,
  Droplets,
  Copy,
  Check,
  Zap,
  Play,
  Menu,
  X,
  AlertCircle,
  MessageSquare,
  Sliders,
  Camera,
  MessageSquareQuote,
  HeartHandshake,
  Lock,
  Snowflake,
  Users,
  UserCheck,
  UserCog,
  Music,
  Volume2,
  VolumeX,
  Palette,
  Receipt,
  DollarSign
} from 'lucide-react';
import { DEFAULT_SITE_CONFIG } from './config/siteConfig';
import {
  CompletedServicePost,
  CustomerRecord,
  FinanceEntry,
  FinanceEntryType,
  NavTab,
  PanelSession,
  PaymentStatus,
  ServiceCategory,
  SiteConfig,
  SiteThemeId,
  StaffAccount,
  VehicleTypeId,
  WashOrder
} from './types';
import { buildPixPayload } from './utils/pix';
import {
  CONFIG_STORAGE_KEY,
  CUSTOMERS_STORAGE_KEY,
  FINANCE_STORAGE_KEY,
  LOYALTY_STORAGE_KEY,
  ORDERS_STORAGE_KEY,
  STAFF_STORAGE_KEY,
  clearStoredConfig,
  copyToClipboard,
  formatCpf,
  generateOrderCode,
  loadLoyaltyStamps,
  loadStoredConfig,
  loadStoredCustomers,
  loadStoredFinanceEntries,
  loadStoredOrders,
  loadStoredStaffAccounts,
  normalizePlate,
  normalizeStaffUsername,
  saveLoyaltyStamps,
  saveStoredConfig,
  saveStoredCustomers,
  saveStoredFinanceEntries,
  saveStoredOrders,
  saveStoredStaffAccounts,
  sanitizeImageSrc
} from './utils/storage';
import {
  ChristmasLightsBanner,
  ChristmasSnowOverlay,
  DarkBlueBackground,
  FALLBACK_LOGO_DATA_URI,
  FaroWolfBadge,
  SplashScreen
} from './components/BrandAssets';
import { SiteEditorPanel } from './components/SiteEditorPanel';
import { CompletedServicesSection } from './components/CompletedServicesSection';
import { PostServiceReviewForm } from './components/PostServiceReviewForm';
import { AdminLockCard } from './components/AdminLockCard';
import { AdminOrdersBoard } from './components/AdminOrdersBoard';
import { AdminCustomersTab } from './components/AdminCustomersTab';
import { AdminEmployeesTab } from './components/AdminEmployeesTab';
import { AdminFinanceTab } from './components/AdminFinanceTab';
import { VipLoyaltyCard } from './components/VipLoyaltyCard';
import { ReceiptModal } from './components/ReceiptModal';
import {
  hashStaffPassword,
  loadPanelSession,
  savePanelSession
} from './utils/adminAuth';
import { christmasMusicPlayer } from './utils/christmasAudio';

const WASH_STEPS = [
  {
    step: 1,
    title: 'Check-in & Inspeção',
    desc: 'Checklist fotográfico de entrada e proteção de itens internos.',
    icon: ShieldCheck
  },
  {
    step: 2,
    title: 'Pré-lavagem Snow Foam',
    desc: 'Aplicação de espuma ativa para dissolver sujeira sem atrito.',
    icon: Droplets
  },
  {
    step: 3,
    title: 'Lavagem & Detalhamento',
    desc: 'Esfregação técnica com luva de microfibra, pincéis e acabamento.',
    icon: Sparkles
  },
  {
    step: 4,
    title: 'Acabamento & Secagem',
    desc: 'Secagem cuidadosa, aplicação de cera protetora e condicionamento.',
    icon: Zap
  },
  {
    step: 5,
    title: 'Pronto para Retirada!',
    desc: 'Inspeção final de qualidade aprovada. Seu veículo está brilhando!',
    icon: CheckCircle2
  }
];

const getNext7Days = () => {
  const days = [];
  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const today = new Date();

  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    const year = d.getFullYear();
    const monthNum = String(d.getMonth() + 1).padStart(2, '0');
    const dayNumber = String(d.getDate()).padStart(2, '0');
    days.push({
      fullDate: `${year}-${monthNum}-${dayNumber}`,
      dayName: i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : weekDays[d.getDay()],
      dayNumber,
      month: months[d.getMonth()]
    });
  }
  return days;
};

export default function App() {
  const daysList = useMemo(() => getNext7Days(), []);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() =>
    loadStoredConfig(DEFAULT_SITE_CONFIG)
  );

  // Tela de Abertura (Splash Screen)
  const [showSplash, setShowSplash] = useState<boolean>(siteConfig.appearance.showSplashOnLoad);
  const [splashExiting, setSplashExiting] = useState(false);
  const [splashProgress, setSplashProgress] = useState(0);

  // Navegação e UI
  const [activeTab, setActiveTab] = useState<NavTab>('inicio');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSiteEditor, setShowSiteEditor] = useState(true);
  const [adminSubTab, setAdminSubTab] = useState<
    'atendimentos' | 'clientes' | 'financas' | 'funcionarios' | 'editor'
  >('atendimentos');
  const [isMusicPlaying, setIsMusicPlaying] = useState(() => christmasMusicPlayer.isPlaying());
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>(() =>
    loadStoredStaffAccounts()
  );
  const [panelSession, setPanelSession] = useState<PanelSession | null>(() =>
    loadPanelSession(loadStoredStaffAccounts())
  );
  const isPanelAuthenticated = Boolean(panelSession);
  const isFullAdmin = panelSession?.role === 'admin';
  const [receiptOrderCode, setReceiptOrderCode] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const hasMountedRef = useRef(false);
  const bookingTopRef = useRef<HTMLElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userMutedMusicRef = useRef(false);

  const activeTheme: SiteThemeId =
    siteConfig.appearance.theme === 'azul-eletrico' ? 'azul-eletrico' : 'natal-vermelho';

  useEffect(() => {
    document.documentElement.dataset.siteTheme = activeTheme;
    const metaTheme = document.querySelector("meta[name='theme-color']") as HTMLMetaElement | null;
    if (metaTheme) {
      metaTheme.content = activeTheme === 'azul-eletrico' ? '#020408' : '#040203';
    }
  }, [activeTheme]);

  const scrollToTop = () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    requestAnimationFrame(() => {
      if (bookingTopRef.current) {
        bookingTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      } catch {
        window.scrollTo(0, 0);
      }
    });
  };

  // Categorias Carro / Moto na Home e no Catálogo
  const [homeCategory, setHomeCategory] = useState<ServiceCategory>('carro');
  const [catalogCategory, setCatalogCategory] = useState<ServiceCategory>('carro');
  const [selectedVehicleType, setSelectedVehicleType] = useState<VehicleTypeId>('hatch');

  const logoUrl = sanitizeImageSrc(siteConfig.appearance.logoPath, FALLBACK_LOGO_DATA_URI);

  useEffect(() => {
    document.title = `${siteConfig.business.nameFirst} ${siteConfig.business.nameHighlight} | Estética Automotiva`;

    const applyFavicon = (hrefUrl: string, mimeType = 'image/png') => {
      let iconLink = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
      if (!iconLink) {
        iconLink = document.createElement('link');
        iconLink.rel = 'icon';
        document.head.appendChild(iconLink);
      }
      iconLink.type = mimeType;
      iconLink.href = hrefUrl;

      let appleLink = document.querySelector("link[rel='apple-touch-icon']") as HTMLLinkElement | null;
      if (!appleLink) {
        appleLink = document.createElement('link');
        appleLink.rel = 'apple-touch-icon';
        document.head.appendChild(appleLink);
      }
      appleLink.href = hrefUrl;
    };

    const testImg = new Image();
    testImg.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          applyFavicon(logoUrl, 'image/png');
          return;
        }
        ctx.clearRect(0, 0, 64, 64);

        const imgW = testImg.naturalWidth || testImg.width;
        const imgH = testImg.naturalHeight || testImg.height;
        const scale = Math.min(64 / imgW, 64 / imgH);
        const w = imgW * scale;
        const h = imgH * scale;
        ctx.drawImage(testImg, (64 - w) / 2, (64 - h) / 2, w, h);
        applyFavicon(canvas.toDataURL('image/png'), 'image/png');
      } catch {
        applyFavicon(logoUrl, 'image/png');
      }
    };
    testImg.onerror = () => {
      applyFavicon(FALLBACK_LOGO_DATA_URI, 'image/svg+xml');
    };
    testImg.src = logoUrl;
  }, [logoUrl, siteConfig.business.nameFirst, siteConfig.business.nameHighlight]);

  const handleDismissSplash = (fromUserClick = false) => {
    if (fromUserClick && !userMutedMusicRef.current) {
      void christmasMusicPlayer.start().then((started) => {
        if (started) setIsMusicPlaying(true);
      });
    }
    setSplashExiting(true);
    setTimeout(() => {
      setShowSplash(false);
    }, 550);
  };

  const handleToggleChristmasMusic = async () => {
    if (isMusicPlaying) {
      userMutedMusicRef.current = true;
      christmasMusicPlayer.stop();
      setIsMusicPlaying(false);
    } else {
      userMutedMusicRef.current = false;
      const started = await christmasMusicPlayer.start();
      setIsMusicPlaying(started);
    }
  };

  useEffect(() => {
    let active = true;

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('touchend', handleFirstInteraction, true);
      window.removeEventListener('click', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
    };

    const unsubscribe = christmasMusicPlayer.onStateChange((playing) => {
      if (!active) return;
      setIsMusicPlaying(playing);
      if (playing) {
        removeUnlockListeners();
      }
    });

    const tryAutoStart = () => {
      if (!active || userMutedMusicRef.current) return;

      if (christmasMusicPlayer.isPlaying()) {
        setIsMusicPlaying(true);
        removeUnlockListeners();
        return;
      }

      void christmasMusicPlayer.start().then((started) => {
        if (!active) return;
        if (started) {
          setIsMusicPlaying(true);
          removeUnlockListeners();
        }
      });
    };

    function handleFirstInteraction(event: Event) {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-music-toggle="true"]')) {
        return;
      }
      tryAutoStart();
    }

    tryAutoStart();

    window.addEventListener('pointerdown', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('touchend', handleFirstInteraction, { capture: true, passive: true });
    window.addEventListener('click', handleFirstInteraction, { capture: true });
    window.addEventListener('keydown', handleFirstInteraction, { capture: true });

    const handlePageHide = () => {
      christmasMusicPlayer.stop();
    };
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      active = false;
      unsubscribe();
      removeUnlockListeners();
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, []);

  useEffect(() => {
    if (!showSplash) return;

    const duration = Math.max(1200, siteConfig.appearance.splashDurationMs);
    const intervalMs = Math.max(40, Math.floor(duration / 25));

    const progressTimer = setInterval(() => {
      setSplashProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressTimer);
          return 100;
        }
        return Math.min(100, prev + 4);
      });
    }, intervalMs);

    const exitTimer = setTimeout(() => {
      handleDismissSplash();
    }, duration);

    return () => {
      clearInterval(progressTimer);
      clearTimeout(exitTimer);
    };
  }, [showSplash, siteConfig.appearance.splashDurationMs]);

  // Estado do Agendamento
  const [bookingStep, setBookingStep] = useState(1);
  const [bookingData, setBookingData] = useState({
    category: 'carro' as ServiceCategory,
    vehicleType: 'hatch' as VehicleTypeId,
    vehicleModel: '',
    plate: '',
    serviceId: '',
    date: daysList[0].fullDate,
    time: siteConfig.timeSlots.find((t) => !t.busy)?.time ?? '',
    customerName: '',
    customerPhone: '',
    customerCpf: ''
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Pedidos, Clientes & Fidelidade persistidos (iniciam vazios — sem dados fictícios)
  const [orders, setOrders] = useState<WashOrder[]>(() => loadStoredOrders([]));
  const [customers, setCustomers] = useState<CustomerRecord[]>(() => loadStoredCustomers([]));
  const [loyaltyStamps, setLoyaltyStamps] = useState<number>(() =>
    loadLoyaltyStamps(0, siteConfig.business.loyaltyGoal)
  );
  const [financeEntries, setFinanceEntries] = useState<FinanceEntry[]>(() =>
    loadStoredFinanceEntries()
  );

  useEffect(() => {
    saveStoredOrders(orders);
  }, [orders]);

  useEffect(() => {
    saveStoredCustomers(customers);
  }, [customers]);

  useEffect(() => {
    saveLoyaltyStamps(loyaltyStamps);
  }, [loyaltyStamps]);

  useEffect(() => {
    saveStoredStaffAccounts(staffAccounts);
  }, [staffAccounts]);

  useEffect(() => {
    saveStoredFinanceEntries(financeEntries);
  }, [financeEntries]);

  // Garante que funcionário nunca permaneça em abas exclusivas de ADM e encerra sessão se for bloqueado/excluído
  useEffect(() => {
    if (!panelSession) return;
    if (panelSession.role === 'staff') {
      const current = staffAccounts.find((a) => a.id === panelSession.staffId);
      if (!current || !current.active) {
        savePanelSession(null);
        setPanelSession(null);
        return;
      }
      if (
        adminSubTab === 'editor' ||
        adminSubTab === 'funcionarios' ||
        adminSubTab === 'financas'
      ) {
        setAdminSubTab('atendimentos');
      }
    }
  }, [panelSession, staffAccounts, adminSubTab]);

  // Sincronização em tempo real entre abas (ADM <-> Acompanhar do cliente)
  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === ORDERS_STORAGE_KEY) {
        setOrders(loadStoredOrders([]));
      } else if (e.key === CUSTOMERS_STORAGE_KEY) {
        setCustomers(loadStoredCustomers([]));
      } else if (e.key === STAFF_STORAGE_KEY) {
        setStaffAccounts(loadStoredStaffAccounts());
      } else if (e.key === FINANCE_STORAGE_KEY) {
        setFinanceEntries(loadStoredFinanceEntries());
      } else if (e.key === CONFIG_STORAGE_KEY) {
        setSiteConfig(loadStoredConfig(DEFAULT_SITE_CONFIG));
      } else if (e.key === LOYALTY_STORAGE_KEY) {
        setLoyaltyStamps((prev) => loadLoyaltyStamps(prev, siteConfig.business.loyaltyGoal));
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, [siteConfig.business.loyaltyGoal]);

  // Mantém serviceId sincronizado quando ADM cadastra o primeiro serviço
  useEffect(() => {
    const valid = siteConfig.services.some(
      (s) => s.id === bookingData.serviceId && s.category === bookingData.category
    );
    if (!valid) {
      const firstMatch = siteConfig.services.find((s) => s.category === bookingData.category);
      if (firstMatch) {
        setBookingData((prev) => ({ ...prev, serviceId: firstMatch.id }));
      }
    }
  }, [siteConfig.services, bookingData.category, bookingData.serviceId]);

  // Mantém horário sincronizado quando ADM altera ou bloqueia horários
  useEffect(() => {
    const isCurrentTimeFree = siteConfig.timeSlots.some(
      (t) => t.time === bookingData.time && !t.busy
    );
    if (!isCurrentTimeFree) {
      const firstAvailable = siteConfig.timeSlots.find((t) => !t.busy)?.time ?? '';
      if (bookingData.time !== firstAvailable) {
        setBookingData((prev) => ({ ...prev, time: firstAvailable }));
      }
    }
  }, [siteConfig.timeSlots, bookingData.time]);

  // Estado da Tela de Acompanhamento
  const [trackQuery, setTrackQuery] = useState('');
  const [trackedOrderCode, setTrackedOrderCode] = useState(orders[0]?.code ?? '');

  // Estado do Pagamento na Finalização do Agendamento
  const [selectedOrderForPayment, setSelectedOrderForPayment] = useState<WashOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'pickup'>('pix');
  const [copiedPix, setCopiedPix] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  };

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    scrollToTop();
  }, [activeTab, bookingStep]);

  const calculatePrice = (vType: VehicleTypeId, sId: string): number => {
    const vehicle =
      siteConfig.vehicleTypes.find((v) => v.id === vType) || siteConfig.vehicleTypes[0];
    const service = siteConfig.services.find((s) => s.id === sId);
    if (!service || !vehicle) return 0;
    return Math.round(service.basePrice * vehicle.multiplier);
  };

  const handleSwitchCatalogCategory = (cat: ServiceCategory) => {
    setCatalogCategory(cat);
    const firstVehicle = siteConfig.vehicleTypes.find((v) => v.category === cat);
    if (firstVehicle) {
      setSelectedVehicleType(firstVehicle.id);
    }
  };

  const handleSwitchBookingCategory = (cat: ServiceCategory) => {
    const firstVehicle = siteConfig.vehicleTypes.find((v) => v.category === cat);
    const defaultService =
      siteConfig.services.find((s) => s.category === cat && s.popular) ||
      siteConfig.services.find((s) => s.category === cat);

    setBookingData((prev) => ({
      ...prev,
      category: cat,
      vehicleType: firstVehicle ? firstVehicle.id : prev.vehicleType,
      serviceId: defaultService ? defaultService.id : ''
    }));
  };

  const handleSelectServiceFromCatalog = (
    serviceId: string,
    category: ServiceCategory,
    vehicleType?: VehicleTypeId
  ) => {
    const defaultVehicle =
      vehicleType ||
      siteConfig.vehicleTypes.find((v) => v.category === category)?.id ||
      'hatch';

    setBookingData((prev) => ({
      ...prev,
      category,
      vehicleType: defaultVehicle,
      serviceId
    }));
    setBookingStep(1);
    setActiveTab('agendar');
    scrollToTop();
  };

  const handleNextBookingStep = () => {
    const errors: Record<string, string> = {};
    if (bookingStep === 1) {
      const selectedService = siteConfig.services.find((s) => s.id === bookingData.serviceId);
      if (!selectedService) {
        errors.serviceId = 'Nenhum serviço cadastrado pelo ADM para esta categoria ainda.';
      }
      if (!bookingData.vehicleModel.trim()) {
        errors.vehicleModel =
          bookingData.category === 'moto'
            ? 'Informe o modelo da moto'
            : 'Informe o modelo do carro';
      }
      const cleanPlate = bookingData.plate.replace(/[^A-Za-z0-9]/g, '');
      if (cleanPlate.length < 7) {
        errors.plate = 'Informe uma placa válida (ex: ABC-1D23)';
      }
    } else if (bookingStep === 2) {
      if (!bookingData.date) errors.date = 'Selecione uma data';
      const slotStillFree = siteConfig.timeSlots.some(
        (t) => t.time === bookingData.time && !t.busy
      );
      if (!bookingData.time || !slotStillFree) {
        errors.time = 'Selecione um horário disponível';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      scrollToTop();
      return;
    }

    setFormErrors({});
    setBookingStep((prev) => prev + 1);
  };

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!bookingData.customerName.trim()) {
      errors.customerName = 'Informe seu nome completo';
    }
    if (bookingData.customerPhone.replace(/\D/g, '').length < 10) {
      errors.customerPhone = 'Informe um WhatsApp válido com DDD';
    }
    const cpfDigits = bookingData.customerCpf.replace(/\D/g, '');
    if (bookingData.customerCpf.trim() && cpfDigits.length !== 11) {
      errors.customerCpf = 'Informe um CPF válido com 11 dígitos';
    }

    const serviceObj = siteConfig.services.find((s) => s.id === bookingData.serviceId);
    if (!serviceObj) {
      showToast('Cadastre ao menos um serviço no Painel ADM antes de confirmar.', 'error');
      return;
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      scrollToTop();
      return;
    }

    setFormErrors({});
    const newCode = generateOrderCode();
    const finalPrice = calculatePrice(bookingData.vehicleType, bookingData.serviceId);

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newOrder: WashOrder = {
      code: newCode,
      category: bookingData.category,
      customerName: bookingData.customerName.trim(),
      customerPhone: bookingData.customerPhone.trim(),
      customerCpf: cpfDigits.length === 11 ? formatCpf(cpfDigits) : undefined,
      vehicleType: bookingData.vehicleType,
      vehicleModel: bookingData.vehicleModel.trim(),
      plate: bookingData.plate.trim().toUpperCase(),
      serviceName: serviceObj.name,
      addons: [],
      date: bookingData.date,
      time: bookingData.time,
      totalPrice: finalPrice,
      currentStep: 1,
      timestamps: { 1: timeStr, 2: null, 3: null, 4: null, 5: null },
      paymentStatus: 'pending',
      paymentMethod: 'Aguardando Pagamento'
    };

    setOrders((prev) => [newOrder, ...prev]);
    upsertCustomerFromOrder(newOrder, false);
    setTrackedOrderCode(newCode);
    setTrackQuery(newCode);
    setSelectedOrderForPayment(newOrder);
    setPaymentMethod(siteConfig.business.pixKey.trim() ? 'pix' : 'pickup');
    showToast(`Agendamento confirmado! Código ${newCode} gerado com sucesso.`);
    setBookingStep(4);
  };

  const upsertCustomerFromOrder = (order: WashOrder, awardWash: boolean): boolean => {
    const goal = Math.max(1, siteConfig.business.loyaltyGoal);
    const targetPlate = normalizePlate(order.plate);
    const now = new Date();
    const dateBr = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;
    let earnedFreeNow = false;

    setCustomers((prev) => {
      const idx = prev.findIndex((c) => normalizePlate(c.plate) === targetPlate);
      if (idx === -1) {
        const nextStamps = awardWash ? 1 : 0;
        const nextFree = nextStamps >= goal ? 1 : 0;
        if (nextFree > 0) earnedFreeNow = true;
        const created: CustomerRecord = {
          id: `cli-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          name: order.customerName,
          cpf: order.customerCpf ?? '',
          plate: order.plate,
          phone: order.customerPhone,
          category: order.category,
          vehicleModel: order.vehicleModel,
          totalWashes: awardWash ? 1 : 0,
          loyaltyStamps: nextStamps,
          freeWashesAvailable: nextFree,
          freeWashesRedeemed: 0,
          lastWashDate: awardWash ? dateBr : null,
          createdAt: now.toISOString()
        };
        return [created, ...prev];
      }

      return prev.map((c, i) => {
        if (i !== idx) return c;
        if (!awardWash) {
          return {
            ...c,
            name: order.customerName || c.name,
            cpf: order.customerCpf || c.cpf,
            phone: order.customerPhone || c.phone,
            vehicleModel: order.vehicleModel || c.vehicleModel,
            category: order.category
          };
        }
        const nextStamps = c.loyaltyStamps + 1;
        const prevBuckets = Math.floor(c.loyaltyStamps / goal);
        const nextBuckets = Math.floor(nextStamps / goal);
        const addedFree = Math.max(0, nextBuckets - prevBuckets);
        if (addedFree > 0) earnedFreeNow = true;
        return {
          ...c,
          name: order.customerName || c.name,
          cpf: order.customerCpf || c.cpf,
          phone: order.customerPhone || c.phone,
          vehicleModel: order.vehicleModel || c.vehicleModel,
          category: order.category,
          totalWashes: c.totalWashes + 1,
          loyaltyStamps: nextStamps,
          freeWashesAvailable: c.freeWashesAvailable + addedFree,
          lastWashDate: dateBr
        };
      });
    });

    return earnedFreeNow;
  };

  const handleSearchOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const q = trackQuery.trim().toUpperCase();
    const found = orders.find(
      (o) =>
        o.code.toUpperCase() === q ||
        o.plate.replace('-', '').toUpperCase() === q.replace('-', '')
    );
    if (found) {
      setTrackedOrderCode(found.code);
      showToast(`Veículo ${found.vehicleModel} (${found.plate}) localizado!`);
    } else {
      showToast('Nenhum agendamento encontrado com este código ou placa.', 'error');
    }
  };

  const handleSetWashStep = (orderCode: string, targetStep: number) => {
    if (!isPanelAuthenticated) return;
    const currentOrder = orders.find((o) => o.code === orderCode);
    if (!currentOrder) return;

    const clampedStep = Math.min(5, Math.max(1, targetStep));
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const shouldAwardLoyalty =
      clampedStep === 5 && currentOrder.currentStep < 5 && !currentOrder.loyaltyAwarded;

    setOrders((prev) =>
      prev.map((order) => {
        if (order.code !== orderCode) return order;

        const nextTimestamps: Record<number, string | null> = { ...order.timestamps };
        for (let step = 1; step <= 5; step++) {
          if (step <= clampedStep) {
            nextTimestamps[step] = nextTimestamps[step] ?? timeStr;
          } else {
            nextTimestamps[step] = null;
          }
        }
        nextTimestamps[clampedStep] = timeStr;

        return {
          ...order,
          currentStep: clampedStep,
          timestamps: nextTimestamps,
          loyaltyAwarded: order.loyaltyAwarded || shouldAwardLoyalty
        };
      })
    );

    if (shouldAwardLoyalty) {
      setLoyaltyStamps((s) => Math.min(siteConfig.business.loyaltyGoal, s + 1));
      const earnedFree = upsertCustomerFromOrder(currentOrder, true);
      if (earnedFree) {
        showToast(
          `${currentOrder.customerName} (${currentOrder.plate}) completou ${siteConfig.business.loyaltyGoal} lavagens e ganhou 1 lavagem grátis!`
        );
        return;
      }
    }

    if (clampedStep === 5) {
      showToast(
        `Serviço concluído! ${currentOrder.vehicleModel} está pronto para retirada e liberado para relato do cliente!`
      );
    } else {
      showToast(
        `${currentOrder.vehicleModel} atualizado para: ${WASH_STEPS[clampedStep - 1].title}`
      );
    }
  };

  const handleAddCustomer = (data: {
    name: string;
    cpf: string;
    plate: string;
    phone: string;
    vehicleModel: string;
    category: ServiceCategory;
    initialWashes: number;
  }) => {
    if (!isPanelAuthenticated) return;
    const normPlate = normalizePlate(data.plate);
    if (customers.some((c) => normalizePlate(c.plate) === normPlate)) {
      showToast('Já existe um cliente cadastrado com esta placa.', 'error');
      return;
    }
    const goal = Math.max(1, siteConfig.business.loyaltyGoal);
    const washes = Math.max(0, data.initialWashes);
    const freeAvail = Math.floor(washes / goal);
    const now = new Date();
    const dateBr = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;

    const newCustomer: CustomerRecord = {
      id: `cli-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: data.name,
      cpf: data.cpf,
      plate: data.plate,
      phone: data.phone,
      category: data.category,
      vehicleModel: data.vehicleModel,
      totalWashes: washes,
      loyaltyStamps: washes,
      freeWashesAvailable: freeAvail,
      freeWashesRedeemed: 0,
      lastWashDate: washes > 0 ? dateBr : null,
      createdAt: now.toISOString()
    };

    setCustomers((prev) => [newCustomer, ...prev]);
    showToast(`Cliente ${data.name} (${data.plate}) cadastrado com sucesso!`);
  };

  const handleUpdateCustomer = (id: string, patch: Partial<CustomerRecord>) => {
    if (!isPanelAuthenticated) return;
    setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    showToast('Dados do cliente atualizados!');
  };

  const handleIncrementCustomerWash = (id: string, delta: 1 | -1) => {
    if (!isPanelAuthenticated) return;
    const target = customers.find((c) => c.id === id);
    if (!target) return;

    const goal = Math.max(1, siteConfig.business.loyaltyGoal);
    const now = new Date();
    const dateBr = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;

    const nextTotal = Math.max(0, target.totalWashes + delta);
    const nextStamps = Math.max(0, target.loyaltyStamps + delta);
    const prevBuckets = Math.floor(target.loyaltyStamps / goal);
    const nextBuckets = Math.floor(nextStamps / goal);
    const nextFree = Math.max(0, target.freeWashesAvailable + (nextBuckets - prevBuckets));

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              totalWashes: nextTotal,
              loyaltyStamps: nextStamps,
              freeWashesAvailable: nextFree,
              lastWashDate: delta > 0 ? dateBr : c.lastWashDate
            }
          : c
      )
    );

    if (delta > 0 && nextBuckets > prevBuckets) {
      showToast(`${target.name} completou ${goal} lavagens e ganhou 1 lavagem grátis!`);
    } else {
      showToast(
        delta > 0
          ? `+1 lavagem registrada para ${target.name} (${Math.min(goal, nextStamps)}/${goal}).`
          : `Lavagem removida de ${target.name}.`
      );
    }
  };

  const handleRedeemCustomerFreeWash = (id: string) => {
    if (!isPanelAuthenticated) return;
    const target = customers.find((c) => c.id === id);
    if (!target) return;
    const goal = Math.max(1, siteConfig.business.loyaltyGoal);

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              loyaltyStamps: Math.max(0, c.loyaltyStamps - goal),
              freeWashesAvailable: Math.max(0, c.freeWashesAvailable - 1),
              freeWashesRedeemed: c.freeWashesRedeemed + 1
            }
          : c
      )
    );
    showToast(`Lavagem grátis resgatada para ${target.name} (${target.plate})!`);
  };

  const handleDeleteCustomer = (id: string) => {
    if (!isPanelAuthenticated) return;
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    showToast('Cliente removido do cadastro.');
  };

  const handleAdvanceWashStep = (orderCode: string) => {
    const target = orders.find((o) => o.code === orderCode);
    if (!target || target.currentStep >= 5) return;
    handleSetWashStep(orderCode, target.currentStep + 1);
  };

  const handleUpdateOrderPayment = (orderCode: string, status: PaymentStatus) => {
    if (!isPanelAuthenticated) return;
    const methodLabel =
      status === 'paid'
        ? 'Confirmado pelo ADM'
        : status === 'on_pickup'
        ? 'Pagar na Retirada'
        : 'Aguardando Pagamento';

    setOrders((prev) =>
      prev.map((o) =>
        o.code === orderCode
          ? { ...o, paymentStatus: status, paymentMethod: methodLabel }
          : o
      )
    );
    showToast(`Pagamento do pedido ${orderCode} atualizado para: ${methodLabel}`);
  };

  const handleDeleteOrder = (orderCode: string) => {
    if (!isPanelAuthenticated) return;
    setOrders((prev) => prev.filter((o) => o.code !== orderCode));
    showToast(`Agendamento ${orderCode} removido.`);
  };

  const handleConfirmPayment = (methodLabel: string) => {
    const targetOrder =
      selectedOrderForPayment || orders.find((o) => o.paymentStatus === 'pending') || orders[0];
    if (!targetOrder) return;

    setIsProcessingPayment(true);
    setTimeout(() => {
      const nextStatus = methodLabel === 'Pagar na Retirada' ? 'on_pickup' : 'paid';
      setOrders((prev) =>
        prev.map((o) =>
          o.code === targetOrder.code
            ? { ...o, paymentStatus: nextStatus, paymentMethod: methodLabel }
            : o
        )
      );
      setSelectedOrderForPayment((prev) =>
        prev && prev.code === targetOrder.code
          ? { ...prev, paymentStatus: nextStatus, paymentMethod: methodLabel }
          : prev
      );
      setIsProcessingPayment(false);
      showToast(
        methodLabel === 'Pagar na Retirada'
          ? 'Reserva confirmada! Pagamento será realizado na retirada.'
          : 'Pagamento PIX aprovado! Comprovante gerado.'
      );
    }, 700);
  };

  // Cliente publica relato após o serviço (sem necessidade do ADM)
  const handleSubmitClientReview = (post: CompletedServicePost) => {
    const updatedConfig: SiteConfig = {
      ...siteConfig,
      completedServices: [post, ...siteConfig.completedServices]
    };
    setSiteConfig(updatedConfig);
    saveStoredConfig(updatedConfig);

    setOrders((prev) =>
      prev.map((order) =>
        order.code === post.orderCode
          ? { ...order, reviewed: true, tipAmount: post.tipAmount }
          : order
      )
    );

    showToast(
      post.tipAmount > 0
        ? `Relato publicado! Obrigado pela avaliação e pela gorjeta de R$ ${post.tipAmount},00!`
        : 'Relato publicado com sucesso! Obrigado pela avaliação.'
    );
  };

  const handleDeleteCompletedService = (id: string) => {
    if (!isFullAdmin) return;
    const updated: SiteConfig = {
      ...siteConfig,
      completedServices: siteConfig.completedServices.filter((p) => p.id !== id)
    };
    setSiteConfig(updated);
    saveStoredConfig(updated);
    showToast('Registro removido da galeria.');
  };

  const activeTrackedOrder = orders.find((o) => o.code === trackedOrderCode) || orders[0] || null;
  const eligibleReviewOrders = useMemo(
    () => orders.filter((o) => o.currentStep === 5 && !o.reviewed),
    [orders]
  );

  const activePaymentOrder =
    orders.find((o) => o.code === selectedOrderForPayment?.code) ||
    orders.find((o) => o.paymentStatus === 'pending') ||
    orders[0] ||
    null;

  const pixPayload = useMemo(() => {
    if (!activePaymentOrder || !siteConfig.business.pixKey.trim()) return '';
    return buildPixPayload({
      pixKey: siteConfig.business.pixKey,
      merchantName: siteConfig.business.pixMerchantName,
      city: siteConfig.business.pixCity || 'BRASIL',
      amount: activePaymentOrder.totalPrice,
      txId: activePaymentOrder.code
    });
  }, [activePaymentOrder, siteConfig.business]);

  const copyPixCode = () => {
    if (!pixPayload) return;
    void copyToClipboard(pixPayload);
    setCopiedPix(true);
    showToast('Código PIX Copia e Cola copiado para a área de transferência!');
    setTimeout(() => setCopiedPix(false), 3000);
  };

  const handleSaveSiteConfig = (updated: SiteConfig) => {
    if (!isFullAdmin) return;
    setSiteConfig(updated);
    saveStoredConfig(updated);
    showToast('Configurações do site atualizadas com sucesso!');
  };

  const handleResetSiteConfig = () => {
    if (!isFullAdmin) return;
    clearStoredConfig();
    setSiteConfig(DEFAULT_SITE_CONFIG);
    setOrders([]);
    setCustomers([]);
    setLoyaltyStamps(0);
    showToast('Todos os dados foram limpos.');
  };

  const handleSelectTheme = (theme: SiteThemeId) => {
    if (!isFullAdmin) return;
    const updated: SiteConfig = {
      ...siteConfig,
      appearance: {
        ...siteConfig.appearance,
        theme
      }
    };
    handleSaveSiteConfig(updated);
    showToast(
      theme === 'natal-vermelho'
        ? 'Tema Natal Vermelho aplicado em todo o site!'
        : 'Tema Azul Elétrico aplicado em todo o site!'
    );
  };

  const handleAddEmployee = async (data: {
    name: string;
    username: string;
    password: string;
  }): Promise<boolean> => {
    if (!isFullAdmin) return false;
    const cleanUser = normalizeStaffUsername(data.username);
    if (staffAccounts.some((emp) => normalizeStaffUsername(emp.username) === cleanUser)) {
      showToast('Já existe um funcionário com este login.', 'error');
      return false;
    }

    const { salt, hash } = await hashStaffPassword(data.password);
    const created: StaffAccount = {
      id: `func-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: data.name.trim(),
      username: cleanUser,
      passwordSalt: salt,
      passwordHash: hash,
      active: true,
      createdAt: new Date().toISOString()
    };

    setStaffAccounts((prev) => [created, ...prev]);
    showToast(`Funcionário ${created.name} (@${created.username}) cadastrado!`);
    return true;
  };

  const handleToggleEmployeeActive = (id: string) => {
    if (!isFullAdmin) return;
    const target = staffAccounts.find((e) => e.id === id);
    if (!target) return;
    const nextActive = !target.active;
    setStaffAccounts((prev) =>
      prev.map((emp) => (emp.id === id ? { ...emp, active: nextActive } : emp))
    );
    showToast(
      nextActive
        ? `Acesso de ${target.name} liberado.`
        : `Acesso de ${target.name} bloqueado.`
    );
  };

  const handleResetEmployeePassword = async (
    id: string,
    newPassword: string
  ): Promise<boolean> => {
    if (!isFullAdmin || newPassword.length < 4) return false;
    const target = staffAccounts.find((e) => e.id === id);
    if (!target) return false;

    const { salt, hash } = await hashStaffPassword(newPassword);
    setStaffAccounts((prev) =>
      prev.map((emp) =>
        emp.id === id ? { ...emp, passwordSalt: salt, passwordHash: hash } : emp
      )
    );
    showToast(`Senha de ${target.name} atualizada com sucesso!`);
    return true;
  };

  const handleDeleteEmployee = (id: string) => {
    if (!isFullAdmin) return;
    setStaffAccounts((prev) => prev.filter((emp) => emp.id !== id));
    showToast('Funcionário removido do sistema.');
  };

  const handleAddFinanceEntry = (data: {
    type: FinanceEntryType;
    description: string;
    category: string;
    amount: number;
    date: string;
    paymentMethod: string;
  }) => {
    if (!isFullAdmin) return;
    const entry: FinanceEntry = {
      id: `fin-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: data.type,
      description: data.description,
      category: data.category,
      amount: data.amount,
      date: data.date,
      paymentMethod: data.paymentMethod,
      createdAt: new Date().toISOString()
    };
    setFinanceEntries((prev) => [entry, ...prev]);
    showToast(
      data.type === 'ganho'
        ? 'Ganho extra registrado no fluxo financeiro!'
        : data.type === 'despesa'
        ? 'Despesa registrada no fluxo financeiro!'
        : 'Perda registrada no balanço financeiro.'
    );
  };

  const handleDeleteFinanceEntry = (id: string) => {
    if (!isFullAdmin) return;
    setFinanceEntries((prev) => prev.filter((item) => item.id !== id));
    showToast('Lançamento financeiro removido.');
  };

  const handleUnlockPanel = (session: PanelSession) => {
    savePanelSession(session, staffAccounts);
    setPanelSession(session);
    if (session.role === 'staff') {
      setAdminSubTab('atendimentos');
      showToast(`Bem-vindo, ${session.displayName}! Acesso liberado para Atendimentos & Clientes.`);
    } else {
      setShowSiteEditor(true);
      showToast('Painel ADM desbloqueado com sucesso!');
    }
  };

  const handleLockPanel = () => {
    savePanelSession(null);
    setPanelSession(null);
    showToast('Sessão encerrada e painel bloqueado.');
  };

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'inicio', label: 'Início' },
    { id: 'servicos', label: 'Carros & Motos' },
    { id: 'feitos', label: 'Serviços Feitos' },
    { id: 'agendar', label: 'Agendar' },
    { id: 'acompanhar', label: 'Acompanhar' },
    { id: 'painel', label: 'Painel & Editor' }
  ];

  const handleSelectNavTab = (tabId: NavTab) => {
    if (tabId === 'agendar' && bookingStep === 4) {
      setBookingStep(1);
    }
    setActiveTab(tabId);
  };

  const homeServices = siteConfig.services.filter((s) => s.category === homeCategory);
  const catalogVehicleTypes = siteConfig.vehicleTypes.filter(
    (v) => v.category === catalogCategory
  );
  const catalogServices = siteConfig.services.filter((s) => s.category === catalogCategory);
  const bookingVehicleTypes = siteConfig.vehicleTypes.filter(
    (v) => v.category === bookingData.category
  );
  const bookingServices = siteConfig.services.filter(
    (s) => s.category === bookingData.category
  );

  const carroServices = siteConfig.services.filter((s) => s.category === 'carro');
  const motoServices = siteConfig.services.filter((s) => s.category === 'moto');

  const whatsappStatusUrl =
    activeTrackedOrder && siteConfig.business.whatsappDigits
      ? `https://wa.me/${siteConfig.business.whatsappDigits}?text=${encodeURIComponent(
          `Olá! Gostaria de acompanhar meu pedido ${activeTrackedOrder.code} (${activeTrackedOrder.vehicleModel} - ${activeTrackedOrder.plate}). Status atual: ${
            WASH_STEPS[activeTrackedOrder.currentStep - 1].title
          }.`
        )}`
      : '#';

  const averageRatingFromPosts = useMemo(() => {
    if (siteConfig.completedServices.length === 0) return null;
    const sum = siteConfig.completedServices.reduce((acc, p) => acc + p.rating, 0);
    return (sum / siteConfig.completedServices.length).toFixed(1);
  }, [siteConfig.completedServices]);

  return (
    <div className="relative min-h-[100dvh] bg-[#040203] text-slate-100 font-sans selection:bg-red-600 selection:text-white flex flex-col overflow-x-clip pb-[env(safe-area-inset-bottom)]">
      {/* ==================== FUNDO FIXO DO TEMA ATUAL ==================== */}
      <DarkBlueBackground
        imageUrl={logoUrl}
        opacity={siteConfig.appearance.backgroundOpacity}
        theme={activeTheme}
      />
      <ChristmasSnowOverlay theme={activeTheme} />

      {/* ==================== TELA DE ABERTURA ==================== */}
      {showSplash && (
        <SplashScreen
          logoUrl={logoUrl}
          nameFirst={siteConfig.business.nameFirst}
          nameHighlight={siteConfig.business.nameHighlight}
          badgeText={siteConfig.business.heroBadge}
          progress={splashProgress}
          exiting={splashExiting}
          theme={activeTheme}
          onDismiss={() => handleDismissSplash(true)}
        />
      )}

      {/* BOTÃO FLUTUANTE DE SOM NATALINO (VISÍVEL DESDE A TELA DE ABERTURA) */}
      <button
        type="button"
        data-music-toggle="true"
        onClick={handleToggleChristmasMusic}
        aria-label={isMusicPlaying ? 'Silenciar som natalino' : 'Tocar som natalino'}
        className={`fixed bottom-4 left-4 ${showSplash ? 'z-[60]' : 'z-40'} mb-[env(safe-area-inset-bottom)] px-3.5 py-2.5 rounded-full border backdrop-blur-xl text-xs font-extrabold flex items-center gap-2 transition-all shadow-xl cursor-pointer ${
          isMusicPlaying
            ? 'bg-[#220A0F]/95 border-red-400/75 text-red-300 shadow-[0_0_22px_rgba(220,38,38,0.45)]'
            : 'bg-[#0D0507]/90 border-red-900/70 text-slate-200 hover:border-red-400/60 hover:text-white'
        }`}
      >
        {isMusicPlaying ? (
          <Volume2 className="w-4 h-4 text-red-400 animate-pulse shrink-0" />
        ) : (
          <Music className="w-4 h-4 text-amber-300 shrink-0" />
        )}
        <span>{isMusicPlaying ? 'Som Natalino: Tocando' : 'Som Natalino'}</span>
        {isMusicPlaying && <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
      </button>

      {/* NOTIFICAÇÃO TOAST */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-md z-50 pb-[env(safe-area-inset-bottom)] animate-bounce">
          <div
            className={`flex items-center gap-3 px-5 py-3.5 rounded-xl border shadow-2xl backdrop-blur-md ${
              toast.type === 'error'
                ? 'bg-slate-950/95 border-red-500/70 text-red-200'
                : 'bg-[#0D0507]/95 border-red-500/70 text-white shadow-[0_0_25px_rgba(220,38,38,0.35)]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
            )}
            <span className="text-sm font-medium">{toast.message}</span>
          </div>
        </div>
      )}

      {/* NAVBAR FIXA */}
      <header className="sticky top-0 z-40 bg-[#040203]/85 backdrop-blur-xl border-b border-red-950/80 pt-[env(safe-area-inset-top)]">
        <ChristmasLightsBanner theme={activeTheme} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('inicio')}
            className="flex items-center gap-3 text-left focus:outline-none group cursor-pointer shrink-0"
          >
            <FaroWolfBadge src={logoUrl} size="sm" />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-lg sm:text-xl tracking-wider uppercase bg-gradient-to-r from-white via-amber-100 to-red-400 bg-clip-text text-transparent">
                  {siteConfig.business.nameFirst}
                </span>
              </div>
              <span className="block text-xs font-extrabold tracking-[0.22em] text-red-500 uppercase -mt-1">
                {siteConfig.business.nameHighlight}
              </span>
            </div>
          </button>

          <nav className="hidden xl:flex items-center gap-1 bg-[#0D0507]/90 p-1.5 rounded-full border border-red-950">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => handleSelectNavTab(item.id)}
                  className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_18px_rgba(220,38,38,0.55)]'
                      : 'text-slate-400 hover:text-white hover:bg-red-950/50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setBookingStep(1);
                setActiveTab('agendar');
              }}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition-all shadow-[0_0_22px_rgba(220,38,38,0.45)] cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-current text-amber-300" />
              Agendar Agora
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2.5 rounded-xl bg-[#0D0507] border border-red-950 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Abrir menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="xl:hidden bg-[#0D0507] border-b border-red-950 px-4 pt-3 pb-5 space-y-2">
            {navItems.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  handleSelectNavTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-4 py-3 rounded-xl font-semibold text-sm flex items-center justify-between ${
                  activeTab === item.id
                    ? 'bg-red-600/20 text-red-300 border border-red-500/40'
                    : 'text-slate-300 hover:bg-red-950/40'
                }`}
              >
                {item.label}
                <ChevronRight className="w-4 h-4" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setBookingStep(1);
                setActiveTab('agendar');
                setMobileMenuOpen(false);
              }}
              className="w-full mt-2 py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-red-700 to-red-500 text-white flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4 fill-current text-amber-300" />
              Agendar Agora
            </button>
          </div>
        )}
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="relative z-10 flex-1">
        {/* ==================== SEÇÃO: INÍCIO ==================== */}
        {activeTab === 'inicio' && (
          <div>
            <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-red-950/70">
              <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-600/20 rounded-full blur-[130px] pointer-events-none" />
              <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-amber-500/15 rounded-full blur-[130px] pointer-events-none" />

              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="grid lg:grid-cols-12 gap-12 items-center">
                  <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0D0507]/90 border border-red-500/50 text-amber-200 text-xs font-bold uppercase tracking-wider shadow-[0_0_18px_rgba(220,38,38,0.28)]">
                      <Sparkles className="w-3.5 h-3.5 text-red-400" />
                      {siteConfig.business.heroBadge}
                    </div>

                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
                      {siteConfig.business.heroTitlePrefix}{' '}
                      <span className="bg-gradient-to-r from-red-500 via-red-400 to-amber-300 bg-clip-text text-transparent">
                        {siteConfig.business.heroTitleHighlight}
                      </span>{' '}
                      {siteConfig.business.heroTitleSuffix}
                    </h1>

                    <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                      No{' '}
                      <strong className="text-white">
                        {siteConfig.business.nameFirst} {siteConfig.business.nameHighlight}
                      </strong>
                      , {siteConfig.business.heroDescription}
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setBookingStep(1);
                          setActiveTab('agendar');
                        }}
                        className="w-full sm:w-auto px-8 py-4 rounded-xl font-extrabold text-base bg-gradient-to-r from-red-700 via-red-600 to-red-500 hover:brightness-110 text-white transition-all shadow-[0_0_32px_rgba(220,38,38,0.5)] flex items-center justify-center gap-2.5 cursor-pointer"
                      >
                        <Calendar className="w-5 h-5" />
                        Agendar Carro ou Moto
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('feitos')}
                        className="w-full sm:w-auto px-8 py-4 rounded-xl font-bold text-base bg-[#0D0507]/90 hover:bg-[#1A080C] text-white border border-red-900/70 hover:border-red-400/60 transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                      >
                        <Camera className="w-5 h-5 text-red-400" />
                        Ver Serviços Feitos
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-4 pt-6 border-t border-red-950/80 max-w-xl mx-auto lg:mx-0">
                      <div>
                        <div className="flex items-center justify-center lg:justify-start gap-1 text-2xl sm:text-3xl font-black text-white">
                          {averageRatingFromPosts ?? siteConfig.business.ratingScore}{' '}
                          <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 mt-0.5">Avaliação média</p>
                      </div>
                      <div>
                        <div className="text-2xl sm:text-3xl font-black text-white">
                          {siteConfig.business.carsServed || siteConfig.completedServices.length}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                          Veículos atendidos
                        </p>
                      </div>
                      <div>
                        <div className="text-2xl sm:text-3xl font-black text-red-400">100%</div>
                        <p className="text-xs sm:text-sm text-slate-400 mt-0.5">Hora marcada</p>
                      </div>
                    </div>
                  </div>

                  {/* Logo Principal Flutuando Sem Fundo/Bordas + Painel Rápido */}
                  <div className="lg:col-span-5 flex flex-col items-center space-y-5">
                    <div className="relative flex flex-col items-center text-center">
                      <div
                        className="absolute inset-4 rounded-full bg-red-600/20 blur-[70px] pointer-events-none"
                        aria-hidden="true"
                      />
                      <span className="relative z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-400/50 text-amber-200 text-[11px] font-extrabold uppercase tracking-wider mb-2">
                        <Snowflake className="w-3.5 h-3.5 text-red-400" />
                        Edição Especial de Natal
                      </span>
                      <FaroWolfBadge src={logoUrl} size="xl" />
                    </div>

                    <div className="w-full relative bg-gradient-to-b from-[#1A080C]/85 via-[#110508]/90 to-[#090305]/95 backdrop-blur-xl rounded-3xl p-5 sm:p-6 border border-red-500/35 shadow-[0_0_45px_rgba(220,38,38,0.22)]">
                      <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-red-600 via-amber-300 to-red-600" />

                      {activeTrackedOrder ? (
                        <div className="bg-[#040203]/90 rounded-2xl p-4 border border-red-950">
                          <div className="flex items-center justify-between text-xs mb-3">
                            <span className="flex items-center gap-1.5 font-bold text-red-400">
                              <span className="w-2 h-2 rounded-full bg-red-400 animate-ping" />
                              BOX EM OPERAÇÃO
                            </span>
                            <span className="text-slate-400 font-mono">{activeTrackedOrder.code}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-white">
                                {activeTrackedOrder.vehicleModel}
                              </p>
                              <p className="text-xs text-slate-400">
                                Etapa {activeTrackedOrder.currentStep}:{' '}
                                {WASH_STEPS[activeTrackedOrder.currentStep - 1].title}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTab('acompanhar')}
                              className="px-3 py-1.5 rounded-lg bg-red-600/20 text-red-300 border border-red-500/40 text-xs font-bold hover:bg-red-600 hover:text-white transition cursor-pointer shrink-0"
                            >
                              Ver ao vivo
                            </button>
                          </div>
                          <div className="w-full bg-red-950/60 h-2 rounded-full mt-3 overflow-hidden">
                            <div
                              className="bg-gradient-to-r from-red-700 via-red-500 to-amber-400 h-full rounded-full transition-all duration-500"
                              style={{ width: `${(activeTrackedOrder.currentStep / 5) * 100}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="bg-[#040203]/90 rounded-2xl p-4 border border-red-950 text-center space-y-1.5">
                          <p className="text-xs font-bold text-red-400 uppercase tracking-wider">
                            Box Disponível
                          </p>
                          <p className="text-xs text-slate-400">
                            Nenhum veículo em atendimento no momento.
                          </p>
                        </div>
                      )}

                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            handleSwitchCatalogCategory('carro');
                            setActiveTab('servicos');
                          }}
                          className="p-3 rounded-xl bg-[#0D0507] hover:bg-[#1A080C] border border-red-950 text-left transition group cursor-pointer"
                        >
                          <Car className="w-5 h-5 text-red-400 mb-1.5 group-hover:scale-110 transition-transform" />
                          <p className="text-xs font-bold text-white">Pacotes Carros</p>
                          <p className="text-[11px] text-slate-400">
                            {carroServices.length > 0
                              ? `A partir de R$ ${Math.min(...carroServices.map((s) => s.basePrice))}`
                              : 'Configurar no ADM'}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleSwitchCatalogCategory('moto');
                            setActiveTab('servicos');
                          }}
                          className="p-3 rounded-xl bg-[#0D0507] hover:bg-[#1A080C] border border-red-950 text-left transition group cursor-pointer"
                        >
                          <Bike className="w-5 h-5 text-amber-300 mb-1.5 group-hover:scale-110 transition-transform" />
                          <p className="text-xs font-bold text-white">Pacotes Motos</p>
                          <p className="text-[11px] text-slate-400">
                            {motoServices.length > 0
                              ? `A partir de R$ ${Math.min(...motoServices.map((s) => s.basePrice))}`
                              : 'Configurar no ADM'}
                          </p>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* RESUMO DE SERVIÇOS POR CATEGORIA (CARROS & MOTOS) */}
            <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-red-400">
                    Nossos Pacotes
                  </span>
                  <h2 className="text-3xl font-black text-white mt-1">
                    Lavagem técnica para Carros & Motos
                  </h2>
                </div>

                <div className="inline-flex p-1 rounded-full bg-[#0D0507] border border-red-950 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setHomeCategory('carro')}
                    className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      homeCategory === 'carro'
                        ? 'bg-gradient-to-r from-red-700 to-red-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Car className="w-4 h-4" />
                    Carros
                  </button>
                  <button
                    type="button"
                    onClick={() => setHomeCategory('moto')}
                    className={`px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      homeCategory === 'moto'
                        ? 'bg-gradient-to-r from-red-700 to-red-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Bike className="w-4 h-4" />
                    Motos
                  </button>
                </div>
              </div>

              {homeServices.length === 0 ? (
                <div className="bg-[#0D0507]/90 rounded-3xl p-8 border border-red-950 text-center space-y-4">
                  <p className="text-sm text-slate-300">
                    Nenhum pacote de{' '}
                    <strong className="text-red-400">
                      {homeCategory === 'moto' ? 'Motos' : 'Carros'}
                    </strong>{' '}
                    cadastrado ainda.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSiteEditor(true);
                      setAdminSubTab('editor');
                      setActiveTab('painel');
                    }}
                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Cadastrar Serviços no Painel ADM
                  </button>
                </div>
              ) : (
                <div
                  className={`grid gap-6 ${
                    homeServices.length === 3
                      ? 'md:grid-cols-3'
                      : 'md:grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  {homeServices.map((service) => (
                    <div
                      key={service.id}
                      className={`relative rounded-2xl p-6 flex flex-col justify-between transition-all hover:-translate-y-1 backdrop-blur-md ${
                        service.popular
                          ? 'bg-gradient-to-b from-[#220A0F]/95 to-[#0D0507]/95 border-2 border-red-500 shadow-[0_0_32px_rgba(220,38,38,0.28)]'
                          : 'bg-[#0D0507]/90 border border-red-950 hover:border-red-800/70'
                      }`}
                    >
                      {service.popular && (
                        <span className="absolute -top-3 right-4 px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-gradient-to-r from-red-600 to-amber-400 text-[#040203]">
                          Mais Pedido
                        </span>
                      )}
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-red-400" />
                            {service.duration}
                          </span>
                          <span className="uppercase text-[10px] font-bold text-red-400">
                            {service.category === 'moto' ? 'Moto' : 'Carro'}
                          </span>
                        </div>
                        <h3 className="text-lg font-bold text-white">{service.name}</h3>
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          {service.description}
                        </p>
                        <div className="mt-4 pt-4 border-t border-red-950/80">
                          <span className="text-xs text-slate-400">A partir de</span>
                          <div className="text-2xl font-black text-white">
                            R$ {service.basePrice}
                            <span className="text-xs font-normal text-slate-400">,00</span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleSelectServiceFromCatalog(service.id, service.category)
                        }
                        className="mt-6 w-full py-2.5 rounded-xl font-bold text-sm bg-[#1A080C] hover:bg-red-600 border border-red-900/50 text-white transition-colors cursor-pointer"
                      >
                        Agendar Este
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* CONSULTA VIP DO FARO (ABAIXO DE NOSSOS PACOTES) */}
            <section className="pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <VipLoyaltyCard
                customers={customers}
                fallbackStamps={loyaltyStamps}
                loyaltyGoal={siteConfig.business.loyaltyGoal}
                loyaltyReward={siteConfig.business.loyaltyReward}
                businessNameFirst={siteConfig.business.nameFirst}
                businessNameHighlight={siteConfig.business.nameHighlight}
                badgeLabel={`Consulta VIP ${siteConfig.business.nameHighlight} • Clube Fidelidade`}
                title={`Consulta VIP ${siteConfig.business.nameHighlight}`}
                onBookNow={() => {
                  setBookingStep(1);
                  setActiveTab('agendar');
                }}
              />
            </section>

            {/* DESTAQUE DE SERVIÇOS FEITOS (SOMENTE RELATOS REAIS PÓS-SERVIÇO) */}
            <section className="py-16 bg-[#090305]/80 backdrop-blur-md border-t border-red-950/70">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-red-400">
                      Avaliações Pós-Serviço
                    </span>
                    <h2 className="text-3xl font-black text-white mt-1">
                      Serviços Feitos & Relatos Reais
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('feitos')}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-red-400 hover:underline cursor-pointer"
                  >
                    Ver relatos completos
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {siteConfig.completedServices.length === 0 ? (
                  <div className="bg-[#0D0507]/90 rounded-2xl p-8 border border-red-950 text-center text-sm text-slate-400">
                    Nenhum relato publicado ainda. Após a conclusão do serviço, o próprio cliente pode deixar sua avaliação, foto e gorjeta opcional.
                  </div>
                ) : (
                  <div className="grid md:grid-cols-3 gap-6">
                    {siteConfig.completedServices.slice(0, 3).map((post) => (
                      <div
                        key={post.id}
                        className="bg-[#0D0507]/95 rounded-2xl border border-red-950 overflow-hidden flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative aspect-[16/10] bg-[#040203]">
                            <img
                              src={sanitizeImageSrc(post.imageUrl, logoUrl)}
                              alt={post.vehicleModel}
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#040203]/90 border border-red-400/50 text-red-300 text-[10px] font-extrabold uppercase">
                              {post.category === 'moto' ? 'Moto' : 'Carro'}
                            </span>
                          </div>
                          <div className="p-5 space-y-2.5">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-red-400">{post.serviceName}</span>
                              <span className="text-slate-500">{post.dateLabel}</span>
                            </div>
                            <h3 className="font-black text-white text-base">{post.vehicleModel}</h3>
                            <p className="text-xs text-slate-300 leading-relaxed flex items-start gap-2">
                              <MessageSquareQuote className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                              <span>"{post.testimonial}"</span>
                            </p>
                          </div>
                        </div>
                        <div className="px-5 pb-4 pt-2 border-t border-red-950/60 flex items-center justify-between text-xs">
                          <span className="font-bold text-white">{post.customerName}</span>
                          <div className="flex items-center gap-2">
                            {post.tipAmount > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-300">
                                <HeartHandshake className="w-3 h-3" />
                                R$ {post.tipAmount}
                              </span>
                            )}
                            <div className="flex items-center gap-0.5 text-amber-400">
                              {Array.from({ length: post.rating }).map((_, idx) => (
                                <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* ==================== SEÇÃO: CATÁLOGO CARROS & MOTOS ==================== */}
        {activeTab === 'servicos' && (
          <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-red-400">
                Tabela Dinâmica por Categoria & Porte
              </span>
              <h1 className="text-3xl sm:text-4xl font-black text-white mt-2">
                Serviços para Carros & Motos
              </h1>
              <p className="text-slate-300 text-sm sm:text-base mt-2">
                Escolha a categoria abaixo e selecione o porte do veículo para visualizar os valores exatos.
              </p>

              <div className="mt-6 inline-flex p-1.5 rounded-2xl bg-[#0D0507] border border-red-950 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSwitchCatalogCategory('carro')}
                  className={`px-6 py-3 rounded-xl text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                    catalogCategory === 'carro'
                      ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_20px_rgba(220,38,38,0.45)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Car className="w-5 h-5" />
                  Categoria Carros
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchCatalogCategory('moto')}
                  className={`px-6 py-3 rounded-xl text-sm font-extrabold flex items-center gap-2 transition cursor-pointer ${
                    catalogCategory === 'moto'
                      ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_20px_rgba(220,38,38,0.45)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Bike className="w-5 h-5" />
                  Categoria Motos
                </button>
              </div>
            </div>

            <div
              className={`grid gap-3 sm:gap-4 mb-12 ${
                catalogVehicleTypes.length === 3
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : 'grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {catalogVehicleTypes.map((v) => {
                const isSelected = selectedVehicleType === v.id;
                const Icon = v.category === 'moto' ? Bike : Car;
                return (
                  <button
                    type="button"
                    key={v.id}
                    onClick={() => setSelectedVehicleType(v.id)}
                    className={`p-4 rounded-2xl border text-left transition-all cursor-pointer backdrop-blur-md ${
                      isSelected
                        ? 'bg-[#220A0F]/95 border-red-400 shadow-[0_0_24px_rgba(220,38,38,0.28)]'
                        : 'bg-[#0D0507]/90 border-red-950 hover:border-red-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <Icon
                        className={`w-6 h-6 ${isSelected ? 'text-red-400' : 'text-slate-400'}`}
                      />
                      {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-red-400" />}
                    </div>
                    <p className="font-bold text-white text-sm sm:text-base">{v.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{v.desc}</p>
                  </button>
                );
              })}
            </div>

            {catalogServices.length === 0 ? (
              <div className="bg-[#0D0507]/90 rounded-3xl p-10 border border-red-950 text-center space-y-4">
                <p className="text-sm text-slate-300">
                  Nenhum serviço de{' '}
                  <strong className="text-red-400">
                    {catalogCategory === 'moto' ? 'Motos' : 'Carros'}
                  </strong>{' '}
                  cadastrado ainda.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowSiteEditor(true);
                    setAdminSubTab('editor');
                    setActiveTab('painel');
                  }}
                  className="px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                >
                  Adicionar Serviços no Painel ADM
                </button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {catalogServices.map((service) => {
                  const dynamicPrice = calculatePrice(selectedVehicleType, service.id);
                  return (
                    <div
                      key={service.id}
                      className={`relative rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all backdrop-blur-md ${
                        service.popular
                          ? 'bg-gradient-to-br from-[#220A0F]/95 via-[#0D0507]/95 to-[#090305]/95 border-2 border-red-500 shadow-[0_0_38px_rgba(220,38,38,0.28)]'
                          : 'bg-[#0D0507]/90 border border-red-950'
                      }`}
                    >
                      {service.popular && (
                        <div className="absolute -top-3.5 right-6 px-4 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-red-600 to-amber-400 text-[#040203] shadow-lg">
                          Mais Pedido
                        </div>
                      )}

                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#040203] border border-red-950 text-xs font-semibold text-red-400">
                            <Clock className="w-3.5 h-3.5" />
                            Duração média: {service.duration}
                          </span>
                          <span className="text-xs font-semibold text-slate-400 uppercase">
                            {siteConfig.vehicleTypes.find((v) => v.id === selectedVehicleType)?.name}
                          </span>
                        </div>

                        <h3 className="text-2xl font-black text-white">{service.name}</h3>
                        <p className="text-sm text-slate-400 mt-1.5">{service.description}</p>

                        <ul className="mt-6 space-y-2.5">
                          {service.features.map((feat, idx) => (
                            <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
                              <CheckCircle2 className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-8 pt-6 border-t border-red-950 flex items-center justify-between gap-4">
                        <div>
                          <span className="text-xs text-slate-400 block">Valor total</span>
                          <span className="text-3xl font-black text-white">
                            R$ {dynamicPrice}
                            <span className="text-sm font-normal text-slate-400">,00</span>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleSelectServiceFromCatalog(
                              service.id,
                              service.category,
                              selectedVehicleType
                            )
                          }
                          className="px-6 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-red-700 to-red-500 hover:brightness-110 text-white transition-all shadow-[0_0_22px_rgba(220,38,38,0.4)] flex items-center gap-2 cursor-pointer"
                        >
                          Selecionar
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ==================== SEÇÃO: SERVIÇOS FEITOS (RELATO PÓS-SERVIÇO) ==================== */}
        {activeTab === 'feitos' && (
          <CompletedServicesSection
            posts={siteConfig.completedServices}
            eligibleOrders={eligibleReviewOrders}
            business={siteConfig.business}
            fallbackImageUrl={logoUrl}
            canDeletePosts={isFullAdmin}
            onSubmitClientReview={handleSubmitClientReview}
            onDeletePost={handleDeleteCompletedService}
            onNotify={showToast}
          />
        )}

        {/* ==================== SEÇÃO: AGENDAMENTO ==================== */}
        {activeTab === 'agendar' && (
          <section
            ref={bookingTopRef}
            className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24"
          >
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-red-400">
                {bookingStep === 4
                  ? 'Agendamento Confirmado • Pagamento'
                  : 'Reserva Sem Filas • Carros & Motos'}
              </span>
              <h1 className="text-3xl font-black text-white mt-1">
                {bookingStep === 4 ? 'Finalizar Pagamento da Reserva' : 'Agendar Lavagem'}
              </h1>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 mb-8">
              {[
                { num: 1, title: 'Categoria & Serviço' },
                { num: 2, title: 'Data & Horário' },
                { num: 3, title: 'Seus Dados' },
                { num: 4, title: 'Pagamento' }
              ].map((s) => {
                const active = bookingStep === s.num;
                const done = bookingStep > s.num;
                return (
                  <div
                    key={s.num}
                    className={`p-3.5 rounded-2xl border flex items-center gap-3 transition-all backdrop-blur-md ${
                      active
                        ? 'bg-[#220A0F]/95 border-red-400 text-white'
                        : done
                        ? 'bg-[#0D0507]/90 border-red-600/60 text-slate-200'
                        : 'bg-[#0D0507]/70 border-red-950 text-slate-500'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm shrink-0 ${
                        active
                          ? 'bg-red-500 text-white'
                          : done
                          ? 'bg-red-700 text-white'
                          : 'bg-red-950/60 text-slate-400'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : s.num}
                    </div>
                    <span className="text-xs sm:text-sm font-bold truncate">{s.title}</span>
                  </div>
                );
              })}
            </div>

            {bookingStep < 4 ? (
              <div className="grid lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 bg-[#0D0507]/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 border border-red-950">
                  {bookingStep === 1 && (
                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-bold text-white mb-3">
                          1. Categoria do Veículo
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => handleSwitchBookingCategory('carro')}
                            className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 font-bold text-sm transition cursor-pointer ${
                              bookingData.category === 'carro'
                                ? 'bg-gradient-to-r from-red-700 to-red-500 border-red-400 text-white shadow-[0_0_18px_rgba(220,38,38,0.4)]'
                                : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            <Car className="w-5 h-5" />
                            Carro
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSwitchBookingCategory('moto')}
                            className={`p-3.5 rounded-xl border flex items-center justify-center gap-2 font-bold text-sm transition cursor-pointer ${
                              bookingData.category === 'moto'
                                ? 'bg-gradient-to-r from-red-700 to-red-500 border-red-400 text-white shadow-[0_0_18px_rgba(220,38,38,0.4)]'
                                : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            <Bike className="w-5 h-5" />
                            Moto
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-white mb-3">
                          2. Porte {bookingData.category === 'moto' ? 'da Moto' : 'do Carro'}
                        </label>
                        <div
                          className={`grid gap-2.5 ${
                            bookingVehicleTypes.length === 3
                              ? 'grid-cols-1 sm:grid-cols-3'
                              : 'grid-cols-2 sm:grid-cols-4'
                          }`}
                        >
                          {bookingVehicleTypes.map((v) => (
                            <button
                              type="button"
                              key={v.id}
                              onClick={() =>
                                setBookingData((prev) => ({ ...prev, vehicleType: v.id }))
                              }
                              className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                                bookingData.vehicleType === v.id
                                  ? 'bg-[#220A0F] border-red-400 text-white'
                                  : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                              }`}
                            >
                              <p className="font-bold text-xs sm:text-sm">{v.name.split('/')[0]}</p>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                            Modelo {bookingData.category === 'moto' ? 'da Moto' : 'do Carro'} *
                          </label>
                          <input
                            type="text"
                            placeholder={
                              bookingData.category === 'moto'
                                ? 'Informe o modelo da moto'
                                : 'Informe o modelo do carro'
                            }
                            value={bookingData.vehicleModel}
                            onChange={(e) =>
                              setBookingData((prev) => ({ ...prev, vehicleModel: e.target.value }))
                            }
                            className="w-full px-4 py-3 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-white text-sm"
                          />
                          {formErrors.vehicleModel && (
                            <p className="text-xs text-amber-300 mt-1">{formErrors.vehicleModel}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                            Placa do Veículo *
                          </label>
                          <input
                            type="text"
                            maxLength={8}
                            placeholder="ABC-1D23"
                            value={bookingData.plate}
                            onChange={(e) =>
                              setBookingData((prev) => ({
                                ...prev,
                                plate: e.target.value.toUpperCase()
                              }))
                            }
                            className="w-full px-4 py-3 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-white text-sm uppercase font-mono"
                          />
                          {formErrors.plate && (
                            <p className="text-xs text-amber-300 mt-1">{formErrors.plate}</p>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-white mb-3">
                          3. Escolha o Pacote de Lavagem
                        </label>
                        {bookingServices.length === 0 ? (
                          <div className="p-4 rounded-xl bg-[#040203] border border-red-950 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-3">
                            <span>
                              Nenhum pacote cadastrado para{' '}
                              <strong className="text-white">
                                {bookingData.category === 'moto' ? 'Motos' : 'Carros'}
                              </strong>
                              .
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setShowSiteEditor(true);
                                setAdminSubTab('editor');
                                setActiveTab('painel');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                            >
                              Cadastrar no Painel ADM
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {bookingServices.map((s) => {
                              const price = calculatePrice(bookingData.vehicleType, s.id);
                              const selected = bookingData.serviceId === s.id;
                              return (
                                <button
                                  type="button"
                                  key={s.id}
                                  onClick={() =>
                                    setBookingData((prev) => ({ ...prev, serviceId: s.id }))
                                  }
                                  className={`w-full p-4 rounded-xl border text-left flex items-center justify-between transition cursor-pointer ${
                                    selected
                                      ? 'bg-[#220A0F] border-red-400'
                                      : 'bg-[#040203] border-red-950 hover:border-red-800'
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-white text-sm sm:text-base">
                                        {s.name}
                                      </span>
                                      {s.popular && (
                                        <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-red-600 text-white">
                                          Top
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-400 mt-0.5">{s.duration}</p>
                                  </div>
                                  <span className="font-black text-lg text-amber-300">
                                    R$ {price}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {formErrors.serviceId && (
                          <p className="text-xs text-amber-300 mt-1">{formErrors.serviceId}</p>
                        )}
                      </div>

                      <div className="pt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={handleNextBookingStep}
                          className="px-7 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition flex items-center gap-2 cursor-pointer"
                        >
                          Escolher Data e Horário
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {bookingStep === 2 && (
                    <div className="space-y-6">
                      <div>
                        <label className="block text-sm font-bold text-white mb-3">
                          Selecione o Dia
                        </label>
                        <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                          {daysList.map((d) => {
                            const selected = bookingData.date === d.fullDate;
                            return (
                              <button
                                type="button"
                                key={d.fullDate}
                                onClick={() =>
                                  setBookingData((prev) => ({ ...prev, date: d.fullDate }))
                                }
                                className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                                  selected
                                    ? 'bg-gradient-to-b from-red-600 to-red-800 border-red-400 text-white shadow-[0_0_16px_rgba(220,38,38,0.45)]'
                                    : 'bg-[#040203] border-red-950 text-slate-300 hover:border-red-800'
                                }`}
                              >
                                <span className="block text-[11px] uppercase font-semibold opacity-80">
                                  {d.dayName}
                                </span>
                                <span className="block text-xl font-black my-0.5">{d.dayNumber}</span>
                                <span className="block text-[11px] opacity-80">{d.month}</span>
                              </button>
                            );
                          })}
                        </div>
                        {formErrors.date && (
                          <p className="text-xs text-amber-300 mt-2">{formErrors.date}</p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <label className="block text-sm font-bold text-white">
                            Horários Disponíveis
                          </label>
                          <div className="flex items-center gap-3 text-xs">
                            <span className="flex items-center gap-1 text-slate-300">
                              <span className="w-2.5 h-2.5 rounded-full bg-red-400" /> Livre
                            </span>
                            <span className="flex items-center gap-1 text-slate-500">
                              <span className="w-2.5 h-2.5 rounded-full bg-slate-800" /> Lotado
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {siteConfig.timeSlots.map((slot) => {
                            const selected = bookingData.time === slot.time;
                            return (
                              <button
                                type="button"
                                disabled={slot.busy}
                                key={slot.time}
                                onClick={() =>
                                  setBookingData((prev) => ({ ...prev, time: slot.time }))
                                }
                                className={`p-3.5 rounded-xl border font-bold text-sm flex items-center justify-between transition ${
                                  slot.busy
                                    ? 'bg-[#040203]/60 border-red-950/40 text-slate-600 cursor-not-allowed line-through'
                                    : selected
                                    ? 'bg-[#220A0F] border-red-400 text-white shadow-[0_0_15px_rgba(220,38,38,0.28)] cursor-pointer'
                                    : 'bg-[#040203] border-red-950 text-slate-200 hover:border-red-800 cursor-pointer'
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <Clock className="w-4 h-4 text-red-400" />
                                  {slot.time}
                                </span>
                                <span className="text-[11px] uppercase">
                                  {slot.busy ? 'Ocupado' : 'Livre'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {siteConfig.timeSlots.every((slot) => slot.busy) && (
                          <p className="text-xs text-amber-300 mt-2">
                            Todos os horários estão ocupados no momento. Libere um horário no Painel ADM.
                          </p>
                        )}
                        {formErrors.time && (
                          <p className="text-xs text-amber-300 mt-2">{formErrors.time}</p>
                        )}
                      </div>

                      <div className="pt-4 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setBookingStep(1)}
                          className="px-5 py-3 rounded-xl font-bold text-sm bg-[#1A080C] hover:bg-red-950 border border-red-900/50 text-white flex items-center gap-1.5 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          Voltar
                        </button>

                        <button
                          type="button"
                          onClick={handleNextBookingStep}
                          className="px-7 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition flex items-center gap-2 cursor-pointer"
                        >
                          Continuar
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {bookingStep === 3 && (
                    <form onSubmit={handleConfirmBooking} className="space-y-6">
                      <div className="grid sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                            Seu Nome Completo *
                          </label>
                          <input
                            type="text"
                            placeholder="Seu nome completo"
                            value={bookingData.customerName}
                            onChange={(e) =>
                              setBookingData((prev) => ({ ...prev, customerName: e.target.value }))
                            }
                            className="w-full px-4 py-3 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-white text-sm"
                          />
                          {formErrors.customerName && (
                            <p className="text-xs text-amber-300 mt-1">{formErrors.customerName}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                            CPF (Fidelidade)
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={14}
                            placeholder="000.000.000-00"
                            value={bookingData.customerCpf}
                            onChange={(e) =>
                              setBookingData((prev) => ({
                                ...prev,
                                customerCpf: formatCpf(e.target.value)
                              }))
                            }
                            className="w-full px-4 py-3 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-white text-sm font-mono"
                          />
                          {formErrors.customerCpf && (
                            <p className="text-xs text-amber-300 mt-1">{formErrors.customerCpf}</p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                            WhatsApp para Notificações *
                          </label>
                          <input
                            type="tel"
                            placeholder="(00) 00000-0000"
                            value={bookingData.customerPhone}
                            onChange={(e) =>
                              setBookingData((prev) => ({
                                ...prev,
                                customerPhone: e.target.value
                              }))
                            }
                            className="w-full px-4 py-3 rounded-xl bg-[#040203] border border-red-900/60 focus:border-red-400 focus:outline-none text-white text-sm"
                          />
                          {formErrors.customerPhone && (
                            <p className="text-xs text-amber-300 mt-1">{formErrors.customerPhone}</p>
                          )}
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#040203] border border-red-600/40 text-xs text-slate-300 flex items-start gap-3">
                        <MessageSquare className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        <p>
                          Seu cadastro fica vinculado à sua <strong>placa</strong> para acumular selos: ao completar{' '}
                          <strong>{siteConfig.business.loyaltyGoal} lavagens</strong>, você ganha{' '}
                          <strong className="text-amber-300">{siteConfig.business.loyaltyReward}</strong>!
                        </p>
                      </div>

                      <div className="pt-4 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setBookingStep(2)}
                          className="px-5 py-3 rounded-xl font-bold text-sm bg-[#1A080C] hover:bg-red-950 border border-red-900/50 text-white flex items-center gap-1.5 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          Voltar
                        </button>

                        <button
                          type="submit"
                          className="px-8 py-3.5 rounded-xl font-extrabold text-sm bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_25px_rgba(220,38,38,0.45)] flex items-center gap-2 cursor-pointer"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          Confirmar Agendamento
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Resumo Lateral */}
                <div className="lg:col-span-4">
                  <div className="bg-[#0D0507]/95 backdrop-blur-md rounded-3xl p-6 border border-red-950 sticky top-28">
                    <h3 className="text-lg font-black text-white pb-4 border-b border-red-950">
                      Resumo da Reserva
                    </h3>

                    <div className="py-4 space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Categoria:</span>
                        <span className="font-bold text-red-400 uppercase">
                          {bookingData.category === 'moto' ? 'Moto' : 'Carro'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Veículo:</span>
                        <span className="font-bold text-white text-right">
                          {bookingData.vehicleModel || 'Não informado'}{' '}
                          {bookingData.plate && `(${bookingData.plate})`}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Porte:</span>
                        <span className="font-semibold text-slate-200">
                          {siteConfig.vehicleTypes.find((v) => v.id === bookingData.vehicleType)?.name}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Pacote:</span>
                        <span className="font-bold text-red-400 text-right">
                          {siteConfig.services.find((s) => s.id === bookingData.serviceId)?.name ??
                            'Não selecionado'}
                        </span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-red-950/80">
                        <span className="text-slate-400">Data e Hora:</span>
                        <span className="font-bold text-white">
                          {bookingData.date.split('-').reverse().join('/')} às{' '}
                          {bookingData.time || 'Não selecionado'}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-red-950 flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-300">Total Estimado</span>
                      <span className="text-3xl font-black text-white">
                        R$ {calculatePrice(bookingData.vehicleType, bookingData.serviceId)},00
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              activePaymentOrder && (
                <div className="grid lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-7">
                    {activePaymentOrder.paymentStatus === 'paid' ||
                    activePaymentOrder.paymentStatus === 'on_pickup' ? (
                      <div className="bg-[#0D0507]/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border-2 border-red-500/60 shadow-[0_0_45px_rgba(220,38,38,0.22)]">
                        <div className="flex flex-col items-center text-center pb-6 border-b border-red-950">
                          <FaroWolfBadge src={logoUrl} size="sm" />
                          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/15 border border-red-400/50 text-amber-200 text-xs font-bold uppercase tracking-widest">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            {activePaymentOrder.paymentStatus === 'paid'
                              ? 'Pagamento Confirmado'
                              : 'Reserva Confirmada'}
                          </div>
                          <h2 className="text-2xl font-black text-white mt-2">
                            {activePaymentOrder.paymentStatus === 'paid'
                              ? 'Comprovante Digital'
                              : 'Pagamento na Retirada'}
                          </h2>
                          <p className="text-xs text-slate-400 mt-1">
                            Autenticação: #{activePaymentOrder.code}-AUTH
                          </p>
                        </div>

                        <div className="py-6 space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-slate-400">Cliente:</span>
                            <span className="font-bold text-white">
                              {activePaymentOrder.customerName}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Veículo:</span>
                            <span className="font-bold text-white">
                              {activePaymentOrder.vehicleModel} ({activePaymentOrder.plate})
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Serviço:</span>
                            <span className="font-semibold text-slate-200">
                              {activePaymentOrder.serviceName}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-400">Forma de Pagamento:</span>
                            <span className="font-bold text-red-400">
                              {activePaymentOrder.paymentMethod}
                            </span>
                          </div>
                          <div className="flex justify-between pt-3 border-t border-red-950 text-base">
                            <span className="font-bold text-slate-300">
                              {activePaymentOrder.paymentStatus === 'paid'
                                ? 'Valor Pago:'
                                : 'Valor na Retirada:'}
                            </span>
                            <span className="font-black text-xl text-amber-300">
                              R$ {activePaymentOrder.totalPrice},00
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => setReceiptOrderCode(activePaymentOrder.code)}
                            className="flex-1 py-3.5 px-4 rounded-xl font-extrabold text-sm bg-gradient-to-r from-red-700 to-red-500 text-white hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <Receipt className="w-4 h-4" />
                            Compartilhar Recibo
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTrackedOrderCode(activePaymentOrder.code);
                              setActiveTab('acompanhar');
                            }}
                            className="py-3.5 px-5 rounded-xl font-bold text-sm bg-[#1A080C] hover:bg-red-950 border border-red-900/60 text-white flex items-center justify-center gap-2 cursor-pointer"
                          >
                            Acompanhar
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookingStep(1)}
                            className="py-3.5 px-4 rounded-xl font-bold text-sm bg-[#040203] hover:bg-red-950/60 border border-red-950 text-slate-300 cursor-pointer"
                          >
                            Novo
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-[#0D0507]/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 border border-red-950 space-y-6">
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('pix')}
                            className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
                              paymentMethod === 'pix'
                                ? 'bg-[#220A0F] border-red-400 text-white'
                                : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            <QrCode className="w-6 h-6 text-red-400" />
                            <span className="text-xs font-bold">PIX Instantâneo</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPaymentMethod('pickup')}
                            className={`p-4 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
                              paymentMethod === 'pickup'
                                ? 'bg-[#220A0F] border-red-400 text-white'
                                : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                            }`}
                          >
                            <MapPin className="w-6 h-6 text-amber-300" />
                            <span className="text-xs font-bold">Pagar na Retirada</span>
                          </button>
                        </div>

                        {paymentMethod === 'pix' && (
                          <div className="space-y-5 text-center">
                            {pixPayload ? (
                              <>
                                <div className="bg-white p-4 rounded-2xl w-48 h-48 mx-auto flex items-center justify-center shadow-[0_0_30px_rgba(220,38,38,0.28)]">
                                  <svg viewBox="0 0 100 100" className="w-full h-full fill-[#040203]">
                                    <rect x="10" y="10" width="25" height="25" />
                                    <rect x="14" y="14" width="17" height="17" fill="white" />
                                    <rect x="18" y="18" width="9" height="9" />
                                    <rect x="65" y="10" width="25" height="25" />
                                    <rect x="69" y="14" width="17" height="17" fill="white" />
                                    <rect x="73" y="18" width="9" height="9" />
                                    <rect x="10" y="65" width="25" height="25" />
                                    <rect x="14" y="69" width="17" height="17" fill="white" />
                                    <rect x="18" y="73" width="9" height="9" />
                                    <rect x="42" y="12" width="6" height="18" />
                                    <rect x="52" y="20" width="8" height="12" />
                                    <rect x="12" y="42" width="20" height="6" />
                                    <rect x="40" y="40" width="20" height="20" fill="#DC2626" />
                                    <rect x="68" y="42" width="20" height="8" />
                                    <rect x="42" y="68" width="12" height="20" />
                                    <rect x="60" y="65" width="14" height="10" />
                                    <rect x="78" y="72" width="12" height="18" />
                                  </svg>
                                </div>

                                <div>
                                  <p className="text-xs text-slate-400 mb-2">
                                    Chave PIX:{' '}
                                    <strong className="text-slate-200">
                                      {siteConfig.business.pixKey}
                                    </strong>{' '}
                                    • Código Copia e Cola:
                                  </p>
                                  <div className="flex items-center gap-2 bg-[#040203] p-2.5 rounded-xl border border-red-950">
                                    <input
                                      type="text"
                                      readOnly
                                      value={pixPayload}
                                      className="bg-transparent text-xs text-slate-400 flex-1 min-w-0 focus:outline-none font-mono"
                                    />
                                    <button
                                      type="button"
                                      onClick={copyPixCode}
                                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                                    >
                                      {copiedPix ? (
                                        <>
                                          <Check className="w-3.5 h-3.5" /> Copiado
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3.5 h-3.5" /> Copiar
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  disabled={isProcessingPayment}
                                  onClick={() => handleConfirmPayment('PIX Instantâneo')}
                                  className="w-full py-4 rounded-xl font-extrabold text-sm bg-gradient-to-r from-red-700 via-red-600 to-red-500 text-white hover:brightness-110 transition shadow-[0_0_25px_rgba(220,38,38,0.4)] cursor-pointer"
                                >
                                  {isProcessingPayment
                                    ? 'Confirmando PIX...'
                                    : 'Já fiz o PIX • Confirmar Pagamento'}
                                </button>
                              </>
                            ) : (
                              <div className="p-4 rounded-2xl bg-[#040203] border border-red-950 text-xs text-slate-300 space-y-2">
                                <p>
                                  Chave PIX ainda não cadastrada pelo ADM. Você pode pagar na retirada ou configurar a chave PIX no Painel ADM.
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {paymentMethod === 'pickup' && (
                          <div className="space-y-4 text-center py-4">
                            <MapPin className="w-12 h-12 text-red-400 mx-auto" />
                            <h3 className="text-lg font-bold text-white">
                              Pagamento Presencial no Balcão
                            </h3>
                            <p className="text-sm text-slate-400">
                              Seu horário continua garantido! Você poderá pagar via PIX ou em dinheiro na retirada do veículo.
                            </p>
                            <button
                              type="button"
                              disabled={isProcessingPayment}
                              onClick={() => handleConfirmPayment('Pagar na Retirada')}
                              className="w-full py-4 rounded-xl font-extrabold text-sm bg-[#1A080C] hover:bg-red-600 border border-red-900/60 text-white transition cursor-pointer disabled:opacity-60"
                            >
                              {isProcessingPayment
                                ? 'Confirmando reserva...'
                                : 'Confirmar Reserva para Pagar no Local'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5">
                    <div className="bg-[#0D0507]/95 backdrop-blur-md rounded-3xl p-6 border border-red-950 space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-red-950">
                        <span className="text-xs font-bold uppercase text-slate-400">
                          Pedido Finalizado
                        </span>
                        <span className="font-mono font-bold text-red-400 text-sm">
                          {activePaymentOrder.code}
                        </span>
                      </div>

                      <div className="space-y-2.5 text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-400">Categoria:</span>
                          <span className="font-bold text-red-400 uppercase">
                            {activePaymentOrder.category === 'moto' ? 'Moto' : 'Carro'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Veículo:</span>
                          <span className="font-bold text-white">
                            {activePaymentOrder.vehicleModel}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Placa:</span>
                          <span className="font-mono text-slate-200">{activePaymentOrder.plate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Serviço:</span>
                          <span className="font-bold text-amber-300">
                            {activePaymentOrder.serviceName}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">Agendado para:</span>
                          <span className="text-slate-200">
                            {activePaymentOrder.date.split('-').reverse().join('/')} •{' '}
                            {activePaymentOrder.time}
                          </span>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-red-950 flex items-center justify-between">
                        <span className="font-bold text-slate-300">Total a Pagar</span>
                        <span className="text-3xl font-black text-white">
                          R$ {activePaymentOrder.totalPrice},00
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setTrackedOrderCode(activePaymentOrder.code);
                          setActiveTab('acompanhar');
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#1A080C] hover:bg-red-950 border border-red-900/60 text-xs font-bold text-slate-200 cursor-pointer"
                      >
                        Ir para Acompanhamento ao Vivo
                      </button>
                    </div>
                  </div>
                </div>
              )
            )}
          </section>
        )}

        {/* ==================== SEÇÃO: ACOMPANHAR LAVAGEM ==================== */}
        {activeTab === 'acompanhar' && (
          <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-red-400">
                  <span className="w-2 h-2 rounded-full bg-red-400 animate-ping" />
                  Telemetria do Box ao Vivo
                </span>
                <h1 className="text-3xl font-black text-white mt-1">Acompanhar Lavagem</h1>
              </div>

              <form onSubmit={handleSearchOrder} className="flex gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Código ou Placa"
                    value={trackQuery}
                    onChange={(e) => setTrackQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D0507] border border-red-900/60 focus:border-red-400 focus:outline-none text-sm text-white uppercase"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-500 text-white transition cursor-pointer"
                >
                  Buscar
                </button>
              </form>
            </div>

            {orders.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400 mr-1">Veículos em atendimento / agendados:</span>
                {orders.map((o) => (
                  <button
                    type="button"
                    key={o.code}
                    onClick={() => {
                      setTrackedOrderCode(o.code);
                      setTrackQuery(o.code);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      activeTrackedOrder?.code === o.code
                        ? 'bg-[#220A0F] border-red-400 text-red-300'
                        : 'bg-[#0D0507] border-red-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    {o.category === 'moto' ? 'Moto' : 'Carro'} • {o.vehicleModel} ({o.plate}) •{' '}
                    Etapa {o.currentStep}/5
                  </button>
                ))}
              </div>
            )}

            {!activeTrackedOrder ? (
              <div className="bg-[#0D0507]/95 rounded-3xl p-10 border border-red-950 text-center space-y-4">
                <p className="text-sm text-slate-300">
                  Nenhum atendimento registrado ainda. Assim que um agendamento for criado, você poderá acompanhar cada etapa aqui.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBookingStep(1);
                    setActiveTab('agendar');
                  }}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-red-700 to-red-500 text-white text-xs font-extrabold cursor-pointer"
                >
                  Fazer Agendamento
                </button>
              </div>
            ) : (
              <>
                <div className="bg-[#0D0507]/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 border border-red-950 shadow-[0_0_40px_rgba(220,38,38,0.16)]">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-red-950">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="px-3 py-1 rounded-lg bg-red-600/20 border border-red-500/50 text-red-300 font-mono font-bold text-sm">
                          {activeTrackedOrder.code}
                        </span>
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-[#040203] border border-red-900 text-slate-200">
                          {activeTrackedOrder.category === 'moto' ? 'Moto' : 'Carro'}
                        </span>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold border ${
                            activeTrackedOrder.paymentStatus === 'paid'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                              : 'bg-red-500/15 text-amber-200 border-red-400/40'
                          }`}
                        >
                          {activeTrackedOrder.paymentStatus === 'paid'
                            ? 'Pago'
                            : activeTrackedOrder.paymentStatus === 'on_pickup'
                            ? 'Pagar na Retirada'
                            : 'Pagamento Pendente'}
                        </span>
                      </div>
                      <h2 className="text-2xl font-black text-white mt-2">
                        {activeTrackedOrder.vehicleModel}{' '}
                        <span className="text-slate-400 font-mono text-lg">
                          ({activeTrackedOrder.plate})
                        </span>
                      </h2>
                      <p className="text-sm text-slate-400">
                        Serviço: <strong className="text-slate-200">{activeTrackedOrder.serviceName}</strong>{' '}
                        • Cliente: {activeTrackedOrder.customerName}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {isPanelAuthenticated && activeTrackedOrder.currentStep < 5 && (
                        <button
                          type="button"
                          onClick={() => handleAdvanceWashStep(activeTrackedOrder.code)}
                          className="px-4 py-2.5 rounded-xl font-bold text-xs bg-[#1A080C] hover:bg-red-600 text-white border border-red-900/60 transition flex items-center gap-2 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Avançar Etapa
                        </button>
                      )}

                      {activeTrackedOrder.paymentStatus === 'pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderForPayment(activeTrackedOrder);
                            setBookingStep(4);
                            setActiveTab('agendar');
                          }}
                          className="px-4 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-red-700 to-red-500 text-white flex items-center gap-1.5 cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Pagar via PIX
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Timeline */}
                  <div className="py-8 space-y-6">
                    {WASH_STEPS.map((s) => {
                      const Icon = s.icon;
                      const isCompleted = activeTrackedOrder.currentStep > s.step;
                      const isCurrent = activeTrackedOrder.currentStep === s.step;
                      const timestamp = activeTrackedOrder.timestamps[s.step];

                      return (
                        <div key={s.step} className="relative flex items-start gap-4">
                          {s.step !== 5 && (
                            <div
                              className={`absolute left-5 top-11 w-0.5 h-10 ${
                                isCompleted ? 'bg-red-500' : 'bg-red-950'
                              }`}
                            />
                          )}

                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2 transition-all ${
                              isCompleted
                                ? 'bg-red-600 border-red-400 text-white'
                                : isCurrent
                                ? 'bg-[#220A0F] border-red-400 text-red-400 shadow-[0_0_20px_rgba(220,38,38,0.45)] animate-pulse'
                                : 'bg-[#040203] border-red-950 text-slate-600'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                          </div>

                          <div
                            className={`flex-1 p-4 rounded-2xl border transition-all ${
                              isCurrent
                                ? 'bg-[#220A0F]/90 border-red-400/60'
                                : isCompleted
                                ? 'bg-[#040203]/85 border-red-950'
                                : 'bg-[#040203]/50 border-red-950/50 opacity-60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="font-bold text-white text-sm sm:text-base">
                                {s.step}. {s.title}
                              </h3>
                              {timestamp ? (
                                <span className="text-xs font-mono font-bold text-amber-300 bg-red-500/15 px-2.5 py-0.5 rounded">
                                  {timestamp}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-500">Aguardando</span>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-slate-400 mt-1">{s.desc}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-4 border-t border-red-950 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <Phone className="w-4 h-4 text-red-400" />
                      <span>
                        Notificações vinculadas a{' '}
                        <strong className="text-slate-200">{activeTrackedOrder.customerPhone}</strong>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setReceiptOrderCode(activeTrackedOrder.code)}
                        className="px-4 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
                      >
                        <Receipt className="w-4 h-4" />
                        Ver &amp; Compartilhar Recibo
                      </button>
                      {siteConfig.business.whatsappDigits && (
                        <a
                          href={whatsappStatusUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/50 text-red-300 text-xs font-bold flex items-center gap-2 transition"
                        >
                          <MessageSquare className="w-4 h-4" />
                          Enviar Status via WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {/* RELATO PÓS-SERVIÇO LIBERADO AUTOMATICAMENTE PARA O CLIENTE AO CONCLUIR (ETAPA 5) */}
                {activeTrackedOrder.currentStep === 5 && !activeTrackedOrder.reviewed && (
                  <PostServiceReviewForm
                    order={activeTrackedOrder}
                    business={siteConfig.business}
                    fallbackImageUrl={logoUrl}
                    onSubmitReview={handleSubmitClientReview}
                    onNotify={showToast}
                  />
                )}

                {activeTrackedOrder.reviewed && (
                  <div className="bg-[#0D0507]/95 rounded-2xl p-6 border border-red-400/50 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-white">
                          Avaliação e relato enviados para este serviço!
                        </p>
                        {activeTrackedOrder.tipAmount && activeTrackedOrder.tipAmount > 0 ? (
                          <p className="text-xs text-amber-300">
                            Gorjeta registrada: R$ {activeTrackedOrder.tipAmount},00. Obrigado!
                          </p>
                        ) : null}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('feitos')}
                      className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Ver na Galeria de Serviços Feitos
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* ==================== SEÇÃO: PAINEL ADM & EDITOR ==================== */}
        {activeTab === 'painel' && (
          <section className="py-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            {!isPanelAuthenticated ? (
              <AdminLockCard staffAccounts={staffAccounts} onUnlock={handleUnlockPanel} />
            ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0D0507]/95 p-3.5 rounded-2xl border border-red-950">
                {isFullAdmin ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-red-400 px-2">
                      <Palette className="w-4 h-4" />
                      Tema do Site:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectTheme('natal-vermelho')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer flex items-center gap-1.5 ${
                        activeTheme === 'natal-vermelho'
                          ? 'bg-gradient-to-r from-red-700 to-red-500 border-red-400 text-white shadow-[0_0_16px_rgba(220,38,38,0.4)]'
                          : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Snowflake className="w-3.5 h-3.5" />
                      Natal Vermelho
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTheme('azul-eletrico')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer flex items-center gap-1.5 ${
                        activeTheme === 'azul-eletrico'
                          ? 'bg-gradient-to-r from-red-700 to-red-500 border-red-400 text-white shadow-[0_0_16px_rgba(0,119,255,0.4)]'
                          : 'bg-[#040203] border-red-950 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Azul Elétrico
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 px-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-xs font-extrabold text-white">
                      <UserCheck className="w-3.5 h-3.5 text-amber-300" />
                      Funcionário: {panelSession?.displayName}
                    </span>
                    <span className="text-xs text-slate-400">
                      Acesso liberado: Atendimentos &amp; Box e Clientes
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('feitos')}
                    className="px-4 py-2 rounded-xl text-xs font-bold border bg-[#0D0507] hover:bg-[#1A080C] text-red-300 border-red-500/40 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Ver Serviços Feitos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBookingStep(1);
                      setActiveTab('agendar');
                    }}
                    className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                  >
                    + Novo Agendamento
                  </button>
                  <button
                    type="button"
                    onClick={handleLockPanel}
                    className="px-4 py-2 rounded-xl bg-[#1A080C] hover:bg-red-950/80 border border-red-900/60 hover:border-red-500/60 text-slate-300 hover:text-red-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {isFullAdmin ? 'Bloquear ADM' : 'Sair'}
                  </button>
                </div>
              </div>

              {/* Abas internas do Painel */}
              <div className="flex flex-wrap gap-2 bg-[#0D0507]/95 p-2 rounded-2xl border border-red-950">
                <button
                  type="button"
                  onClick={() => setAdminSubTab('atendimentos')}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
                    adminSubTab === 'atendimentos'
                      ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_16px_rgba(220,38,38,0.4)]'
                      : 'text-slate-400 hover:text-white hover:bg-red-950/40'
                  }`}
                >
                  <Car className="w-4 h-4" />
                  Atendimentos & Box ({orders.length})
                </button>

                <button
                  type="button"
                  onClick={() => setAdminSubTab('clientes')}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
                    adminSubTab === 'clientes'
                      ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_16px_rgba(220,38,38,0.4)]'
                      : 'text-slate-400 hover:text-white hover:bg-red-950/40'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Clientes ({customers.length})
                </button>

                {isFullAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAdminSubTab('financas')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
                        adminSubTab === 'financas'
                          ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_16px_rgba(220,38,38,0.4)]'
                          : 'text-slate-400 hover:text-white hover:bg-red-950/40'
                      }`}
                    >
                      <DollarSign className="w-4 h-4" />
                      Finanças
                    </button>

                    <button
                      type="button"
                      onClick={() => setAdminSubTab('funcionarios')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
                        adminSubTab === 'funcionarios'
                          ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_16px_rgba(220,38,38,0.4)]'
                          : 'text-slate-400 hover:text-white hover:bg-red-950/40'
                      }`}
                    >
                      <UserCog className="w-4 h-4" />
                      Funcionários ({staffAccounts.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowSiteEditor(true);
                        setAdminSubTab('editor');
                      }}
                      className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
                        adminSubTab === 'editor'
                          ? 'bg-gradient-to-r from-red-700 to-red-500 text-white shadow-[0_0_16px_rgba(220,38,38,0.4)]'
                          : 'text-slate-400 hover:text-white hover:bg-red-950/40'
                      }`}
                    >
                      <Sliders className="w-4 h-4" />
                      Editor do Site
                    </button>
                  </>
                )}
              </div>

              {adminSubTab === 'atendimentos' && (
                <AdminOrdersBoard
                  orders={orders}
                  washSteps={WASH_STEPS}
                  onSetWashStep={handleSetWashStep}
                  onUpdatePaymentStatus={handleUpdateOrderPayment}
                  onDeleteOrder={handleDeleteOrder}
                  onTrackOrder={(code) => {
                    setTrackedOrderCode(code);
                    setTrackQuery(code);
                    setActiveTab('acompanhar');
                  }}
                  onOpenPayment={(order) => {
                    setSelectedOrderForPayment(order);
                    setBookingStep(4);
                    setActiveTab('agendar');
                  }}
                  onOpenReceipt={(order) => setReceiptOrderCode(order.code)}
                />
              )}

              {adminSubTab === 'clientes' && (
                <AdminCustomersTab
                  customers={customers}
                  loyaltyGoal={siteConfig.business.loyaltyGoal}
                  onAddCustomer={handleAddCustomer}
                  onUpdateCustomer={handleUpdateCustomer}
                  onIncrementWash={handleIncrementCustomerWash}
                  onRedeemFreeWash={handleRedeemCustomerFreeWash}
                  onDeleteCustomer={handleDeleteCustomer}
                />
              )}

              {isFullAdmin && adminSubTab === 'financas' && (
                <AdminFinanceTab
                  orders={orders}
                  entries={financeEntries}
                  onAddEntry={handleAddFinanceEntry}
                  onDeleteEntry={handleDeleteFinanceEntry}
                />
              )}

              {isFullAdmin && adminSubTab === 'funcionarios' && (
                <AdminEmployeesTab
                  employees={staffAccounts}
                  onAddEmployee={handleAddEmployee}
                  onToggleEmployeeActive={handleToggleEmployeeActive}
                  onResetEmployeePassword={handleResetEmployeePassword}
                  onDeleteEmployee={handleDeleteEmployee}
                />
              )}

              {isFullAdmin && adminSubTab === 'editor' && showSiteEditor && (
                <SiteEditorPanel
                  config={siteConfig}
                  onSave={handleSaveSiteConfig}
                  onReset={handleResetSiteConfig}
                />
              )}
            </div>
            )}
          </section>
        )}
      </main>

      {/* MODAL DE RECIBO DIGITAL & COMPARTILHAMENTO */}
      {(() => {
        const activeReceiptOrder = receiptOrderCode
          ? orders.find((o) => o.code === receiptOrderCode) ?? null
          : null;
        if (!activeReceiptOrder) return null;
        const stepMeta =
          WASH_STEPS[activeReceiptOrder.currentStep - 1] ?? WASH_STEPS[0];
        return (
          <ReceiptModal
            order={activeReceiptOrder}
            business={siteConfig.business}
            logoUrl={logoUrl}
            theme={activeTheme}
            washStepTitle={stepMeta.title}
            loyaltyGoal={siteConfig.business.loyaltyGoal}
            customers={customers}
            onClose={() => setReceiptOrderCode(null)}
            onNotify={showToast}
          />
        );
      })()}

      {/* RODAPÉ */}
      <footer className="relative z-10 bg-[#040203]/90 backdrop-blur-xl border-t border-red-950/80 py-10 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <FaroWolfBadge src={logoUrl} size="sm" />
            <div>
              <p className="font-black text-white uppercase tracking-wider text-sm">
                {siteConfig.business.nameFirst} {siteConfig.business.nameHighlight}
              </p>
              <p className="text-xs text-slate-500">
                {siteConfig.business.subtitle}
                {siteConfig.business.hours ? ` • ${siteConfig.business.hours}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            {siteConfig.business.address && (
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-red-400" />
                {siteConfig.business.address}
              </span>
            )}
            {siteConfig.business.phoneDisplay && (
              <span className="flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-amber-300" />
                {siteConfig.business.phoneDisplay}
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
