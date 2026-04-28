// ── State ──
let allEvents = [];
let editingId = null;
let reminderShown = new Set();

// ── DOM ──
const eventsGrid     = document.getElementById('eventsGrid');
const searchInput    = document.getElementById('searchInput');
const filterDate     = document.getElementById('filterDate');
const filterPriority = document.getElementById('filterPriority');
const filterStatus   = document.getElementById('filterStatus');
const modalOverlay   = document.getElementById('modalOverlay');
const modalTitle     = document.getElementById('modalTitle');
const eventForm      = document.getElementById('eventForm');
const notifContainer = document.getElementById('notifContainer');

// ── Init ──
document.addEventListener('DOMContentLoaded', () => {
  loadEvents();
  setInterval(checkReminders, 60000); // check every minute
  setInterval(updateCountdowns, 1000); // update countdowns every second
});

// ── API ──
async function api(action, method = 'GET', body = null) {
  const url = `api.php?action=${action}`;
  const opts = { method, headers: { 'Content-Type': 'application/json' } };
  if (body) opts.body = JSON.stringify(body);

  try {
    const res = await fetch(url, opts);
    return await res.json();
  } catch (e) {
    showNotif('Ошибка сети', e.message, 'error');
    return null;
  }
}

// ── Load Events ──
async function loadEvents() {
  eventsGrid.innerHTML = `<div class="loading"><div class="spinner"></div> Загрузка событий…</div>`;

  const params = new URLSearchParams({
    action:   'get_all',
    search:   searchInput.value,
    date:     filterDate.value,
    priority: filterPriority.value,
    status:   filterStatus.value,
  });

  try {
    const res = await fetch(`api.php?${params}`);
    const data = await res.json();

    if (data.success) {
      allEvents = data.events;
      renderEvents(data.events);
      updateStats(data.events);
    }
  } catch (e) {
    eventsGrid.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Ошибка загрузки</h3><p>${e.message}</p></div>`;
  }
}

// ── Render Events ──
function renderEvents(events) {
  if (!events.length) {
    eventsGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <h3>Событий не найдено</h3>
        <p>Добавьте первое событие или измените фильтры</p>
      </div>`;
    return;
  }

  eventsGrid.innerHTML = events.map((e, i) => createCard(e, i)).join('');
}

function createCard(e, i) {
  const now      = new Date();
  const eventDT  = new Date(`${e.event_date}T${e.event_time}`);
  const diff     = eventDT - now;
  const isPast   = diff < 0;
  const isToday  = e.event_date === now.toISOString().split('T')[0];

  const countdownHTML = e.status === 'planned' && !isPast
    ? `<div class="countdown${diff < 3600000 ? ' urgent' : ''}" data-event-id="${e.id}" data-event-dt="${e.event_date}T${e.event_time}">
         <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
         <span class="countdown-text">${formatCountdown(diff)}</span>
       </div>`
    : '';

  const priorityLabels = { high: 'Высокий', medium: 'Средний', low: 'Низкий' };
  const statusLabels   = { planned: 'Запланировано', completed: 'Выполнено', cancelled: 'Отменено' };

  const reminderLabel = reminderText(e.reminder_time);

  return `
    <div class="event-card priority-${e.priority} status-${e.status}" style="animation-delay:${i * 60}ms" data-id="${e.id}">
      <div class="card-header">
        <div class="card-title">${escHtml(e.title)}</div>
        <span class="badge badge-priority-${e.priority}">${priorityLabels[e.priority]}</span>
      </div>

      <div class="card-meta">
        <span class="meta-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          ${formatDate(e.event_date)}
        </span>
        <span class="meta-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></svg>
          ${e.event_time.slice(0,5)}
        </span>
        ${e.location ? `
        <span class="meta-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          ${escHtml(e.location)}
        </span>` : ''}
        <span class="meta-item">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          ${reminderLabel}
        </span>
        <span class="badge badge-status-${e.status}">${statusLabels[e.status]}</span>
      </div>

      ${e.description ? `<div class="card-desc">${escHtml(e.description)}</div>` : ''}

      ${countdownHTML}

      <div class="card-actions">
        <button class="btn-icon btn-edit" onclick="openEditModal(${e.id})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          Изменить
        </button>
        <button class="btn-icon btn-delete" onclick="deleteEvent(${e.id})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3,6 5,6 21,6"/><path d="M19,6 L18,20a2,2,0,0,1-2,2H8a2,2,0,0,1-2-2L5,6"/><path d="M10,11 L10,17 M14,11 L14,17"/></svg>
          Удалить
        </button>
        ${e.status !== 'completed' ? `
        <button class="btn-icon btn-complete" onclick="quickStatus(${e.id}, 'completed')">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20,6 9,17 4,12"/></svg>
          Готово
        </button>` : ''}
        <select class="status-select" onchange="quickStatus(${e.id}, this.value)">
          <option value="planned"   ${e.status==='planned'   ? 'selected':''}>Запланировано</option>
          <option value="completed" ${e.status==='completed' ? 'selected':''}>Выполнено</option>
          <option value="cancelled" ${e.status==='cancelled' ? 'selected':''}>Отменено</option>
        </select>
      </div>
    </div>`;
}

