/* =====================================================
   PERSONAL DASHBOARD — app.js
   Only JavaScript file for this project
   ===================================================== */

'use strict';

// =====================================================
// 0. CONSTANTS & STORAGE HELPERS
// =====================================================
const STORAGE = {
  THEME:  'dash_theme',
  NAME:   'dash_name',
  TASKS:  'dash_tasks',
  LINKS:  'dash_links',
  SORT:   'dash_sort',
  TIMER:  'dash_timer_duration',
};

const get  = (key, fallback = null) => { try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fallback; } catch { return fallback; } };
const set  = (key, val)            => { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { console.error('localStorage error', e); } };

// =====================================================
// 1. THEME  (Challenge: Light / Dark mode)
// =====================================================
const themeToggle = document.getElementById('theme-toggle');
const themeIcon   = document.getElementById('theme-icon');

let currentTheme = get(STORAGE.THEME, 'dark');
applyTheme(currentTheme);

function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
  set(STORAGE.THEME, theme);
}

themeToggle.addEventListener('click', () => {
  applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  showToast(currentTheme === 'dark' ? '🌙 Dark mode on' : '☀️ Light mode on', 'info');
});

// =====================================================
// 2. GREETING + CLOCK  (Core: Greeting, Show time & date)
// =====================================================
const clockEl    = document.getElementById('clock');
const dateEl     = document.getElementById('date-display');
const greetingEl = document.getElementById('greeting');

const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function updateClock() {
  const now = new Date();
  const h   = String(now.getHours()).padStart(2,'0');
  const m   = String(now.getMinutes()).padStart(2,'0');
  const s   = String(now.getSeconds()).padStart(2,'0');
  clockEl.textContent = `${h}:${m}:${s}`;

  const day   = DAYS[now.getDay()];
  const date  = now.getDate();
  const month = MONTHS[now.getMonth()];
  const year  = now.getFullYear();
  dateEl.textContent = `${day}, ${month} ${date}, ${year}`;

  const name   = get(STORAGE.NAME, '');
  const hour   = now.getHours();
  let   salute = '';
  if (hour < 12)      salute = 'Good morning';
  else if (hour < 17) salute = 'Good afternoon';
  else if (hour < 21) salute = 'Good evening';
  else                salute = 'Good night';

  greetingEl.textContent = name ? `${salute}, ${name}! 👋` : `${salute}! 👋`;
}

updateClock();
setInterval(updateClock, 1000);

// =====================================================
// 3. CUSTOM NAME  (Challenge: Custom name in greeting)
// =====================================================
const nameModal   = document.getElementById('name-modal');
const nameInput   = document.getElementById('name-input');
const nameSaveBtn = document.getElementById('name-save-btn');
const editNameBtn = document.getElementById('edit-name-btn');

function openNameModal() {
  nameInput.value = get(STORAGE.NAME, '');
  nameModal.classList.remove('hidden');
  setTimeout(() => nameInput.focus(), 50);
}

function saveNameAndClose() {
  const n = nameInput.value.trim();
  set(STORAGE.NAME, n);
  nameModal.classList.add('hidden');
  updateClock();
  if (n) showToast(`👋 Hey, ${n}!`, 'success');
}

// Show on first visit
if (!get(STORAGE.NAME) && get(STORAGE.NAME) !== '') openNameModal();

editNameBtn.addEventListener('click', openNameModal);
nameSaveBtn.addEventListener('click', saveNameAndClose);
nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveNameAndClose(); if (e.key === 'Escape') nameModal.classList.add('hidden'); });
nameModal.addEventListener('click', e => { if (e.target === nameModal) nameModal.classList.add('hidden'); });

