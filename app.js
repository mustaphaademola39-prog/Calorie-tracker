/* ═══════════════════════════════════════════════
   CalorieFlow — Application Logic
   Pure Vanilla JS · localStorage persistence
   ═══════════════════════════════════════════════ */

;(function () {
  'use strict';

  // ────────────────────────────────────────────
  // Constants & Defaults
  // ────────────────────────────────────────────
  const STORAGE_KEYS = {
    ENTRIES: 'cf_entries',
    SETTINGS: 'cf_settings',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  const MEAL_META = {
    breakfast: { emoji: '🌅', label: 'Breakfast', order: 0 },
    lunch:     { emoji: '☀️', label: 'Lunch',     order: 1 },
    dinner:    { emoji: '🌙', label: 'Dinner',    order: 2 },
    snack:     { emoji: '🍿', label: 'Snack',     order: 3 },
  };

  // ────────────────────────────────────────────
  // State
  // ────────────────────────────────────────────
  let currentDate = todayKey();
  let editingId = null;

  // ────────────────────────────────────────────
  // Helpers
  // ────────────────────────────────────────────
  function todayKey() {
    return dateToKey(new Date());
  }

  function dateToKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function keyToDate(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function shiftDate(key, days) {
    const d = keyToDate(key);
    d.setDate(d.getDate() + days);
    return dateToKey(d);
  }

  function formatDateDisplay(key) {
    const d = keyToDate(key);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    let relative = '';
    if (dateToKey(today) === key) relative = 'Today';
    else if (dateToKey(yesterday) === key) relative = 'Yesterday';
    else if (dateToKey(tomorrow) === key) relative = 'Tomorrow';
    else {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      relative = days[d.getDay()];
    }

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const full = `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;

    return { relative, full };
  }

  function uuid() {
    return 'xxxx-xxxx-xxxx'.replace(/x/g, () =>
      ((Math.random() * 16) | 0).toString(16)
    );
  }

  // ────────────────────────────────────────────
  // Storage
  // ────────────────────────────────────────────
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(s) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
  }

  function loadAllEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveAllEntries(all) {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(all));
  }

  function getEntriesForDate(dateKey) {
    const all = loadAllEntries();
    return all[dateKey] || [];
  }

  function setEntriesForDate(dateKey, entries) {
    const all = loadAllEntries();
    all[dateKey] = entries;
    saveAllEntries(all);
  }

  function addEntry(dateKey, entry) {
    const entries = getEntriesForDate(dateKey);
    entries.push(entry);
    setEntriesForDate(dateKey, entries);
  }

  function updateEntry(dateKey, id, updates) {
    const entries = getEntriesForDate(dateKey);
    const idx = entries.findIndex((e) => e.id === id);
    if (idx >= 0) {
      entries[idx] = { ...entries[idx], ...updates };
      setEntriesForDate(dateKey, entries);
    }
  }

  function deleteEntry(dateKey, id) {
    let entries = getEntriesForDate(dateKey);
    entries = entries.filter((e) => e.id !== id);
    setEntriesForDate(dateKey, entries);
  }

  // ────────────────────────────────────────────
  // DOM References
  // ────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    // Date nav
    btnPrev:   $('#btn-prev-day'),
    btnNext:   $('#btn-next-day'),
    dateDay:   $('#date-day'),
    dateFull:  $('#date-full'),

    // Summary
    ringProgress:  $('#ring-progress'),
    ringRemaining: $('#ring-remaining'),
    statGoal:      $('#stat-goal-val'),
    statConsumed:  $('#stat-consumed-val'),
    statBurned:    $('#stat-burned-val'),

    // Macros
    proteinVal:  $('#macro-protein-val'),
    carbsVal:    $('#macro-carbs-val'),
    fatVal:      $('#macro-fat-val'),
    proteinFill: $('#macro-protein-fill'),
    carbsFill:   $('#macro-carbs-fill'),
    fatFill:     $('#macro-fat-fill'),

    // Meals
    mealsSection: $('#meals-section'),

    // FAB
    fabAdd: $('#fab-add'),

    // Entry Modal
    modalEntry:      $('#modal-entry'),
    formEntry:       $('#form-entry'),
    entryName:       $('#entry-name'),
    entryCalories:   $('#entry-calories'),
    entryMeal:       $('#entry-meal'),
    entryProtein:    $('#entry-protein'),
    entryCarbs:      $('#entry-carbs'),
    entryFat:        $('#entry-fat'),
    entryIsExercise: $('#entry-is-exercise'),
    entryId:         $('#entry-id'),
    modalEntryTitle: $('#modal-entry-title'),
    btnCancelEntry:  $('#btn-cancel-entry'),
    modalEntryClose: $('#modal-entry-close'),

    // Settings Modal
    modalSettings:      $('#modal-settings'),
    formSettings:       $('#form-settings'),
    settingGoal:        $('#setting-goal'),
    settingProtein:     $('#setting-protein'),
    settingCarbs:       $('#setting-carbs'),
    settingFat:         $('#setting-fat'),
    btnSettings:        $('#btn-settings'),
    btnCancelSettings:  $('#btn-cancel-settings'),
    modalSettingsClose: $('#modal-settings-close'),
    btnClearAll:        $('#btn-clear-all'),

    // Toast
    toastContainer: $('#toast-container'),
  };

  // ────────────────────────────────────────────
  // Inject SVG gradient for ring (needs to be in the SVG)
  // ────────────────────────────────────────────
  function injectRingGradient() {
    const svg = document.querySelector('.ring');
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
      <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#6366f1"/>
        <stop offset="50%" stop-color="#a855f7"/>
        <stop offset="100%" stop-color="#ec4899"/>
      </linearGradient>
    `;
    svg.prepend(defs);
    dom.ringProgress.setAttribute('stroke', 'url(#ring-gradient)');
  }

  // ────────────────────────────────────────────
  // Rendering
  // ────────────────────────────────────────────
  function render() {
    renderDate();
    renderSummary();
    renderMacros();
    renderMeals();
  }

  function renderDate() {
    const { relative, full } = formatDateDisplay(currentDate);
    dom.dateDay.textContent = relative;
    dom.dateFull.textContent = full;
  }

  function renderSummary() {
    const settings = loadSettings();
    const entries = getEntriesForDate(currentDate);

    let consumed = 0;
    let burned = 0;
    entries.forEach((e) => {
      if (e.isExercise) burned += e.calories;
      else consumed += e.calories;
    });

    const remaining = Math.max(0, settings.calorieGoal - consumed + burned);
    const progress = Math.min(1, consumed / settings.calorieGoal);

    // Circumference = 2 * PI * r  where r=78
    const circumference = 2 * Math.PI * 78; // ≈ 490
    const offset = circumference * (1 - progress);

    dom.ringProgress.style.strokeDasharray = circumference;
    dom.ringProgress.style.strokeDashoffset = offset;

    // Animate the number
    animateValue(dom.ringRemaining, remaining);
    animateValue(dom.statGoal, settings.calorieGoal);
    animateValue(dom.statConsumed, consumed);
    animateValue(dom.statBurned, burned);

    // Change ring colour when over goal
    if (consumed > settings.calorieGoal) {
      dom.ringRemaining.style.background = 'linear-gradient(135deg, #f87171, #ef4444)';
      dom.ringRemaining.style.webkitBackgroundClip = 'text';
      dom.ringRemaining.style.webkitTextFillColor = 'transparent';
      dom.ringRemaining.style.backgroundClip = 'text';
      document.querySelector('.ring__label').textContent = 'over';
    } else {
      dom.ringRemaining.style.background = 'var(--clr-gradient)';
      dom.ringRemaining.style.webkitBackgroundClip = 'text';
      dom.ringRemaining.style.webkitTextFillColor = 'transparent';
      dom.ringRemaining.style.backgroundClip = 'text';
      document.querySelector('.ring__label').textContent = 'remaining';
    }
  }

  function renderMacros() {
    const settings = loadSettings();
    const entries = getEntriesForDate(currentDate);

    let protein = 0, carbs = 0, fat = 0;
    entries.forEach((e) => {
      if (!e.isExercise) {
        protein += e.protein || 0;
        carbs   += e.carbs || 0;
        fat     += e.fat || 0;
      }
    });

    dom.proteinVal.textContent = Math.round(protein);
    dom.carbsVal.textContent   = Math.round(carbs);
    dom.fatVal.textContent     = Math.round(fat);

    const pPct = settings.proteinGoal ? Math.min(100, (protein / settings.proteinGoal) * 100) : 0;
    const cPct = settings.carbsGoal   ? Math.min(100, (carbs / settings.carbsGoal) * 100) : 0;
    const fPct = settings.fatGoal     ? Math.min(100, (fat / settings.fatGoal) * 100) : 0;

    dom.proteinFill.style.width = pPct + '%';
    dom.carbsFill.style.width   = cPct + '%';
    dom.fatFill.style.width     = fPct + '%';
  }

  function renderMeals() {
    const entries = getEntriesForDate(currentDate);

    // Group by meal
    const groups = {};
    Object.keys(MEAL_META).forEach((key) => {
      groups[key] = [];
    });
    entries.forEach((e) => {
      const meal = e.meal || 'snack';
      if (!groups[meal]) groups[meal] = [];
      groups[meal].push(e);
    });

    let html = '';
    Object.keys(MEAL_META)
      .sort((a, b) => MEAL_META[a].order - MEAL_META[b].order)
      .forEach((mealKey) => {
        const meta = MEAL_META[mealKey];
        const items = groups[mealKey];
        const totalCal = items.reduce((s, e) => s + (e.calories || 0), 0);

        html += `
          <div class="meal-group" data-meal="${mealKey}">
            <div class="meal-group__header">
              <div class="meal-group__title-wrap">
                <span class="meal-group__emoji">${meta.emoji}</span>
                <span class="meal-group__name">${meta.label}</span>
              </div>
              <span class="meal-group__calories">${totalCal} cal</span>
            </div>
            <div class="meal-group__items">
              ${items.length === 0
                ? `<div class="meal-group__empty">No entries yet</div>`
                : items.map((item) => renderMealItem(item)).join('')
              }
            </div>
          </div>
        `;
      });

    dom.mealsSection.innerHTML = html;
  }

  function renderMealItem(item) {
    const macros = [];
    if (item.protein) macros.push(`P: ${Math.round(item.protein)}g`);
    if (item.carbs) macros.push(`C: ${Math.round(item.carbs)}g`);
    if (item.fat) macros.push(`F: ${Math.round(item.fat)}g`);

    const calClass = item.isExercise ? 'meal-item__cal--burned' : '';
    const prefix = item.isExercise ? '-' : '';

    return `
      <div class="meal-item" data-id="${item.id}">
        <div class="meal-item__info">
          <span class="meal-item__name">${escapeHtml(item.name)}</span>
          ${macros.length ? `<span class="meal-item__macros">${macros.join(' · ')}</span>` : ''}
        </div>
        <span class="meal-item__cal ${calClass}">${prefix}${item.calories} cal</span>
        <div class="meal-item__actions">
          <button class="btn btn--icon btn--ghost" onclick="window.__editEntry('${item.id}')" aria-label="Edit ${escapeHtml(item.name)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="btn btn--icon btn--ghost" onclick="window.__deleteEntry('${item.id}')" aria-label="Delete ${escapeHtml(item.name)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </div>
    `;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ────────────────────────────────────────────
  // Animated number counter
  // ────────────────────────────────────────────
  function animateValue(el, newVal) {
    const current = parseInt(el.textContent) || 0;
    if (current === newVal) { el.textContent = newVal; return; }
    const diff = newVal - current;
    const steps = 20;
    const stepTime = 25;
    let step = 0;

    function tick() {
      step++;
      const progress = step / steps;
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = Math.round(current + diff * eased);
      if (step < steps) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ────────────────────────────────────────────
  // Toasts
  // ────────────────────────────────────────────
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3000);
  }

  // ────────────────────────────────────────────
  // Modal Helpers
  // ────────────────────────────────────────────
  function openModal(overlay) {
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(overlay) {
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // ────────────────────────────────────────────
  // Entry Modal
  // ────────────────────────────────────────────
  function openAddEntry() {
    editingId = null;
    dom.modalEntryTitle.textContent = 'Add Entry';
    dom.formEntry.reset();
    dom.entryId.value = '';
    openModal(dom.modalEntry);
    setTimeout(() => dom.entryName.focus(), 300);
  }

  function openEditEntry(id) {
    const entries = getEntriesForDate(currentDate);
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;

    editingId = id;
    dom.modalEntryTitle.textContent = 'Edit Entry';
    dom.entryName.value = entry.name;
    dom.entryCalories.value = entry.calories;
    dom.entryMeal.value = entry.meal || 'snack';
    dom.entryProtein.value = entry.protein || '';
    dom.entryCarbs.value = entry.carbs || '';
    dom.entryFat.value = entry.fat || '';
    dom.entryIsExercise.checked = !!entry.isExercise;
    dom.entryId.value = id;
    openModal(dom.modalEntry);
  }

  function handleSaveEntry(e) {
    e.preventDefault();

    const entry = {
      id: editingId || uuid(),
      name: dom.entryName.value.trim(),
      calories: parseInt(dom.entryCalories.value) || 0,
      meal: dom.entryMeal.value,
      protein: parseFloat(dom.entryProtein.value) || 0,
      carbs: parseFloat(dom.entryCarbs.value) || 0,
      fat: parseFloat(dom.entryFat.value) || 0,
      isExercise: dom.entryIsExercise.checked,
    };

    if (!entry.name) {
      showToast('Please enter a food name', 'error');
      return;
    }

    if (editingId) {
      updateEntry(currentDate, editingId, entry);
      showToast('Entry updated!', 'success');
    } else {
      addEntry(currentDate, entry);
      showToast('Entry added!', 'success');
    }

    closeModal(dom.modalEntry);
    editingId = null;
    render();
  }

  function handleDeleteEntry(id) {
    const entries = getEntriesForDate(currentDate);
    const entry = entries.find((e) => e.id === id);
    if (!entry) return;

    if (confirm(`Delete "${entry.name}"?`)) {
      deleteEntry(currentDate, id);
      showToast('Entry deleted', 'info');
      render();
    }
  }

  // Expose to inline onclick handlers
  window.__editEntry = openEditEntry;
  window.__deleteEntry = handleDeleteEntry;

  // ────────────────────────────────────────────
  // Settings Modal
  // ────────────────────────────────────────────
  function openSettings() {
    const s = loadSettings();
    dom.settingGoal.value = s.calorieGoal;
    dom.settingProtein.value = s.proteinGoal;
    dom.settingCarbs.value = s.carbsGoal;
    dom.settingFat.value = s.fatGoal;
    openModal(dom.modalSettings);
  }

  function handleSaveSettings(e) {
    e.preventDefault();
    const s = {
      calorieGoal: parseInt(dom.settingGoal.value) || 2000,
      proteinGoal: parseInt(dom.settingProtein.value) || 0,
      carbsGoal: parseInt(dom.settingCarbs.value) || 0,
      fatGoal: parseInt(dom.settingFat.value) || 0,
    };
    saveSettings(s);
    closeModal(dom.modalSettings);
    showToast('Settings saved!', 'success');
    render();
  }

  function handleClearAll() {
    if (confirm('This will permanently delete ALL your data. Continue?')) {
      localStorage.removeItem(STORAGE_KEYS.ENTRIES);
      localStorage.removeItem(STORAGE_KEYS.SETTINGS);
      showToast('All data cleared', 'info');
      closeModal(dom.modalSettings);
      render();
    }
  }

  // ────────────────────────────────────────────
  // Date Navigation
  // ────────────────────────────────────────────
  function goToPrevDay() {
    currentDate = shiftDate(currentDate, -1);
    render();
  }

  function goToNextDay() {
    currentDate = shiftDate(currentDate, 1);
    render();
  }

  // ────────────────────────────────────────────
  // Keyboard shortcuts
  // ────────────────────────────────────────────
  function handleKeydown(e) {
    // Escape → close modals
    if (e.key === 'Escape') {
      if (dom.modalEntry.classList.contains('is-open')) closeModal(dom.modalEntry);
      if (dom.modalSettings.classList.contains('is-open')) closeModal(dom.modalSettings);
    }
    // Left/Right arrow when no modal open
    if (!dom.modalEntry.classList.contains('is-open') &&
        !dom.modalSettings.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') goToPrevDay();
      if (e.key === 'ArrowRight') goToNextDay();
    }
  }

  // ────────────────────────────────────────────
  // Event Listeners
  // ────────────────────────────────────────────
  function init() {
    injectRingGradient();

    // Date nav
    dom.btnPrev.addEventListener('click', goToPrevDay);
    dom.btnNext.addEventListener('click', goToNextDay);

    // FAB
    dom.fabAdd.addEventListener('click', openAddEntry);

    // Entry modal
    dom.formEntry.addEventListener('submit', handleSaveEntry);
    dom.btnCancelEntry.addEventListener('click', () => closeModal(dom.modalEntry));
    dom.modalEntryClose.addEventListener('click', () => closeModal(dom.modalEntry));
    dom.modalEntry.addEventListener('click', (e) => {
      if (e.target === dom.modalEntry) closeModal(dom.modalEntry);
    });

    // Settings modal
    dom.btnSettings.addEventListener('click', openSettings);
    dom.formSettings.addEventListener('submit', handleSaveSettings);
    dom.btnCancelSettings.addEventListener('click', () => closeModal(dom.modalSettings));
    dom.modalSettingsClose.addEventListener('click', () => closeModal(dom.modalSettings));
    dom.modalSettings.addEventListener('click', (e) => {
      if (e.target === dom.modalSettings) closeModal(dom.modalSettings);
    });
    dom.btnClearAll.addEventListener('click', handleClearAll);

    // Keyboard
    document.addEventListener('keydown', handleKeydown);

    // Initial render
    render();
  }

  // ────────────────────────────────────────────
  // Boot
  // ────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
