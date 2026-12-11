export type ServiceCategory = 'carro' | 'moto';

export type VehicleTypeId =
  | 'hatch'
  | 'sedan'
  | 'suv'
  | 'pickup'
  | 'moto-street'
  | 'moto-sport'
  | 'moto-bigtrail';

export interface VehicleType {
  id: VehicleTypeId;
  category: ServiceCategory;
  name: string;
  multiplier: number;
  desc: string;
}

export interface ServiceItem {
  id: string;
  category: ServiceCategory;
  name: string;
  basePrice: number;
  duration: string;
  popular: boolean;
  description: string;
  features: string[];
}

export interface AddonItem {
  id: string;
  category: ServiceCategory | 'all';
  name: string;
  price: number;
  duration: string;
}

export interface TimeSlot {
  time: string;
  busy: boolean;
}

export interface ReviewItem {
  id: number;
  name: string;
  car: string;
  rating: number;
  comment: string;
  date: string;
}

export interface CompletedServicePost {
  id: string;
  orderCode: string;
  category: ServiceCategory;
  vehicleModel: string;
  serviceName: string;
  customerName: string;
  rating: number;
  testimonial: string;
  tipAmount: number;
  imageUrl: string;
  dateLabel: string;
}

export interface BusinessInfo {
  nameFirst: string;
  nameHighlight: string;
  subtitle: string;
  heroBadge: string;
  heroTitlePrefix: string;
  heroTitleHighlight: string;
  heroTitleSuffix: string;
  heroDescription: string;
  address: string;
  phoneDisplay: string;
  whatsappDigits: string;
  hours: string;
  pixKey: string;
  pixMerchantName: string;
  pixCity: string;
  ratingScore: string;
  carsServed: string;
  loyaltyGoal: number;
  loyaltyReward: string;
}

export type SiteThemeId = 'natal-vermelho' | 'azul-eletrico';

export interface AppearanceConfig {
  logoPath: string;
  backgroundOpacity: number;
  showSplashOnLoad: boolean;
  splashDurationMs: number;
  theme?: SiteThemeId;
}

export interface SiteConfig {
  business: BusinessInfo;
  appearance: AppearanceConfig;
  vehicleTypes: VehicleType[];
  services: ServiceItem[];
  addons: AddonItem[];
  timeSlots: TimeSlot[];
  reviews: ReviewItem[];
  completedServices: CompletedServicePost[];
}

export type PaymentStatus = 'pending' | 'on_pickup' | 'paid';

export interface WashOrder {
  code: string;
  category: ServiceCategory;
  customerName: string;
  customerPhone: string;
  customerCpf?: string;
  vehicleType: VehicleTypeId;
  vehicleModel: string;
  plate: string;
  serviceName: string;
  addons: string[];
  date: string;
  time: string;
  totalPrice: number;
  currentStep: number;
  timestamps: Record<number, string | null>;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  reviewed?: boolean;
  tipAmount?: number;
  loyaltyAwarded?: boolean;
}

export interface CustomerRecord {
  id: string;
  name: string;
  cpf: string;
  plate: string;
  phone: string;
  category: ServiceCategory;
  vehicleModel: string;
  totalWashes: number;
  loyaltyStamps: number;
  freeWashesAvailable: number;
  freeWashesRedeemed: number;
  lastWashDate: string | null;
  createdAt: string;
}

export type PanelAuthRole = 'admin' | 'staff';

export interface StaffAccount {
  id: string;
  name: string;
  username: string;
  passwordSalt: string;
  passwordHash: string;
  active: boolean;
  createdAt: string;
}

export interface PanelSession {
  role: PanelAuthRole;
  displayName: string;
  staffId?: string;
}

export type FinanceEntryType = 'ganho' | 'despesa' | 'perda';

export interface FinanceEntry {
  id: string;
  type: FinanceEntryType;
  description: string;
  category: string;
  amount: number;
  date: string;
  paymentMethod: string;
  createdAt: string;
}

export type NavTab =
  | 'inicio'
  | 'servicos'
  | 'feitos'
  | 'agendar'
  | 'acompanhar'
  | 'painel';
