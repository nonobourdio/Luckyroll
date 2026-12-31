import { DEFAULT_100_EVENTS, generateNumberedEvents } from './defaultEvents.js';
import {
  createEventId,
  labelsToEvents,
  loadEvents,
  saveEvents,
  loadSettings,
  saveSettings,
  loadHistory,
  saveHistory,
  loadConsoleState,
  saveConsoleState
} from './storage.js';
import { soundEngine } from './audio.js';
import { ConfettiBurst } from './confetti.js';
import {
  LuckyWheel,
  cryptoRandomInt,
  getSliceColor,
  getConfettiPalette
} from './wheel.js';
import { hydrateIcons, iconSvg, setIcon } from './icons.js';

// ============================================================================
// Application State
// ============================================================================
let allEvents = loadEvents();
let settings = loadSettings();
let history = loadHistory();
let consoleState = loadConsoleState();

let lastResult = null;
let activeSheetId = null;
let snackbarTimer = null;
let snackbarUndoHandler = null;

// Secret 5-tap trigger state (zero visual feedback until 5th tap)
let versionTapCount = 0;
let versionTapTimer = null;

// ============================================================================
// DOM References
// ============================================================================
const dom = {
  html: document.documentElement,
  themeColorMeta: document.querySelector('meta[name="theme-color"]'),

  // Top bar
  btnOpenEvents: document.getElementById('btn-open-events'),
  chipEventsCount: document.getElementById('chip-events-count'),
  btnOpenHistory: document.getElementById('btn-open-history'),
  historyBadge: document.getElementById('history-badge'),
  btnToggleSound: document.getElementById('btn-toggle-sound'),
  soundIcon: document.getElementById('sound-icon'),
  btnOpenSettings: document.getElementById('btn-open-settings'),

  // Main wheel stage
  tickerDot: document.getElementById('ticker-dot'),
  tickerIndex: document.getElementById('ticker-index'),
  tickerLabel: document.getElementById('ticker-label'),
  emptyBanner: document.getElementById('empty-wheel-banner'),
  wheelCanvas: document.getElementById('wheel-canvas'),
  wheelPointer: document.getElementById('wheel-pointer'),
  btnWheelCenter: document.getElementById('btn-wheel-center'),
  centerBtnIcon: document.getElementById('center-btn-icon'),
  btnSpinMain: document.getElementById('btn-spin-main'),
  spinBtnIcon: document.getElementById('spin-btn-icon'),
  spinBtnLabel: document.getElementById('spin-btn-label'),
  btnShuffleWheel: document.getElementById('btn-shuffle-wheel'),
  btnManageEventsQuick: document.getElementById('btn-manage-events-quick'),

  // Sheets & backdrop
  sheetBackdrop: document.getElementById('sheet-backdrop'),
  sheetEvents: document.getElementById('sheet-events'),
  sheetHistory: document.getElementById('sheet-history'),
  sheetSettings: document.getElementById('sheet-settings'),

  // Events sheet
  tabEventsList: document.getElementById('tab-events-list'),
  tabEventsBulk: document.getElementById('tab-events-bulk'),
  tabListCount: document.getElementById('tab-list-count'),
  panelEventsList: document.getElementById('panel-events-list'),
  panelEventsBulk: document.getElementById('panel-events-bulk'),
  formAddEvent: document.getElementById('form-add-event'),
  inputAddEvent: document.getElementById('input-add-event'),
  inputSearchEvents: document.getElementById('input-search-events'),
  eventsActiveSummary: document.getElementById('events-active-summary'),
  btnReactivateAll: document.getElementById('btn-reactivate-all'),
  btnDedupeEvents: document.getElementById('btn-dedupe-events'),
  eventListContainer: document.getElementById('event-list-container'),
  textareaBulkEvents: document.getElementById('textarea-bulk-events'),
  bulkLineCount: document.getElementById('bulk-line-count'),
  btnApplyBulk: document.getElementById('btn-apply-bulk'),
  btnPresetDefault: document.getElementById('btn-preset-default'),
  btnPresetNumbers: document.getElementById('btn-preset-numbers'),
  btnImportTxt: document.getElementById('btn-import-txt'),
  btnExportTxt: document.getElementById('btn-export-txt'),
  inputImportFile: document.getElementById('input-import-file'),

  // History sheet
  historyListContainer: document.getElementById('history-list-container'),
  btnClearHistory: document.getElementById('btn-clear-history'),

  // Settings sheet
  themeButtons: Array.from(document.querySelectorAll('[data-theme-choice]')),
  paletteButtons: Array.from(document.querySelectorAll('[data-palette-choice]')),
  sliderSpinDuration: document.getElementById('slider-spin-duration'),
  sliderDurationValue: document.getElementById('slider-duration-value'),
  switchSound: document.getElementById('switch-sound'),
  switchConfetti: document.getElementById('switch-confetti'),
  switchRemoveWinner: document.getElementById('switch-remove-winner'),
  btnResetEvents: document.getElementById('btn-reset-events'),
  btnVersionSecret: document.getElementById('btn-version-secret'),

  // Result dialog
  dialogResult: document.getElementById('dialog-result'),
  resultBadgeIcon: document.getElementById('result-badge-icon'),
  resultOverline: document.getElementById('result-overline'),
  resultTitle: document.getElementById('result-title'),
  btnResultRemove: document.getElementById('btn-result-remove'),
  btnResultRespin: document.getElementById('btn-result-respin'),
  btnResultClose: document.getElementById('btn-result-close'),

  // Hidden operator console dialog
  dialogConsole: document.getElementById('dialog-hidden-console'),
  btnCloseConsole: document.getElementById('btn-close-console'),
  btnConsoleDone: document.getElementById('btn-console-done'),
  rigModeButtons: Array.from(document.querySelectorAll('[data-rig-mode]')),
  consoleStatusBox: document.getElementById('console-status-box'),
  consoleStatusLabel: document.getElementById('console-status-label'),
  consoleStatusValue: document.getElementById('console-status-value'),
  consoleQueueChips: document.getElementById('console-queue-chips'),
  btnConsoleClear: document.getElementById('btn-console-clear'),
  consolePickerHeading: document.getElementById('console-picker-heading'),
  inputConsoleSearch: document.getElementById('input-console-search'),
  consolePickerList: document.getElementById('console-picker-list'),
  rowPoolOnce: document.getElementById('row-pool-once'),
  switchPoolOnce: document.getElementById('switch-pool-once'),
  switchNaturalOffset: document.getElementById('switch-natural-offset'),

  // Confetti & Snackbar
  confettiCanvas: document.getElementById('confetti-canvas'),
  snackbar: document.getElementById('md-snackbar'),
  snackbarText: document.getElementById('snackbar-text'),
  snackbarAction: document.getElementById('snackbar-action')
};

