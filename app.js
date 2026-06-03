const MOOD_CONFIG = {
  happy: { color: '#f2a900', glow: 'rgba(242, 169, 0, 0.28)', pastel: '#fbf4df', label: '喜悦', emoji: '' },
  peaceful: { color: '#1f9d72', glow: 'rgba(31, 157, 114, 0.28)', pastel: '#eaf4ef', label: '平静', emoji: '' },
  excited: { color: '#e84f6b', glow: 'rgba(232, 79, 107, 0.28)', pastel: '#faecee', label: '激动', emoji: '' },
  sad: { color: '#3d7fbd', glow: 'rgba(61, 127, 189, 0.28)', pastel: '#edf3f8', label: '忧郁', emoji: '' },
  angry: { color: '#df5a45', glow: 'rgba(223, 90, 69, 0.26)', pastel: '#faeeeb', label: '烦躁', emoji: '' },
  tired: { color: '#8e5cc2', glow: 'rgba(142, 92, 194, 0.26)', pastel: '#f2eef6', label: '疲惫', emoji: '' }
};

const WEATHER_LABELS = {
  sunny: '晴',
  cloudy: '多云',
  rainy: '雨',
  snowy: '雪',
  windy: '风',
  thunder: '雷雨',
  foggy: '雾'
};

const INITIAL_SEEDS = [
  {
    id: 'nova-seed-1',
    date: '2026-06-01',
    weather: 'sunny',
    mood: 'excited',
    title: 'Nova 日记诞生记',
    content: '今天在电脑上跑通了 Nova 的首个版本。相比之前那套略显 AI 感的界面，我更喜欢现在这种干净明朗的浅色系统设计。\n\n清晰的分段控制器、舒适的阅读区和安静的图谱，都更像一个可以长期使用的本地日记工具。每一天的记录都落在一个克制的位置，方便以后回看。',
    x: 0,
    y: 0
  },
  {
    id: 'nova-seed-2',
    date: '2026-06-02',
    weather: 'cloudy',
    mood: 'peaceful',
    title: '安静的一天',
    content: '下午泡了一杯白茶，靠在椅背上看云层缓缓移动。写日记对我来说，是把跳跃、零散的思绪放回一个有秩序的位置。\n\n看着前几天的记录被一条极细的线串联起来，内心有一种别样的充实感。平静的绿色，也是生命中很舒服的底色。',
    x: 130,
    y: -70
  },
  {
    id: 'nova-seed-3',
    date: '2026-06-03',
    weather: 'rainy',
    mood: 'sad',
    title: '雨天的随想',
    content: '今天下着细雨，敲击键盘的声音在房间里回荡。双栏结构和摘要预览让浏览更直接。\n\n如果在图谱里看不清细节，可以直接切到列表页快速查阅每一天的心路。下雨天虽然有一点点落寞的浅蓝色，但静静编码也是一种美妙。',
    x: -160,
    y: -90
  }
];

class NovaApp {
  constructor() {
    this.diaries = [];
    this.filteredDiaries = [];
    this.currentView = 'galaxy';
    this.currentSearchQuery = '';
    this.selectedNoteId = null;
    this.hoveredStar = null;
    this.selectedStar = null;
    this.backgroundStars = [];
    this.camera = { x: 0, y: 0, zoom: 1, targetX: 0, targetY: 0, targetZoom: 1, isTransitioning: false, transitionProgress: 0 };
    this.drag = { isDragging: false, startX: 0, startY: 0, dragged: false };
    this.mouse = { x: 0, y: 0, canvasX: 0, canvasY: 0 };

    this.initDOMRefs();
    this.initCanvas();
    this.loadData();
    this.generateBackgroundStars();
    this.bindEvents();
    this.updateStats();
    this.renderNotesList();
    this.animate();
  }

