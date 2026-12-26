// Bootstrap: wires the core session, UI layers, and gestures together.

import { GameSession } from '../game/session.js';
import { evaluateStars } from '../game/stars.js';
import {
  allLevels,
  classicLevels,
  getLevelsForMode,
  findLevel,
  CLASSIC_VERBS,
} from '../game/levels/index.js';
import { generateRandom } from '../game/generator.js';
import { legalVerbs, combineNeedsInput } from '../core/legality.js';
import { findNode, isNum, isSum, isProduct, isGroup, membersOf } from '../core/expression.js';
import { serialize, parse } from '../core/serialize.js';
import { el, clear } from '../util/dom.js';
import { Stage } from './stage.js';
import { History } from './history.js';
import { RadialMenu } from './radial-menu.js';
import { SplitChooser } from './split-chooser.js';
import { GestureRecognizer } from './gestures.js';
import { celebrate } from './animate.js';
import { SettingsMenu, DEFAULT_SETTINGS } from './settings.js';
import { themes, applyTheme } from '../../themes.js';
import { createThemeSync } from '../color/themeSync.js';
import {
  createDifficultySync,
  DEFAULT_DIFFICULTY,
  normalizeDifficulty,
  describeDifficulty,
} from '../difficultySync.js';
import { getDifficultyConfig } from '../difficultyConfig.js';
import { createUrlSettings, parsers } from '../urlSettings.js';

const BEST_STORAGE_PREFIX = 'arithmatic-dynamics:best:';

function bestStorageKey(isClassic) {
  return `${BEST_STORAGE_PREFIX}${isClassic ? 'classic' : 'signature'}`;
}

function readBestScores(isClassic) {
  try {
    const raw = localStorage.getItem(bestStorageKey(isClassic));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function recordBestScore(isClassic, levelId, moves, stars) {
  if (!levelId) return null;
  const scores = readBestScores(isClassic);
  const prev = scores[levelId];
  const next = {
    bestMoves: prev ? Math.min(prev.bestMoves, moves) : moves,
    bestStars: prev ? Math.max(prev.bestStars, stars) : stars,
  };
  scores[levelId] = next;
  try {
    localStorage.setItem(bestStorageKey(isClassic), JSON.stringify(scores));
  } catch {
    /* storage unavailable */
  }
  return next;
}

function hasNegativeOrFraction(node) {
  if (!node) return false;
  if (node.neg || node.recip) return true;
  if (isNum(node)) return node.value < 0 || !Number.isInteger(node.value);
  if (isGroup(node)) return hasNegativeOrFraction(node.child);
  if (isSum(node) || isProduct(node)) {
    return membersOf(node).some((m) => hasNegativeOrFraction(m));
  }
  return false;
}

function isEditableTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable)
  );
}

