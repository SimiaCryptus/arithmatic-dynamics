// Settings menu — configures game mode and puzzle constraints.
//
// Options:
//   allowMultiply : boolean  (enable ×/÷)
//   difficulty    : canonical 11-level ID ('grade-3'..'grade-10', 'hard',
//                   'very-hard', 'insane') or 'custom'
//
// Emits changes through the onChange callback with the full settings.

import { el, clear, on } from '../util/dom.js';
import { DEFAULT_DIFFICULTY } from '../difficultySync.js';
import { getDifficultyConfig } from '../difficultyConfig.js';

export const DEFAULT_SETTINGS = {
  classicMode: false,
  allowMultiply: true,
  difficulty: DEFAULT_DIFFICULTY,
  minTerm: 1,
  maxTerm: 30,
  ops: 2,
  // Custom-difficulty parameters (used when difficulty === 'custom').
  customThreshold: 10,
  customFactors: [2, 5],
};

export class SettingsMenu {
  constructor(
    root,
    {
      onChange,
      settings,
      themes = [],
      getTheme = null,
      onThemeSelect = null,
      populateDifficultySelect = null,
      onDifficultySelect = null,
    } = {}
  ) {
    this.root = root;
    this.onChange = onChange;
    this.settings = { ...DEFAULT_SETTINGS, ...(settings || {}) };
    this.themes = themes;
    this.getTheme = getTheme;
    this.onThemeSelect = onThemeSelect;
    this.populateDifficultySelect = populateDifficultySelect;
    this.onDifficultySelect = onDifficultySelect;
    this._offDoc = null;
    this._renderButton();
  }

  _renderButton() {
    clear(this.root);
    this._toggle = el(
      'button',
      {
        class: 'tool-btn',
        type: 'button',
        onClick: (e) => {
          e.stopPropagation();
          this.toggle();
        },
      },
      '⚙ Settings'
    );
    this.root.appendChild(this._toggle);
  }

  toggle() {
    if (this._panel) {
      this.close();
    } else {
      this.open();
    }
  }

