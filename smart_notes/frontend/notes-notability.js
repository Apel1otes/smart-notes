const nbText = source => window.AILifeUICopy.text(source);
const nbEnglish = localStorage.getItem('smart-notes-lang') === 'en';
/* 智慧笔记 · Notability 增强：画笔预设（favorites）
   纯附加，不改 notes.js；复用现有工具/颜色/粗细控件。 */
(() => {
  const KEY = 'smart-notes-ink-presets';
  const DEFAULTS = [
    { tool: 'pen', color: '#22303c', width: 3 },
    { tool: 'pen', color: '#e2231a', width: 3 },
    { tool: 'highlighter', color: '#e8c11c', width: 12 },
  ];

  const bar = document.getElementById('note-ink-bar');
  if (!bar) return;

  let presets;
  try {
    presets = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (_) {
    presets = null;
  }
  if (!Array.isArray(presets) || !presets.length) presets = DEFAULTS;

  const save = () => localStorage.setItem(KEY, JSON.stringify(presets));

  function apply(preset) {
    const toolBtn =
      bar.querySelector('.notes-tool-menu-item[data-inktool="' + preset.tool + '"]') ||
      bar.querySelector('[data-inktool="' + preset.tool + '"]');
    if (toolBtn) toolBtn.click();
    const swatch = bar.querySelector(
      '#ink-palette .ink-swatch[data-color="' + String(preset.color).toLowerCase() + '"]',
    );
    if (swatch) swatch.click();
    const width = document.getElementById('ink-width');
    if (width) {
      width.value = String(preset.width);
      width.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function currentTool() {
    const main = document.getElementById('ink-tool-main');
    const active = bar.querySelector('.notes-tool.active[data-inktool]');
    return (active && active.dataset.inktool) || (main && main.dataset.inktool) || 'pen';
  }

  function removePreset(index) {
    const preset = presets[index];
    if (!preset) return;
    if (!window.confirm(`${nbEnglish ? 'Delete this pen preset?' : '删除这个预设笔？'}\n${preset.tool} · ${preset.color} · ${preset.width}px`)) return;
    presets.splice(index, 1);
    save();
    render();
  }

  function render() {
    wrap.innerHTML = '';
    presets.forEach((preset, index) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nb-preset';
      btn.title = `${preset.tool} · ${preset.color} · ${preset.width}px${nbEnglish ? ' (right-click or hold to delete)' : '（右键或长按删除）'}`;
      btn.style.setProperty('--nb-preset-c', preset.color);
      btn.style.setProperty('--nb-preset-w', `${preset.width}px`);
      btn.addEventListener('click', () => apply(preset));
      btn.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        removePreset(index);
      });
      let hold = 0;
      btn.addEventListener('pointerdown', () => {
        hold = window.setTimeout(() => removePreset(index), 600);
      });
      const cancel = () => window.clearTimeout(hold);
      btn.addEventListener('pointerup', cancel);
      btn.addEventListener('pointerleave', cancel);
      btn.addEventListener('pointercancel', cancel);
      const del = document.createElement('span');
      del.className = 'nb-preset-del';
      del.textContent = '×';
      del.title = nbText('删除预设');
      del.addEventListener('click', (event) => {
        event.stopPropagation();
        removePreset(index);
      });
      del.addEventListener('pointerdown', (event) => event.stopPropagation());
      btn.appendChild(del);
      wrap.appendChild(btn);
    });

    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'nb-preset-add';
    add.title = nbText('把当前画笔存为预设');
    add.textContent = '+';
    add.addEventListener('click', () => {
      const swatch = bar.querySelector('#ink-palette .ink-swatch.active');
      const width = document.getElementById('ink-width');
      presets.push({
        tool: currentTool(),
        color: (swatch && swatch.dataset.color) || '#22303c',
        width: Number(width && width.value) || 3,
      });
      save();
      render();
    });
    wrap.appendChild(add);
  }

  const wrap = document.createElement('div');
  wrap.className = 'nb-presets';
  const anchor = bar.querySelector('.ink-color-wrap') || bar.querySelector('.ink-width');
  if (anchor && anchor.parentNode === bar) bar.insertBefore(wrap, anchor);
  else bar.appendChild(wrap);
  render();
})();

