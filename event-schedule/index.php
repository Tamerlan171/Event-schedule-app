<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Event Schedule — Менеджер событий</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>

<div class="app-wrapper">

  <!-- ── Header ── -->
  <header class="header">
    <div class="header-brand">
      <div class="logo-icon">📅</div>
      <div>
        <h1>Event Schedule</h1>
        <p class="header-subtitle">Управляй своими событиями и временем</p>
      </div>
    </div>
    <button class="btn-add" onclick="openAddModal()">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
      </svg>
      Добавить событие
    </button>
  </header>

  <!-- ── Stats ── -->
  <div class="stats-bar">
    <div class="stat-card">
      <div class="stat-num" id="statTotal" style="color: var(--accent-light)">0</div>
      <div class="stat-label">Всего</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" id="statPlanned" style="color: var(--status-planned)">0</div>
      <div class="stat-label">Запланировано</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" id="statCompleted" style="color: var(--status-completed)">0</div>
      <div class="stat-label">Выполнено</div>
    </div>
    <div class="stat-card">
      <div class="stat-num" id="statToday" style="color: var(--medium)">0</div>
      <div class="stat-label">Сегодня</div>
    </div>
  </div>

  <!-- ── Controls ── -->
  <div class="controls">
    <div class="search-wrap">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
      <input type="text" id="searchInput" placeholder="Поиск по названию…" />
    </div>

    <input type="date" id="filterDate" title="Фильтр по дате" />

    <select id="filterPriority">
      <option value="">Все приоритеты</option>
      <option value="high">🔴 Высокий</option>
      <option value="medium">🟡 Средний</option>
      <option value="low">🟢 Низкий</option>
    </select>

    <select id="filterStatus">
      <option value="">Все статусы</option>
      <option value="planned">Запланировано</option>
      <option value="completed">Выполнено</option>
      <option value="cancelled">Отменено</option>
    </select>

    <button class="btn-clear" onclick="clearFilters()">✕ Сбросить</button>
  </div>

  <!-- ── Events Grid ── -->
  <div class="events-grid" id="eventsGrid">
    <div class="loading"><div class="spinner"></div> Загрузка…</div>
  </div>

</div>

<!-- ── Modal ── -->
<div class="modal-overlay" id="modalOverlay">
  <div class="modal">
    <div class="modal-header">
      <div class="modal-title" id="modalTitle">Новое событие</div>
      <button class="btn-close" onclick="closeModal()">✕</button>
    </div>

    <form id="eventForm">
      <div class="form-grid">

        <div class="form-group full">
          <label for="fTitle">Название *</label>
          <input type="text" id="fTitle" placeholder="Название события" required />
        </div>

        <div class="form-group full">
          <label for="fDescription">Описание</label>
          <textarea id="fDescription" placeholder="Краткое описание события…"></textarea>
        </div>

        <div class="form-group">
          <label for="fDate">Дата *</label>
          <input type="date" id="fDate" required />
        </div>

        <div class="form-group">
          <label for="fTime">Время *</label>
          <input type="time" id="fTime" required style="background:rgba(255,255,255,.05);border:1px solid var(--glass-border);color:var(--text-primary);border-radius:var(--radius-sm);padding:10px 14px;font-family:'DM Sans',sans-serif;font-size:.9rem;outline:none;width:100%;transition:border-color .2s" />
        </div>

        <div class="form-group">
          <label for="fReminder">Напоминание (мин до)</label>
          <select id="fReminder">
            <option value="0">Без напоминания</option>
            <option value="5">За 5 минут</option>
            <option value="10">За 10 минут</option>
            <option value="15" selected>За 15 минут</option>
            <option value="30">За 30 минут</option>
            <option value="60">За 1 час</option>
            <option value="120">За 2 часа</option>
            <option value="1440">За 1 день</option>
          </select>
        </div>

        <div class="form-group">
          <label for="fLocation">Место</label>
          <input type="text" id="fLocation" placeholder="Офис, Zoom, Телефон…" />
        </div>

        <div class="form-group">
          <label for="fPriority">Приоритет</label>
          <select id="fPriority">
            <option value="low">🟢 Низкий</option>
            <option value="medium" selected>🟡 Средний</option>
            <option value="high">🔴 Высокий</option>
          </select>
        </div>

        <div class="form-group">
          <label for="fStatus">Статус</label>
          <select id="fStatus">
            <option value="planned" selected>Запланировано</option>
            <option value="completed">Выполнено</option>
            <option value="cancelled">Отменено</option>
          </select>
        </div>

      </div>

      <div class="form-actions">
        <button type="button" class="btn-cancel-form" onclick="closeModal()">Отмена</button>
        <button type="submit" class="btn-submit">Сохранить</button>
      </div>
    </form>
  </div>
</div>

<!-- ── Notifications ── -->
<div class="notif-container" id="notifContainer"></div>

<script src="app.js"></script>
</body>
</html>