  open() {
    const panel = el('div', { class: 'settings-panel' });

    // Classic Basics mode toggle.
    const classicChk = el('input', {
      type: 'checkbox',
      id: 'settings-classic-mode',
      checked: Boolean(this.settings.classicMode),
    });
    const mulLabelSpan = el('span', {}, this.settings.classicMode ? ' Enable ×' : ' Enable × ÷');
    classicChk.addEventListener('change', () => {
      this.settings.classicMode = classicChk.checked;
      mulLabelSpan.textContent = this.settings.classicMode ? ' Enable ×' : ' Enable × ÷';
      this._emit();
    });
    const classicRow = el('label', { class: 'settings-row', for: 'settings-classic-mode' }, [
      classicChk,
      el('span', {}, ' Classic Basics (+ and × only)'),
    ]);

    // Multiply/divide toggle.
    const mulChk = el('input', {
      type: 'checkbox',
      id: 'settings-allow-multiply',
      checked: this.settings.allowMultiply,
    });
    mulChk.addEventListener('change', () => {
      this.settings.allowMultiply = mulChk.checked;
      this._emit();
    });
    const mulRow = el('label', { class: 'settings-row', for: 'settings-allow-multiply' }, [
      mulChk,
      mulLabelSpan,
    ]);

    // Difficulty selector (standardized 11-level scale + optional Custom gate).
    const diffSel = el('select', {
      class: 'settings-difficulty',
      'aria-label': 'Difficulty',
    });
    if (typeof this.populateDifficultySelect === 'function') {
      this.populateDifficultySelect(diffSel);
    }
    const customGroup = el('optgroup', { label: 'Custom' }, [
      el('option', { value: 'custom' }, 'Custom — manual gate'),
    ]);
    diffSel.appendChild(customGroup);
    diffSel.value = this.settings.difficulty;

    const diffSummary = el('div', { class: 'settings-diff-summary' });
    const updateDiffSummary = (val) => {
      if (val === 'custom') {
        diffSummary.textContent = 'Custom auto-combine gate (threshold & allowed factors)';
      } else {
        diffSummary.textContent = getDifficultyConfig(val).summary;
      }
    };
    updateDiffSummary(this.settings.difficulty);

    const diffRow = el('div', { class: 'settings-row' }, [
      el('span', { class: 'settings-label' }, 'Difficulty:'),
      diffSel,
    ]);
    // Custom-difficulty parameters: threshold + allowed factors.
    const thresholdInput = el('input', {
      type: 'number',
      class: 'settings-input',
      id: 'settings-custom-threshold',
      value: String(this.settings.customThreshold),
      min: '1',
    });
    const factorsInput = el('input', {
      type: 'text',
      class: 'settings-input',
      id: 'settings-custom-factors',
      value: (this.settings.customFactors || []).join(', '),
    });
    const parseFactors = (str) =>
      String(str)
        .split(/[\s,]+/)
        .map((s) => Math.floor(Number(s)))
        .filter((n) => Number.isFinite(n) && n > 1);
    const syncCustom = () => {
      const t = Math.max(1, Math.floor(Number(thresholdInput.value) || 1));
      thresholdInput.value = String(t);
      this.settings.customThreshold = t;
      const f = parseFactors(factorsInput.value);
      this.settings.customFactors = f.length ? f : [2, 5];
      this._emit();
    };
    thresholdInput.addEventListener('change', syncCustom);
    factorsInput.addEventListener('change', syncCustom);
    const customRow = el('div', { class: 'settings-row', id: 'settings-custom-row' }, [
      el('span', { class: 'settings-label' }, 'Custom:'),
      el('span', {}, ' below '),
      thresholdInput,
      el('span', {}, ' or factors '),
      factorsInput,
    ]);
    const updateCustomVisibility = () => {
      customRow.style.display = diffSel.value === 'custom' ? '' : 'none';
    };
    updateCustomVisibility();

    // Min / max spawned number.
    const minInput = el('input', {
      type: 'number',
      class: 'settings-input',
      id: 'settings-min-term',
      value: String(this.settings.minTerm),
      min: '1',
    });
    const maxInput = el('input', {
      type: 'number',
      class: 'settings-input',
      id: 'settings-max-term',
      value: String(this.settings.maxTerm),
      min: '1',
    });
    const clampRange = () => {
      const mn = Math.max(1, Math.floor(Number(minInput.value) || 1));
      let mx = Math.max(1, Math.floor(Number(maxInput.value) || 1));
      if (mn > mx) mx = mn;
      minInput.value = String(mn);
      maxInput.value = String(mx);
      this.settings.minTerm = mn;
      this.settings.maxTerm = mx;
      this._emit();
    };
    minInput.addEventListener('change', clampRange);
    maxInput.addEventListener('change', clampRange);
    const rangeRow = el('div', { class: 'settings-row' }, [
      el('span', { class: 'settings-label' }, 'Numbers:'),
      minInput,
      el('span', {}, ' to '),
      maxInput,
    ]);

    // Number of operations to spawn.
    const opsInput = el('input', {
      type: 'number',
      class: 'settings-input',
      id: 'settings-ops',
      value: String(this.settings.ops),
      min: '1',
      max: '8',
    });
    opsInput.addEventListener('change', () => {
      const n = Math.max(1, Math.min(8, Math.floor(Number(opsInput.value) || 1)));
      opsInput.value = String(n);
      this.settings.ops = n;
      this._emit();
    });
    const opsRow = el('div', { class: 'settings-row' }, [
      el('span', { class: 'settings-label' }, 'Operations:'),
      opsInput,
    ]);

    diffSel.addEventListener('change', () => {
      const next = diffSel.value;
      this.settings.difficulty = next;
      updateCustomVisibility();
      updateDiffSummary(next);
      if (next !== 'custom') {
        const cfg = getDifficultyConfig(next);
        this.settings.minTerm = cfg.minTerm;
        this.settings.maxTerm = cfg.maxTerm;
        this.settings.ops = cfg.ops;
        this.settings.allowMultiply = cfg.allowMultiply;
        minInput.value = String(cfg.minTerm);
        maxInput.value = String(cfg.maxTerm);
        opsInput.value = String(cfg.ops);
        mulChk.checked = cfg.allowMultiply;
        if (typeof this.onDifficultySelect === 'function') {
          this.onDifficultySelect(next);
          return;
        }
      }
      this._emit();
    });

    panel.append(
      el('div', { class: 'settings-title' }, 'Settings'),
      classicRow,
      mulRow,
      diffRow,
      diffSummary,
      customRow,
      rangeRow,
      opsRow
    );

    if (this.themes.length && this.onThemeSelect) {
      const activeId = this.getTheme ? this.getTheme() : null;
      const grid = el('div', { class: 'theme-picker-grid', role: 'group', 'aria-label': 'Theme' });
      for (const theme of this.themes) {
        const swatches = el('span', { class: 'theme-swatches', 'aria-hidden': 'true' }, [
          el('span', {
            class: 'theme-swatch-dot',
            style: `background:${theme.swatches.canvas}`,
          }),
          el('span', {
            class: 'theme-swatch-dot',
            style: `background:${theme.swatches.brand}`,
          }),
          el('span', {
            class: 'theme-swatch-dot',
            style: `background:${theme.swatches.accent}`,
          }),
        ]);
        const chip = el(
          'button',
          {
            type: 'button',
            class: 'theme-chip',
            'data-theme-id': theme.id,
            'aria-pressed': String(theme.id === activeId),
            onClick: () => {
              this.onThemeSelect(theme.id);
              this.syncTheme(theme.id);
            },
          },
          [swatches, el('span', { class: 'theme-chip-label' }, theme.label)]
        );
        grid.appendChild(chip);
      }
      panel.appendChild(
        el('div', { class: 'settings-theme-section' }, [
          el('span', { class: 'settings-label' }, 'Theme:'),
          grid,
        ])
      );
    }

    this.root.appendChild(panel);
    this._panel = panel;

    if (this._offDoc) this._offDoc();
    this._offDoc = on(document, 'pointerdown', (e) => {
      if (!this.root.contains(e.target)) this.close();
    });
  }