// =====================================================
// 4. FOCUS TIMER  (Core + Challenge: custom duration)
// =====================================================
const timerDisplay    = document.getElementById('timer-display');
const timerStatus     = document.getElementById('timer-status');
const timerStartBtn   = document.getElementById('timer-start');
const timerPauseBtn   = document.getElementById('timer-pause');
const timerResetBtn   = document.getElementById('timer-reset');
const customDurationEl= document.getElementById('custom-duration');
const ringProgress    = document.getElementById('ring-progress');

const RING_CIRCUMFERENCE = 2 * Math.PI * 52; // r=52

let timerInterval  = null;
let timerRunning   = false;
let timerTotalSecs = 0;
let timerRemaining = 0;

// Load saved duration
customDurationEl.value = get(STORAGE.TIMER, 25);
resetTimer(false);

function getTimerDuration() {
  const v = parseInt(customDurationEl.value, 10);
  return (isNaN(v) || v < 1) ? 25 : Math.min(v, 180);
}

function formatTime(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2,'0');
  const s = String(secs % 60).padStart(2,'0');
  return `${m}:${s}`;
}

function updateRing(remaining, total) {
  const fraction = total > 0 ? remaining / total : 1;
  const offset   = RING_CIRCUMFERENCE * (1 - fraction);
  ringProgress.style.strokeDasharray  = RING_CIRCUMFERENCE;
  ringProgress.style.strokeDashoffset = offset;
}

function resetTimer(withToast = true) {
  clearInterval(timerInterval);
  timerInterval  = null;
  timerRunning   = false;
  timerTotalSecs = getTimerDuration() * 60;
  timerRemaining = timerTotalSecs;
  timerDisplay.textContent = formatTime(timerRemaining);
  updateRing(timerRemaining, timerTotalSecs);
  timerStatus.textContent   = 'Ready to focus';
  timerStartBtn.disabled    = false;
  timerPauseBtn.disabled    = true;
  timerPauseBtn.textContent = '⏸ Pause';
  if (withToast) showToast('↺ Timer reset', 'info');
}

function startTimer() {
  if (timerRunning) return;
  timerRunning = true;
  timerStartBtn.disabled  = true;
  timerPauseBtn.disabled  = false;
  timerStatus.textContent = '🎯 Focusing…';

  timerInterval = setInterval(() => {
    if (timerRemaining <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      timerDisplay.textContent = '00:00';
      timerStatus.textContent  = '🎉 Session complete!';
      timerStartBtn.disabled   = false;
      timerPauseBtn.disabled   = true;
      updateRing(0, timerTotalSecs);
      showToast('🎉 Focus session complete! Take a break.', 'success');
      return;
    }
    timerRemaining--;
    timerDisplay.textContent = formatTime(timerRemaining);
    updateRing(timerRemaining, timerTotalSecs);
  }, 1000);
}

function pauseTimer() {
  if (!timerRunning) return;
  clearInterval(timerInterval);
  timerRunning = false;
  timerStartBtn.disabled    = false;
  timerPauseBtn.textContent = '▶ Resume';
  timerStatus.textContent   = '⏸ Paused';
}

function resumeTimer() {
  if (timerRunning) return;
  timerPauseBtn.textContent = '⏸ Pause';
  startTimer();
}

timerStartBtn.addEventListener('click', startTimer);
timerPauseBtn.addEventListener('click', () => {
  if (timerRunning) pauseTimer();
  else resumeTimer();
});
timerResetBtn.addEventListener('click', () => resetTimer(true));
customDurationEl.addEventListener('change', () => {
  set(STORAGE.TIMER, getTimerDuration());
  resetTimer(false);
});

// Init ring
updateRing(1, 1);

// =====================================================
// 5. TO-DO LIST  (Core + Challenges: duplicate, sort)
// =====================================================
const todoForm   = document.getElementById('todo-form');
const todoInput  = document.getElementById('todo-input');
const todoList   = document.getElementById('todo-list');
const todoEmpty  = document.getElementById('todo-empty');
const sortSelect = document.getElementById('sort-select');
const editModal  = document.getElementById('edit-modal');
const editInput  = document.getElementById('edit-task-input');
const editSaveBtn   = document.getElementById('edit-save-btn');
const editCancelBtn = document.getElementById('edit-cancel-btn');

