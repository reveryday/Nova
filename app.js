const WEATHER_COLORS = {
  sunny: '#f2a900',
  cloudy: '#7d8da8',
  rainy: '#3d7fbd',
  snowy: '#7cc7d9',
  windy: '#1f9d72',
  thunder: '#8e5cc2',
  foggy: '#9b9ba4'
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
    title: 'Nova 日记诞生记',
    content: '今天在电脑上跑通了 Nova 的首个版本。相比之前那套略显 AI 感的界面，我更喜欢现在这种干净明朗的浅色系统设计。\n\n清晰的分段控制器、舒适的阅读区和安静的图谱，都更像一个可以长期使用的本地日记工具。每一天的记录都落在一个克制的位置，方便以后回看。',
    x: 0,
    y: 0
  },
  {
    id: 'nova-seed-2',
    date: '2026-06-02',
    weather: 'cloudy',
    title: '安静的一天',
    content: '下午泡了一杯白茶，靠在椅背上看云层缓缓移动。写日记对我来说，是把跳跃、零散的思绪放回一个有秩序的位置。\n\n看着前几天的记录被一条极细的线串联起来，内心有一种别样的充实感。平静的绿色，也是生命中很舒服的底色。',
    x: 130,
    y: -70
  },
  {
    id: 'nova-seed-3',
    date: '2026-06-03',
    weather: 'rainy',
    title: '雨天的随想',
    content: '今天下着细雨，敲击键盘的声音在房间里回荡。双栏结构和摘要预览让浏览更直接。\n\n如果在图谱里看不清细节，可以直接切到列表页快速查阅每一天的心路。下雨天虽然有一点点落寞的浅蓝色，但静静编码也是一种美妙。',
    x: -160,
    y: -90
  }
];

class NovaApp {
  constructor() {
    this.diaries = [];
    this.links = [];
    this.filteredDiaries = [];
    this.currentView = 'galaxy';
    this.currentSearchQuery = '';
    this.selectedNoteId = null;
    this.hoveredStar = null;
    this.selectedStar = null;
    this.pendingLinkFromId = null;
    this.camera = { x: 0, y: 0, zoom: 1, targetX: 0, targetY: 0, targetZoom: 1, isTransitioning: false, transitionProgress: 0 };
    this.drag = { isDragging: false, startX: 0, startY: 0, dragged: false };
    this.mouse = { x: 0, y: 0, canvasX: 0, canvasY: 0 };
    this.bgStars = [];
    this.startTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());