  isOpen() {
    return Boolean(this._panel);
  }

  close() {
    if (this._panel) {
      this._panel.remove();
      this._panel = null;
    }
    if (this._offDoc) {
      this._offDoc();
      this._offDoc = null;
    }
  }

  syncTheme(themeId) {
    if (!this._panel) return;
    for (const chip of this._panel.querySelectorAll('.theme-chip')) {
      chip.setAttribute('aria-pressed', String(chip.dataset.themeId === themeId));
    }
  }

  syncDifficulty(difficultyId, nextSettings = null) {
    if (nextSettings) {
      this.settings = { ...DEFAULT_SETTINGS, ...nextSettings };
    } else {
      this.settings.difficulty = difficultyId;
    }
    if (!this._panel) return;
    const diffSel = this._panel.querySelector('.settings-difficulty');
    if (diffSel && diffSel.value !== this.settings.difficulty) {
      diffSel.value = this.settings.difficulty;
    }
    const customRow = this._panel.querySelector('#settings-custom-row');
    if (customRow) {
      customRow.style.display = this.settings.difficulty === 'custom' ? '' : 'none';
    }
    const summaryEl = this._panel.querySelector('.settings-diff-summary');
    if (summaryEl) {
      summaryEl.textContent =
        this.settings.difficulty === 'custom'
          ? 'Custom auto-combine gate (threshold & allowed factors)'
          : getDifficultyConfig(this.settings.difficulty).summary;
    }
    const minInput = this._panel.querySelector('#settings-min-term');
    if (minInput) minInput.value = String(this.settings.minTerm);
    const maxInput = this._panel.querySelector('#settings-max-term');
    if (maxInput) maxInput.value = String(this.settings.maxTerm);
    const opsInput = this._panel.querySelector('#settings-ops');
    if (opsInput) opsInput.value = String(this.settings.ops);
    const mulChk = this._panel.querySelector('#settings-allow-multiply');
    if (mulChk) mulChk.checked = Boolean(this.settings.allowMultiply);
  }

  getSettings() {
    return { ...this.settings };
  }

  setSettings(next) {
    this.settings = { ...DEFAULT_SETTINGS, ...(next || {}) };
    if (this._panel) {
      this.close();
      this.open();
    }
  }

  _emit() {
    this.onChange && this.onChange(this.getSettings());
  }
}
