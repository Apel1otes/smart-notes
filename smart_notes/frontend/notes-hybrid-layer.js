/* Mode A: Hybrid Document Layer — [[Wiki-Link]] Autocomplete + Free-Floating Objects (Drag, 8-handle Resize, Z-Order, Paste Image) */
(() => {
  let objects = [];
  let selectedId = null;
  let callbacks = {
    getNotes: () => [],
    getCurrentId: () => null,
    markDirty: () => {},
    uploadImage: async () => null,
  };

  const HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
  const $ = sel => document.querySelector(sel);

  function uid() {
    return 'hf_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function maxZ() {
    return objects.reduce((m, o) => Math.max(m, Number(o.zIndex) || 1), 1);
  }

  function minZ() {
    return objects.reduce((m, o) => Math.min(m, Number(o.zIndex) || 1), 1);
  }

  function setObjects(list) {
    objects = Array.isArray(list) ? list.map((o, idx) => ({
      id: o.id || uid(),
      type: o.type || 'rect',
      x: Number(o.x) || 40,
      y: Number(o.y) || 40,
      width: Math.max(24, Number(o.width) || 160),
      height: Math.max(24, Number(o.height) || 90),
      zIndex: Number(o.zIndex) || (idx + 1),
      color: o.color || '#1f6feb',
      fill: o.fill || 'rgba(31, 111, 235, 0.08)',
      text: o.text || '',
      src: o.src || '',
    })) : [];
    selectedId = null;
    render();
  }

  function getObjects() {
    return objects.map(o => ({ ...o }));
  }

  function positionSelectionBar(obj) {
    const selBar = $('#hf-selection-bar');
    const layer = $('#hybrid-floating-layer');
    if (!selBar) return;
    if (!obj || !layer || layer.hidden || layer.classList.contains('readonly')) {
      selBar.hidden = true;
      return;
    }
    selBar.hidden = false;
    const barW = selBar.offsetWidth || 260;
    const barH = selBar.offsetHeight || 34;
    const maxLeft = Math.max(8, (layer.clientWidth || 600) - barW - 8);
    const left = Math.min(maxLeft, Math.max(8, obj.x + (obj.width - barW) / 2));
    const topAbove = obj.y - barH - 8;
    const top = topAbove >= 8 ? topAbove : (obj.y + obj.height + 8);
    selBar.style.left = `${Math.round(left)}px`;
    selBar.style.top = `${Math.round(top)}px`;
  }

  function setVisible(visible, options = {}) {
    const readonly = !!options.readonly;
    const bar = $('#hybrid-float-toolbar');
    const layer = $('#hybrid-floating-layer');
    if (bar) bar.hidden = !visible || readonly;
    if (layer) {
      layer.hidden = !visible || (readonly && objects.length === 0);
      layer.classList.toggle('readonly', readonly);
      if (readonly && selectedId) selectObject(null);
    }
    if (!visible || readonly) positionSelectionBar(null);
  }

  function selectObject(id) {
    selectedId = id;
    const obj = objects.find(o => o.id === id);
    if (obj) {
      const colorInput = $('#hf-obj-color');
      if (colorInput) colorInput.value = /^#[0-9a-f]{6}$/i.test(obj.color) ? obj.color : '#1f6feb';
    }
    render();
    positionSelectionBar(obj);
  }

  function addObject(type, extra = {}) {
    const offset = (objects.length % 6) * 24;
    const defaults = {
      text: { width: 200, height: 84, color: '#1e293b', fill: '#fffbeb', text: '双击编辑文本或 [[笔记名]]' },
      rect: { width: 170, height: 100, color: '#1f6feb', fill: 'rgba(31, 111, 235, 0.08)', text: '' },
      circle: { width: 120, height: 120, color: '#2e9e5b', fill: 'rgba(46, 158, 91, 0.08)', text: '' },
      arrow: { width: 160, height: 48, color: '#e2231a', fill: 'transparent', text: '' },
      image: { width: 240, height: 180, color: '#1f6feb', fill: 'transparent', text: '' },
    }[type] || { width: 160, height: 90, color: '#1f6feb', fill: 'transparent', text: '' };

    const obj = {
      id: uid(),
      type,
      x: extra.x ?? (60 + offset),
      y: extra.y ?? (48 + offset),
      width: extra.width ?? defaults.width,
      height: extra.height ?? defaults.height,
      zIndex: maxZ() + 1,
      color: extra.color ?? defaults.color,
      fill: extra.fill ?? defaults.fill,
      text: extra.text ?? defaults.text,
      src: extra.src ?? '',
    };
    objects.push(obj);
    callbacks.markDirty();
    selectObject(obj.id);
    return obj;
  }

  function renderShapeSvg(obj) {
    const w = Math.max(24, obj.width);
    const h = Math.max(24, obj.height);
    const c = obj.color || '#1f6feb';
    const f = obj.fill || 'transparent';
    if (obj.type === 'rect') {
      return `<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="8" fill="${f}" stroke="${c}" stroke-width="2.5"/>
      </svg>`;
    }
    if (obj.type === 'circle') {
      return `<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <ellipse cx="${w / 2}" cy="${h / 2}" rx="${(w - 4) / 2}" ry="${(h - 4) / 2}" fill="${f}" stroke="${c}" stroke-width="2.5"/>
      </svg>`;
    }
    if (obj.type === 'arrow') {
      const mid = h / 2;
      const head = Math.min(18, Math.max(10, w * 0.16));
      return `<svg width="100%" height="100%" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <line x1="4" y1="${mid}" x2="${w - head}" y2="${mid}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>
        <polygon points="${w - 2},${mid} ${w - head - 2},${Math.max(4, mid - 9)} ${w - head - 2},${Math.min(h - 4, mid + 9)}" fill="${c}"/>
      </svg>`;
    }
    return '';
  }

  function render() {
    const layer = $('#hybrid-floating-layer');
    if (!layer) return;
    layer.innerHTML = '';
    const sorted = [...objects].sort((a, b) => (a.zIndex || 1) - (b.zIndex || 1));
    for (const obj of sorted) {
      const el = document.createElement('div');
      el.className = `hf-obj hf-obj-${obj.type}${obj.id === selectedId ? ' selected' : ''}`;
      el.dataset.hfId = obj.id;
      el.style.left = `${obj.x}px`;
      el.style.top = `${obj.y}px`;
      el.style.width = `${obj.width}px`;
      el.style.height = `${obj.height}px`;
      el.style.zIndex = String(obj.zIndex || 1);

      if (obj.type === 'image') {
        const img = document.createElement('img');
        img.src = obj.src;
        img.alt = '悬浮图片';
        img.draggable = false;
        el.appendChild(img);
      } else if (obj.type === 'text') {
        el.style.borderColor = obj.color || '#1e293b';
        el.style.background = obj.fill || '#fffbeb';
        const txt = document.createElement('div');
        txt.className = 'hf-obj-text';
        txt.textContent = obj.text || '';
        el.appendChild(txt);
      } else {
        el.innerHTML = renderShapeSvg(obj);
        if (obj.text) {
          const lbl = document.createElement('div');
          lbl.className = 'hf-obj-label';
          lbl.textContent = obj.text;
          el.appendChild(lbl);
        }
      }

      if (obj.id === selectedId) {
        for (const dir of HANDLES) {
          const h = document.createElement('span');
          h.className = `hf-handle hf-handle-${dir}`;
          h.dataset.hfHandle = dir;
          el.appendChild(h);
        }
      }
      layer.appendChild(el);
    }
  }

  function bindLayerEvents() {
    const layer = $('#hybrid-floating-layer');
    if (!layer) return;

    layer.addEventListener('pointerdown', event => {
      const handleEl = event.target.closest('[data-hf-handle]');
      const objEl = event.target.closest('.hf-obj');
      if (!objEl) {
        if (selectedId) selectObject(null);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const id = objEl.dataset.hfId;
      const obj = objects.find(o => o.id === id);
      if (!obj) return;
      if (selectedId !== id) selectObject(id);

      const startX = event.clientX;
      const startY = event.clientY;
      const orig = { x: obj.x, y: obj.y, width: obj.width, height: obj.height };
      const dir = handleEl ? handleEl.dataset.hfHandle : null;

      const onMove = moveEv => {
        const dx = moveEv.clientX - startX;
        const dy = moveEv.clientY - startY;
        if (!dir) {
          obj.x = Math.max(0, Math.round(orig.x + dx));
          obj.y = Math.max(0, Math.round(orig.y + dy));
        } else {
          let { x, y, width, height } = orig;
          if (dir.includes('e')) width = Math.max(24, orig.width + dx);
          if (dir.includes('s')) height = Math.max(24, orig.height + dy);
          if (dir.includes('w')) {
            const nw = Math.max(24, orig.width - dx);
            x = orig.x + (orig.width - nw);
            width = nw;
          }
          if (dir.includes('n')) {
            const nh = Math.max(24, orig.height - dy);
            y = orig.y + (orig.height - nh);
            height = nh;
          }
          obj.x = Math.max(0, Math.round(x));
          obj.y = Math.max(0, Math.round(y));
          obj.width = Math.round(width);
          obj.height = Math.round(height);
        }
        const dom = layer.querySelector(`.hf-obj[data-hf-id="${id}"]`);
        if (dom) {
          dom.style.left = `${obj.x}px`;
          dom.style.top = `${obj.y}px`;
          dom.style.width = `${obj.width}px`;
          dom.style.height = `${obj.height}px`;
          if (dir && obj.type !== 'image' && obj.type !== 'text') {
            render();
          }
        }
        positionSelectionBar(obj);
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        callbacks.markDirty();
        render();
        positionSelectionBar(obj);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    layer.addEventListener('dblclick', event => {
      const objEl = event.target.closest('.hf-obj');
      if (!objEl) return;
      const obj = objects.find(o => o.id === objEl.dataset.hfId);
      if (!obj || obj.type === 'image') return;
      const next = window.prompt('编辑悬浮文本（支持 [[笔记名]] 双向链接）：', obj.text || '');
      if (next !== null) {
        obj.text = next;
        callbacks.markDirty();
        render();
      }
    });
  }

  function bindToolbarEvents() {
    document.querySelectorAll('.hf-add-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const type = btn.dataset.hfAdd;
        if (type === 'image') {
          const input = $('#hf-image-file');
          if (input) input.click();
        } else {
          addObject(type);
        }
      });
    });

    const imgInput = $('#hf-image-file');
    if (imgInput) {
      imgInput.addEventListener('change', async ev => {
        const file = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          const url = await callbacks.uploadImage(reader.result);
          if (url) addObject('image', { src: url });
        };
        reader.readAsDataURL(file);
      });
    }

    const colorInput = $('#hf-obj-color');
    if (colorInput) {
      colorInput.addEventListener('input', () => {
        const obj = objects.find(o => o.id === selectedId);
        if (!obj) return;
        obj.color = colorInput.value;
        if (obj.type === 'rect' || obj.type === 'circle') {
          obj.fill = colorInput.value + '18';
        }
        callbacks.markDirty();
        render();
      });
    }

    const moveLayer = action => {
      const obj = objects.find(o => o.id === selectedId);
      if (!obj) return;
      if (action === 'up') obj.zIndex = (obj.zIndex || 1) + 1;
      else if (action === 'down') obj.zIndex = Math.max(1, (obj.zIndex || 1) - 1);
      else if (action === 'top') obj.zIndex = maxZ() + 1;
      else if (action === 'bottom') {
        const mz = minZ();
        objects.forEach(o => { if (o.id !== obj.id) o.zIndex = (o.zIndex || 1) + 1; });
        obj.zIndex = Math.max(1, mz);
      }
      callbacks.markDirty();
      render();
    };

    $('#hf-layer-up')?.addEventListener('click', () => moveLayer('up'));
    $('#hf-layer-down')?.addEventListener('click', () => moveLayer('down'));
    $('#hf-layer-top')?.addEventListener('click', () => moveLayer('top'));
    $('#hf-layer-bottom')?.addEventListener('click', () => moveLayer('bottom'));
    $('#hf-obj-delete')?.addEventListener('click', () => {
      if (!selectedId) return;
      objects = objects.filter(o => o.id !== selectedId);
      callbacks.markDirty();
      selectObject(null);
    });

    // Paste image support on editor body
    const editorBody = $('#notes-editor-body');
    if (editorBody) {
      editorBody.addEventListener('paste', async event => {
        const bar = $('#hybrid-float-toolbar');
        if (!bar || bar.hidden) return;
        const items = event.clipboardData && event.clipboardData.items;
        if (!items) return;
        for (const item of items) {
          if (item.type && item.type.startsWith('image/')) {
            event.preventDefault();
            const file = item.getAsFile();
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async () => {
              const url = await callbacks.uploadImage(reader.result);
              if (url) addObject('image', { src: url });
            };
            reader.readAsDataURL(file);
            break;
          }
        }
      });
    }
  }

  /* ---------- [[Wiki-Link]] Autocomplete ---------- */
  function bindWikiAutocomplete() {
    const textarea = $('#note-content');
    const popup = $('#wiki-autocomplete');
    if (!textarea || !popup) return;

    let activeIndex = 0;
    let currentMatches = [];
    let matchStart = -1;

    function hidePopup() {
      popup.hidden = true;
      popup.innerHTML = '';
      currentMatches = [];
      matchStart = -1;
    }

    function insertCompletion(title) {
      if (matchStart < 0) return;
      const val = textarea.value;
      const cursor = textarea.selectionStart;
      const before = val.slice(0, matchStart);
      const after = val.slice(cursor);
      const needsClose = !after.startsWith(']]');
      const insertion = `[[${title}${needsClose ? ']]' : ''}`;
      textarea.value = before + insertion + after;
      const nextPos = before.length + insertion.length;
      textarea.focus();
      textarea.setSelectionRange(nextPos, nextPos);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      hidePopup();
    }

    function updatePopup() {
      const cursor = textarea.selectionStart;
      const before = textarea.value.slice(0, cursor);
      const m = before.match(/\[\[([^\[\]\n]*)$/);
      if (!m) {
        hidePopup();
        return;
      }
      matchStart = cursor - m[0].length;
      const query = m[1].trim().toLocaleLowerCase();
      const currentId = callbacks.getCurrentId();
      const all = (callbacks.getNotes() || []).filter(n => n.id !== currentId);
      const filtered = all.filter(n => !query || n.title.toLocaleLowerCase().includes(query)).slice(0, 8);
      currentMatches = filtered.map(n => ({ title: n.title, sub: n.sectionName || n.notebookName || n.group || '', isNew: false }));
      if (query && !filtered.some(n => n.title.toLocaleLowerCase() === query)) {
        currentMatches.push({ title: m[1].trim(), sub: '新建链接笔记', isNew: true });
      }
      if (!currentMatches.length) {
        hidePopup();
        return;
      }
      activeIndex = Math.min(activeIndex, currentMatches.length - 1);
      const esc = s => String(s ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
      popup.innerHTML = currentMatches.map((item, idx) => `
        <button type="button" class="wiki-ac-item ${idx === activeIndex ? 'active' : ''}" data-idx="${idx}" role="option">
          <span class="wiki-ac-title">${item.isNew ? `＋ 创建「${esc(item.title)}」` : esc(item.title)}</span>
          ${item.sub ? `<span class="wiki-ac-sub">${esc(item.sub)}</span>` : ''}
        </button>
      `).join('');
      popup.hidden = false;
    }

    textarea.addEventListener('input', () => { activeIndex = 0; updatePopup(); });
    textarea.addEventListener('click', updatePopup);
    textarea.addEventListener('keydown', event => {
      if (popup.hidden || !currentMatches.length) return;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        activeIndex = (activeIndex + 1) % currentMatches.length;
        updatePopup();
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        activeIndex = (activeIndex - 1 + currentMatches.length) % currentMatches.length;
        updatePopup();
      } else if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        const chosen = currentMatches[activeIndex];
        if (chosen) insertCompletion(chosen.title);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        hidePopup();
      }
    });
    popup.addEventListener('mousedown', event => {
      const btn = event.target.closest('.wiki-ac-item');
      if (!btn) return;
      event.preventDefault();
      const chosen = currentMatches[Number(btn.dataset.idx)];
      if (chosen) insertCompletion(chosen.title);
    });
    textarea.addEventListener('blur', () => setTimeout(hidePopup, 150));
  }

  function init(opts) {
    callbacks = { ...callbacks, ...opts };
    bindLayerEvents();
    bindToolbarEvents();
    bindWikiAutocomplete();
  }

  window.NotesHybridLayer = {
    init,
    setObjects,
    getObjects,
    getSelectedObject: () => objects.find(o => o.id === selectedId) || null,
    updateObjectText: (id, nextText, append = false) => {
      const obj = objects.find(o => o.id === id);
      if (!obj) return;
      obj.text = append ? `${obj.text || ''}${nextText}` : nextText;
      callbacks.markDirty();
      render();
    },
    setVisible,
    addObject,
    clear: () => setObjects([]),
  };
})();