// ── Stats ──
function updateStats(events) {
  document.getElementById('statTotal').textContent     = events.length;
  document.getElementById('statPlanned').textContent   = events.filter(e => e.status === 'planned').length;
  document.getElementById('statCompleted').textContent = events.filter(e => e.status === 'completed').length;
  document.getElementById('statToday').textContent     = events.filter(e => e.event_date === new Date().toISOString().split('T')[0]).length;
}

// ── Countdowns ──
function updateCountdowns() {
  document.querySelectorAll('.countdown').forEach(el => {
    const dt   = new Date(el.dataset.eventDt);
    const diff = dt - new Date();
    if (diff < 0) {
      el.textContent = '⏰ Событие уже началось';
      return;
    }
    el.querySelector('.countdown-text').textContent = formatCountdown(diff);
    el.classList.toggle('urgent', diff < 3600000);
  });
}

function formatCountdown(ms) {
  if (ms < 0) return 'Уже прошло';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;

  if (d > 0) return `через ${d}д ${h}ч`;
  if (h > 0) return `через ${h}ч ${m}м`;
  if (m > 0) return `через ${m}м ${sec}с`;
  return `через ${sec}с`;
}

// ── Reminders ──
async function checkReminders() {
  const data = await api('get_reminders');
  if (!data?.reminders) return;

  data.reminders.forEach(e => {
    const key = `${e.id}-${e.event_date}-${e.event_time}`;
    if (!reminderShown.has(key)) {
      reminderShown.add(key);
      showNotif(`🔔 Напоминание: ${e.title}`, `Через ${e.reminder_time} мин — ${e.event_time.slice(0,5)} ${e.location ? '• ' + e.location : ''}`, 'reminder');
    }
  });
}

// ── Modal ──
function openAddModal() {
  editingId = null;
  modalTitle.textContent = '+ Новое событие';
  eventForm.reset();

  // Default date to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('fDate').value = today;

  modalOverlay.classList.add('active');
}

async function openEditModal(id) {
  editingId = id;
  modalTitle.textContent = '✏️ Редактировать событие';

  const data = await api(`get_one&id=${id}`);
  if (!data?.event) return;

  const e = data.event;
  document.getElementById('fTitle').value       = e.title;
  document.getElementById('fDescription').value = e.description || '';
  document.getElementById('fDate').value        = e.event_date;
  document.getElementById('fTime').value        = e.event_time.slice(0,5);
  document.getElementById('fReminder').value    = e.reminder_time;
  document.getElementById('fLocation').value    = e.location || '';
  document.getElementById('fPriority').value    = e.priority;
  document.getElementById('fStatus').value      = e.status;

  modalOverlay.classList.add('active');
}

function closeModal() {
  modalOverlay.classList.remove('active');
  editingId = null;
}

// close on overlay click
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

// ── Form Submit ──
eventForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    id:            editingId,
    title:         document.getElementById('fTitle').value.trim(),
    description:   document.getElementById('fDescription').value.trim(),
    event_date:    document.getElementById('fDate').value,
    event_time:    document.getElementById('fTime').value,
    reminder_time: document.getElementById('fReminder').value,
    location:      document.getElementById('fLocation').value.trim(),
    priority:      document.getElementById('fPriority').value,
    status:        document.getElementById('fStatus').value,
  };

  const action = editingId ? 'edit' : 'add';
  const data   = await api(action, 'POST', payload);

  if (data?.success) {
    closeModal();
    showNotif(editingId ? 'Событие обновлено' : 'Событие добавлено', payload.title, 'success');
    loadEvents();
  } else {
    showNotif('Ошибка', data?.message || 'Что-то пошло не так', 'error');
  }
});

// ── Delete ──
async function deleteEvent(id) {
  if (!confirm('Удалить это событие?')) return;
  const data = await api('delete', 'POST', { id });
  if (data?.success) {
    showNotif('Удалено', 'Событие удалено', 'success');
    loadEvents();
  }
}

// ── Quick Status ──
async function quickStatus(id, status) {
  const data = await api('status', 'POST', { id, status });
  if (data?.success) {
    loadEvents();
  }
}

// ── Notifications ──
function showNotif(title, body, type = 'info') {
  const notif = document.createElement('div');
  notif.className = `notif ${type}`;
  notif.style.position = 'relative';
  notif.innerHTML = `
    <div class="notif-title">${title}</div>
    <div class="notif-body">${body}</div>
    <button class="notif-close" onclick="this.parentElement.remove()">✕</button>
  `;
  notifContainer.appendChild(notif);

  setTimeout(() => {
    notif.style.opacity = '0';
    notif.style.transform = 'translateX(20px)';
    setTimeout(() => notif.remove(), 300);
  }, 5000);
}

// ── Filters ──
let searchTimer;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadEvents, 350);
});

filterDate.addEventListener('change',     loadEvents);
filterPriority.addEventListener('change', loadEvents);
filterStatus.addEventListener('change',   loadEvents);

function clearFilters() {
  searchInput.value    = '';
  filterDate.value     = '';
  filterPriority.value = '';
  filterStatus.value   = '';
  loadEvents();
}

// ── Helpers ──
function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}

function reminderText(minutes) {
  if (!minutes) return 'Нет';
  if (minutes < 60) return `за ${minutes} мин`;
  if (minutes < 1440) return `за ${minutes/60}ч`;
  return `за ${minutes/1440}д`;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}