let tasks = get(STORAGE.TASKS, []);
let editingTaskId = null;

// Restore sort preference
sortSelect.value = get(STORAGE.SORT, 'default');

function saveTasks()   { set(STORAGE.TASKS, tasks); }
function generateId()  { return Date.now().toString(36) + Math.random().toString(36).slice(2); }

function getSortedTasks() {
  const mode = sortSelect.value;
  const copy = [...tasks];
  if (mode === 'alpha') {
    copy.sort((a, b) => a.text.toLowerCase().localeCompare(b.text.toLowerCase()));
  } else if (mode === 'done') {
    copy.sort((a, b) => Number(a.done) - Number(b.done));
  }
  return copy;
}

function renderTasks() {
  const sorted = getSortedTasks();
  todoList.innerHTML = '';

  if (sorted.length === 0) {
    todoEmpty.style.display = 'block';
  } else {
    todoEmpty.style.display = 'none';
    sorted.forEach(task => {
      const li = document.createElement('li');
      li.className = `task-item${task.done ? ' done' : ''}`;
      li.dataset.id = task.id;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'task-check';
      checkbox.checked = task.done;
      checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.done ? 'incomplete' : 'complete'}`);
      checkbox.addEventListener('change', () => toggleTask(task.id));

      const span = document.createElement('span');
      span.className = 'task-text';
      span.textContent = task.text;

      const actions = document.createElement('div');
      actions.className = 'task-actions';

      const editBtn = document.createElement('button');
      editBtn.className = 'btn btn-edit';
      editBtn.textContent = '✏️';
      editBtn.setAttribute('aria-label', `Edit task: ${task.text}`);
      editBtn.addEventListener('click', () => openEditModal(task.id));

      const delBtn = document.createElement('button');
      delBtn.className = 'btn btn-danger';
      delBtn.textContent = '🗑';
      delBtn.setAttribute('aria-label', `Delete task: ${task.text}`);
      delBtn.addEventListener('click', () => deleteTask(task.id));

      actions.append(editBtn, delBtn);
      li.append(checkbox, span, actions);
      todoList.append(li);
    });
  }
}

function addTask(text) {
  // Challenge: Prevent duplicate tasks (case-insensitive)
  const lower = text.toLowerCase();
  if (tasks.some(t => t.text.toLowerCase() === lower)) {
    showToast('⚠️ Task already exists!', 'error');
    return false;
  }
  tasks.push({ id: generateId(), text, done: false });
  saveTasks();
  renderTasks();
  showToast('✅ Task added!', 'success');
  return true;
}

function toggleTask(id) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.done = !t.done; saveTasks(); renderTasks(); }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
  showToast('🗑 Task deleted', 'info');
}

function openEditModal(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  editingTaskId = id;
  editInput.value = t.text;
  editModal.classList.remove('hidden');
  setTimeout(() => editInput.focus(), 50);
}

function saveEdit() {
  const newText = editInput.value.trim();
  if (!newText) { showToast('⚠️ Task cannot be empty', 'error'); return; }
  // Duplicate check (excluding self)
  const lower = newText.toLowerCase();
  if (tasks.some(t => t.id !== editingTaskId && t.text.toLowerCase() === lower)) {
    showToast('⚠️ Task already exists!', 'error');
    return;
  }
  const t = tasks.find(t => t.id === editingTaskId);
  if (t) { t.text = newText; saveTasks(); renderTasks(); }
  editModal.classList.add('hidden');
  editingTaskId = null;
  showToast('✏️ Task updated', 'success');
}

editSaveBtn.addEventListener('click', saveEdit);
editCancelBtn.addEventListener('click', () => { editModal.classList.add('hidden'); editingTaskId = null; });
editInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') { editModal.classList.add('hidden'); editingTaskId = null; } });
editModal.addEventListener('click', e => { if (e.target === editModal) { editModal.classList.add('hidden'); editingTaskId = null; } });

todoForm.addEventListener('submit', e => {
  e.preventDefault();
  const text = todoInput.value.trim();
  if (!text) return;
  if (addTask(text)) todoInput.value = '';
});

sortSelect.addEventListener('change', () => {
  set(STORAGE.SORT, sortSelect.value);
  renderTasks();
});

renderTasks();

// =====================================================
// 6. QUICK LINKS  (Core)
// =====================================================
const linkForm       = document.getElementById('link-form');
const linkNameInput  = document.getElementById('link-name-input');
const linkUrlInput   = document.getElementById('link-url-input');
const linksGrid      = document.getElementById('links-grid');
const linksEmpty     = document.getElementById('links-empty');

let links = get(STORAGE.LINKS, []);

function saveLinks()  { set(STORAGE.LINKS, links); }

function getFavicon(url) {
  try {
    const origin = new URL(url).origin;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(origin)}&sz=32`;
  } catch { return ''; }
}

function renderLinks() {
  linksGrid.innerHTML = '';
  if (links.length === 0) {
    linksEmpty.style.display = 'block';
    return;
  }
  linksEmpty.style.display = 'none';

  links.forEach((link, idx) => {
    const chip = document.createElement('div');
    chip.className = 'link-chip';

    const favicon = getFavicon(link.url);
    if (favicon) {
      const img = document.createElement('img');
      img.src = favicon;
      img.className = 'favicon';
      img.alt = '';
      img.width = 16;
      img.height = 16;
      chip.append(img);
    }

    const anchor = document.createElement('a');
    anchor.href = link.url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = link.name;
    anchor.style.textDecoration = 'none';
    anchor.style.color = 'inherit';

    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-link';
    removeBtn.textContent = '×';
    removeBtn.setAttribute('aria-label', `Remove ${link.name}`);
    removeBtn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      removeLink(idx);
    });

    chip.append(anchor, removeBtn);
    chip.addEventListener('click', e => {
      if (e.target !== removeBtn) window.open(link.url, '_blank', 'noopener');
    });

    linksGrid.append(chip);
  });
}

