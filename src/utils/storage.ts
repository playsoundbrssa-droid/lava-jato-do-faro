import {
  CompletedServicePost,
  CustomerRecord,
  FinanceEntry,
  SiteConfig,
  StaffAccount,
  WashOrder
} from '../types';

export const CONFIG_STORAGE_KEY = 'faro_site_config_v5';
export const ORDERS_STORAGE_KEY = 'faro_orders_v4';
export const LOYALTY_STORAGE_KEY = 'faro_loyalty_v4';
export const CUSTOMERS_STORAGE_KEY = 'faro_customers_v1';
export const STAFF_STORAGE_KEY = 'faro_staff_accounts_v1';
export const FINANCE_STORAGE_KEY = 'faro_finance_entries_v1';

/**
 * Garante que apenas URLs locais seguras ou Data URIs de imagem sejam aceitas.
 * Bloqueia esquemas perigosos como javascript:, vbscript: ou URLs externas arbitrárias.
 */
export function sanitizeImageSrc(src: string, fallback: string): string {
  const trimmed = src.trim();
  if (/^(?:\.?\/)(?!\/)[A-Za-z0-9._\-/]+$/.test(trimmed) && !trimmed.includes('..')) {
    return trimmed;
  }
  if (/^data:image\/(jpeg|jpg|png|webp|svg\+xml);(base64,|utf8,)/i.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

export function generateOrderCode(): string {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    const num = 1000 + (arr[0] % 9000);
    return `FARO-${num}`;
  }
  return `FARO-${Math.floor(1000 + Math.random() * 9000)}`;
}

/**
 * Redimensiona e reencoda a foto enviada via Canvas para JPEG seguro (sem EXIF/scripts).
 */
export function compressImageFileToDataUri(file: File, maxWidth = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      reject(new Error('Formato inválido. Envie uma imagem JPG, PNG ou WebP.'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('A imagem deve ter no máximo 8 MB.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUri = canvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUri);
      } catch {
        reject(new Error('Falha ao converter imagem.'));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Não foi possível ler o arquivo de imagem.'));
    };
    img.src = objectUrl;
  });
}

export function loadStoredConfig(defaultConfig: SiteConfig): SiteConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return defaultConfig;
    const parsed = JSON.parse(raw) as Partial<SiteConfig>;
    if (!parsed || typeof parsed !== 'object') return defaultConfig;

    const completedServices: CompletedServicePost[] = Array.isArray(parsed.completedServices)
      ? parsed.completedServices
          .filter(
            (item): item is CompletedServicePost =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.vehicleModel === 'string' &&
              typeof item.testimonial === 'string'
          )
          .map((item) => ({
            ...item,
            orderCode: typeof item.orderCode === 'string' ? item.orderCode : '',
            tipAmount: Number.isFinite(Number(item.tipAmount)) ? Math.max(0, Number(item.tipAmount)) : 0,
            category: item.category === 'moto' ? 'moto' : 'carro',
            imageUrl: sanitizeImageSrc(
              item.imageUrl === '/logo-lava-jato-do-faro.jpg' ||
                item.imageUrl === '/logo-lava-jato-do-faro.png'
                ? defaultConfig.appearance.logoPath
                : (item.imageUrl ?? defaultConfig.appearance.logoPath),
              defaultConfig.appearance.logoPath
            )
          }))
      : defaultConfig.completedServices;

    return {
      business: {
        ...defaultConfig.business,
        ...(parsed.business && typeof parsed.business === 'object' ? parsed.business : {}),
        loyaltyGoal:
          parsed.business?.loyaltyGoal && parsed.business.loyaltyGoal !== 5
            ? parsed.business.loyaltyGoal
            : defaultConfig.business.loyaltyGoal
      },
      appearance: {
        ...defaultConfig.appearance,
        ...(parsed.appearance && typeof parsed.appearance === 'object' ? parsed.appearance : {}),
        logoPath: sanitizeImageSrc(
          parsed.appearance?.logoPath === '/logo-lava-jato-do-faro.jpg' ||
            parsed.appearance?.logoPath === '/logo-lava-jato-do-faro.png'
            ? defaultConfig.appearance.logoPath
            : (parsed.appearance?.logoPath ?? defaultConfig.appearance.logoPath),
          defaultConfig.appearance.logoPath
        ),
        backgroundOpacity: Math.min(
          0.6,
          Math.max(
            0.05,
            Number(parsed.appearance?.backgroundOpacity ?? defaultConfig.appearance.backgroundOpacity)
          )
        ),
        theme:
          parsed.appearance?.theme === 'azul-eletrico' ? 'azul-eletrico' : 'natal-vermelho'
      },
      vehicleTypes:
        Array.isArray(parsed.vehicleTypes) && parsed.vehicleTypes.length > 0
          ? parsed.vehicleTypes
          : defaultConfig.vehicleTypes,
      services: Array.isArray(parsed.services) ? parsed.services : defaultConfig.services,
      addons: Array.isArray(parsed.addons) ? parsed.addons : defaultConfig.addons,
      timeSlots:
        Array.isArray(parsed.timeSlots) && parsed.timeSlots.length > 0
          ? parsed.timeSlots
          : defaultConfig.timeSlots,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : defaultConfig.reviews,
      completedServices
    };
  } catch {
    return defaultConfig;
  }
}