  initDOMRefs() {
    this.canvas = document.getElementById('universe-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.writeSheet = document.getElementById('write-sheet');
    this.diaryForm = document.getElementById('diary-form');
    this.diaryIdInput = document.getElementById('diary-id');
    this.diaryXInput = document.getElementById('diary-x');
    this.diaryYInput = document.getElementById('diary-y');
    this.diaryDateInput = document.getElementById('diary-date');
    this.diaryWeatherSelect = document.getElementById('diary-weather');
    this.diaryTitleInput = document.getElementById('diary-title');
    this.diaryContentInput = document.getElementById('diary-content');
    this.sheetTitle = document.getElementById('sheet-title');
    this.sheetCancelBtn = document.getElementById('sheet-cancel-btn');
    this.sheetSaveBtn = document.getElementById('sheet-save-btn');
    this.searchInput = document.getElementById('search-input');
    this.searchClear = document.getElementById('search-clear');
    this.addDiaryBtn = document.getElementById('add-diary-btn');
    this.themeToggleBtn = document.getElementById('theme-toggle');
    this.toolbarStarsCount = document.getElementById('toolbar-stars-count');
    this.toolbarDaysCount = document.getElementById('toolbar-days-count');
    this.notesListContainer = document.getElementById('notes-list-container');
    this.notesDetailContainer = document.getElementById('notes-detail-container');
    this.notesSplitView = document.querySelector('.notes-split-view');
    this.collapseListBtn = document.getElementById('collapse-list-btn');
    this.restoreListBtn = document.getElementById('restore-list-btn');
    this.segBtns = document.querySelectorAll('.seg-btn');
    this.dataExportBtn = document.getElementById('data-export');
    this.dataImportBtn = document.getElementById('data-import-btn');
    this.dataImportFile = document.getElementById('data-import-file');
    this.toggleConstellations = document.getElementById('toggle-constellations');
    this.toggleStarNames = document.getElementById('toggle-star-names');
    this.toggleNebula = document.getElementById('toggle-nebula');
    this.tooltip = document.createElement('div');
    this.tooltip.className = 'canvas-tooltip';
    document.body.appendChild(this.tooltip);
    this.applySavedTheme();
    this.applySavedListState();
  }

  initCanvas() {
    this.resizeCanvas();
    window.addEventListener('resize', () => {
      this.resizeCanvas();
      if (this.hoveredStar) this.updateTooltipPosition();
    });
  }

  applySavedTheme() {
    this.setTheme(localStorage.getItem('nova_theme') || 'light');
  }

  setTheme(theme) {
    const nextTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem('nova_theme', nextTheme);
    if (this.themeToggleBtn) {
      this.themeToggleBtn.innerText = nextTheme === 'dark' ? '☀' : '☾';
      this.themeToggleBtn.title = nextTheme === 'dark' ? '切换日间模式' : '切换夜间模式';
      this.themeToggleBtn.setAttribute('aria-label', this.themeToggleBtn.title);
    }
  }

  isDarkTheme() {
    return document.documentElement.dataset.theme === 'dark';
  }

  applySavedListState() {
    const collapsed = localStorage.getItem('nova_list_collapsed') === 'true';
    this.setListCollapsed(collapsed);
  }

  setListCollapsed(collapsed) {
    if (!this.notesSplitView) return;
    this.notesSplitView.classList.toggle('list-collapsed', collapsed);
    localStorage.setItem('nova_list_collapsed', String(collapsed));
  }

  resizeCanvas() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
  }

  loadData() {
    const raw = localStorage.getItem('nova_diaries') || localStorage.getItem('astro_diaries');
    if (raw) {
      try {
        this.diaries = JSON.parse(raw).map((item, index) => ({
          id: item.id || `nova-${Date.now()}-${index}`,
          date: item.date || new Date().toISOString().slice(0, 10),
          weather: item.weather || 'sunny',
          mood: item.mood || 'peaceful',
          title: item.title || '无标题日记',
          content: item.content || '',
          x: Number.isFinite(Number(item.x)) ? Number(item.x) : index * 90,
          y: Number.isFinite(Number(item.y)) ? Number(item.y) : 0
        }));
      } catch {
        this.diaries = [...INITIAL_SEEDS];
      }
    } else {
      this.diaries = [...INITIAL_SEEDS];
    }
    this.saveData();
    this.applyFilters();
  }

  saveData() {
    localStorage.setItem('nova_diaries', JSON.stringify(this.diaries));
  }