function addLink(name, url) {
  // Ensure url has protocol
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
  links.push({ name, url });
  saveLinks();
  renderLinks();
  showToast('🔗 Link added!', 'success');
}

function removeLink(idx) {
  links.splice(idx, 1);
  saveLinks();
  renderLinks();
  showToast('🔗 Link removed', 'info');
}

linkForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = linkNameInput.value.trim();
  const url  = linkUrlInput.value.trim();
  if (!name || !url) { showToast('⚠️ Please enter both label and URL', 'error'); return; }
  addLink(name, url);
  linkNameInput.value = '';
  linkUrlInput.value  = '';
  linkNameInput.focus();
});

renderLinks();

// =====================================================
// 7. TOAST NOTIFICATIONS
// =====================================================
const toast = document.getElementById('toast');
let toastTimer = null;

function showToast(message, type = 'info', duration = 2600) {
  toast.textContent = message;
  toast.className = `toast ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.classList.add('hidden'); }, duration);
}

// =====================================================
// 8. KEYBOARD SHORTCUTS
// =====================================================
document.addEventListener('keydown', e => {
  // Ctrl / Cmd + K → focus task input
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    todoInput.focus();
    todoInput.select();
  }
  // Space → start/pause timer (only when no input focused)
  if (e.key === ' ' && document.activeElement.tagName === 'BODY') {
    e.preventDefault();
    if (!timerRunning && timerRemaining > 0 && timerRemaining < timerTotalSecs) resumeTimer();
    else if (timerRunning) pauseTimer();
    else startTimer();
  }
});

// =====================================================
// 9. INIT COMPLETE
// =====================================================
console.log('Dashboard initialized ✅ — All features loaded.');
