import { DEFAULT_100_EVENTS } from './defaultEvents.js';

const STORAGE_KEYS = {
  events: 'luckyroll_events_v1',
  settings: 'luckyroll_settings_v1',
  history: 'luckyroll_history_v1',
  console: 'luckyroll_op_v1'
};

export const DEFAULT_SETTINGS = {
  theme: 'light', // 'light' | 'dark' | 'system'
  palette: 'ocean', // 'ocean' | 'sage' | 'terracotta' | 'amber'
  spinDuration: 6, // seconds (3..12)
  soundEnabled: true,
  confettiEnabled: true,
  removeWinner: false
};

export const DEFAULT_CONSOLE_STATE = {
  mode: 'off', // 'off' | 'once' | 'pool' | 'queue' | 'locked'
  targetId: null, // event id for 'once' or 'locked'
  poolIds: [], // unique event ids for 'pool' (random among selected)
  poolOnce: false, // if true, disarm back to 'off' after one 'pool' spin
  queueIds: [], // ordered array of event ids for 'queue'
  naturalOffset: true
};

/**
 * Creates a unique event ID.
 * @returns {string}
 */
export function createEventId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Converts plain string labels into structured event items.
 * @param {string[]} labels
 * @returns {{ id: string, label: string, enabled: boolean }[]}
 */
export function labelsToEvents(labels) {
  return labels
    .map((label) => String(label).trim())
    .filter((label) => label.length > 0)
    .map((label) => ({
      id: createEventId(),
      label,
      enabled: true
    }));
}

/**
 * Loads persisted events or initializes the 100 default events.
 * @returns {{ id: string, label: string, enabled: boolean }[]}
 */
export function loadEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.events);
    if (!raw) {
      const defaults = labelsToEvents(DEFAULT_100_EVENTS);
      saveEvents(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed
        .filter((item) => item && typeof item.label === 'string' && item.label.trim().length > 0)
        .map((item) => ({
          id: typeof item.id === 'string' ? item.id : createEventId(),
          label: item.label.trim(),
          enabled: item.enabled !== false
        }));
    }
  } catch {
    // Fallback to defaults if storage is unavailable or corrupted
  }
  return labelsToEvents(DEFAULT_100_EVENTS);
}

export function saveEvents(events) {
  try {
    localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 100) : [];
  } catch {
    return [];
  }
}

export function saveHistory(history) {
  try {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history.slice(0, 100)));
  } catch {
    // Ignore storage errors
  }
}

export function loadConsoleState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.console);
    if (!raw) return { ...DEFAULT_CONSOLE_STATE, poolIds: [], queueIds: [] };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_CONSOLE_STATE,
      ...parsed,
      poolIds: Array.isArray(parsed.poolIds) ? Array.from(new Set(parsed.poolIds)) : [],
      poolOnce: Boolean(parsed.poolOnce),
      queueIds: Array.isArray(parsed.queueIds) ? parsed.queueIds : []
    };
  } catch {
    return { ...DEFAULT_CONSOLE_STATE, poolIds: [], queueIds: [] };
  }
}

export function saveConsoleState(consoleState) {
  try {
    localStorage.setItem(STORAGE_KEYS.console, JSON.stringify(consoleState));
  } catch {
    // Ignore storage errors
  }
}
