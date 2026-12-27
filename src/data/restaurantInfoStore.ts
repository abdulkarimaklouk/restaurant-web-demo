import { useState, useEffect } from 'react';
import i18n from '../i18n';

export interface RestaurantInfo {
  phone: string;
  address: string;
  whatsapp: string;
  email: string;
}

export const STORAGE_KEY_RESTAURANT_INFO = 'restaurant_info';

export const RESTAURANT_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function getDefaultRestaurantInfo(isArabic: boolean): RestaurantInfo {
  return {
    phone: isArabic ? '0100 123 4567' : '+20 100 123 4567',
    address: isArabic
      ? 'مجمع الخدمات الطلابية - مبنى ج - كشك رقم 4'
      : 'Student Services Center, Building C - Counter #4',
    whatsapp: isArabic ? '0100 123 4567' : '+20 100 123 4567',
    email: 'contact@goodfood-campus.eg',
  };
}

export function validateRestaurantInfo(raw: unknown): RestaurantInfo | null {
  if (!raw || typeof raw !== 'object') return null;

  const candidate = raw as Record<string, unknown>;
  if (
    typeof candidate.phone !== 'string' ||
    typeof candidate.address !== 'string' ||
    typeof candidate.whatsapp !== 'string' ||
    typeof candidate.email !== 'string'
  ) {
    return null;
  }

  const phone = candidate.phone.trim();
  const address = candidate.address.trim();
  const whatsapp = candidate.whatsapp.trim();
  const email = candidate.email.trim();

  if (!phone || !address || !whatsapp || !email) {
    return null;
  }

  if (!RESTAURANT_EMAIL_REGEX.test(email)) {
    return null;
  }

  return {
    phone,
    address,
    whatsapp,
    email,
  };
}

export class RestaurantInfoStore {
  private customInfo: RestaurantInfo | null = null;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.customInfo = this.readFromStorage();

    // Re-render components on language change if using localized defaults
    if (i18n && typeof i18n.on === 'function') {
      i18n.on('languageChanged', () => {
        if (!this.customInfo) {
          this.notify();
        }
      });
    }
  }

  private readFromStorage(): RestaurantInfo | null {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_RESTAURANT_INFO);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return validateRestaurantInfo(parsed);
    } catch (e) {
      console.error('Failed to parse restaurant_info from localStorage:', e);
      return null;
    }
  }

  public getInfo(): RestaurantInfo {
    if (this.customInfo) {
      return { ...this.customInfo };
    }

    const lang = i18n?.resolvedLanguage || i18n?.language || 'ar';
    const isArabic = lang.startsWith('ar');
    return getDefaultRestaurantInfo(isArabic);
  }

  public hasCustomInfo(): boolean {
    return this.customInfo !== null;
  }

  public updateInfo(updated: RestaurantInfo): boolean {
    const validated = validateRestaurantInfo(updated);
    if (!validated) {
      return false;
    }

    this.customInfo = validated;

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(
          STORAGE_KEY_RESTAURANT_INFO,
          JSON.stringify(validated)
        );
      } catch (e) {
        console.error('Failed to persist restaurant_info to localStorage:', e);
      }
    }

    this.notify();
    return true;
  }

  public resetToDefault(): void {
    this.customInfo = null;
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(STORAGE_KEY_RESTAURANT_INFO);
      } catch (e) {
        console.error('Failed to remove restaurant_info from localStorage:', e);
      }
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch (e) {
        console.error('Error in restaurantInfoStore listener:', e);
      }
    });
  }
}

export const restaurantInfoStore = new RestaurantInfoStore();

export function useRestaurantInfoStore() {
  const [, setTick] = useState(0);

  useEffect(() => {
    return restaurantInfoStore.subscribe(() => {
      setTick((t) => t + 1);
    });
  }, []);

  return {
    info: restaurantInfoStore.getInfo(),
    hasCustomInfo: restaurantInfoStore.hasCustomInfo(),
    updateInfo: (info: RestaurantInfo) => restaurantInfoStore.updateInfo(info),
    resetToDefault: () => restaurantInfoStore.resetToDefault(),
  };
}
