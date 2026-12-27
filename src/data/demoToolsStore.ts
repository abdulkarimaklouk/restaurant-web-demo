import { useState, useEffect } from 'react';

export interface DemoToolsSettings {
  soundEnabled: boolean;
}

export const STORAGE_KEY_DEMO_TOOLS = 'restaurant_demo_tools_v1';

export const DEFAULT_DEMO_TOOLS_SETTINGS: DemoToolsSettings = {
  soundEnabled: true,
};

export class DemoToolsStore {
  private settings: DemoToolsSettings;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.settings = this.readFromStorage();
  }

  private readFromStorage(): DemoToolsSettings {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_DEMO_TOOLS_SETTINGS };
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY_DEMO_TOOLS);
      if (!raw) return { ...DEFAULT_DEMO_TOOLS_SETTINGS };
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && typeof parsed.soundEnabled === 'boolean') {
        return {
          soundEnabled: parsed.soundEnabled,
        };
      }
    } catch (e) {
      console.error('Failed to parse demo tools settings from localStorage:', e);
    }

    return { ...DEFAULT_DEMO_TOOLS_SETTINGS };
  }

  private persist(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_DEMO_TOOLS,
        JSON.stringify(this.settings)
      );
    } catch (e) {
      console.error('Failed to persist demo tools settings to localStorage:', e);
    }
  }

  public getSettings(): DemoToolsSettings {
    return { ...this.settings };
  }

  public setSoundEnabled(enabled: boolean): void {
    const nextValue = Boolean(enabled);
    if (this.settings.soundEnabled === nextValue) return;
    this.settings = {
      ...this.settings,
      soundEnabled: nextValue,
    };
    this.persist();
    this.notify();
  }

  public toggleSound(): boolean {
    const nextValue = !this.settings.soundEnabled;
    this.setSoundEnabled(nextValue);
    return nextValue;
  }

  public resetToDefault(): void {
    this.settings = { ...DEFAULT_DEMO_TOOLS_SETTINGS };
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(STORAGE_KEY_DEMO_TOOLS);
      } catch (e) {
        console.error('Failed to remove demo tools settings from localStorage:', e);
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
        console.error('Error in demoToolsStore listener:', e);
      }
    });
  }
}

export const demoToolsStore = new DemoToolsStore();

export function useDemoToolsStore() {
  const [settings, setSettings] = useState<DemoToolsSettings>(() =>
    demoToolsStore.getSettings()
  );

  useEffect(() => {
    return demoToolsStore.subscribe(() => {
      setSettings(demoToolsStore.getSettings());
    });
  }, []);

  return {
    soundEnabled: settings.soundEnabled,
    setSoundEnabled: (enabled: boolean) => demoToolsStore.setSoundEnabled(enabled),
    toggleSound: () => demoToolsStore.toggleSound(),
    resetToDefault: () => demoToolsStore.resetToDefault(),
  };
}
