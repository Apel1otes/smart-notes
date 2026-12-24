/* =====================================================================
   Smart Notes · Global Command Palette (Ctrl+K / Cmd+K)
   Instant search across notes/metadata, mode switching, 4 STEM templates,
   and frequent workspace actions.
   ===================================================================== */
(() => {
  const $ = sel => document.querySelector(sel);
  let activeIndex = 0;
  let currentItems = [];
  let ctx = {
    getNotes: () => [],
    openNote: async () => {},
    createTemplate: async () => {},
    switchView: () => {},
    exportBundle: () => {},
    importBundle: () => {},
    openAiSettings: () => {},
    openAskDialog: () => {},
    cycleTheme: () => {},
  };

  function isEn() {
    return localStorage.getItem('smart-notes-lang') === 'en';
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>'"]/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
    }[c]));
  }

  function buildCommands(query) {
    const en = isEn();
    const q = (query || '').trim().toLowerCase();
    const notes = ctx.getNotes() || [];
    const items = [];

    // 1. Matching notes
    for (const n of notes) {
      const domain = n.metadata?.domain || '';
      const mastery = n.metadata?.mastery || '';
      const haystack = `${n.title} ${domain} ${mastery} ${(n.tags || []).join(' ')} ${n.plainTextIndex || ''}`.toLowerCase();
      if (!q || haystack.includes(q)) {
        items.push({
          id: `note-${n.id}`,
          icon: n.editorMode === 'whiteboard' ? '🧩' : '📝',
          title: n.title,
          sub: [domain, mastery, n.sectionName || n.notebookName || n.group].filter(Boolean).join(' · ') || (en ? 'Note' : '笔记'),
          run: () => ctx.openNote(n.id),
        });
      }
      if (items.length >= 12) break;
    }

    // 2. Built-in high-frequency commands & 4 STEM templates
    const actions = [
      { id: 'tpl-concept', icon: '📐', title: en ? 'New Concept / Theorem Card' : '新建：概念 / 定理卡', sub: en ? 'STEM Template' : '理工科模板', run: () => ctx.createTemplate('concept') },
      { id: 'tpl-paper', icon: '📄', title: en ? 'New Literature Reading Card' : '新建：文献精读卡', sub: en ? 'STEM Template' : '理工科模板', run: () => ctx.createTemplate('paper') },
      { id: 'tpl-experiment', icon: '🧪', title: en ? 'New Experiment / Project Log' : '新建：实验 / 项目记录', sub: en ? 'STEM Template' : '理工科模板', run: () => ctx.createTemplate('experiment') },
      { id: 'tpl-error', icon: '🔍', title: en ? 'New Error / Derivation Review' : '新建：错题 / 推导卡壳复盘', sub: en ? 'STEM Template' : '理工科模板', run: () => ctx.createTemplate('error_review') },
      { id: 'tpl-wb', icon: '🗺️', title: en ? 'New Infinite Whiteboard' : '新建：无限画布白板', sub: en ? 'Mode B' : '模式 B', run: () => ctx.createTemplate('whiteboard') },
      { id: 'view-edit', icon: '✏️', title: en ? 'Switch to Edit View' : '切换到：编辑视图', sub: en ? 'View' : '视图', run: () => ctx.switchView('edit') },
      { id: 'view-preview', icon: '👁️', title: en ? 'Switch to Preview View' : '切换到：预览视图', sub: en ? 'View' : '视图', run: () => ctx.switchView('preview') },
      { id: 'view-draw', icon: '📊', title: en ? 'Switch to Function & Geometry Board' : '切换到：函数绘图视图', sub: en ? 'View' : '视图', run: () => ctx.switchView('draw') },
      { id: 'cmd-ask', icon: '✨', title: en ? 'Chat with Notes' : '打开：与笔记对话', sub: 'AI', run: () => ctx.openAskDialog() },
      { id: 'cmd-export', icon: '📦', title: en ? 'Export Markdown + JSON Canvas Bundle' : '导出：Markdown + JSON Canvas 数据包', sub: en ? 'Backup' : '数据主权', run: () => ctx.exportBundle() },
      { id: 'cmd-import', icon: '📥', title: en ? 'Import Backup / JSON Canvas' : '导入：备份包 / JSON Canvas', sub: en ? 'Backup' : '数据主权', run: () => ctx.importBundle() },
      { id: 'cmd-ai-settings', icon: '⚙️', title: en ? 'AI API Settings' : '打开：AI API 设置', sub: en ? 'Settings' : '设置', run: () => ctx.openAiSettings() },
      { id: 'cmd-theme', icon: '🎨', title: en ? 'Cycle Color Theme' : '切换主题配色', sub: en ? 'Theme' : '外观', run: () => ctx.cycleTheme() },
    ];

    for (const act of actions) {
      if (!q || `${act.title} ${act.sub}`.toLowerCase().includes(q)) {
        items.push(act);
      }
    }
    return items;
  }

  function render() {
    const list = $('#cmd-palette-list');
    const input = $('#cmd-palette-input');
    if (!list || !input) return;
    currentItems = buildCommands(input.value);
    if (!currentItems.length) {
      list.innerHTML = `<div class="cmd-palette-empty">${isEn() ? 'No matching notes or commands' : '没有匹配的笔记或命令'}</div>`;
      return;
    }
    activeIndex = Math.max(0, Math.min(activeIndex, currentItems.length - 1));
    list.innerHTML = currentItems.map((item, idx) => `
      <button type="button" class="cmd-palette-item ${idx === activeIndex ? 'active' : ''}" data-cmd-idx="${idx}" role="option">
        <span class="cmd-palette-item-main">
          <span>${item.icon}</span>
          <span class="cmd-palette-item-title">${esc(item.title)}</span>
        </span>
        <span class="cmd-palette-item-sub">${esc(item.sub)}</span>
      </button>
    `).join('');
  }

  function open() {
    const dialog = $('#cmd-palette-dialog');
    const input = $('#cmd-palette-input');
    if (!dialog || !input) return;
    input.value = '';
    activeIndex = 0;
    render();
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    input.focus();
  }

  function close() {
    const dialog = $('#cmd-palette-dialog');
    if (!dialog) return;
    if (dialog.open && typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  function execute(index) {
    const item = currentItems[index];
    if (!item) return;
    close();
    Promise.resolve(item.run()).catch(() => {});
  }

  function init(callbacks = {}) {
    ctx = { ...ctx, ...callbacks };
    const dialog = $('#cmd-palette-dialog');
    const input = $('#cmd-palette-input');
    const list = $('#cmd-palette-list');
    if (!dialog || !input || !list) return;

    $('#cmd-palette-open')?.addEventListener('click', open);
    dialog.addEventListener('click', event => {
      if (event.target === dialog) close();
    });
    input.addEventListener('input', () => {
      activeIndex = 0;
      render();
    });
    input.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (currentItems.length) { activeIndex = (activeIndex + 1) % currentItems.length; render(); }
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (currentItems.length) { activeIndex = (activeIndex - 1 + currentItems.length) % currentItems.length; render(); }
      } else if (event.key === 'Enter') {
        event.preventDefault();
        execute(activeIndex);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    });
    list.addEventListener('click', event => {
      const btn = event.target.closest('[data-cmd-idx]');
      if (!btn) return;
      execute(Number(btn.dataset.cmdIdx));
    });

    document.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialog.open) close();
        else open();
      }
    });
  }

  window.SmartNotesCommandPalette = { init, open, close };
})();
