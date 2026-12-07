import { createInitialHouseholdState } from '../engine/inventoryEngine.ts';
import type { HouseholdState } from '../types/household.ts';

const STORAGE_KEY = 'codespensa_household_v1';
const SESSION_PARTNER_KEY = 'codespensa_active_partner_v1';
const THEME_KEY = 'codespensa_theme_v1';
const CHANNEL_NAME = 'codespensa_live_sync';

export interface SyncEnvelope {
  senderTabId: string;
  actorId: string;
  summaryText?: string;
  state: HouseholdState;
}

export function loadHouseholdState(): HouseholdState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialHouseholdState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as HouseholdState;
    const sessionPartner = sessionStorage.getItem(SESSION_PARTNER_KEY);
    if (sessionPartner && parsed.partners.some((p) => p.id === sessionPartner)) {
      return { ...parsed, activePartnerId: sessionPartner };
    }
    return parsed;
  } catch {
    return createInitialHouseholdState();
  }
}

export function saveHouseholdState(state: HouseholdState): void {
  try {
    sessionStorage.setItem(SESSION_PARTNER_KEY, state.activePartnerId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar cuota llena o modo privado estricto
  }
}

export function resetHouseholdToDemo(): HouseholdState {
  const fresh = createInitialHouseholdState();
  saveHouseholdState(fresh);
  return fresh;
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Default light
  }
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function createSyncChannel(
  tabId: string,
  onRemoteUpdate: (envelope: SyncEnvelope) => void
): {
  broadcast: (state: HouseholdState, summaryText?: string) => void;
  close: () => void;
} {
  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = (event: MessageEvent<SyncEnvelope>) => {
      if (event.data && event.data.senderTabId !== tabId) {
        onRemoteUpdate(event.data);
      }
    };
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue && !channel) {
      try {
        const parsed = JSON.parse(e.newValue) as HouseholdState;
        onRemoteUpdate({
          senderTabId: 'external',
          actorId: parsed.activePartnerId,
          state: parsed,
        });
      } catch {
        // Ignore malformed
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', handleStorage);
  }

  return {
    broadcast(state: HouseholdState, summaryText?: string) {
      if (channel) {
        const payload: SyncEnvelope = {
          senderTabId: tabId,
          actorId: state.activePartnerId,
          summaryText,
          state,
        };
        channel.postMessage(payload);
      }
    },
    close() {
      if (channel) channel.close();
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', handleStorage);
      }
    },
  };
}