// Instantiate wheel & confetti
const wheel = new LuckyWheel(dom.wheelCanvas, dom.wheelPointer);
const confetti = new ConfettiBurst(dom.confettiCanvas);
const prefersDarkMedia = window.matchMedia('(prefers-color-scheme: dark)');

// ============================================================================
// Helpers
// ============================================================================
function getActiveEvents() {
  return allEvents.filter((evt) => evt.enabled);
}

function resolveEffectiveTheme() {
  if (settings.theme === 'system') {
    return prefersDarkMedia.matches ? 'dark' : 'light';
  }
  return settings.theme === 'dark' ? 'dark' : 'light';
}

function showSnackbar(message, actionLabel = null, onAction = null) {
  if (snackbarTimer) clearTimeout(snackbarTimer);
  dom.snackbarText.textContent = message;
  snackbarUndoHandler = onAction;

  if (actionLabel && onAction) {
    dom.snackbarAction.textContent = actionLabel;
    dom.snackbarAction.hidden = false;
  } else {
    dom.snackbarAction.hidden = true;
  }

  dom.snackbar.classList.add('is-visible');
  snackbarTimer = setTimeout(() => {
    dom.snackbar.classList.remove('is-visible');
    snackbarUndoHandler = null;
  }, 3600);
}

function formatTime(isoString) {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date(isoString));
  } catch {
    return '';
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// ============================================================================
// Material 3 Ripple Effect
// ============================================================================
function initRippleEffect() {
  document.addEventListener('pointerdown', (e) => {
    const host = e.target.closest('.md-ripple-host');
    if (!host || host.disabled) return;

    const rect = host.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const wave = document.createElement('span');
    wave.className = 'md-ripple-wave';
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    wave.style.left = `${e.clientX - rect.left - size / 2}px`;
    wave.style.top = `${e.clientY - rect.top - size / 2}px`;

    host.appendChild(wave);
    wave.addEventListener('animationend', () => wave.remove(), { once: true });
  });
}

// ============================================================================
// Theme & Wheel Synchronization
// ============================================================================
function applyAppearance() {
  const effectiveTheme = resolveEffectiveTheme();
  dom.html.dataset.theme = effectiveTheme;
  dom.html.dataset.palette = settings.palette;

  // Update browser theme-color to match M3 surface
  const primaryColors = {
    ocean: effectiveTheme === 'dark' ? '#111519' : '#3b72c4',
    sage: effectiveTheme === 'dark' ? '#111612' : '#3a8458',
    terracotta: effectiveTheme === 'dark' ? '#1a1210' : '#c95b53',
    amber: effectiveTheme === 'dark' ? '#18130c' : '#b87424'
  };
  if (dom.themeColorMeta) {
    dom.themeColorMeta.setAttribute('content', primaryColors[settings.palette] || '#3b72c4');
  }

  dom.themeButtons.forEach((btn) => {
    const active = btn.dataset.themeChoice === settings.theme;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  dom.paletteButtons.forEach((btn) => {
    const active = btn.dataset.paletteChoice === settings.palette;
    btn.classList.toggle('is-active', active);
  });

  wheel.setData({
    events: getActiveEvents(),
    paletteName: settings.palette,
    theme: effectiveTheme
  });

  refreshTickerFromWheel();
}

function syncSettingsUI() {
  dom.sliderSpinDuration.value = String(settings.spinDuration);
  dom.sliderDurationValue.textContent = `${settings.spinDuration} s`;
  dom.switchSound.checked = settings.soundEnabled;
  dom.switchConfetti.checked = settings.confettiEnabled;
  dom.switchRemoveWinner.checked = settings.removeWinner;
  setIcon(dom.soundIcon, settings.soundEnabled ? 'volume_up' : 'volume_off');
  soundEngine.setEnabled(settings.soundEnabled);
}

function refreshTickerFromWheel() {
  const active = getActiveEvents();
  if (active.length === 0) {
    dom.tickerDot.style.backgroundColor = 'var(--md-sys-color-outline)';
    dom.tickerIndex.textContent = '0';
    dom.tickerLabel.textContent = 'Aucun événement actif';
    return;
  }
  const current = wheel.getCurrentEvent();
  if (current) {
    dom.tickerDot.style.backgroundColor = current.color.bg;
    dom.tickerIndex.textContent = `#${current.index + 1}`;
    dom.tickerLabel.textContent = current.event.label;
  }
}

function updateSpinControlsAvailability() {
  const activeCount = getActiveEvents().length;
  const canSpin = activeCount >= 2 && !wheel.isSpinning;

  dom.chipEventsCount.textContent = String(activeCount);
  dom.tabListCount.textContent = String(allEvents.length);
  dom.emptyBanner.hidden = activeCount >= 2;

  dom.btnSpinMain.disabled = !canSpin;
  dom.btnWheelCenter.disabled = !canSpin;
  dom.btnShuffleWheel.disabled = activeCount < 2 || wheel.isSpinning;

  dom.btnWheelCenter.classList.toggle('is-spinning', wheel.isSpinning);
  setIcon(dom.centerBtnIcon, wheel.isSpinning ? 'progress_activity' : 'play_arrow');
  dom.spinBtnLabel.textContent = wheel.isSpinning ? 'Rotation en cours…' : 'Lancer la roue';
  setIcon(dom.spinBtnIcon, wheel.isSpinning ? 'autorenew' : 'casino');
}

function onEventsChanged() {
  saveEvents(allEvents);
  const active = getActiveEvents();
  wheel.setData({ events: active });
  updateSpinControlsAvailability();
  refreshTickerFromWheel();
  renderEventsList();
  syncBulkTextarea();

  // Keep console view synced if open
  if (dom.dialogConsole.classList.contains('is-open')) {
    renderConsoleUI();
  }
}

// ============================================================================
// Spin Execution (Identical Physics for Random & Pre-selected Target)
// ============================================================================
function resolveNextTargetIndex(activeEvents) {
  const count = activeEvents.length;
  if (count === 0) return -1;

  if (consoleState.mode === 'once' && consoleState.targetId) {
    const idx = activeEvents.findIndex((e) => e.id === consoleState.targetId);
    // Disarm immediately so subsequent turns revert silently to pure random
    consoleState.mode = 'off';
    consoleState.targetId = null;
    saveConsoleState(consoleState);
    if (idx !== -1) return idx;
  }

  if (consoleState.mode === 'pool' && consoleState.poolIds.length > 0) {
    const poolSet = new Set(consoleState.poolIds);
    const matchingIndices = [];
    activeEvents.forEach((evt, idx) => {
      if (poolSet.has(evt.id)) matchingIndices.push(idx);
    });
    if (matchingIndices.length > 0) {
      const pickedIdx = matchingIndices[cryptoRandomInt(matchingIndices.length)];
      if (consoleState.poolOnce) {
        consoleState.mode = 'off';
        saveConsoleState(consoleState);
      }
      return pickedIdx;
    }
  }

  if (consoleState.mode === 'queue' && consoleState.queueIds.length > 0) {
    while (consoleState.queueIds.length > 0) {
      const nextId = consoleState.queueIds.shift();
      const idx = activeEvents.findIndex((e) => e.id === nextId);
      if (idx !== -1) {
        if (consoleState.queueIds.length === 0) {
          consoleState.mode = 'off';
        }
        saveConsoleState(consoleState);
        return idx;
      }
    }
    consoleState.mode = 'off';
    saveConsoleState(consoleState);
  }

  if (consoleState.mode === 'locked' && consoleState.targetId) {
    const idx = activeEvents.findIndex((e) => e.id === consoleState.targetId);
    if (idx !== -1) return idx;
  }

  return cryptoRandomInt(count);
}

function triggerSpin() {
  const active = getActiveEvents();
  if (wheel.isSpinning || active.length < 2) return;

  // Close result dialog if spinning directly from it
  closeResultDialog();

  const targetIndex = resolveNextTargetIndex(active);
  if (targetIndex < 0) return;

  const durationMs = Math.round(settings.spinDuration * 1000);
  const started = wheel.spin({
    targetIndex,
    durationMs,
    naturalOffset: consoleState.naturalOffset !== false,
    onTick: ({ index, event, color, speedRatio }) => {
      dom.tickerDot.style.backgroundColor = color.bg;
      dom.tickerIndex.textContent = `#${index + 1}`;
      dom.tickerLabel.textContent = event.label;
      soundEngine.playTick(speedRatio);
    },
    onComplete: ({ index, event, color }) => {
      dom.tickerDot.style.backgroundColor = color.bg;
      dom.tickerIndex.textContent = `#${index + 1}`;
      dom.tickerLabel.textContent = event.label;
      updateSpinControlsAvailability();

      lastResult = { index, event, color };

      // Record in history
      history.unshift({
        id: event.id,
        label: event.label,
        color: color.bg,
        fg: color.fg,
        timestamp: new Date().toISOString()
      });
      if (history.length > 100) history.length = 100;
      saveHistory(history);
      renderHistory();

      soundEngine.playWin();
      if (settings.confettiEnabled) {
        confetti.fire(getConfettiPalette(settings.palette, resolveEffectiveTheme()));
      }

      // Let the eye appreciate the exact landed slice before opening the result modal
      setTimeout(() => {
        if (settings.removeWinner) {
          disableEventById(event.id, false);
        }
        openResultDialog(lastResult);
      }, 360);
    }
  });

  if (started) {
    soundEngine.playSpinStart();
    updateSpinControlsAvailability();
  }
}

// ============================================================================
// Result Dialog
// ============================================================================
function openResultDialog(result) {
  if (!result) return;
  dom.resultBadgeIcon.style.backgroundColor = result.color.bg;
  dom.resultBadgeIcon.style.color = result.color.fg;
  dom.resultOverline.textContent = `Résultat · Événement #${result.index + 1}`;
  dom.resultTitle.textContent = result.event.label;

  const stillEnabled = allEvents.some((e) => e.id === result.event.id && e.enabled);
  dom.btnResultRemove.hidden = !stillEnabled;

  dom.dialogResult.classList.add('is-open');
  dom.dialogResult.setAttribute('aria-hidden', 'false');
  dom.btnResultClose.focus();
}

function closeResultDialog() {
  dom.dialogResult.classList.remove('is-open');
  dom.dialogResult.setAttribute('aria-hidden', 'true');
}

// ============================================================================
// Sheet Navigation (Events, History, Settings)
// ============================================================================
function openSheet(sheetId) {
  closeAllSheets(false);
  const el = document.getElementById(sheetId);
  if (!el) return;

  activeSheetId = sheetId;
  dom.sheetBackdrop.classList.add('is-open');
  dom.sheetBackdrop.setAttribute('aria-hidden', 'false');
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');

  if (sheetId === 'sheet-events') {
    renderEventsList();
    syncBulkTextarea();
  } else if (sheetId === 'sheet-history') {
    renderHistory();
  }
}

function closeAllSheets(resetBackdrop = true) {
  [dom.sheetEvents, dom.sheetHistory, dom.sheetSettings].forEach((sheet) => {
    sheet.classList.remove('is-open');
    sheet.setAttribute('aria-hidden', 'true');
  });
  activeSheetId = null;
  if (resetBackdrop) {
    dom.sheetBackdrop.classList.remove('is-open');
    dom.sheetBackdrop.setAttribute('aria-hidden', 'true');
  }
}

// ============================================================================
// Events Manager (Single, Inline Edit, Bulk 100+, Import/Export)
// ============================================================================
function disableEventById(id, notify = true) {
  const target = allEvents.find((e) => e.id === id);
  if (!target || !target.enabled) return;
  target.enabled = false;
  onEventsChanged();
  if (notify) {
    showSnackbar(`« ${target.label} » retiré de la roue`, 'Annuler', () => {
      target.enabled = true;
      onEventsChanged();
    });
  }
}

function renderEventsList() {
  const query = dom.inputSearchEvents.value.trim().toLowerCase();
  const activeCount = getActiveEvents().length;
  const totalCount = allEvents.length;
  const effectiveTheme = resolveEffectiveTheme();

  dom.eventsActiveSummary.textContent = `${activeCount} actif${activeCount > 1 ? 's' : ''} sur ${totalCount}`;
  dom.btnReactivateAll.hidden = activeCount === totalCount;

  // Map active index for color consistency with wheel slices
  const activeIndexMap = new Map();
  let activeCounter = 0;
  allEvents.forEach((evt) => {
    if (evt.enabled) {
      activeIndexMap.set(evt.id, activeCounter++);
    }
  });

  const filtered = allEvents
    .map((evt, idx) => ({ evt, idx }))
    .filter(({ evt, idx }) => {
      if (!query) return true;
      const numStr = `#${idx + 1}`;
      return (
        evt.label.toLowerCase().includes(query) ||
        numStr.includes(query) ||
        String(idx + 1) === query
      );
    });

  if (filtered.length === 0) {
    dom.eventListContainer.innerHTML = `
      <div class="empty-state">
        <span class="md-icon">${iconSvg('search_off')}</span>
        <span>Aucun événement ne correspond à votre recherche.</span>
      </div>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach(({ evt, idx }) => {
    const row = document.createElement('div');
    row.className = `event-item${evt.enabled ? '' : ' is-disabled'}`;
    row.setAttribute('role', 'listitem');
    row.dataset.id = evt.id;

    const wheelIdx = activeIndexMap.has(evt.id) ? activeIndexMap.get(evt.id) : idx;
    const sliceColor = getSliceColor(
      wheelIdx,
      Math.max(activeCount, 1),
      settings.palette,
      effectiveTheme
    );

    const dot = document.createElement('span');
    dot.className = 'event-color-dot';
    dot.style.backgroundColor = evt.enabled ? sliceColor.bg : 'var(--md-sys-color-outline)';

    const num = document.createElement('span');
    num.className = 'event-index-num';
    num.textContent = `#${idx + 1}`;

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'event-label-input';
    input.value = evt.label;
    input.maxLength = 120;
    input.setAttribute('aria-label', `Modifier l'événement ${idx + 1}`);
    input.addEventListener('change', () => {
      const cleaned = input.value.trim();
      if (!cleaned) {
        input.value = evt.label;
        return;
      }
      evt.label = cleaned;
      saveEvents(allEvents);
      wheel.setData({ events: getActiveEvents() });
      refreshTickerFromWheel();
      syncBulkTextarea();
    });

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'md-icon-btn md-ripple-host';
    toggleBtn.title = evt.enabled ? 'Masquer de la roue' : 'Réactiver sur la roue';
    toggleBtn.setAttribute('aria-label', toggleBtn.title);
    toggleBtn.innerHTML = `<span class="md-icon">${iconSvg(
      evt.enabled ? 'visibility' : 'visibility_off'
    )}</span>`;
    toggleBtn.addEventListener('click', () => {
      evt.enabled = !evt.enabled;
      onEventsChanged();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'md-icon-btn md-ripple-host';
    delBtn.title = 'Supprimer';
    delBtn.setAttribute('aria-label', `Supprimer ${evt.label}`);
    delBtn.innerHTML = `<span class="md-icon">${iconSvg('delete_outline')}</span>`;
    delBtn.addEventListener('click', () => {
      const removedIndex = allEvents.findIndex((item) => item.id === evt.id);
      if (removedIndex === -1) return;
      const [removed] = allEvents.splice(removedIndex, 1);
      onEventsChanged();
      showSnackbar(`« ${removed.label} » supprimé`, 'Annuler', () => {
        allEvents.splice(Math.min(removedIndex, allEvents.length), 0, removed);
        onEventsChanged();
      });
    });

    row.append(dot, num, input, toggleBtn, delBtn);
    fragment.appendChild(row);
  });

  dom.eventListContainer.innerHTML = '';
  dom.eventListContainer.appendChild(fragment);
}

function syncBulkTextarea() {
  const lines = allEvents.map((e) => e.label);
  dom.textareaBulkEvents.value = lines.join('\n');
  updateBulkLineCount();
}

function updateBulkLineCount() {
  const lines = dom.textareaBulkEvents.value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  dom.bulkLineCount.textContent = `${lines.length} événement${lines.length > 1 ? 's' : ''}`;
}

function applyBulkEvents() {
  const rawLines = dom.textareaBulkEvents.value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (rawLines.length < 2) {
    showSnackbar('Indiquez au moins 2 événements (un par ligne).');
    return;
  }

  // Preserve IDs for matching labels so references remain stable
  const existingByLabel = new Map();
  allEvents.forEach((evt) => {
    if (!existingByLabel.has(evt.label)) {
      existingByLabel.set(evt.label, []);
    }
    existingByLabel.get(evt.label).push(evt);
  });

  allEvents = rawLines.map((label) => {
    const bucket = existingByLabel.get(label);
    if (bucket && bucket.length > 0) {
      const reused = bucket.shift();
      return { ...reused, enabled: true };
    }
    return { id: createEventId(), label, enabled: true };
  });

  onEventsChanged();
  showSnackbar(`${allEvents.length} événements appliqués à la roue.`);
}

function shuffleEvents() {
  if (wheel.isSpinning || allEvents.length < 2) return;
  for (let i = allEvents.length - 1; i > 0; i--) {
    const j = cryptoRandomInt(i + 1);
    [allEvents[i], allEvents[j]] = [allEvents[j], allEvents[i]];
  }
  onEventsChanged();
  showSnackbar('Ordre des événements mélangé.');
}

// ============================================================================
// History Rendering
// ============================================================================
function renderHistory() {
  const count = history.length;
  dom.historyBadge.textContent = count > 99 ? '99+' : String(count);
  dom.historyBadge.hidden = count === 0;
  dom.btnClearHistory.disabled = count === 0;

  if (count === 0) {
    dom.historyListContainer.innerHTML = `
      <div class="empty-state">
        <span class="md-icon">${iconSvg('history')}</span>
        <span>Aucun tirage enregistré pour le moment.</span>
      </div>
    `;
    return;
  }

  dom.historyListContainer.innerHTML = history
    .map((entry, idx) => {
      const rank = count - idx;
      return `
        <div class="history-item">
          <span class="history-rank" style="background:${escapeHtml(entry.color)};color:${escapeHtml(entry.fg || '#fff')}">
            ${rank}
          </span>
          <div class="history-content">
            <span class="history-label" title="${escapeHtml(entry.label)}">${escapeHtml(entry.label)}</span>
            <span class="history-time">${escapeHtml(formatTime(entry.timestamp))}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

// ============================================================================
// Hidden Operator Console (5 Taps on Version inside Settings)
// ============================================================================
function openHiddenConsole() {
  dom.inputConsoleSearch.value = '';
  renderConsoleUI();
  dom.dialogConsole.classList.add('is-open');
  dom.dialogConsole.setAttribute('aria-hidden', 'false');
  dom.inputConsoleSearch.focus();
}

function closeHiddenConsole() {
  dom.dialogConsole.classList.remove('is-open');
  dom.dialogConsole.setAttribute('aria-hidden', 'true');
}

function renderConsoleUI() {
  const active = getActiveEvents();
  const activeById = new Map(active.map((e, i) => [e.id, { event: e, index: i }]));
  const effectiveTheme = resolveEffectiveTheme();

  // Mode buttons
  dom.rigModeButtons.forEach((btn) => {
    const isSelected = btn.dataset.rigMode === consoleState.mode;
    btn.classList.toggle('is-active', isSelected);
    btn.setAttribute('aria-pressed', String(isSelected));
  });

  dom.switchNaturalOffset.checked = consoleState.naturalOffset !== false;
  dom.rowPoolOnce.hidden = consoleState.mode !== 'pool';
  dom.switchPoolOnce.checked = Boolean(consoleState.poolOnce);
  dom.consolePickerHeading.textContent =
    consoleState.mode === 'pool'
      ? 'Sélectionner les événements autorisés'
      : consoleState.mode === 'queue'
        ? 'Ajouter des événements à la séquence'
        : "Choisir l'événement cible";

  // Prune IDs that no longer exist in allEvents
  const existingIds = new Set(allEvents.map((e) => e.id));
  const cleanedPool = consoleState.poolIds.filter((id) => existingIds.has(id));
  if (cleanedPool.length !== consoleState.poolIds.length) {
    consoleState.poolIds = cleanedPool;
    saveConsoleState(consoleState);
  }

  // Armed status card
  let isArmed = false;
  dom.consoleQueueChips.hidden = true;
  dom.consoleQueueChips.innerHTML = '';

  if (consoleState.mode === 'once') {
    const hit = consoleState.targetId ? activeById.get(consoleState.targetId) : null;
    if (hit) {
      isArmed = true;
      dom.consoleStatusLabel.textContent = 'Armé · Prochain tour uniquement';
      dom.consoleStatusValue.textContent = `#${hit.index + 1} · ${hit.event.label}`;
    } else {
      dom.consoleStatusLabel.textContent = 'Prochain tour';
      dom.consoleStatusValue.textContent = 'Sélectionnez un événement ci-dessous';
    }
  } else if (consoleState.mode === 'pool') {
    const validPool = consoleState.poolIds.filter((id) => activeById.has(id));
    if (validPool.length > 0) {
      isArmed = true;
      const suffix = consoleState.poolOnce ? ' · 1 tirage' : '';
      dom.consoleStatusLabel.textContent = `Parmi sélection · ${validPool.length} événement${validPool.length > 1 ? 's' : ''}${suffix}`;
      if (validPool.length === 1) {
        const only = activeById.get(validPool[0]);
        dom.consoleStatusValue.textContent = `#${only.index + 1} · ${only.event.label}`;
      } else {
        dom.consoleStatusValue.textContent = `Aléatoire parmi ${validPool.length} événements choisis`;
      }
      dom.consoleQueueChips.hidden = false;

      validPool.forEach((id) => {
        const hit = activeById.get(id);
        const chip = document.createElement('span');
        chip.className = 'console-queue-chip';
        chip.innerHTML = `<span>#${hit.index + 1} ${escapeHtml(hit.event.label)}</span>`;
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.setAttribute('aria-label', `Retirer ${hit.event.label} de la sélection`);
        removeBtn.innerHTML = `<span class="md-icon">${iconSvg('close')}</span>`;
        removeBtn.addEventListener('click', () => {
          consoleState.poolIds = consoleState.poolIds.filter((pid) => pid !== id);
          saveConsoleState(consoleState);
          renderConsoleUI();
        });
        chip.appendChild(removeBtn);
        dom.consoleQueueChips.appendChild(chip);
      });
    } else {
      dom.consoleStatusLabel.textContent = 'Parmi sélection';
      dom.consoleStatusValue.textContent = 'Cochez les événements autorisés ci-dessous';
    }
  } else if (consoleState.mode === 'locked') {
    const hit = consoleState.targetId ? activeById.get(consoleState.targetId) : null;
    if (hit) {
      isArmed = true;
      dom.consoleStatusLabel.textContent = 'Verrouillé · Tous les tirages';
      dom.consoleStatusValue.textContent = `#${hit.index + 1} · ${hit.event.label}`;
    } else {
      dom.consoleStatusLabel.textContent = 'Mode verrouillé';
      dom.consoleStatusValue.textContent = 'Sélectionnez un événement ci-dessous';
    }
  } else if (consoleState.mode === 'queue') {
    const validQueue = consoleState.queueIds.filter((id) => activeById.has(id));
    if (validQueue.length !== consoleState.queueIds.length) {
      consoleState.queueIds = validQueue;
      saveConsoleState(consoleState);
    }

    if (validQueue.length > 0) {
      isArmed = true;
      dom.consoleStatusLabel.textContent = `Séquence armée · ${validQueue.length} tour${validQueue.length > 1 ? 's' : ''}`;
      const first = activeById.get(validQueue[0]);
      dom.consoleStatusValue.textContent = `Tour 1 : #${first.index + 1} · ${first.event.label}`;
      dom.consoleQueueChips.hidden = false;

      validQueue.forEach((id, qIdx) => {
        const hit = activeById.get(id);
        const chip = document.createElement('span');
        chip.className = 'console-queue-chip';
        chip.innerHTML = `<span>${qIdx + 1}. ${escapeHtml(hit.event.label)}</span>`;
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.setAttribute('aria-label', 'Retirer de la séquence');
        removeBtn.innerHTML = `<span class="md-icon">${iconSvg('close')}</span>`;
        removeBtn.addEventListener('click', () => {
          consoleState.queueIds.splice(qIdx, 1);
          saveConsoleState(consoleState);
          renderConsoleUI();
        });
        chip.appendChild(removeBtn);
        dom.consoleQueueChips.appendChild(chip);
      });
    } else {
      dom.consoleStatusLabel.textContent = 'Mode séquence';
      dom.consoleStatusValue.textContent = 'Cliquez sur des événements pour bâtir l\'ordre';
    }
  } else {
    dom.consoleStatusLabel.textContent = 'Statut actuel';
    dom.consoleStatusValue.textContent = 'Tirage 100 % aléatoire';
  }

  dom.consoleStatusBox.classList.toggle('is-armed', isArmed);
  dom.btnConsoleClear.hidden =
    consoleState.mode === 'off' &&
    !consoleState.targetId &&
    consoleState.poolIds.length === 0 &&
    consoleState.queueIds.length === 0;

  // Picker list
  const query = dom.inputConsoleSearch.value.trim().toLowerCase();
  const filtered = active
    .map((evt, idx) => ({ evt, idx }))
    .filter(({ evt, idx }) => {
      if (!query) return true;
      return (
        evt.label.toLowerCase().includes(query) ||
        `#${idx + 1}`.includes(query) ||
        String(idx + 1) === query
      );
    });

  dom.consolePickerList.innerHTML = '';
  if (filtered.length === 0) {
    dom.consolePickerList.innerHTML = `
      <div class="empty-state" style="padding: 20px;">
        <span>Aucun événement actif trouvé.</span>
      </div>
    `;
    return;
  }

  const poolSet = new Set(consoleState.poolIds);
  const fragment = document.createDocumentFragment();
  filtered.forEach(({ evt, idx }) => {
    const color = getSliceColor(idx, active.length, settings.palette, effectiveTheme);
    const isSingleSelected =
      (consoleState.mode === 'once' || consoleState.mode === 'locked') &&
      consoleState.targetId === evt.id;
    const isPoolSelected = consoleState.mode === 'pool' && poolSet.has(evt.id);
    const queuePos = consoleState.mode === 'queue' ? consoleState.queueIds.indexOf(evt.id) : -1;
    const isRowHighlighted = isSingleSelected || isPoolSelected || queuePos !== -1;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `console-option${isRowHighlighted ? ' is-selected' : ''}`;
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(isRowHighlighted));

    const dot = document.createElement('span');
    dot.className = 'event-color-dot';
    dot.style.backgroundColor = color.bg;

    const num = document.createElement('span');
    num.className = 'event-index-num';
    num.textContent = `#${idx + 1}`;

    const label = document.createElement('span');
    label.className = 'console-option-label';
    label.textContent = evt.label;

    const trail = document.createElement('span');
    trail.className = 'md-icon';
    trail.style.fontSize = '18px';
    if (consoleState.mode === 'queue') {
      trail.innerHTML = iconSvg('add_circle');
    } else if (consoleState.mode === 'pool') {
      trail.innerHTML = iconSvg(isPoolSelected ? 'check_box' : 'check_box_outline_blank');
    } else {
      trail.innerHTML = iconSvg(isSingleSelected ? 'check_circle' : 'radio_button_unchecked');
    }

    btn.append(dot, num, label, trail);
    btn.addEventListener('click', () => {
      if (consoleState.mode === 'off') {
        consoleState.mode = 'once';
        consoleState.targetId = evt.id;
      } else if (consoleState.mode === 'once' || consoleState.mode === 'locked') {
        consoleState.targetId = evt.id;
      } else if (consoleState.mode === 'pool') {
        if (poolSet.has(evt.id)) {
          consoleState.poolIds = consoleState.poolIds.filter((id) => id !== evt.id);
        } else {
          consoleState.poolIds.push(evt.id);
        }
      } else if (consoleState.mode === 'queue') {
        consoleState.queueIds.push(evt.id);
      }
      saveConsoleState(consoleState);
      renderConsoleUI();
    });

    fragment.appendChild(btn);
  });

  dom.consolePickerList.appendChild(fragment);
}

// ============================================================================
// Event Listeners
// ============================================================================
function bindEvents() {
  // Primary spin triggers
  dom.btnSpinMain.addEventListener('click', triggerSpin);
  dom.btnWheelCenter.addEventListener('click', triggerSpin);
  dom.wheelCanvas.addEventListener('click', triggerSpin);
  dom.btnShuffleWheel.addEventListener('click', shuffleEvents);

  // Top bar & quick sheet openers
  dom.btnOpenEvents.addEventListener('click', () => openSheet('sheet-events'));
  dom.btnManageEventsQuick.addEventListener('click', () => openSheet('sheet-events'));
  dom.btnOpenHistory.addEventListener('click', () => openSheet('sheet-history'));
  dom.btnOpenSettings.addEventListener('click', () => openSheet('sheet-settings'));

  dom.btnToggleSound.addEventListener('click', () => {
    settings.soundEnabled = !settings.soundEnabled;
    saveSettings(settings);
    syncSettingsUI();
    showSnackbar(settings.soundEnabled ? 'Effets sonores activés.' : 'Effets sonores coupés.');
  });

  // Close sheets
  dom.sheetBackdrop.addEventListener('click', () => closeAllSheets());
  document.querySelectorAll('[data-close-sheet]').forEach((btn) => {
    btn.addEventListener('click', () => closeAllSheets());
  });

  // Events sheet tabs
  dom.tabEventsList.addEventListener('click', () => {
    dom.tabEventsList.classList.add('is-active');
    dom.tabEventsList.setAttribute('aria-pressed', 'true');
    dom.tabEventsBulk.classList.remove('is-active');
    dom.tabEventsBulk.setAttribute('aria-pressed', 'false');
    dom.panelEventsList.hidden = false;
    dom.panelEventsBulk.hidden = true;
  });

  dom.tabEventsBulk.addEventListener('click', () => {
    dom.tabEventsBulk.classList.add('is-active');
    dom.tabEventsBulk.setAttribute('aria-pressed', 'true');
    dom.tabEventsList.classList.remove('is-active');
    dom.tabEventsList.setAttribute('aria-pressed', 'false');
    dom.panelEventsBulk.hidden = false;
    dom.panelEventsList.hidden = true;
    syncBulkTextarea();
  });

  // Add single event
  dom.formAddEvent.addEventListener('submit', (e) => {
    e.preventDefault();
    const label = dom.inputAddEvent.value.trim();
    if (!label) return;
    allEvents.unshift({ id: createEventId(), label, enabled: true });
    dom.inputAddEvent.value = '';
    onEventsChanged();
    showSnackbar(`« ${label} » ajouté à la roue.`);
  });

  dom.inputSearchEvents.addEventListener('input', renderEventsList);

  dom.btnReactivateAll.addEventListener('click', () => {
    allEvents.forEach((evt) => {
      evt.enabled = true;
    });
    onEventsChanged();
    showSnackbar('Tous les événements ont été réactivés.');
  });

  dom.btnDedupeEvents.addEventListener('click', () => {
    const seen = new Set();
    const before = allEvents.length;
    allEvents = allEvents.filter((evt) => {
      const key = evt.label.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    const removed = before - allEvents.length;
    if (removed > 0) {
      onEventsChanged();
      showSnackbar(`${removed} doublon${removed > 1 ? 's' : ''} supprimé${removed > 1 ? 's' : ''}.`);
    } else {
      showSnackbar('Aucun doublon détecté.');
    }
  });

  // Bulk editor controls
  dom.textareaBulkEvents.addEventListener('input', updateBulkLineCount);
  dom.btnApplyBulk.addEventListener('click', applyBulkEvents);

  dom.btnPresetDefault.addEventListener('click', () => {
    dom.textareaBulkEvents.value = DEFAULT_100_EVENTS.join('\n');
    updateBulkLineCount();
    applyBulkEvents();
  });

  dom.btnPresetNumbers.addEventListener('click', () => {
    dom.textareaBulkEvents.value = generateNumberedEvents(100).join('\n');
    updateBulkLineCount();
    applyBulkEvents();
  });

  dom.btnImportTxt.addEventListener('click', () => dom.inputImportFile.click());
  dom.inputImportFile.addEventListener('change', async () => {
    const file = dom.inputImportFile.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      let lines = [];
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          lines = parsed.map((item) =>
            typeof item === 'string' ? item : item && item.label ? String(item.label) : ''
          );
        }
      } else {
        lines = text.split(/\r?\n/);
      }
      const cleaned = lines.map((l) => l.trim()).filter(Boolean);
      if (cleaned.length < 2) {
        showSnackbar('Le fichier doit contenir au moins 2 événements.');
      } else {
        dom.textareaBulkEvents.value = cleaned.join('\n');
        updateBulkLineCount();
        applyBulkEvents();
      }
    } catch {
      showSnackbar('Impossible de lire ce fichier.');
    } finally {
      dom.inputImportFile.value = '';
    }
  });

  dom.btnExportTxt.addEventListener('click', () => {
    const content = allEvents.map((e) => e.label).join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'luckyroll-evenements.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showSnackbar('Liste exportée en .txt.');
  });

  // History actions
  dom.btnClearHistory.addEventListener('click', () => {
    history = [];
    saveHistory(history);
    renderHistory();
    showSnackbar('Historique effacé.');
  });

  // Settings controls
  dom.themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      settings.theme = btn.dataset.themeChoice;
      saveSettings(settings);
      applyAppearance();
    });
  });

  dom.paletteButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      settings.palette = btn.dataset.paletteChoice;
      saveSettings(settings);
      applyAppearance();
    });
  });

  dom.sliderSpinDuration.addEventListener('input', () => {
    settings.spinDuration = Number(dom.sliderSpinDuration.value);
    dom.sliderDurationValue.textContent = `${settings.spinDuration} s`;
    saveSettings(settings);
  });

  dom.switchSound.addEventListener('change', () => {
    settings.soundEnabled = dom.switchSound.checked;
    saveSettings(settings);
    syncSettingsUI();
  });

  dom.switchConfetti.addEventListener('change', () => {
    settings.confettiEnabled = dom.switchConfetti.checked;
    saveSettings(settings);
  });

  dom.switchRemoveWinner.addEventListener('change', () => {
    settings.removeWinner = dom.switchRemoveWinner.checked;
    saveSettings(settings);
  });

  dom.btnResetEvents.addEventListener('click', () => {
    allEvents = labelsToEvents(DEFAULT_100_EVENTS);
    onEventsChanged();
    showSnackbar('Les 100 événements par défaut ont été restaurés.');
  });

  // Secret 5-tap trigger on Version footer inside Settings
  dom.btnVersionSecret.addEventListener('click', () => {
    versionTapCount += 1;
    if (versionTapTimer) clearTimeout(versionTapTimer);

    if (versionTapCount >= 5) {
      versionTapCount = 0;
      openHiddenConsole();
      return;
    }

    versionTapTimer = setTimeout(() => {
      versionTapCount = 0;
    }, 2200);
  });

  // Hidden console interactions
  dom.btnCloseConsole.addEventListener('click', closeHiddenConsole);
  dom.btnConsoleDone.addEventListener('click', () => {
    closeHiddenConsole();
    closeAllSheets();
  });

  dom.dialogConsole.addEventListener('click', (e) => {
    if (e.target === dom.dialogConsole) closeHiddenConsole();
  });

  dom.rigModeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      consoleState.mode = btn.dataset.rigMode;
      saveConsoleState(consoleState);
      renderConsoleUI();
    });
  });

  dom.btnConsoleClear.addEventListener('click', () => {
    consoleState.mode = 'off';
    consoleState.targetId = null;
    consoleState.poolIds = [];
    consoleState.queueIds = [];
    saveConsoleState(consoleState);
    renderConsoleUI();
  });

  dom.inputConsoleSearch.addEventListener('input', renderConsoleUI);

  dom.switchPoolOnce.addEventListener('change', () => {
    consoleState.poolOnce = dom.switchPoolOnce.checked;
    saveConsoleState(consoleState);
    renderConsoleUI();
  });

  dom.switchNaturalOffset.addEventListener('change', () => {
    consoleState.naturalOffset = dom.switchNaturalOffset.checked;
    saveConsoleState(consoleState);
  });

  // Result dialog interactions
  dom.btnResultClose.addEventListener('click', closeResultDialog);
  dom.btnResultRespin.addEventListener('click', triggerSpin);
  dom.btnResultRemove.addEventListener('click', () => {
    if (lastResult && lastResult.event) {
      disableEventById(lastResult.event.id, true);
      closeResultDialog();
    }
  });
  dom.dialogResult.addEventListener('click', (e) => {
    if (e.target === dom.dialogResult) closeResultDialog();
  });

  // Snackbar undo action
  dom.snackbarAction.addEventListener('click', () => {
    if (typeof snackbarUndoHandler === 'function') {
      const fn = snackbarUndoHandler;
      snackbarUndoHandler = null;
      dom.snackbar.classList.remove('is-visible');
      fn();
    }
  });

  // System dark mode listener
  prefersDarkMedia.addEventListener('change', () => {
    if (settings.theme === 'system') applyAppearance();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Discreet desktop shortcut Ctrl+Shift+K (or Cmd+Shift+K) when Settings is open
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'k') {
      if (activeSheetId === 'sheet-settings' || dom.dialogConsole.classList.contains('is-open')) {
        e.preventDefault();
        if (dom.dialogConsole.classList.contains('is-open')) {
          closeHiddenConsole();
        } else {
          openHiddenConsole();
        }
      }
      return;
    }

    if (e.key === 'Escape') {
      if (dom.dialogConsole.classList.contains('is-open')) {
        closeHiddenConsole();
      } else if (dom.dialogResult.classList.contains('is-open')) {
        closeResultDialog();
      } else if (activeSheetId) {
        closeAllSheets();
      }
      return;
    }

    // Spacebar spins the wheel when on the main stage
    if (
      e.code === 'Space' &&
      !activeSheetId &&
      !dom.dialogConsole.classList.contains('is-open') &&
      !dom.dialogResult.classList.contains('is-open') &&
      !['INPUT', 'TEXTAREA', 'BUTTON'].includes(document.activeElement?.tagName)
    ) {
      e.preventDefault();
      triggerSpin();
    }
  });
}

// ============================================================================
// Bootstrap
// ============================================================================
function init() {
  hydrateIcons();
  initRippleEffect();
  syncSettingsUI();
  applyAppearance();
  updateSpinControlsAvailability();
  renderHistory();
  bindEvents();

  // Wait for Google Fonts to settle then re-render wheel text crisp
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      wheel.rebuildOffscreenWheel();
      wheel.drawFrame();
    });
  }
}

init();