export function saveStoredConfig(config: SiteConfig): void {
  try {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignora falhas de cota em modo privado
  }
}

export function clearStoredConfig(): void {
  try {
    window.localStorage.removeItem(CONFIG_STORAGE_KEY);
  } catch {
    // Ignora falhas de acesso
  }
}

export function loadStoredOrders(fallbackOrders: WashOrder[] = []): WashOrder[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return fallbackOrders;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallbackOrders;
    return parsed
      .filter(
        (item): item is WashOrder =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.code === 'string' &&
          typeof item.vehicleModel === 'string' &&
          typeof item.totalPrice === 'number'
      )
      .map((item) => ({
        ...item,
        category: item.category === 'moto' ? 'moto' : 'carro'
      }));
  } catch {
    return fallbackOrders;
  }
}

export function saveStoredOrders(orders: WashOrder[]): void {
  try {
    window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  } catch {
    // Ignora falhas de cota
  }
}

export function loadLoyaltyStamps(fallback = 0, maxGoal = 7): number {
  try {
    const raw = window.localStorage.getItem(LOYALTY_STORAGE_KEY);
    if (!raw) return fallback;
    const num = Number(raw);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(maxGoal, Math.max(0, Math.floor(num)));
  } catch {
    return fallback;
  }
}

export function saveLoyaltyStamps(stamps: number): void {
  try {
    window.localStorage.setItem(LOYALTY_STORAGE_KEY, String(stamps));
  } catch {
    // Ignora falhas de cota
  }
}

export function normalizePlate(plate: string): string {
  return plate.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

export function formatCpf(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function loadStoredCustomers(fallback: CustomerRecord[] = []): CustomerRecord[] {
  try {
    const raw = window.localStorage.getItem(CUSTOMERS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    return parsed
      .filter(
        (item): item is CustomerRecord =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.plate === 'string'
      )
      .map((item) => ({
        ...item,
        cpf: typeof item.cpf === 'string' ? item.cpf : '',
        plate: item.plate.trim().toUpperCase(),
        phone: typeof item.phone === 'string' ? item.phone : '',
        vehicleModel: typeof item.vehicleModel === 'string' ? item.vehicleModel : '',
        category: item.category === 'moto' ? 'moto' : 'carro',
        totalWashes: Math.max(0, Math.floor(Number(item.totalWashes) || 0)),
        loyaltyStamps: Math.max(0, Math.floor(Number(item.loyaltyStamps) || 0)),
        freeWashesAvailable: Math.max(0, Math.floor(Number(item.freeWashesAvailable) || 0)),
        freeWashesRedeemed: Math.max(0, Math.floor(Number(item.freeWashesRedeemed) || 0)),
        lastWashDate: typeof item.lastWashDate === 'string' ? item.lastWashDate : null,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
      }));
  } catch {
    return fallback;
  }
}

export function saveStoredCustomers(customers: CustomerRecord[]): void {
  try {
    window.localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
  } catch {
    // Ignora falhas de cota
  }
}

export function normalizeStaffUsername(username: string): string {
  return username.trim().toLowerCase().replace(/\s+/g, '');
}

export function loadStoredStaffAccounts(): StaffAccount[] {
  try {
    const raw = window.localStorage.getItem(STAFF_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StaffAccount =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          typeof item.username === 'string' &&
          typeof item.passwordSalt === 'string' &&
          typeof item.passwordHash === 'string'
      )
      .map((item) => ({
        ...item,
        username: normalizeStaffUsername(item.username),
        active: item.active !== false,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
      }));
  } catch {
    return [];
  }
}

export function saveStoredStaffAccounts(accounts: StaffAccount[]): void {
  try {
    window.localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignora falhas de cota
  }
}

export function loadStoredFinanceEntries(): FinanceEntry[] {
  try {
    const raw = window.localStorage.getItem(FINANCE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is FinanceEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          typeof item.description === 'string' &&
          (item.type === 'ganho' || item.type === 'despesa' || item.type === 'perda')
      )
      .map((item) => ({
        ...item,
        category: typeof item.category === 'string' && item.category ? item.category : 'Outros',
        amount: Math.max(0, Number(item.amount) || 0),
        date:
          typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
            ? item.date
            : new Date().toISOString().slice(0, 10),
        paymentMethod:
          typeof item.paymentMethod === 'string' && item.paymentMethod
            ? item.paymentMethod
            : 'PIX',
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString()
      }));
  } catch {
    return [];
  }
}

export function saveStoredFinanceEntries(entries: FinanceEntry[]): void {
  try {
    window.localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignora falhas de cota
  }
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback abaixo para iOS Safari / WebViews restritos
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}