export function boot(mount) {
  console.log('[app] booting Arithmetic Dynamics');
  const defaultLevelId = allLevels[0]?.id || '';
  const allLevelIds = [...allLevels, ...classicLevels].map((l) => l.id);
  const rawSearchParams = new URLSearchParams(window.location.search);
  const modeAliasClassic = rawSearchParams.get('mode') === 'classic';
  const shouldBypassWelcome =
    rawSearchParams.get('autostart') === '1' ||
    rawSearchParams.get('autostart') === 'true' ||
    rawSearchParams.has('room');

  const urlSettings = createUrlSettings({
    schema: {
      classic: {
        default: false,
        parse: parsers.bool,
        serialize: (val) => (val ? '1' : null),
      },
      level: {
        default: defaultLevelId,
        parse: parsers.enumOf(allLevelIds, defaultLevelId),
      },
      expr: {
        default: '',
        parse: (raw) => String(raw || '').trim(),
      },
      allowMultiply: {
        key: 'mul',
        default: DEFAULT_SETTINGS.allowMultiply,
        parse: (raw) => raw !== '0' && raw !== 'false',
        serialize: (val) => (val ? '1' : '0'),
      },
      difficulty: {
        key: 'difficulty',
        default: DEFAULT_DIFFICULTY,
        parse: (raw) => {
          const trimmed = String(raw || '')
            .trim()
            .toLowerCase();
          if (trimmed === 'custom') return 'custom';
          return normalizeDifficulty(trimmed);
        },
      },
      minTerm: {
        key: 'min',
        default: DEFAULT_SETTINGS.minTerm,
        parse: parsers.int(1, 999, DEFAULT_SETTINGS.minTerm),
      },
      maxTerm: {
        key: 'max',
        default: DEFAULT_SETTINGS.maxTerm,
        parse: parsers.int(1, 999, DEFAULT_SETTINGS.maxTerm),
      },
      ops: {
        default: DEFAULT_SETTINGS.ops,
        parse: parsers.int(1, 8, DEFAULT_SETTINGS.ops),
      },
      customThreshold: {
        key: 'threshold',
        default: DEFAULT_SETTINGS.customThreshold,
        parse: parsers.int(1, 999, DEFAULT_SETTINGS.customThreshold),
      },
      customFactors: {
        key: 'factors',
        default: DEFAULT_SETTINGS.customFactors,
        parse: (raw) => {
          const parsed = String(raw)
            .split(/[\s,]+/)
            .map((s) => Math.floor(Number(s)))
            .filter((n) => Number.isFinite(n) && n > 1);
          return parsed.length ? parsed : DEFAULT_SETTINGS.customFactors;
        },
        serialize: (val) => (Array.isArray(val) ? val.join(',') : ''),
        equals: (a, b) =>
          Array.isArray(a) &&
          Array.isArray(b) &&
          a.length === b.length &&
          a.every((v, i) => v === b[i]),
      },
    },
  });

  function defaultLevelForMode(isClassic) {
    return getLevelsForMode(isClassic)[0]?.id || defaultLevelId;
  }

  function extractSettings(urlVals, forceClassic = false, rawParams = rawSearchParams) {
    const rawDiff = rawParams.get('difficulty') || rawParams.get('diff');
    const isCustomDiff = rawDiff && rawDiff.trim().toLowerCase() === 'custom';
    const difficulty = isCustomDiff
      ? 'custom'
      : rawDiff
        ? normalizeDifficulty(rawDiff)
        : urlVals.difficulty;
    const cfg = getDifficultyConfig(difficulty === 'custom' ? DEFAULT_DIFFICULTY : difficulty);
    const hasMin = rawParams.has('min');
    const hasMax = rawParams.has('max');
    const hasOps = rawParams.has('ops');
    const hasMul = rawParams.has('mul');
    const minTerm = hasMin ? urlVals.minTerm : cfg.minTerm;
    const maxTerm = Math.max(minTerm, hasMax ? urlVals.maxTerm : cfg.maxTerm);
    return {
      ...DEFAULT_SETTINGS,
      classicMode: Boolean(urlVals.classic || forceClassic),
      allowMultiply: hasMul ? urlVals.allowMultiply : cfg.allowMultiply,
      difficulty,
      minTerm,
      maxTerm,
      ops: hasOps ? urlVals.ops : cfg.ops,
      customThreshold: urlVals.customThreshold,
      customFactors: [...urlVals.customFactors],
    };
  }

  const initialUrl = urlSettings.read();
  const initialSettings = extractSettings(initialUrl, modeAliasClassic, rawSearchParams);
  const state = {
    level: null,
    session: null,
    settings: initialSettings,
    activeLevelId: initialUrl.level,
    activeExpr: initialUrl.expr,
    startedAtMs: Date.now(),
    initialTermCount: 1,
    mistakes: 0,
  };

  function syncUrl() {
    const modeDefault = defaultLevelForMode(state.settings.classicMode);
    const isCustom = state.settings.difficulty === 'custom';
    const diffCfg = getDifficultyConfig(isCustom ? DEFAULT_DIFFICULTY : state.settings.difficulty);
    urlSettings.write({
      classic: state.settings.classicMode,
      level:
        state.activeExpr || state.activeLevelId === modeDefault
          ? defaultLevelId
          : state.activeLevelId,
      expr: state.activeExpr || '',
      allowMultiply:
        !isCustom && state.settings.allowMultiply === diffCfg.allowMultiply
          ? DEFAULT_SETTINGS.allowMultiply
          : state.settings.allowMultiply,
      difficulty: state.settings.difficulty,
      minTerm:
        !isCustom && state.settings.minTerm === diffCfg.minTerm
          ? DEFAULT_SETTINGS.minTerm
          : state.settings.minTerm,
      maxTerm:
        !isCustom && state.settings.maxTerm === diffCfg.maxTerm
          ? DEFAULT_SETTINGS.maxTerm
          : state.settings.maxTerm,
      ops:
        !isCustom && state.settings.ops === diffCfg.ops ? DEFAULT_SETTINGS.ops : state.settings.ops,
      customThreshold: state.settings.customThreshold,
      customFactors: state.settings.customFactors,
    });
  }

  // Layout scaffold.
  const stageEl = el('div', { class: 'stage', id: 'stage' });
  const menuEl = el('div', { class: 'radial-layer', id: 'radial' });
  const chooserEl = el('div', { class: 'chooser-layer', id: 'chooser' });
  const historyEl = el('div', { class: 'history', id: 'history' });
  const toolbarEl = el('div', { class: 'toolbar', id: 'toolbar' });
  const levelBarEl = el('div', { class: 'level-bar', id: 'levelbar' });
  const settingsEl = el('div', { class: 'settings', id: 'settings-menu' });
  const statusEl = el('div', { class: 'status', id: 'status' });

  const stageWrap = el('div', { class: 'stage-wrap' }, [stageEl, menuEl, chooserEl]);

  clear(mount);
  mount.append(
    levelBarEl,
    el('div', { class: 'main' }, [
      el('div', { class: 'play-col' }, [statusEl, stageWrap, toolbarEl]),
      historyEl,
    ])
  );

  let settings = null;
  const welcomeDiffSelect = document.getElementById('welcome-difficulty-select');
  const rawDiffParam = rawSearchParams.get('difficulty') || rawSearchParams.get('diff');
  const initialCustomDiff = Boolean(rawDiffParam && rawDiffParam.trim().toLowerCase() === 'custom');

  function syncDifficultyBadge() {
    const badge = state._difficultyBadge;
    if (!badge) return;
    if (state.settings.difficulty === 'custom') {
      badge.textContent = 'Custom';
      badge.title = 'Difficulty: Custom auto-combine gate';
      return;
    }
    const info = describeDifficulty(state.settings.difficulty);
    const cfg = getDifficultyConfig(info.id);
    badge.textContent = info.shortLabel;
    badge.title = `Difficulty: ${info.label} — ${cfg.summary}`;
  }

  function applyDifficultyUpdate(info, { source }) {
    const cfg = getDifficultyConfig(info.id);
    if (source === 'boot' || source === 'url') {
      if (!initialCustomDiff) {
        state.settings = {
          ...state.settings,
          difficulty: info.id,
          minTerm: rawSearchParams.has('min') ? state.settings.minTerm : cfg.minTerm,
          maxTerm: Math.max(
            rawSearchParams.has('min') ? state.settings.minTerm : cfg.minTerm,
            rawSearchParams.has('max') ? state.settings.maxTerm : cfg.maxTerm
          ),
          ops: rawSearchParams.has('ops') ? state.settings.ops : cfg.ops,
          allowMultiply: rawSearchParams.has('mul')
            ? state.settings.allowMultiply
            : cfg.allowMultiply,
        };
      }
    } else {
      state.settings = {
        ...state.settings,
        difficulty: info.id,
        minTerm: cfg.minTerm,
        maxTerm: cfg.maxTerm,
        ops: cfg.ops,
        allowMultiply: cfg.allowMultiply,
      };
    }

    if (welcomeDiffSelect && state.settings.difficulty !== 'custom') {
      welcomeDiffSelect.value = info.id;
    }
    settings?.syncDifficulty(state.settings.difficulty, state.settings);
    syncDifficultyBadge();

    if (source !== 'boot' && source !== 'url') {
      syncUrl();
      if (state.session) {
        if (
          (source === 'bar' || source === 'storage') &&
          state.session.moveCount === 0 &&
          state.level &&
          String(state.level.id || '').startsWith('rand-')
        ) {
          loadGenerated();
        } else {
          updateStatus();
        }
      }
    }
  }

  const difficultySync = createDifficultySync({
    onApply: applyDifficultyUpdate,
  });

  if (welcomeDiffSelect) {
    difficultySync.populateSelect(welcomeDiffSelect);
    welcomeDiffSelect.value =
      state.settings.difficulty === 'custom' ? difficultySync.get() : state.settings.difficulty;
    welcomeDiffSelect.addEventListener('change', () => {
      difficultySync.set(welcomeDiffSelect.value);
    });
  }

  const themeSync = createThemeSync({
    gameId: 'arithmatic-dynamics',
    themes,
    onApply: (themeId) => {
      applyTheme(themeId);
      document.documentElement.style.colorScheme = '';
      settings?.syncTheme(themeId);
    },
  });

  const stage = new Stage(stageEl, { onSelect: handleSelect });
  const history = new History(historyEl, { onRewind: handleRewind });
  const radial = new RadialMenu(menuEl, { onVerb: applyVerb });
  const chooser = new SplitChooser(chooserEl, { onChoose: onSplitChoose });
  settings = new SettingsMenu(settingsEl, {
    settings: state.settings,
    themes,
    getTheme: () => themeSync.getTheme(),
    onThemeSelect: (id) => themeSync.select(id),
    populateDifficultySelect: (sel) => difficultySync.populateSelect(sel),
    onDifficultySelect: (id) => difficultySync.set(id),
    onChange: (s) => {
      const classicChanged = Boolean(s.classicMode) !== Boolean(state.settings.classicMode);
      state.settings = s;
      if (classicChanged) {
        applyClassicModeUI({ reloadLevel: true });
      }
      syncDifficultyBadge();
      if (state.session) updateStatus();
      syncUrl();
    },
  });

  // selection is an array of 0..2 ids.
  let selection = [];
  let splitTargetId = null;
  let splitMode = 'split';
  // Clicking/tapping empty gamespace clears the current selection.
  stageEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest && e.target.closest('.tile')) return;
    if (selection.length) clearSelection();
  });

  new GestureRecognizer(stageEl, {
    onTap: (id, elm, kind) => handleSelect(id, elm),
    onLongPress: (id, elm) => openMenu([id], elm),
    onDragCombine: (fromId, toId) => tryPair(fromId, toId, 'combine'),
    onDragSwap: (fromId, toId) => tryPair(fromId, toId, 'swap'),
  });

  // Welcome overlay & Help modal elements (defined in index.html).
  const welcomeOverlay = document.getElementById('welcome-overlay');
  const welcomePlayBtn = document.getElementById('welcome-play-btn');
  const welcomeHelpBtn = document.getElementById('welcome-help-btn');
  const modeSignatureBtn = document.getElementById('mode-signature');
  const modeClassicBtn = document.getElementById('mode-classic');
  const helpModal = document.getElementById('help-modal');
  const helpCloseBtn = document.getElementById('help-close-btn');
  let lastFocusBeforeModal = null;

  function isWelcomeOpen() {
    return Boolean(welcomeOverlay && !welcomeOverlay.hidden);
  }

  function isHelpOpen() {
    return Boolean(helpModal && !helpModal.hidden);
  }

  function showWelcome() {
    if (!welcomeOverlay) return;
    welcomeOverlay.hidden = false;
    syncWelcomeModeButtons();
    if (welcomePlayBtn) welcomePlayBtn.focus();
  }

  function hideWelcome() {
    if (!welcomeOverlay) return;
    welcomeOverlay.hidden = true;
    const firstTile = stageEl.querySelector('.tile:not(.tile-op-sign)');
    if (firstTile && typeof firstTile.focus === 'function') {
      firstTile.focus();
    }
  }

  function openHelp() {
    if (!helpModal) return;
    lastFocusBeforeModal = document.activeElement;
    helpModal.hidden = false;
    if (helpCloseBtn) helpCloseBtn.focus();
  }

  function closeHelp() {
    if (!helpModal || helpModal.hidden) return;
    helpModal.hidden = true;
    if (lastFocusBeforeModal && typeof lastFocusBeforeModal.focus === 'function') {
      lastFocusBeforeModal.focus();
    }
    lastFocusBeforeModal = null;
  }

  function syncWelcomeModeButtons() {
    const isClassic = Boolean(state.settings.classicMode);
    if (modeSignatureBtn) modeSignatureBtn.setAttribute('aria-pressed', String(!isClassic));
    if (modeClassicBtn) modeClassicBtn.setAttribute('aria-pressed', String(isClassic));
  }

  function setClassicMode(isClassic, { reloadLevel = true, syncUrlNow = true } = {}) {
    const next = Boolean(isClassic);
    if (Boolean(state.settings.classicMode) === next) {
      syncWelcomeModeButtons();
      return;
    }
    state.settings = { ...state.settings, classicMode: next };
    settings.setSettings(state.settings);
    applyClassicModeUI({ reloadLevel });
    if (syncUrlNow) syncUrl();
  }

  function populateLevelSelect() {
    const sel = state._levelSelect;
    if (!sel) return;
    clear(sel);
    const levels = getLevelsForMode(state.settings.classicMode);
    for (const lvl of levels) {
      sel.appendChild(el('option', { value: lvl.id }, lvl.id));
    }
  }

  function applyClassicModeUI({ reloadLevel = false } = {}) {
    const isClassic = Boolean(state.settings.classicMode);
    document.documentElement.dataset.classic = isClassic ? 'true' : 'false';
    mount.dataset.classic = isClassic ? 'true' : 'false';
    if (state._classicBadge) {
      state._classicBadge.hidden = !isClassic;
    }
    if (state._customInput) {
      state._customInput.placeholder = isClassic ? 'e.g. 4 + 19 * 2' : 'e.g. 4 + 19 * 2';
    }
    syncWelcomeModeButtons();
    populateLevelSelect();

    if (reloadLevel) {
      const modeLevels = getLevelsForMode(isClassic);
      const currentValid =
        !state.activeExpr && modeLevels.some((l) => l.id === state.activeLevelId);
      if (!currentValid) {
        loadLevel(defaultLevelForMode(isClassic), { syncUrl: false });
      } else if (state._levelSelect) {
        state._levelSelect.value = state.activeLevelId;
      }
      updateStatus();
    }
  }

  if (modeSignatureBtn) {
    modeSignatureBtn.addEventListener('click', () => setClassicMode(false));
  }
  if (modeClassicBtn) {
    modeClassicBtn.addEventListener('click', () => setClassicMode(true));
  }
  if (welcomePlayBtn) {
    welcomePlayBtn.addEventListener('click', () => hideWelcome());
  }
  if (welcomeHelpBtn) {
    welcomeHelpBtn.addEventListener('click', () => openHelp());
  }
  if (helpCloseBtn) {
    helpCloseBtn.addEventListener('click', () => closeHelp());
  }
  if (helpModal) {
    helpModal.addEventListener('pointerdown', (e) => {
      if (e.target === helpModal) closeHelp();
    });
  }

  // Global keyboard handler: Escape closes topmost modal/drawer/selection or
  // toggles the Welcome/Mode overlay; shortcuts never swallow Ctrl/Cmd/Alt
  // browser shortcuts or fire inside form inputs.
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === 'Escape') {
      if (isHelpOpen()) {
        e.preventDefault();
        closeHelp();
        return;
      }
      if (chooser.isOpen()) {
        e.preventDefault();
        chooser.hide();
        return;
      }
      if (settings.isOpen()) {
        e.preventDefault();
        settings.close();
        return;
      }
      if (radial.isOpen() || selection.length > 0) {
        e.preventDefault();
        clearSelection();
        return;
      }
      if (isWelcomeOpen()) {
        e.preventDefault();
        hideWelcome();
        return;
      }
      e.preventDefault();
      showWelcome();
      return;
    }

    if (isEditableTarget(e.target)) return;

    if (e.key === '?') {
      e.preventDefault();
      if (isHelpOpen()) closeHelp();
      else openHelp();
      return;
    }

    if (isWelcomeOpen() || isHelpOpen() || chooser.isOpen()) return;

    const k = e.key.toLowerCase();
    if (k === 'u') {
      e.preventDefault();
      state.session.undo();
      syncHistoryToSession();
    } else if (k === 'y') {
      e.preventDefault();
      state.session.redo();
      syncHistoryToSession();
    } else if (k === 'r') {
      e.preventDefault();
      state.session.reset();
      history.reset();
    } else if (k === 'n') {
      e.preventDefault();
      loadGenerated();
    }
  });

  buildLevelBar();
  buildToolbar();
  syncDifficultyBadge();
  applyClassicModeUI({ reloadLevel: false });
  applyUrlPuzzle(initialUrl);
  if (modeAliasClassic || (state.settings.difficulty !== DEFAULT_DIFFICULTY && !rawDiffParam)) {
    syncUrl();
  }

  if (!shouldBypassWelcome) {
    showWelcome();
  }

  urlSettings.onNavigate((next) => {
    const navParams = new URLSearchParams(window.location.search);
    const navAliasClassic = navParams.get('mode') === 'classic';
    state.settings = extractSettings(next, navAliasClassic, navParams);
    if (state.settings.difficulty !== 'custom') {
      difficultySync.set(state.settings.difficulty);
    }
    settings.setSettings(state.settings);
    syncDifficultyBadge();
    applyClassicModeUI({ reloadLevel: false });
    applyUrlPuzzle(next);
  });

  function applyUrlPuzzle(urlVals) {
    if (urlVals.expr) {
      if (state._customInput) state._customInput.value = urlVals.expr;
      if (loadFromText(urlVals.expr, { syncUrl: false })) return;
    }
    if (state._customInput) state._customInput.value = '';
    const modeLevels = getLevelsForMode(state.settings.classicMode);
    const requested = urlVals.level;
    const isValidForMode = modeLevels.some((l) => l.id === requested);
    const targetId = isValidForMode ? requested : defaultLevelForMode(state.settings.classicMode);
    loadLevel(targetId, { syncUrl: false });
  }

  function buildLevelBar() {
    clear(levelBarEl);
    const sel = el('select', {
      class: 'level-select',
      'aria-label': 'Select level',
      onChange: (e) => loadLevel(e.target.value),
    });
    state._levelSelect = sel;
    populateLevelSelect();
    const classicBadge = el(
      'span',
      {
        id: 'classic-badge',
        class: 'classic-badge',
        title: 'Classic Basics Mode: positive integers with + and × only',
        hidden: !state.settings.classicMode,
      },
      'CLASSIC'
    );
    state._classicBadge = classicBadge;
    const randBtn = el(
      'button',
      {
        class: 'tool-btn',
        type: 'button',
        onClick: () => loadGenerated(),
      },
      '🎲 Random'
    );
    const customInput = el('input', {
      type: 'text',
      class: 'level-custom-input',
      placeholder: 'e.g. 4 + 19 * 2',
      'aria-label': 'Custom expression',
    });
    state._customInput = customInput;
    const loadCustom = () => {
      const text = customInput.value.trim();
      if (!text) return;
      loadFromText(text);
    };
    customInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') loadCustom();
    });
    const customBtn = el(
      'button',
      {
        class: 'tool-btn',
        type: 'button',
        onClick: loadCustom,
      },
      '⌨ Load'
    );
    const helpBtn = el(
      'button',
      {
        class: 'tool-btn tool-btn-icon',
        type: 'button',
        'aria-label': 'How to play and keyboard shortcuts',
        title: 'Help & Shortcuts (?)',
        onClick: () => openHelp(),
      },
      '?'
    );
    const difficultyBadge = el(
      'button',
      {
        id: 'difficulty-badge',
        class: 'difficulty-badge',
        type: 'button',
        'aria-label': 'Current difficulty — open settings',
        onClick: (e) => {
          e.stopPropagation();
          settings.toggle();
        },
      },
      'Normal'
    );
    state._difficultyBadge = difficultyBadge;
    levelBarEl.append(
      sel,
      classicBadge,
      difficultyBadge,
      randBtn,
      customInput,
      customBtn,
      helpBtn,
      settingsEl
    );
  }

  function buildToolbar() {
    clear(toolbarEl);
    const undoBtn = el(
      'button',
      {
        class: 'tool-btn',
        type: 'button',
        onClick: () => {
          state.session.undo();
          syncHistoryToSession();
        },
      },
      '↶ Undo'
    );
    const redoBtn = el(
      'button',
      {
        class: 'tool-btn',
        type: 'button',
        onClick: () => {
          state.session.redo();
          syncHistoryToSession();
        },
      },
      '↷ Redo'
    );
    const resetBtn = el(
      'button',
      {
        class: 'tool-btn',
        type: 'button',
        onClick: () => {
          state.session.reset();
          history.reset();
        },
      },
      '⟲ Reset'
    );
    toolbarEl.append(undoBtn, redoBtn, resetBtn);
  }

  function bindSession() {
    state.session.on('changed', () => {
      stage.setSelection(selection.length ? selection : null);
      stage.render(state.session.expr);
      updateStatus();
    });
    state.session.on('solved', () => onSolved());
  }

  function loadLevel(id, { syncUrl: shouldSync = true } = {}) {
    const level = findLevel(id);
    if (!level) {
      console.warn(`[app] loadLevel: no level found for id "${id}"`);
      return;
    }
    console.log(`[app] loadLevel`, { id });
    state.activeLevelId = id;
    state.activeExpr = '';
    if (state._customInput) state._customInput.value = '';
    startLevel(level, id);
    if (shouldSync) syncUrl();
  }

  function loadGenerated() {
    const s = state.settings || {};
    const diffId = s.difficulty === 'custom' ? difficultySync.get() : s.difficulty;
    const level = generateRandom({
      difficulty: diffId,
      allowMultiply: s.allowMultiply !== undefined ? s.allowMultiply : true,
      minTerm: s.minTerm,
      maxTerm: s.maxTerm,
      ops: s.ops,
      classic: Boolean(s.classicMode),
    });
    state.activeLevelId = defaultLevelForMode(Boolean(s.classicMode));
    state.activeExpr = level.start;
    if (state._customInput) state._customInput.value = level.start;
    startLevel(level, null);
    syncUrl();
  }
  // Build a level from a free-text expression the player typed in.
  function loadFromText(text, { syncUrl: shouldSync = true } = {}) {
    let parsedAst;
    try {
      parsedAst = parse(text); // validate before committing
    } catch (err) {
      flashError(`Could not parse "${text}": ${err.message}`);
      return false;
    }
    const isClassic = Boolean(state.settings.classicMode);
    if (isClassic && hasNegativeOrFraction(parsedAst)) {
      flashError('Classic Basics supports positive integers with + and × only.');
      return false;
    }
    const level = {
      id: null,
      start: text,
      allowedVerbs: isClassic
        ? [...CLASSIC_VERBS]
        : [
            'split',
            'factorize',
            'swap',
            'group',
            'ungroup',
            'combine',
            'cancel',
            'distribute',
            'extract',
          ],
      allowedOps: isClassic ? ['+', '*'] : ['+', '-', '*', '/'],
      stars: [{ id: 'solve', label: 'Solve it', test: (s) => s.isSolved() }],
      hint: null,
    };
    state.activeLevelId = defaultLevelForMode(isClassic);
    state.activeExpr = text;
    startLevel(level, null);
    if (shouldSync) syncUrl();
    return true;
  }

  function countNumNodes(node) {
    if (!node) return 0;
    if (isNum(node)) return 1;
    if (isGroup(node)) return countNumNodes(node.child);
    if (isSum(node) || isProduct(node)) {
      return membersOf(node).reduce((acc, m) => acc + countNumNodes(m), 0);
    }
    return 0;
  }

  function snapshotVisibleExpr(node) {
    if (!node) return null;
    if (isNum(node)) {
      return {
        kind: 'num',
        id: node.id,
        value: node.value,
        neg: Boolean(node.neg),
        recip: Boolean(node.recip),
      };
    }
    if (isGroup(node)) {
      return {
        kind: 'group',
        id: node.id,
        neg: Boolean(node.neg),
        recip: Boolean(node.recip),
        child: snapshotVisibleExpr(node.child),
      };
    }
    if (isSum(node) || isProduct(node)) {
      return {
        kind: isSum(node) ? 'sum' : 'product',
        id: node.id,
        neg: Boolean(node.neg),
        recip: Boolean(node.recip),
        members: membersOf(node).map(snapshotVisibleExpr),
      };
    }
    return null;
  }

  function startLevel(level, id) {
    console.log(`[app] startLevel`, { id, start: level.start, allowedVerbs: level.allowedVerbs });
    state.level = level;
    state.session = new GameSession(level);
    state.startedAtMs = Date.now();
    state.initialTermCount = Math.max(1, countNumNodes(state.session.expr));
    state.mistakes = 0;
    selection = [];
    radial.hide();
    chooser.hide();
    history.reset();
    if (id && state._levelSelect) state._levelSelect.value = id;
    bindSession();
    stage.setSelection(null);
    stage.render(state.session.expr);
    updateStatus();
  }

  function updateStatus() {
    clear(statusEl);
    const s = state.session;
    const isClassic = Boolean(state.settings.classicMode);
    const best = state.level && state.level.id ? readBestScores(isClassic)[state.level.id] : null;
    const bestText = best ? ` · Best: ${best.bestMoves}` : '';
    const showHints =
      state.settings.difficulty === 'custom'
        ? true
        : getDifficultyConfig(state.settings.difficulty).showHints;
    const hintText = showHints && state.level.hint ? ` · Hint: ${state.level.hint}` : '';
    statusEl.appendChild(el('span', {}, `Moves: ${s.moveCount}${bestText}${hintText}`));
  }
  // Resolve the difficulty passed to legality checks. For 'custom' we pass a
  // parameter object { threshold, factors } that difficultyAllows understands;
  // named difficulties are passed through as strings.
  function resolveDifficulty() {
    const s = state.settings || {};
    if (s.difficulty === 'custom') {
      return {
        threshold: s.customThreshold !== null ? s.customThreshold : 10,
        factors: s.customFactors && s.customFactors.length ? s.customFactors : [2, 5],
      };
    }
    return s.difficulty;
  }

  // Tap: build up a selection of up to two adjacent siblings.
  function handleSelect(id, elm) {
    if (selection.includes(id)) {
      selection = selection.filter((x) => x !== id);
    } else {
      // Extend the selection when the new id is a sibling of the current
      // selection (members of the same commutative container). This allows
      // collecting a common factor across 2+ terms of a sum. Otherwise the
      // selection resets to just the new id.
      if (selection.length >= 1 && areAdjacentSiblings(selection[0], id)) {
        selection = [...selection, id];
      } else {
        selection = [id];
      }
    }
    stage.setSelection(selection.length ? selection : null);
    stage.render(state.session.expr);
    if (!selection.length) {
      radial.hide();
      return;
    }
    openMenu(selection, findTileEl(selection[selection.length - 1]));
  }

  function areAdjacentSiblings(aId, bId) {
    const fa = findNode(state.session.expr, aId);
    const fb = findNode(state.session.expr, bId);
    if (!fa || !fb || !fa.parent || fa.parent !== fb.parent) return false;
    if (!(isSum(fa.parent) || isProduct(fa.parent))) return false;
    // Members of the same commutative container may be paired even when
    // they are not physically adjacent.
    return true;
  }

  function findTileEl(id) {
    return stageEl.querySelector(`.tile[data-id="${id}"]`);
  }
  function clearSelection() {
    selection = [];
    stage.setSelection(null);
    stage.render(state.session.expr);
    radial.hide();
  }

  function allowedVerbsForCurrentMode() {
    const base = state.session.allowedVerbs;
    if (!state.settings.classicMode) return base;
    return base.filter((v) => CLASSIC_VERBS.includes(v));
  }

  function openMenu(ids, elm) {
    const verbs = legalVerbs(state.session.expr, ids, allowedVerbsForCurrentMode(), {
      difficulty: resolveDifficulty(),
    });
    if (verbs.length === 0) {
      radial.hide();
      return;
    }
    const rect = elm ? elm.getBoundingClientRect() : null;
    radial.show(verbs, rect);
  }

  function applyVerb(verb) {
    if (!selection.length) return;

    if (verb === 'split') {
      const id = selection[0];
      const found = findNode(state.session.expr, id);
      if (found && isNum(found.node)) openSplit(id, found.node.value, 'split');
      return;
    }
    if (verb === 'factorize') {
      const id = selection[0];
      const found = findNode(state.session.expr, id);
      if (found && isNum(found.node)) doFactorize(id, found.node.value);
      return;
    }
    if (verb === 'ungroup') {
      commit('ungroup', selection[0]);
      return;
    }
    if (verb === 'group') {
      commit('group', selection.slice());
      return;
    }
    if (verb === 'distribute' && selection.length === 2) {
      commitDistribute(selection[0], selection[1]);
      return;
    }
    if (verb === 'extract' && selection.length >= 2) {
      commit('extract', selection.slice());
      return;
    }
    if (verb === 'combine' && selection.length === 2) {
      tryCombine(selection[0], selection[1]);
      return;
    }
    // combine / swap / cancel need two ids.
    if (selection.length === 2) {
      commit(verb, selection[0], selection[1]);
    }
  }

  function openSplit(id, value, mode = 'split') {
    splitTargetId = id;
    splitMode = mode;
    chooser.show(value, mode);
  }
  // Completely factorize a number into its prime factorization and apply
  // it directly (no chooser popup). If the number is prime or |value| < 2,
  // there is nothing to do.
  function doFactorize(id, value) {
    const into = primeFactorString(value);
    if (!into) {
      flashError(`${value} cannot be factorized further`);
      selection = [];
      return;
    }
    const before = serialize(state.session.expr);
    try {
      state.session.apply('factorize', id, { into });
      history.push(before, 'factorize');
      maybeAutoUngroupFactor();
    } catch (err) {
      flashError(err.message);
    }
    selection = [];
  }
  // Build a "p * q * r" string of the prime factorization of |value|.
  // Returns null when there is no non-trivial factorization (prime or
  // magnitude < 2). The sign is carried by the split machinery via the
  // target's neg flag, so we factor the magnitude only.
  function primeFactorString(value) {
    let v = Math.abs(value);
    if (v < 4) return null;
    const factors = [];
    for (let f = 2; f * f <= v; f++) {
      while (v % f === 0) {
        factors.push(f);
        v /= f;
      }
    }
    if (v > 1) factors.push(v);
    if (factors.length < 2) return null;
    return factors.join(' * ');
  }
  // After a factorize, the replacement product is wrapped in a group. If
  // it sits directly inside a product it can be spliced inline.
  function maybeAutoUngroupFactor() {
    autoUngroupPass();
  }

  function onSplitChoose(into) {
    if (!splitTargetId) return;
    const before = serialize(state.session.expr);
    const verb = splitMode === 'factor' ? 'factorize' : 'split';
    try {
      state.session.apply(verb, splitTargetId, { into });
      history.push(before, verb);
      maybeAutoUngroup();
    } catch (err) {
      flashError(err.message);
    }
    splitTargetId = null;
    selection = [];
  }
  // After a split/factorize, the replacement is wrapped in a group to
  // preserve unambiguity. If that group carries no neg/recip flag it is
  // safe to splice inline immediately, so do so automatically.
  function maybeAutoUngroup() {
    const found = findNode(state.session.expr, splitTargetId);
    // The split target id no longer exists; instead locate the new group
    // by scanning for a plain (non-inverse) group whose parent is a
    // matching container. Simpler: attempt ungroup on every plain group
    // that is a direct member of a sum/product and collapses cleanly.
    void found;
    autoUngroupPass();
  }
  // Repeatedly splice away any plain, splicable, or trivial (<= 1 member)
  // groups until none remain. Each successful ungroup is recorded so the
  // history and undo stack stay consistent.
  function autoUngroupPass() {
    let guard = 0;
    while (guard++ < 64) {
      const gid = findPlainSplicableGroup(state.session.expr);
      if (!gid) break;
      try {
        const before = serialize(state.session.expr);
        state.session.apply('ungroup', gid);
        history.push(before, 'ungroup');
      } catch {
        // Leave the group in place if ungroup is illegal, and stop to
        // avoid an infinite loop over an un-splicable group.
        break;
      }
    }
  }
  // Find a group that is a direct member of a matching container
  // (sum-in-sum or product-in-product) and carries no neg/recip flag.
  function findPlainSplicableGroup(root, parent = null) {
    if (!root) return null;
    if (isGroup(root)) {
      const inline =
        parent &&
        !root.neg &&
        !root.recip &&
        ((isSum(parent) && isSum(root.child)) || (isProduct(parent) && isProduct(root.child)));
      // A group of one-or-fewer elements is always safe to unwrap: a
      // single atom child, or a container child with <= 1 member.
      const child = root.child;
      const childMembers = isSum(child) || isProduct(child) ? membersOf(child).length : null;
      // Trivial groups (single atom child, or container with <= 1 member)
      // can always be unwrapped — including at the top level (no parent).
      const trivial = !root.neg && !root.recip && (childMembers === null || childMembers <= 1);
      if (inline || trivial) return root.id;
      return findPlainSplicableGroup(root.child, root);
    }
    if (isSum(root) || isProduct(root)) {
      for (const m of membersOf(root)) {
        const hit = findPlainSplicableGroup(m, root);
        if (hit) return hit;
      }
    }
    return null;
  }

  function commit(verb, ...args) {
    const before = serialize(state.session.expr);
    const prevSelection = selection;
    selection = [];
    try {
      state.session.apply(verb, ...args);
      history.push(before, verb);
      stage.setSelection(null);
      radial.hide();
      autoUngroupPass();
    } catch (err) {
      selection = prevSelection;
      console.warn(`[app] commit "${verb}" failed`, err);
      flashError(err.message);
    }
  }
  // Distribute a factor across a grouped sum. Determines which selected id
  // is the group and which is the plain factor, applies `distribute`, then
  // runs an auto-ungroup pass to tidy the result.
  function commitDistribute(idA, idB) {
    const fa = findNode(state.session.expr, idA);
    const fb = findNode(state.session.expr, idB);
    if (!fa || !fb) return;
    let factorId;
    let groupId;
    if (isGroup(fa.node) && !isGroup(fb.node)) {
      groupId = idA;
      factorId = idB;
    } else if (isGroup(fb.node) && !isGroup(fa.node)) {
      groupId = idB;
      factorId = idA;
    } else {
      flashError('Distribute needs one factor and one group');
      return;
    }
    const before = serialize(state.session.expr);
    const prevSelection = selection;
    selection = [];
    try {
      state.session.apply('distribute', factorId, groupId);
      history.push(before, 'distribute');
      stage.setSelection(null);
      radial.hide();
      autoUngroupPass();
    } catch (err) {
      selection = prevSelection;
      console.warn('[app] distribute failed', err);
      flashError(err.message);
    }
  }
  // Combine two numbers. If the difficulty gate does not permit an
  // automatic fold, prompt the player to enter the answer; otherwise
  // combine immediately.
  function tryCombine(aId, bId) {
    const fa = findNode(state.session.expr, aId);
    const fb = findNode(state.session.expr, bId);
    if (!fa || !fb || !isNum(fa.node) || !isNum(fb.node)) return;
    if (!fa.parent || fa.parent !== fb.parent) return;
    const container = fa.parent;
    if (!(isSum(container) || isProduct(container))) return;
    const needsInput = combineNeedsInput(container, fa.node, fb.node, resolveDifficulty());
    if (!needsInput) {
      commit('combine', aId, bId);
      return;
    }
    const opGlyph = isSum(container) ? '+' : '×';
    chooser.askAnswer(`${serialize(fa.node)} ${opGlyph} ${serialize(fb.node)} = ?`, (answer) => {
      const before = serialize(state.session.expr);
      try {
        state.session.apply('combine', aId, bId, Number(answer));
        history.push(before, 'combine');
        selection = [];
        stage.setSelection(null);
        radial.hide();
      } catch (err) {
        flashError(err.message);
      }
    });
  }

  // Drag-driven pairing: attempt the given verb on two dragged atoms if
  // they are adjacent siblings; combine falls back to cancel when apt.
  function tryPair(fromId, toId, preferred) {
    if (!areAdjacentSiblings(fromId, toId)) return;
    const verbs = legalVerbs(state.session.expr, [fromId, toId], allowedVerbsForCurrentMode(), {
      difficulty: resolveDifficulty(),
    });
    let verb = preferred;
    if (preferred === 'combine' && !verbs.includes('combine') && verbs.includes('cancel')) {
      verb = 'cancel';
    }
    if (!verbs.includes(verb)) return;
    if (verb === 'combine') {
      tryCombine(fromId, toId);
    } else {
      commit(verb, fromId, toId);
    }
  }

  function syncHistoryToSession() {
    history.truncate(state.session.moveCount);
    selection = [];
    stage.setSelection(null);
  }

  function handleRewind(index) {
    const target = index;
    while (state.session.moveCount > target && state.session.canUndo()) {
      state.session.undo();
    }
    history.truncate(state.session.moveCount);
  }

  function onSolved() {
    radial.hide();
    const { earned } = evaluateStars(state.session, state.level);
    const isClassic = Boolean(state.settings.classicMode);
    const best =
      state.level && state.level.id
        ? recordBestScore(isClassic, state.level.id, state.session.moveCount, earned.length)
        : null;
    const bestLine = best
      ? el(
          'div',
          { class: 'solved-best' },
          `${isClassic ? 'Classic' : 'Signature'} Best: ${best.bestMoves} ${best.bestMoves === 1 ? 'move' : 'moves'}`
        )
      : null;
    const banner = el(
      'div',
      { class: 'solved-banner' },
      [
        el('div', { class: 'solved-title' }, `Solved! = ${serialize(state.session.expr)}`),
        el(
          'div',
          { class: 'solved-stars' },
          state.level.stars.map((star) =>
            el(
              'span',
              {
                class: `star ${earned.includes(star.id) ? 'earned' : ''}`,
                title: star.label || star.id,
              },
              earned.includes(star.id) ? '★' : '☆'
            )
          )
        ),
        bestLine,
      ].filter(Boolean)
    );
    statusEl.appendChild(banner);
    celebrate(stageEl.querySelector('.tile'));
  }

  function flashError(msg) {
    state.mistakes += 1;
    console.error(`[app] error:`, msg);
    const note = el('div', { class: 'error-note' }, msg);
    statusEl.appendChild(note);
    setTimeout(() => note.remove(), 1800);
  }

  // Standardized read-only playtest observation adapter (visible state only; no cheating)
  window.__cognotikPlaytest = Object.freeze({
    version: 1,
    gameId: 'arithmatic-dynamics',
    getConfig() {
      const diffId =
        state.settings.difficulty === 'custom'
          ? difficultySync.get()
          : state.settings.difficulty || DEFAULT_DIFFICULTY;
      const cfg = getDifficultyConfig(diffId);
      const params = new URLSearchParams();
      if (diffId && diffId !== DEFAULT_DIFFICULTY) params.set('difficulty', diffId);
      if (state.settings.classicMode) params.set('classic', '1');
      if (state.activeExpr) params.set('expr', state.activeExpr);
      const qs = params.toString();
      return {
        difficultyId: diffId,
        levelOrMode: state.activeExpr
          ? `random-${state.settings.classicMode ? 'classic' : 'sig'}`
          : state.activeLevelId || 'level-1',
        params: {
          minTerm: cfg.minTerm,
          maxTerm: cfg.maxTerm,
          ops: cfg.ops,
          combineMode: cfg.combineMode,
          allowDivision: cfg.allowDivision,
          allowNegatives: cfg.allowNegatives,
          showHints: cfg.showHints,
        },
        shareUrl: qs ? `../../index.html?${qs}` : '../../index.html',
      };
    },
    getPhase() {
      if (isWelcomeOpen()) return 'title';
      if (state.session?.isSolved()) return 'won';
      return 'playing';
    },
    getMetrics() {
      const solved = Boolean(state.session?.isSolved());
      const currentTerms = state.session ? countNumNodes(state.session.expr) : 1;
      const denom = Math.max(1, state.initialTermCount - 1);
      const progress = solved
        ? 1
        : state.initialTermCount <= 1
          ? 0
          : Math.max(0, Math.min(1, (state.initialTermCount - currentTerms) / denom));
      const moves = state.session?.moveCount ?? 0;
      const score = solved
        ? Math.max(20, 120 - moves * 4 - state.mistakes * 10)
        : Math.round(progress * 60);
      return {
        score,
        elapsedMs: Math.max(0, Date.now() - state.startedAtMs),
        moves,
        progress,
        mistakes: state.mistakes,
        custom: {
          initialTerms: state.initialTermCount,
          currentTerms,
          solved,
          expr: state.session ? serialize(state.session.expr) : '',
        },
      };
    },
    getVisibleState() {
      const radialVerbs = Array.from(menuEl.querySelectorAll('.radial-btn')).map(
        (b) => b.dataset.verb || ''
      );
      const chooserTitle = chooserEl.querySelector('.chooser-title')?.textContent || '';
      return {
        expr: state.session ? snapshotVisibleExpr(state.session.expr) : null,
        exprText: state.session ? serialize(state.session.expr) : '',
        selection: selection.slice(),
        radialOpen: radial.isOpen(),
        radialVerbs,
        chooserOpen: chooser.isOpen(),
        chooserTitle,
      };
    },
  });
}
