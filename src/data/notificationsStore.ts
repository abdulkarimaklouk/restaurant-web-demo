import { useState, useEffect } from 'react';

export interface NotificationPreferences {
  newOrdersEnabled: boolean;
  paymentConfirmationsEnabled: boolean;
}

export const STORAGE_KEY_NOTIFICATION_PREFERENCES = 'notification_preferences';
export const STORAGE_KEY_READ_NOTIFICATIONS = 'restaurant_read_notifications_v1';

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  newOrdersEnabled: true,
  paymentConfirmationsEnabled: true,
};

class NotificationsStore {
  private preferences: NotificationPreferences;
  private readIds: Set<string>;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.preferences = this.readFromStorage();
    this.readIds = this.readReadIdsFromStorage();
  }

  private readReadIdsFromStorage(): Set<string> {
    if (typeof window === 'undefined' || !window.localStorage) {
      return new Set();
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_READ_NOTIFICATIONS);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0));
      }
    } catch (e) {
      console.error('Failed to parse read notifications from localStorage:', e);
    }

    return new Set();
  }

  private persistReadIds(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_READ_NOTIFICATIONS,
        JSON.stringify(Array.from(this.readIds))
      );
    } catch (e) {
      console.error('Failed to persist read notifications to localStorage:', e);
    }
  }

  private readFromStorage(): NotificationPreferences {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_NOTIFICATION_PREFERENCES };
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_NOTIFICATION_PREFERENCES);
      if (!raw) return { ...DEFAULT_NOTIFICATION_PREFERENCES };
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === 'object' &&
        typeof parsed.newOrdersEnabled === 'boolean' &&
        typeof parsed.paymentConfirmationsEnabled === 'boolean'
      ) {
        return {
          newOrdersEnabled: parsed.newOrdersEnabled,
          paymentConfirmationsEnabled: parsed.paymentConfirmationsEnabled,
        };
      }
    } catch (e) {
      console.error('Failed to parse notification_preferences from localStorage:', e);
    }

    return { ...DEFAULT_NOTIFICATION_PREFERENCES };
  }

  public getPreferences(): NotificationPreferences {
    return { ...this.preferences };
  }

  public updatePreferences(updated: NotificationPreferences): void {
    const sanitized: NotificationPreferences = {
      newOrdersEnabled: Boolean(updated.newOrdersEnabled),
      paymentConfirmationsEnabled: Boolean(updated.paymentConfirmationsEnabled),
    };

    this.preferences = sanitized;

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(
          STORAGE_KEY_NOTIFICATION_PREFERENCES,
          JSON.stringify(sanitized)
        );
      } catch (e) {
        console.error('Failed to persist notification_preferences to localStorage:', e);
      }
    }

    this.notify();
  }

  public getReadIds(): string[] {
    return Array.from(this.readIds);
  }

  public isRead(notificationId: string): boolean {
    return this.readIds.has(notificationId);
  }

  public markAsRead(notificationId: string): void {
    if (!notificationId || this.readIds.has(notificationId)) return;
    this.readIds.add(notificationId);
    this.persistReadIds();
    this.notify();
  }

  public markAllAsRead(notificationIds: string[]): void {
    let changed = false;
    for (const id of notificationIds) {
      if (id && !this.readIds.has(id)) {
        this.readIds.add(id);
        changed = true;
      }
    }
    if (!changed) return;
    this.persistReadIds();
    this.notify();
  }

  public clearReadState(): void {
    if (this.readIds.size === 0) return;
    this.readIds.clear();
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(STORAGE_KEY_READ_NOTIFICATIONS);
      } catch (e) {
        console.error('Failed to remove read notifications from localStorage:', e);
      }
    }
    this.notify();
  }

  public resetToDefault(): void {
    this.preferences = { ...DEFAULT_NOTIFICATION_PREFERENCES };
    this.readIds.clear();
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(STORAGE_KEY_NOTIFICATION_PREFERENCES);
        window.localStorage.removeItem(STORAGE_KEY_READ_NOTIFICATIONS);
      } catch (e) {
        console.error('Failed to remove notification_preferences from localStorage:', e);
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
        console.error('Error in notifications listener:', e);
      }
    });
  }
}

export const notificationsStore = new NotificationsStore();

export function useNotificationsStore() {
  const [preferences, setPreferences] = useState<NotificationPreferences>(() =>
    notificationsStore.getPreferences()
  );
  const [readIds, setReadIds] = useState<string[]>(() =>
    notificationsStore.getReadIds()
  );

  useEffect(() => {
    return notificationsStore.subscribe(() => {
      setPreferences(notificationsStore.getPreferences());
      setReadIds(notificationsStore.getReadIds());
    });
  }, []);

  return {
    preferences,
    readIds,
    isRead: (id: string) => notificationsStore.isRead(id),
    markAsRead: (id: string) => notificationsStore.markAsRead(id),
    markAllAsRead: (ids: string[]) => notificationsStore.markAllAsRead(ids),
    clearReadState: () => notificationsStore.clearReadState(),
    updatePreferences: (prefs: NotificationPreferences) =>
      notificationsStore.updatePreferences(prefs),
    resetToDefault: () => notificationsStore.resetToDefault(),
  };
}