  getNextSpiralCoords() {
    const goldenAngle = 137.5 * (Math.PI / 180);
    const i = this.diaries.length;
    const r = 140 * Math.sqrt(i + 1);
    const theta = i * goldenAngle;
    return { x: Math.round(r * Math.cos(theta)), y: Math.round(r * Math.sin(theta)) };
  }

  applyFilters() {
    const query = this.currentSearchQuery.trim().toLowerCase();
    this.filteredDiaries = this.diaries.filter(d => {
      if (!query) return true;
      return d.title.toLowerCase().includes(query) ||
        d.content.toLowerCase().includes(query) ||
        d.date.includes(query) ||
        (MOOD_CONFIG[d.mood] && MOOD_CONFIG[d.mood].label.includes(query));
    });
    this.renderNotesList();
    this.updateStats();
  }

  switchView(viewName) {
    this.currentView = viewName;
    this.segBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.view === viewName));
    document.querySelectorAll('.view-pane').forEach(pane => {
      pane.classList.toggle('active', pane.id === `pane-${viewName}`);
    });
    if (viewName === 'galaxy') setTimeout(() => this.resizeCanvas(), 50);
  }

  updateStats() {
    const totalCount = this.diaries.length;
    if (this.toolbarStarsCount) this.toolbarStarsCount.innerText = totalCount;
    let totalDays = 1;
    if (totalCount > 0) {
      const dates = this.diaries.map(d => new Date(d.date).getTime()).filter(Number.isFinite);
      if (dates.length > 0) totalDays = Math.ceil((Math.max(...dates) - Math.min(...dates)) / 86400000) + 1;
    }
    if (this.toolbarDaysCount) this.toolbarDaysCount.innerText = Number.isFinite(totalDays) ? totalDays : 1;
  }

  renderNotesList() {
    if (!this.notesListContainer) return;
    this.notesListContainer.innerHTML = '';
    if (this.filteredDiaries.length === 0) {
      this.notesListContainer.innerHTML = '<div style="padding: 40px; text-align: center; color: var(--muted); font-size: 13px;">暂无匹配的日记</div>';
      return;
    }
    [...this.filteredDiaries].sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(note => {
      const item = document.createElement('div');
      item.className = `note-item ${note.id === this.selectedNoteId ? 'selected' : ''}`;
      const excerpt = note.content.replace(/[\r\n]+/g, ' ').slice(0, 44);
      item.innerHTML = `
        <div class="note-item-header">
          <span class="note-item-title">${this.escapeHTML(note.title || '无标题日记')}</span>
          <span class="note-item-mood"></span>
        </div>
        <div class="note-item-meta">
          <span>${this.escapeHTML(note.date)}</span>
          <span>${WEATHER_LABELS[note.weather] || '晴'}</span>
        </div>
        <div class="note-item-excerpt">${this.escapeHTML(excerpt)}${note.content.length > 44 ? '...' : ''}</div>
      `;
      item.addEventListener('click', () => {
        this.selectedNoteId = note.id;
        this.renderNotesList();
        this.renderNoteDetail(note);
      });
      this.notesListContainer.appendChild(item);
    });
    if (this.selectedNoteId) {
      const active = this.diaries.find(d => d.id === this.selectedNoteId);
      if (active) this.renderNoteDetail(active);
    } else {
      this.resetNoteDetailEmptyState();
    }
  }

  renderNoteDetail(note) {
    this.notesDetailContainer.innerHTML = `
      <div class="note-viewer">
        <div class="note-viewer-header">
          <div class="note-viewer-meta">
            <span>${this.escapeHTML(note.date)}</span>
            <span>${WEATHER_LABELS[note.weather] || '晴'}</span>
          </div>
          <h1 class="note-viewer-title">${this.escapeHTML(note.title)}</h1>
        </div>
        <article class="note-viewer-body">${this.escapeHTML(note.content)}</article>
        <div class="note-viewer-footer">
          <button class="note-detail-btn" id="note-btn-edit">编辑</button>
          <button class="note-detail-btn danger" id="note-btn-delete">删除</button>
        </div>
      </div>
    `;
    document.getElementById('note-btn-edit').addEventListener('click', () => this.openWriteSheet(note));
    document.getElementById('note-btn-delete').addEventListener('click', () => this.deleteDiary(note.id));
  }

  resetNoteDetailEmptyState() {
    this.selectedNoteId = null;
    this.notesDetailContainer.innerHTML = `
      <div class="notes-empty-state">
        <h3>选择一篇日记</h3>
        <p>从左侧列表进入阅读，或点击“写日记”记录新的片刻。</p>
      </div>
    `;
  }

  deleteDiary(id) {
    if (!confirm('确定要删除这篇日记吗？此操作不可撤回。')) return;
    this.diaries = this.diaries.filter(d => d.id !== id);
    this.saveData();
    this.applyFilters();
    this.resetNoteDetailEmptyState();
    this.hoveredStar = null;
  }

  generateBackgroundStars() {
    this.backgroundStars = [];
    for (let i = 0; i < 250; i++) {
      this.backgroundStars.push({
        x: (Math.random() - 0.5) * 4000,
        y: (Math.random() - 0.5) * 4000,
        size: Math.random() * 1.3 + 0.5,
        alpha: Math.random() * 0.18 + 0.08,
        twinkleSpeed: 0.008 + Math.random() * 0.015,
        twinklePhase: Math.random() * Math.PI * 2
      });
    }
  }

  screenToUniverse(sx, sy) {
    return {
      x: (sx - this.canvas.width / 2) / this.camera.zoom + this.camera.x,
      y: (sy - this.canvas.height / 2) / this.camera.zoom + this.camera.y
    };
  }

  universeToScreen(ux, uy) {
    return {
      x: (ux - this.camera.x) * this.camera.zoom + this.canvas.width / 2,
      y: (uy - this.camera.y) * this.camera.zoom + this.canvas.height / 2
    };
  }

  bindEvents() {
    this.canvas.addEventListener('mousedown', e => this.onMouseDown(e));
    window.addEventListener('mousemove', e => this.onMouseMove(e));
    window.addEventListener('mouseup', () => this.onMouseUp());
    this.canvas.addEventListener('wheel', e => this.onWheel(e), { passive: false });
    this.canvas.addEventListener('touchstart', e => this.onTouchStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', e => this.onTouchMove(e), { passive: false });
    this.canvas.addEventListener('touchend', () => this.onTouchEnd());
    this.canvas.addEventListener('dblclick', e => this.onDoubleClick(e));
    this.segBtns.forEach(btn => btn.addEventListener('click', () => this.switchView(btn.dataset.view)));
    this.addDiaryBtn.addEventListener('click', () => this.openWriteSheet());
    this.sheetCancelBtn.addEventListener('click', () => this.closeWriteSheet());
    this.sheetSaveBtn.addEventListener('click', () => this.diaryForm.requestSubmit());
    this.diaryForm.addEventListener('submit', e => this.onFormSubmit(e));
    this.searchInput.addEventListener('input', e => {
      this.currentSearchQuery = e.target.value;
      this.applyFilters();
    });
    this.searchClear.addEventListener('click', () => {
      this.searchInput.value = '';
      this.currentSearchQuery = '';
      this.applyFilters();
      this.searchInput.focus();
    });
    this.themeToggleBtn.addEventListener('click', () => this.setTheme(this.isDarkTheme() ? 'light' : 'dark'));
    this.collapseListBtn.addEventListener('click', () => this.setListCollapsed(true));
    this.restoreListBtn.addEventListener('click', () => this.setListCollapsed(false));
    this.dataExportBtn.addEventListener('click', () => this.exportData());
    this.dataImportBtn.addEventListener('click', () => this.dataImportFile.click());
    this.dataImportFile.addEventListener('change', e => this.importData(e));
  }

  onMouseDown(e) {
    this.drag.isDragging = true;
    this.drag.startX = e.clientX;
    this.drag.startY = e.clientY;
    this.drag.dragged = false;
    this.camera.targetX = this.camera.x;
    this.camera.targetY = this.camera.y;
    this.camera.targetZoom = this.camera.zoom;
    this.camera.isTransitioning = false;
  }

  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.canvasX = e.clientX - rect.left;
    this.mouse.canvasY = e.clientY - rect.top;
    const univ = this.screenToUniverse(this.mouse.canvasX, this.mouse.canvasY);
    this.mouse.x = univ.x;
    this.mouse.y = univ.y;
    if (this.drag.isDragging) {
      const dx = e.clientX - this.drag.startX;
      const dy = e.clientY - this.drag.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.drag.dragged = true;
      this.camera.x -= dx / this.camera.zoom;
      this.camera.y -= dy / this.camera.zoom;
      this.drag.startX = e.clientX;
      this.drag.startY = e.clientY;
    } else {
      this.detectHoverStar();
    }
  }

  onMouseUp() {
    if (!this.drag.isDragging) return;
    this.drag.isDragging = false;
    if (!this.drag.dragged) this.handleClick();
  }

  onWheel(e) {
    e.preventDefault();
    const nextZoom = Math.max(0.15, Math.min(4, this.camera.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    const before = this.screenToUniverse(this.mouse.canvasX, this.mouse.canvasY);
    this.camera.zoom = nextZoom;
    this.camera.targetZoom = nextZoom;
    const after = this.screenToUniverse(this.mouse.canvasX, this.mouse.canvasY);
    this.camera.x += before.x - after.x;
    this.camera.y += before.y - after.y;
    this.camera.targetX = this.camera.x;
    this.camera.targetY = this.camera.y;
  }

  onTouchStart(e) {
    if (e.touches.length === 1) {
      this.drag.isDragging = true;
      this.drag.startX = e.touches[0].clientX;
      this.drag.startY = e.touches[0].clientY;
      this.drag.dragged = false;
    } else if (e.touches.length === 2) {
      this.drag.isDragging = false;
      this.touchStartDist = this.getTouchDist(e);
      this.touchStartZoom = this.camera.zoom;
    }
  }

  onTouchMove(e) {
    if (this.drag.isDragging && e.touches.length === 1) {
      e.preventDefault();
      const dx = e.touches[0].clientX - this.drag.startX;
      const dy = e.touches[0].clientY - this.drag.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) this.drag.dragged = true;
      this.camera.x -= dx / this.camera.zoom;
      this.camera.y -= dy / this.camera.zoom;
      this.drag.startX = e.touches[0].clientX;
      this.drag.startY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      e.preventDefault();
      this.camera.zoom = Math.max(0.15, Math.min(4, this.touchStartZoom * (this.getTouchDist(e) / this.touchStartDist)));
      this.camera.targetZoom = this.camera.zoom;
    }
  }

  onTouchEnd() {
    if (!this.drag.isDragging) return;
    this.drag.isDragging = false;
    if (!this.drag.dragged) this.handleClick();
  }

  getTouchDist(e) {
    return Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  }

  onDoubleClick(e) {
    if (this.hoveredStar) return;
    const rect = this.canvas.getBoundingClientRect();
    const univ = this.screenToUniverse(e.clientX - rect.left, e.clientY - rect.top);
    this.openWriteSheet(null, Math.round(univ.x), Math.round(univ.y));
  }

  detectHoverStar() {
    let closest = null;
    let minDist = 26 / this.camera.zoom;
    for (const star of this.filteredDiaries) {
      const dist = Math.hypot(star.x - this.mouse.x, star.y - this.mouse.y);
      if (dist < minDist) {
        closest = star;
        minDist = dist;
      }
    }
    if (closest !== this.hoveredStar) {
      this.hoveredStar = closest;
      if (this.hoveredStar) this.showTooltip(this.hoveredStar);
      else this.hideTooltip();
    } else if (this.hoveredStar) {
      this.updateTooltipPosition();
    }
  }

  showTooltip(star) {
    this.tooltip.innerHTML = `
      <div class="tooltip-date">${this.escapeHTML(star.date)}</div>
      <div class="tooltip-title">${this.escapeHTML(star.title)}</div>
      <div class="tooltip-mood">${WEATHER_LABELS[star.weather] || '晴'}</div>
    `;
    this.tooltip.classList.add('visible');
    this.updateTooltipPosition();
  }

  updateTooltipPosition() {
    const screenPos = this.universeToScreen(this.hoveredStar.x, this.hoveredStar.y);
    this.tooltip.style.left = `${screenPos.x}px`;
    this.tooltip.style.top = `${screenPos.y - 10}px`;
  }

  hideTooltip() {
    this.tooltip.classList.remove('visible');
  }

  handleClick() {
    if (!this.hoveredStar) return;
    this.selectedStar = this.hoveredStar;
    this.focusCameraOnStar(this.selectedStar);
    this.selectedNoteId = this.selectedStar.id;
    this.renderNotesList();
    setTimeout(() => this.switchView('list'), 250);
  }

  focusCameraOnStar(star) {
    this.camera.targetX = star.x;
    this.camera.targetY = star.y;
    this.camera.targetZoom = 1.6;
    this.camera.isTransitioning = true;
    this.camera.transitionProgress = 0;
  }

  openWriteSheet(diary = null, customX = null, customY = null) {
    this.hideTooltip();
    if (diary) {
      this.diaryIdInput.value = diary.id;
      this.diaryXInput.value = diary.x;
      this.diaryYInput.value = diary.y;
      this.diaryDateInput.value = diary.date;
      this.diaryWeatherSelect.value = diary.weather;
      this.diaryTitleInput.value = diary.title;
      this.diaryContentInput.value = diary.content;
      this.sheetTitle.innerText = '编辑日记';
    } else {
      this.diaryForm.reset();
      this.diaryIdInput.value = '';
      this.diaryDateInput.value = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      const coords = customX !== null && customY !== null ? { x: customX, y: customY } : this.getNextSpiralCoords();
      this.diaryXInput.value = coords.x;
      this.diaryYInput.value = coords.y;
      this.sheetTitle.innerText = '新建日记';
    }
    this.writeSheet.classList.add('open');
    this.diaryTitleInput.focus();
  }

  closeWriteSheet() {
    this.writeSheet.classList.remove('open');
  }

  onFormSubmit(e) {
    e.preventDefault();
    const id = this.diaryIdInput.value;
    const date = this.diaryDateInput.value;
    const weather = this.diaryWeatherSelect.value;
    const title = this.diaryTitleInput.value.trim() || '无标题日记';
    const content = this.diaryContentInput.value.trim() || '暂无文字记忆。';
    const mood = 'peaceful';
    const x = parseFloat(this.diaryXInput.value);
    const y = parseFloat(this.diaryYInput.value);
    let savedNote = null;
    if (id) {
      const index = this.diaries.findIndex(d => d.id === id);
      if (index !== -1) {
        this.diaries[index] = { ...this.diaries[index], date, weather, title, content, mood };
        savedNote = this.diaries[index];
      }
    } else {
      const newNote = { id: `nova-${Date.now()}-${Math.round(Math.random() * 1000)}`, date, weather, mood, title, content, x, y };
      this.diaries.push(newNote);
      savedNote = newNote;
      this.focusCameraOnStar(newNote);
    }
    this.diaries.sort((a, b) => new Date(a.date) - new Date(b.date));
    this.saveData();
    this.applyFilters();
    this.closeWriteSheet();
    if (savedNote) {
      this.selectedNoteId = savedNote.id;
      this.renderNotesList();
      this.switchView('list');
    }
  }

  exportData() {
    const dataStr = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(this.diaries, null, 2))}`;
    const link = document.createElement('a');
    link.href = dataStr;
    link.download = `Nova-Backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
  }

  importData(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const imported = JSON.parse(event.target.result);
        if (!Array.isArray(imported)) throw new Error('Invalid data');
        this.diaries = imported;
        this.saveData();
        this.loadData();
        this.selectedNoteId = null;
        this.renderNotesList();
        alert('Nova 日记数据已成功导入。');
      } catch {
        alert('读取文件失败，请确保导入合法的 Nova 备份文件。');
      }
    };
    reader.readAsText(file);
  }

  updateCamera() {
    if (!this.camera.isTransitioning) return;
    this.camera.transitionProgress += 0.045;
    if (this.camera.transitionProgress >= 1) {
      this.camera.x = this.camera.targetX;
      this.camera.y = this.camera.targetY;
      this.camera.zoom = this.camera.targetZoom;
      this.camera.isTransitioning = false;
    } else {
      const ease = 1 - Math.pow(1 - this.camera.transitionProgress, 3);
      this.camera.x += (this.camera.targetX - this.camera.x) * ease;
      this.camera.y += (this.camera.targetY - this.camera.y) * ease;
      this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * ease;
    }
  }

  animate() {
    this.updateCamera();
    if (this.currentView === 'galaxy') {
      const darkTheme = this.isDarkTheme();
      const canvasBg = darkTheme ? '#1a1a1d' : '#fbfbfb';
      const dustColor = darkTheme ? 'rgba(155, 155, 164,' : 'rgba(113, 113, 122,';
      const lineColor = darkTheme ? 'rgba(155, 155, 164, 0.12)' : 'rgba(113, 113, 122, 0.12)';
      const labelColor = darkTheme ? 'rgba(155, 155, 164, 0.68)' : 'rgba(113, 113, 122, 0.68)';
      const labelActiveColor = darkTheme ? '#e3e3e6' : '#18181b';
      this.ctx.fillStyle = canvasBg;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      const cx = this.canvas.width / 2;
      const cy = this.canvas.height / 2;
      const time = Date.now();
      for (const bStar of this.backgroundStars) {
        const bx = bStar.x - this.camera.x * 0.08 + cx;
        const by = bStar.y - this.camera.y * 0.08 + cy;
        if (bx >= 0 && bx <= this.canvas.width && by >= 0 && by <= this.canvas.height) {
          const alpha = bStar.alpha + Math.sin(time * bStar.twinkleSpeed + bStar.twinklePhase) * 0.08;
          this.ctx.fillStyle = `${dustColor} ${Math.max(0.025, Math.min(darkTheme ? 0.18 : 0.16, alpha))})`;
          this.ctx.beginPath();
          this.ctx.arc(bx, by, bStar.size, 0, Math.PI * 2);
          this.ctx.fill();
        }
      }
      if (this.toggleConstellations.checked && this.filteredDiaries.length > 1) {
        this.ctx.strokeStyle = lineColor;
        this.ctx.lineWidth = 1.2 * Math.sqrt(this.camera.zoom);
        this.ctx.beginPath();
        this.filteredDiaries.forEach((star, index) => {
          const pos = this.universeToScreen(star.x, star.y);
          if (index === 0) this.ctx.moveTo(pos.x, pos.y);
          else this.ctx.lineTo(pos.x, pos.y);
        });
        this.ctx.stroke();
      }
      for (const star of this.filteredDiaries) {
        const pos = this.universeToScreen(star.x, star.y);
        if (pos.x < -100 || pos.x > this.canvas.width + 100 || pos.y < -100 || pos.y > this.canvas.height + 100) continue;
        const config = MOOD_CONFIG[star.mood] || MOOD_CONFIG.peaceful;
        const isHovered = this.hoveredStar === star;
        const radius = (7 + Math.min(6, star.content.length / 80)) * Math.sqrt(this.camera.zoom);
        this.ctx.fillStyle = config.color;
        this.ctx.beginPath();
        this.ctx.arc(pos.x, pos.y, (isHovered ? radius * 1.25 : radius) * 0.75, 0, Math.PI * 2);
        this.ctx.fill();
        if (this.toggleStarNames.checked) {
          const isHighlight = isHovered || this.selectedNoteId === star.id;
          this.ctx.fillStyle = isHighlight ? labelActiveColor : labelColor;
          this.ctx.font = `${isHighlight ? '600' : '400'} ${Math.max(9.5, 11 * Math.sqrt(this.camera.zoom))}px "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'top';
          const textOffset = Math.max(11, radius * 1.5 + 3);
          this.ctx.fillText(star.date.substring(5), pos.x, pos.y + textOffset);
          if (isHovered) {
            this.ctx.fillStyle = config.color;
            this.ctx.font = `600 ${Math.max(10.5, 12 * Math.sqrt(this.camera.zoom))}px "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
            this.ctx.fillText(star.title, pos.x, pos.y - textOffset - 6);
          }
        }
      }
    }
    requestAnimationFrame(() => this.animate());
  }

  escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new NovaApp();
});