    this.initDOMRefs();
    this.initCanvas();
    this.loadData();
    this.bindEvents();
    this.updateStats();
    this.renderNotesList();
    this.initBackgroundStars();
    this.animate();
  }

  initDOMRefs() {
    this.canvas = document.getElementById('universe-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.searchInput = document.getElementById('search-input');
    this.searchClear = document.getElementById('search-clear');
    this.addDiaryBtn = document.getElementById('add-diary-btn');
    this.themeToggleBtn = document.getElementById('theme-toggle');
    this.fitMapBtn = document.getElementById('fit-map-btn');
    this.moreMenu = document.getElementById('more-menu');
    this.moreMenuBtn = document.getElementById('more-menu-btn');
    this.moreMenuPanel = document.getElementById('more-menu-panel');
    this.toolbarStarsCount = document.getElementById('toolbar-stars-count');
    this.toolbarDaysCount = document.getElementById('toolbar-days-count');
    this.notesListContainer = document.getElementById('notes-list-container');
    this.notesDetailContainer = document.getElementById('notes-detail-container');
    this.notesSplitView = document.querySelector('.notes-split-view');
    this.notesResizer = document.getElementById('notes-resizer');
    this.collapseListBtn = document.getElementById('collapse-list-btn');
    this.restoreListBtn = document.getElementById('restore-list-btn');
    this.segBtns = document.querySelectorAll('.seg-btn');
    this.dataExportBtn = document.getElementById('data-export');
    this.dataImportBtn = document.getElementById('data-import-btn');
    this.dataImportFile = document.getElementById('data-import-file');
    this.tooltip = document.createElement('div');
    this.tooltip.className = 'canvas-tooltip';
    document.body.appendChild(this.tooltip);
    this.contextMenu = document.createElement('div');
    this.contextMenu.className = 'custom-context-menu';
    document.body.appendChild(this.contextMenu);
    this.shortcutsHelpBtn = document.getElementById('shortcuts-help-btn');
    this.shortcutsModal = document.getElementById('shortcuts-modal');
    this.shortcutsModalClose = document.getElementById('shortcuts-modal-close');
    this.applySavedTheme();
    this.applySavedListWidth();
    this.applySavedListState();
  }

  initCanvas() {
    this.resizeCanvas();
    window.addEventListener('resize', () => {
      this.resizeCanvas();
      if (this.selectedStar) this.updateTooltipPosition();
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

  applySavedListWidth() {
    const saved = Number(localStorage.getItem('nova_list_width'));
    if (Number.isFinite(saved)) this.setListWidth(saved);
  }

  setListWidth(width) {
    if (!this.notesSplitView) return;
    const maxWidth = Math.max(260, Math.min(window.innerWidth * 0.5, window.innerWidth - 420));
    const nextWidth = Math.round(Math.max(220, Math.min(maxWidth, width)));
    this.notesSplitView.style.setProperty('--notes-list-width', `${nextWidth}px`);
    localStorage.setItem('nova_list_width', String(nextWidth));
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

  async loadData() {
    let raw = null;
    if (typeof window !== 'undefined' && window.__TAURI__ !== undefined) {
      try {
        raw = await window.__TAURI__.core.invoke('load_data');
      } catch (err) {
        console.error('Failed to load data from Tauri:', err);
      }
    }
    if (!raw) {
      raw = localStorage.getItem('nova_diaries') || localStorage.getItem('astro_diaries');
    }

    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const notes = Array.isArray(parsed) ? parsed : parsed.diaries;
        this.links = Array.isArray(parsed.links) ? parsed.links : [];
        this.diaries = notes.map((item, index) => ({
          id: item.id || `nova-${Date.now()}-${index}`,
          date: item.date || new Date().toISOString().slice(0, 10),
          weather: item.weather || 'sunny',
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
      this.links = [];
    }
    this.normalizeLinks();
    this.saveData();
    this.applyFilters();
  }

  saveData() {
    const serialized = JSON.stringify({ diaries: this.diaries, links: this.links });
    localStorage.setItem('nova_diaries', serialized);

    if (typeof window !== 'undefined' && window.__TAURI__ !== undefined) {
      window.__TAURI__.core.invoke('save_data', { data: serialized }).catch(err => {
        console.error('Failed to save data to Tauri:', err);
      });
    }
  }

  normalizeLinks() {
    const ids = new Set(this.diaries.map(d => d.id));
    const seen = new Set();
    this.links = this.links
      .filter(link => link && ids.has(link.from) && ids.has(link.to) && link.from !== link.to)
      .map(link => this.normalizeLink(link.from, link.to))
      .filter(link => !this.isDefaultLink(link.from, link.to))
      .filter(link => {
        const key = `${link.from}::${link.to}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  normalizeLink(from, to) {
    return String(from) < String(to) ? { from, to } : { from: to, to: from };
  }

  hasLink(from, to) {
    const link = this.normalizeLink(from, to);
    return this.links.some(item => item.from === link.from && item.to === link.to);
  }

  getDefaultLinks() {
    const sorted = [...this.diaries].sort((a, b) => new Date(a.date) - new Date(b.date));
    return sorted.slice(1).map((star, index) => this.normalizeLink(sorted[index].id, star.id));
  }

  isDefaultLink(from, to) {
    const target = this.normalizeLink(from, to);
    return this.getDefaultLinks().some(link => link.from === target.from && link.to === target.to);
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
        d.date.includes(query);
    });
    this.renderNotesList();
    this.updateStats();
  }

  switchView(viewName) {
    this.currentView = viewName;
    if (viewName !== 'galaxy') this.hideTooltip();
    this.hideContextMenu();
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
    [...this.filteredDiaries].sort((a, b) => new Date(b.date) - new Date(a.date)).forEach((note, index) => {
      const item = document.createElement('div');
      item.className = `note-item ${note.id === this.selectedNoteId ? 'selected' : ''}`;
      item.dataset.index = String(index + 1).padStart(2, '0');
      const excerpt = note.content.replace(/[\r\n]+/g, ' ').slice(0, 44);
      item.innerHTML = `
        <div class="note-item-header">
          <span class="note-item-title">${this.escapeHTML(note.title || '无标题日记')}</span>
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
      item.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.selectedNoteId = note.id;
        this.renderNotesList();
        this.renderNoteDetail(note);
        this.showContextMenu(note, e.clientX, e.clientY);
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
    document.getElementById('note-btn-edit').addEventListener('click', () => this.renderInlineEditor(note));
    document.getElementById('note-btn-delete').addEventListener('click', () => this.deleteDiary(note.id));
  }

  renderInlineEditor(note = null, customCoords = null) {
    const isNew = !note;
    const coords = customCoords || this.getNextSpiralCoords();
    const draft = note || {
      id: '',
      date: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10),
      weather: 'sunny',
      title: '',
      content: '',
      x: coords.x,
      y: coords.y
    };
    this.notesDetailContainer.innerHTML = `
      <div class="note-viewer inline-editor">
        <form id="inline-edit-form">
          <div class="note-viewer-header">
            <div class="form-group title-first">
              <label for="inline-title">标题</label>
              <input type="text" id="inline-title" value="${this.escapeHTML(draft.title)}" placeholder="今天的标题" required autocomplete="off">
            </div>
          </div>
          <div class="sheet-row">
            <div class="form-group">
              <label for="inline-date">日期</label>
              <input type="date" id="inline-date" value="${this.escapeHTML(draft.date)}" required>
            </div>
            <div class="form-group">
              <label for="inline-weather">天气</label>
              <select id="inline-weather">
                ${Object.keys(WEATHER_LABELS).map(key => `<option value="${key}" ${draft.weather === key ? 'selected' : ''}>${WEATHER_LABELS[key]}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label for="inline-content">正文</label>
            <textarea id="inline-content" rows="13" placeholder="写下此刻。" required>${this.escapeHTML(draft.content)}</textarea>
          </div>
          <div class="note-viewer-footer">
            <button type="button" class="note-detail-btn" id="inline-cancel-btn">取消</button>
            <button type="submit" class="note-detail-btn primary-inline">保存</button>
          </div>
        </form>
      </div>
    `;
    document.getElementById('inline-edit-form').addEventListener('submit', e => {
      if (isNew) this.saveInlineNew(e, draft.x, draft.y);
      else this.saveInlineEdit(e, note.id);
    });
    document.getElementById('inline-cancel-btn').addEventListener('click', () => {
      if (isNew) this.resetNoteDetailEmptyState();
      else this.renderNoteDetail(note);
    });
    document.getElementById('inline-title').focus();
  }

  startInlineNewDiary(customCoords = null) {
    this.hideTooltip();
    this.selectedNoteId = null;
    this.switchView('list');
    this.renderNotesList();
    this.renderInlineEditor(null, customCoords);
  }

  saveInlineNew(e, x, y) {
    e.preventDefault();
    const newNote = {
      id: `nova-${Date.now()}-${Math.round(Math.random() * 1000)}`,
      date: document.getElementById('inline-date').value,
      weather: document.getElementById('inline-weather').value,
      title: document.getElementById('inline-title').value.trim() || '无标题日记',
      content: document.getElementById('inline-content').value.trim() || '暂无文字记忆。',
      x,
      y
    };
    this.diaries.push(newNote);
    this.diaries.sort((a, b) => new Date(a.date) - new Date(b.date));
    this.saveData();
    this.selectedNoteId = newNote.id;
    this.focusCameraOnStar(newNote);
    this.applyFilters();
    this.renderNotesList();
    this.renderNoteDetail(newNote);
  }

  saveInlineEdit(e, id) {
    e.preventDefault();
    const note = this.diaries.find(d => d.id === id);
    if (!note) return;
    note.date = document.getElementById('inline-date').value;
    note.weather = document.getElementById('inline-weather').value;
    note.title = document.getElementById('inline-title').value.trim() || '无标题日记';
    note.content = document.getElementById('inline-content').value.trim() || '暂无文字记忆。';
    this.diaries.sort((a, b) => new Date(a.date) - new Date(b.date));
    this.saveData();
    this.applyFilters();
    const updated = this.diaries.find(d => d.id === id);
    if (updated) {
      this.selectedNoteId = updated.id;
      this.renderNotesList();
      this.renderNoteDetail(updated);
    }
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
    this.links = this.links.filter(link => link.from !== id && link.to !== id);
    if (this.pendingLinkFromId === id) this.pendingLinkFromId = null;
    this.saveData();
    this.applyFilters();
    this.resetNoteDetailEmptyState();
    this.hoveredStar = null;
    this.selectedStar = null;
    this.hideTooltip();
  }

  fitMapToView() {
    const points = this.filteredDiaries.length > 0 ? this.filteredDiaries : this.diaries;
    if (points.length === 0) return;
    const minX = Math.min(...points.map(p => p.x));
    const maxX = Math.max(...points.map(p => p.x));
    const minY = Math.min(...points.map(p => p.y));
    const maxY = Math.max(...points.map(p => p.y));
    const mapWidth = Math.max(1, maxX - minX);
    const mapHeight = Math.max(1, maxY - minY);
    const padding = 180;
    const zoomX = (this.canvas.width - padding) / mapWidth;
    const zoomY = (this.canvas.height - padding) / mapHeight;
    this.camera.targetX = (minX + maxX) / 2;
    this.camera.targetY = (minY + maxY) / 2;
    this.camera.targetZoom = Math.max(0.35, Math.min(2.2, Math.min(zoomX, zoomY)));
    this.camera.isTransitioning = true;
    this.camera.transitionProgress = 0;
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
    window.addEventListener('mousemove', e => this.onListResizeMove(e));
    window.addEventListener('mouseup', () => this.endListResize());
    this.canvas.addEventListener('wheel', e => this.onWheel(e), { passive: false });
    this.canvas.addEventListener('touchstart', e => this.onTouchStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', e => this.onTouchMove(e), { passive: false });
    this.canvas.addEventListener('touchend', () => this.onTouchEnd());
    this.canvas.addEventListener('dblclick', e => this.onDoubleClick(e));
    this.segBtns.forEach(btn => btn.addEventListener('click', () => this.switchView(btn.dataset.view)));
    this.addDiaryBtn.addEventListener('click', () => this.startInlineNewDiary());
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
    this.fitMapBtn.addEventListener('click', () => this.fitMapToView());
    this.collapseListBtn.addEventListener('click', () => this.setListCollapsed(true));
    this.restoreListBtn.addEventListener('click', () => this.setListCollapsed(false));
    this.notesResizer.addEventListener('mousedown', e => this.startListResize(e));
    this.moreMenuBtn.addEventListener('click', e => {
      e.stopPropagation();
      this.moreMenu.classList.toggle('open');
    });
    document.addEventListener('click', e => {
      if (this.moreMenu && !this.moreMenu.contains(e.target)) this.moreMenu.classList.remove('open');
      this.hideContextMenu();
    });
    document.addEventListener('contextmenu', e => {
      if (!e.target.closest('.note-item.selected')) {
        this.hideContextMenu();
      }
    });
    window.addEventListener('resize', () => this.hideContextMenu());
    this.dataExportBtn.addEventListener('click', () => {
      this.moreMenu.classList.remove('open');
      this.exportData();
    });
    this.dataImportBtn.addEventListener('click', () => {
      this.moreMenu.classList.remove('open');
      this.dataImportFile.click();
    });
    this.dataImportFile.addEventListener('change', e => this.importData(e));

    // 快捷键说明按钮与弹窗控制
    if (this.shortcutsHelpBtn) {
      this.shortcutsHelpBtn.addEventListener('click', () => {
        this.moreMenu.classList.remove('open');
        this.shortcutsModal.style.display = 'flex';
      });
    }
    if (this.shortcutsModalClose) {
      this.shortcutsModalClose.addEventListener('click', () => {
        this.shortcutsModal.style.display = 'none';
      });
    }
    if (this.shortcutsModal) {
      this.shortcutsModal.addEventListener('click', (e) => {
        if (e.target === this.shortcutsModal) {
          this.shortcutsModal.style.display = 'none';
        }
      });
    }

    // 全局快捷键监听
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
  }

  startListResize(e) {
    e.preventDefault();
    this.listResize = {
      active: true,
      startX: e.clientX,
      startWidth: this.notesListContainer.parentElement.getBoundingClientRect().width
    };
    this.notesSplitView.classList.add('is-resizing');
  }

  onListResizeMove(e) {
    if (!this.listResize || !this.listResize.active) return;
    this.setListWidth(this.listResize.startWidth + e.clientX - this.listResize.startX);
  }

  endListResize() {
    if (!this.listResize || !this.listResize.active) return;
    this.listResize.active = false;
    this.notesSplitView.classList.remove('is-resizing');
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
    this.startInlineNewDiary({ x: Math.round(univ.x), y: Math.round(univ.y) });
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
    }
  }

  showTooltip(star) {
    const preview = star.content.replace(/[\r\n]+/g, ' ').trim();
    const isLinking = this.pendingLinkFromId === star.id;
    const linkedCount = this.links.filter(link => link.from === star.id || link.to === star.id).length;
    this.tooltip.innerHTML = `
      <div class="tooltip-date">${this.escapeHTML(star.date)}</div>
      <div class="tooltip-title">${this.escapeHTML(star.title)}</div>
      <div class="tooltip-weather">${WEATHER_LABELS[star.weather] || '晴'}</div>
      <div class="tooltip-content">${this.escapeHTML(preview)}</div>
      <div class="tooltip-actions">
        <button class="tooltip-btn primary" id="tooltip-link-btn">${isLinking ? '取消连接' : '连接'}</button>
        ${linkedCount > 0 ? '<button class="tooltip-btn" id="tooltip-unlink-btn">删除连接</button>' : ''}
      </div>
    `;
    this.tooltip.classList.add('visible');
    document.getElementById('tooltip-link-btn').addEventListener('click', e => {
      e.stopPropagation();
      this.toggleLinkMode(star.id);
    });
    const unlinkBtn = document.getElementById('tooltip-unlink-btn');
    if (unlinkBtn) {
      unlinkBtn.addEventListener('click', e => {
        e.stopPropagation();
        this.removeLinksForStar(star.id);
      });
    }
    this.updateTooltipPosition();
  }

  updateTooltipPosition() {
    const star = this.selectedStar || this.hoveredStar;
    if (!star) return;
    const screenPos = this.universeToScreen(star.x, star.y);
    const margin = 14;
    const width = Math.min(320, window.innerWidth - margin * 2);
    const left = Math.max(margin, Math.min(window.innerWidth - width - margin, screenPos.x - width / 2));
    const top = Math.max(margin, Math.min(window.innerHeight - margin - 180, screenPos.y + 18));
    this.tooltip.style.width = `${width}px`;
    this.tooltip.style.left = `${left}px`;
    this.tooltip.style.top = `${top}px`;
  }

  hideTooltip() {
    this.tooltip.classList.remove('visible');
  }

  showContextMenu(note, x, y) {
    this.contextMenu.innerHTML = `
      <button class="context-menu-item" id="context-menu-btn-edit">
        <span>✎</span><span>编辑日记</span>
      </button>
      <button class="context-menu-item danger" id="context-menu-btn-delete">
        <span>🗑</span><span>删除日记</span>
      </button>
    `;
    this.contextMenu.classList.add('visible');

    const width = 120;
    const height = 80;
    const left = Math.min(window.innerWidth - width - 10, x);
    const top = Math.min(window.innerHeight - height - 10, y);

    this.contextMenu.style.left = `${left}px`;
    this.contextMenu.style.top = `${top}px`;

    document.getElementById('context-menu-btn-edit').addEventListener('click', (e) => {
      e.stopPropagation();
      this.hideContextMenu();
      this.renderInlineEditor(note);
    });

    document.getElementById('context-menu-btn-delete').addEventListener('click', (e) => {
      e.stopPropagation();
      this.hideContextMenu();
      this.deleteDiary(note.id);
    });
  }

  hideContextMenu() {
    if (this.contextMenu) {
      this.contextMenu.classList.remove('visible');
    }
  }

  handleKeyDown(e) {
    const isTyping = document.activeElement && (
      document.activeElement.tagName === 'INPUT' || 
      document.activeElement.tagName === 'TEXTAREA' || 
      document.activeElement.tagName === 'SELECT'
    );

    // 1. Ctrl + Alt + N: 新增日记
    if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'n') {
      e.preventDefault();
      this.startInlineNewDiary();
      return;
    }

    // 2. Ctrl + S: 保存编辑中的日记
    if (e.ctrlKey && e.key.toLowerCase() === 's') {
      const editForm = document.getElementById('inline-edit-form');
      if (editForm) {
        e.preventDefault();
        const saveBtn = editForm.querySelector('button[type="submit"]');
        if (saveBtn) saveBtn.click();
        return;
      }
    }

    // 3. Esc: 取消编辑 或 关闭弹窗
    if (e.key === 'Escape') {
      if (this.shortcutsModal && this.shortcutsModal.style.display === 'flex') {
        this.shortcutsModal.style.display = 'none';
        return;
      }
      const editForm = document.getElementById('inline-edit-form');
      if (editForm) {
        e.preventDefault();
        const cancelBtn = document.getElementById('inline-cancel-btn');
        if (cancelBtn) cancelBtn.click();
        return;
      }
    }

    // 如果用户正在输入框内打字，不触发单键快捷键，以免影响正常输入
    if (isTyping) return;

    // 4. Ctrl + B: 折叠/展开侧边栏
    if (e.ctrlKey && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      const isCollapsed = this.notesSplitView && this.notesSplitView.classList.contains('list-collapsed');
      this.setListCollapsed(!isCollapsed);
      return;
    }

    // 5. '1' 或 '2': 切换视图
    if (e.key === '1') {
      e.preventDefault();
      this.switchView('galaxy');
      return;
    }
    if (e.key === '2') {
      e.preventDefault();
      this.switchView('list');
      return;
    }

    // 6. '/': 聚焦搜索框
    if (e.key === '/') {
      e.preventDefault();
      if (this.searchInput) {
        this.searchInput.focus();
        this.searchInput.select();
      }
      return;
    }

    // 7. 'f' 或 'F': 自适应星谱视图
    if (e.key.toLowerCase() === 'f') {
      if (this.currentView === 'galaxy') {
        e.preventDefault();
        this.fitMapToView();
      }
      return;
    }

    // 8. Delete: 删除当前选中日记
    if (e.key === 'Delete') {
      if (this.selectedNoteId) {
        e.preventDefault();
        this.deleteDiary(this.selectedNoteId);
      }
      return;
    }
  }

  handleClick() {
    if (!this.hoveredStar) {
      this.selectedStar = null;
      this.hideTooltip();
      return;
    }
    if (this.pendingLinkFromId && this.hoveredStar.id !== this.pendingLinkFromId) {
      this.createManualLink(this.pendingLinkFromId, this.hoveredStar.id);
      this.pendingLinkFromId = null;
    }
    this.selectedStar = this.hoveredStar;
    this.focusCameraOnStar(this.selectedStar);
    this.selectedNoteId = this.selectedStar.id;
    this.renderNotesList();
    this.showTooltip(this.selectedStar);
  }

  toggleLinkMode(starId) {
    this.pendingLinkFromId = this.pendingLinkFromId === starId ? null : starId;
    const star = this.diaries.find(d => d.id === starId);
    if (star) this.showTooltip(star);
  }

  createManualLink(from, to) {
    if (from === to || this.hasLink(from, to) || this.isDefaultLink(from, to)) return;
    this.links.push(this.normalizeLink(from, to));
    this.saveData();
  }

  removeLinksForStar(starId) {
    this.links = this.links.filter(link => link.from !== starId && link.to !== starId);
    this.saveData();
    const star = this.diaries.find(d => d.id === starId);
    if (star) this.showTooltip(star);
  }

  focusCameraOnStar(star) {
    this.camera.targetX = star.x;
    this.camera.targetY = star.y;
    this.camera.targetZoom = 1.6;
    this.camera.isTransitioning = true;
    this.camera.transitionProgress = 0;
  }

  exportData() {
    const dataStr = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify({ diaries: this.diaries, links: this.links }, null, 2))}`;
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
        const notes = Array.isArray(imported) ? imported : imported.diaries;
        if (!Array.isArray(notes)) throw new Error('Invalid data');
        this.diaries = notes;
        this.links = Array.isArray(imported.links) ? imported.links : [];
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
    if (this.currentView === 'galaxy' && this.selectedStar && this.tooltip.classList.contains('visible')) {
      this.updateTooltipPosition();
    }
    if (this.currentView === 'galaxy') {
      const darkTheme = this.isDarkTheme();
      const pal = this.getGalaxyPalette(darkTheme);
      const time = ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - this.startTime) / 1000;
      const cx = this.canvas.width / 2;
      const cy = this.canvas.height / 2;
      this.renderSpaceBackground(cx, cy, pal, time);
      const visibleIds = new Set(this.filteredDiaries.map(star => star.id));
      const drawLink = link => {
          if (!visibleIds.has(link.from) || !visibleIds.has(link.to)) return;
          const from = this.diaries.find(star => star.id === link.from);
          const to = this.diaries.find(star => star.id === link.to);
          if (!from || !to) return;
          const fromPos = this.universeToScreen(from.x, from.y);
          const toPos = this.universeToScreen(to.x, to.y);
          this.ctx.beginPath();
          this.ctx.moveTo(fromPos.x, fromPos.y);
          this.ctx.lineTo(toPos.x, toPos.y);
          this.ctx.stroke();
      };
      const defaultLinks = this.getDefaultLinks();
      if (defaultLinks.length > 0) {
        this.ctx.strokeStyle = pal.defaultLine;
        this.ctx.lineWidth = 1 * Math.sqrt(this.camera.zoom);
        defaultLinks.forEach(drawLink);
      }
      const manualLinks = this.links.filter(link => !this.isDefaultLink(link.from, link.to));
      if (manualLinks.length > 0) {
        this.ctx.strokeStyle = pal.manualGlow;
        this.ctx.lineWidth = 4 * Math.sqrt(this.camera.zoom);
        manualLinks.forEach(drawLink);
        this.ctx.strokeStyle = pal.manualLine;
        this.ctx.lineWidth = 1.4 * Math.sqrt(this.camera.zoom);
        manualLinks.forEach(drawLink);
      }
      if (this.pendingLinkFromId) {
        const from = this.diaries.find(star => star.id === this.pendingLinkFromId);
        if (from && this.hoveredStar && this.hoveredStar.id !== from.id) {
          const fromPos = this.universeToScreen(from.x, from.y);
          const toPos = this.universeToScreen(this.hoveredStar.x, this.hoveredStar.y);
          this.ctx.strokeStyle = pal.pendingLine;
          this.ctx.lineWidth = 1.2 * Math.sqrt(this.camera.zoom);
          this.ctx.setLineDash([6, 6]);
          this.ctx.beginPath();
          this.ctx.moveTo(fromPos.x, fromPos.y);
          this.ctx.lineTo(toPos.x, toPos.y);
          this.ctx.stroke();
          this.ctx.setLineDash([]);
        }
      }
      for (const star of this.filteredDiaries) {
        const pos = this.universeToScreen(star.x, star.y);
        if (pos.x < -120 || pos.x > this.canvas.width + 120 || pos.y < -120 || pos.y > this.canvas.height + 120) continue;
        this.drawDiaryStar(star, pos, pal, time);
      }
      this.renderVignette(cx, cy, pal);
    }
    requestAnimationFrame(() => this.animate());
  }

  escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
  }

  getStarColor(star) {
    return WEATHER_COLORS[star.weather] || WEATHER_COLORS.sunny;
  }

  // 主题化的星图调色板：浅色为淡蓝灰星盘，深色为深空辉光
  getGalaxyPalette(darkTheme) {
    if (darkTheme) {
      return {
        baseTop: '#0b0e16',
        baseBottom: '#05070c',
        nebula: ['rgba(110, 86, 207, 0.12)', 'rgba(22, 119, 255, 0.09)', 'rgba(139, 123, 245, 0.08)'],
        bgStar: '220, 228, 245',
        grid: 'rgba(150, 162, 196, 0.05)',
        defaultLine: 'rgba(150, 160, 188, 0.16)',
        manualGlow: 'rgba(139, 123, 245, 0.16)',
        manualLine: 'rgba(170, 156, 252, 0.62)',
        pendingLine: 'rgba(139, 123, 245, 0.55)',
        haloInner: 0.85,
        haloMid: 0.30,
        starCore: '#ffffff',
        spike: '#ffffff',
        selectRing: 'rgba(227, 227, 230, 0.55)',
        label: 'rgba(150, 162, 196, 0.6)',
        labelActive: '#e8eaf0',
        vignette: 'rgba(0, 0, 0, 0.55)'
      };
    }
    return {
      baseTop: '#f6f7fb',
      baseBottom: '#e8ebf3',
      nebula: ['rgba(110, 86, 207, 0.06)', 'rgba(22, 119, 255, 0.05)', 'rgba(139, 123, 245, 0.045)'],
      bgStar: '92, 104, 138',
      grid: 'rgba(80, 92, 124, 0.05)',
      defaultLine: 'rgba(90, 102, 134, 0.18)',
      manualGlow: 'rgba(110, 86, 207, 0.10)',
      manualLine: 'rgba(110, 86, 207, 0.5)',
      pendingLine: 'rgba(110, 86, 207, 0.45)',
      haloInner: 0.55,
      haloMid: 0.16,
      starCore: '#ffffff',
      spike: '#6e56cf',
      selectRing: 'rgba(24, 24, 27, 0.4)',
      label: 'rgba(80, 92, 124, 0.62)',
      labelActive: '#1c1f2b',
      vignette: 'rgba(40, 50, 80, 0.1)'
    };
  }

  // 固定种子的伪随机数（mulberry32），保证背景星场每次位置一致、不抖动
  seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 预生成背景星场：每颗星带 depth（视差系数 + 远近亮度）与独立闪烁相位
  initBackgroundStars() {
    const rand = this.seededRandom(20260605);
    const count = 260;
    const range = 4200;
    this.bgStars = [];
    for (let i = 0; i < count; i++) {
      const depth = 0.12 + rand() * 0.4;
      this.bgStars.push({
        x: (rand() * 2 - 1) * range,
        y: (rand() * 2 - 1) * range,
        r: 0.5 + rand() * 1.4,
        depth,
        baseAlpha: (0.25 + rand() * 0.5) * (0.5 + depth),
        phase: rand() * Math.PI * 2,
        speed: 0.6 + rand() * 1.6,
        twinkles: rand() > 0.45
      });
    }
  }

  // 由日记 id 派生稳定的闪烁相位，让每颗日记星错峰呼吸
  starPhase(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) >>> 0;
    return (h % 1000) / 1000 * Math.PI * 2;
  }

  hexToRgba(hex, alpha) {
    const v = String(hex).replace('#', '');
    const n = v.length === 3 ? v.split('').map(c => c + c).join('') : v;
    const r = parseInt(n.slice(0, 2), 16);
    const g = parseInt(n.slice(2, 4), 16);
    const b = parseInt(n.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  // 背景层：底色渐变 → 星云 → 视差星场 → 星盘同心圆
  renderSpaceBackground(cx, cy, pal, time) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, pal.baseTop);
    base.addColorStop(1, pal.baseBottom);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const span = Math.max(w, h);
    const clouds = [
      [w * 0.24, h * 0.2, span * 0.5, pal.nebula[0]],
      [w * 0.8, h * 0.34, span * 0.45, pal.nebula[1]],
      [w * 0.52, h * 0.86, span * 0.55, pal.nebula[2]]
    ];
    for (const [nx, ny, nr, ncolor] of clouds) {
      const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      g.addColorStop(0, ncolor);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    for (const s of this.bgStars) {
      const p = s.depth;
      const z = 1 + (this.camera.zoom - 1) * (0.3 + p * 0.6);
      const sx = (s.x - this.camera.x * p) * z + cx;
      const sy = (s.y - this.camera.y * p) * z + cy;
      if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) continue;
      const tw = s.twinkles ? 0.55 + 0.45 * Math.sin(time * s.speed + s.phase) : 1;
      ctx.fillStyle = `rgba(${pal.bgStar}, ${(s.baseAlpha * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r * Math.sqrt(z), 0, Math.PI * 2);
      ctx.fill();
    }

    const origin = this.universeToScreen(0, 0);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let r = 240; r <= 1680; r += 240) {
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, r * this.camera.zoom, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // 单颗日记星：辉光光晕 → 星芒 → 实色星体 → 亮核 → 选中环 → 标签
  drawDiaryStar(star, pos, pal, time) {
    const ctx = this.ctx;
    const zoom = this.camera.zoom;
    const color = this.getStarColor(star);
    const isHovered = this.hoveredStar === star;
    const isSelected = this.selectedNoteId === star.id;
    const radius = (7 + Math.min(6, star.content.length / 80)) * Math.sqrt(zoom);
    const twinkle = 0.85 + 0.15 * Math.sin(time * 1.5 + this.starPhase(star.id));
    const glowR = radius * (isHovered ? 3.6 : isSelected ? 3.0 : 2.4) * twinkle;

    const halo = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, glowR);
    halo.addColorStop(0, this.hexToRgba(color, pal.haloInner));
    halo.addColorStop(0.45, this.hexToRgba(color, pal.haloMid));
    halo.addColorStop(1, this.hexToRgba(color, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, glowR, 0, Math.PI * 2);
    ctx.fill();

    if (isHovered || isSelected) {
      const reach = glowR * 1.25;
      ctx.strokeStyle = this.hexToRgba(pal.spike, 0.45 * twinkle);
      ctx.lineWidth = Math.max(0.6, 0.8 * Math.sqrt(zoom));
      ctx.beginPath();
      ctx.moveTo(pos.x - reach, pos.y);
      ctx.lineTo(pos.x + reach, pos.y);
      ctx.moveTo(pos.x, pos.y - reach);
      ctx.lineTo(pos.x, pos.y + reach);
      ctx.stroke();
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = this.hexToRgba(pal.starCore, 0.95);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius * 0.3 * twinkle, 0, Math.PI * 2);
    ctx.fill();

    if (isSelected) {
      ctx.strokeStyle = pal.selectRing;
      ctx.lineWidth = Math.max(1, 1.3 * Math.sqrt(zoom));
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    const isHighlight = isHovered || isSelected;
    const textOffset = Math.max(12, glowR * 0.7 + 4);
    ctx.textAlign = 'center';
    ctx.fillStyle = isHighlight ? pal.labelActive : pal.label;
    ctx.font = `${isHighlight ? 500 : 400} ${Math.max(9, 10.5 * Math.sqrt(zoom))}px "Geist Mono", ui-monospace, SFMono-Regular, Consolas, monospace`;
    ctx.textBaseline = 'top';
    ctx.fillText(star.date.substring(5), pos.x, pos.y + textOffset);
    if (isHovered) {
      ctx.fillStyle = pal.labelActive;
      ctx.font = `600 ${Math.max(11, 12.5 * Math.sqrt(zoom))}px "Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textBaseline = 'bottom';
      ctx.fillText(star.title, pos.x, pos.y - textOffset - 2);
    }
  }

  // 暗角：径向压暗四角，聚焦中心，强化「望向深空」的感觉
  renderVignette(cx, cy, pal) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const inner = Math.min(w, h) * 0.32;
    const outer = Math.max(w, h) * 0.78;
    const vg = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
    vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vg.addColorStop(1, pal.vignette);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

}

document.addEventListener('DOMContentLoaded', () => {
  window.app = new NovaApp();
});