/* 顶部「⋯」更多菜单（Notability 式：把额外功能收纳起来） */
(() => {
  const btn = document.getElementById('nb-more-btn');
  const menu = document.getElementById('nb-more-menu');
  if (!btn || !menu) return;
  document.body.appendChild(menu);
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  function place() {
    const r = btn.getBoundingClientRect();
    menu.style.maxHeight = 'none';
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const w = 240;
    const natural = menu.scrollHeight || 440;
    const h = Math.min(natural, vh - 16);
    const left = Math.max(8, Math.min(r.right - w, vw - w - 8));
    const top = Math.max(8, Math.min(r.bottom + 6, vh - h - 8));
    menu.style.position = 'fixed';
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    menu.style.maxHeight = `${Math.round(h)}px`;
    menu.style.overflowY = 'auto';
  }
  btn.addEventListener('click', event => {
    event.stopPropagation();
    if (menu.hidden) { menu.hidden = false; requestAnimationFrame(place); } else { close(); }
    btn.setAttribute('aria-expanded', String(!menu.hidden));
  });
  window.addEventListener('resize', () => { if (!menu.hidden) place(); });
  window.addEventListener('scroll', () => { if (!menu.hidden) place(); }, true);
  document.addEventListener('click', event => {
    if (!menu.hidden && !menu.contains(event.target) && event.target !== btn) close();
  });
  menu.querySelectorAll('button').forEach(item => {
    item.addEventListener('click', () => { if (item.id !== 'note-record') setTimeout(close, 0); });
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
})();

/* 工具条图标（Notability 风格，内联 SVG，与文字并存） */
(() => {
  const S = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    'ink-tool-main': S('<path d="M4 20l3.6-.8L19 7.8a2 2 0 0 0-2.8-2.8L4.8 16.4 4 20z"/><path d="M14.5 6.5l3 3"/>'),
    'ink-tool-eraser': S('<path d="M8 20h11"/><path d="M14 4l6 6-8 8H7l-3-3 10-11z"/>'),
    'ink-tool-shape': S('<rect x="4" y="4" width="16" height="16" rx="2"/>'),
    'ink-tool-select': S('<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 3"/>'),
    'ink-lasso-free': S('<path d="M12 4c4.4 0 8 2.7 8 6s-3.6 6-8 6-8-2.7-8-6 3.6-6 8-6z"/><path d="M8 16c0 2 1.5 3 3 3"/>'),
    'ink-zoom': S('<circle cx="11" cy="11" r="6"/><path d="M20 20l-3.5-3.5"/><path d="M9 11h4"/><path d="M11 9v4"/>'),
    'ink-finger-scroll': S('<path d="M7 12V7a1.6 1.6 0 0 1 3.2 0v5"/><path d="M10.2 12V5.6a1.6 1.6 0 0 1 3.2 0V12"/><path d="M13.4 12V7.6a1.6 1.6 0 0 1 3.2 0V12"/><path d="M7 13l-1.2-1.6a1.6 1.6 0 0 0-2.6 1.8l3.3 5A5 5 0 0 0 11 21h2a5 5 0 0 0 5-5v-3"/>'),
    'ink-ruler-toggle': S('<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>'),
    'ink-shape-fill': S('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M7 17l7-7v7z" fill="currentColor" stroke="none"/>'),
    'ink-shape-dash': S('<path d="M4 12h4M12 12h4M20 12h1" stroke-width="2.4"/>'),
    'ink-undo': S('<path d="M9 7H5V3"/><path d="M5 7a8 8 0 1 1 0 10"/>'),
    'ink-redo': S('<path d="M15 7h4V3"/><path d="M19 7a8 8 0 1 0 0 10"/>'),
    'ink-clear': S('<path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/>'),
    'ink-exit': S('<path d="M20 6L9 17l-5-5"/>')
  };
  Object.entries(ICONS).forEach(([id, svg]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const span = document.createElement('span');
    span.className = 'ic';
    span.innerHTML = svg;
    btn.insertBefore(span, btn.firstChild);
  });
  const SHORT = {
    'ink-tool-main': '钢笔',
    'ink-tool-shape': '形状',
    'ink-tool-select': '框选',
    'ink-tool-eraser': '橡皮',
    'ink-lasso-free': '套索',
    'ink-zoom': '放大',
    'ink-finger-scroll': '滚动',
    'ink-ruler-toggle': '标尺',
    'ink-shape-fill': '填充',
    'ink-shape-dash': '虚线',
    'ink-undo': '撤销',
    'ink-redo': '重做',
    'ink-clear': '清空',
    'ink-exit': '完成'
  };
  Object.entries(SHORT).forEach(([id, label]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.querySelectorAll('.notes-tool-label').forEach(el => el.remove());
    [...btn.childNodes].forEach(node => {
      if (node.nodeType === 3) { node.remove(); return; }
      if (node.nodeType === 1 && node.hasAttribute('data-ui-copy')) {
        node.remove();
      }
    });
    const text = nbText(label);
    if (btn.querySelector('.ic')) {
      btn.classList.add('icon-only');
      btn.setAttribute('title', text);
      btn.setAttribute('aria-label', text);
    } else {
      btn.appendChild(document.createTextNode(text));
    }
  });
})();
