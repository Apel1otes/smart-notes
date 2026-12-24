/* Mode B: Infinite Canvas Whiteboard (Excalidraw-style) with double-click text, freehand pen, flowchart shapes/arrows, images, and [[Wiki-Link]] indexing */
(() => {
  let elements = [];
  let appState = { panX: 0, panY: 0, zoom: 1 };
  let tool = 'select';
  let selectedId = null;
  let undoStack = [];
  let redoStack = [];
  const imageCache = new Map();

  let callbacks = {
    markDirty: () => {},
    uploadImage: async () => null,
    onWikiClick: async () => {},
    titleIndex: () => new Map(),
  };

  const $ = sel => document.querySelector(sel);
  const WIKI_RE = /\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]/g;

  function uid() {
    return 'wb_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function snapshot() {
    undoStack.push(JSON.stringify(elements));
    if (undoStack.length > 60) undoStack.shift();
    redoStack = [];
  }

  function setData(data) {
    const src = data && typeof data === 'object' ? data : {};
    elements = Array.isArray(src.elements) ? JSON.parse(JSON.stringify(src.elements)) : [];
    const st = src.appState && typeof src.appState === 'object' ? src.appState : {};
    appState = {
      panX: Number(st.panX) || 0,
      panY: Number(st.panY) || 0,
      zoom: Math.min(4, Math.max(0.2, Number(st.zoom) || 1)),
    };
    selectedId = null;
    undoStack = [];
    redoStack = [];
    updateZoomLabel();
    renderLinksBar();
    draw();
  }

  function getData() {
    return {
      elements: JSON.parse(JSON.stringify(elements)),
      appState: { ...appState },
      files: {},
    };
  }

  function getThemeColors() {
    const cs = getComputedStyle(document.documentElement);
    const isDark = document.documentElement.dataset.theme === 'night';
    const bg = cs.getPropertyValue('--input').trim() || (isDark ? '#1c251f' : '#ffffff');
    const fg = cs.getPropertyValue('--text').trim() || (isDark ? '#edf5ef' : '#1e293b');
    const dot = isDark ? 'rgba(167, 183, 172, 0.24)' : 'rgba(148, 163, 184, 0.34)';
    return { isDark, bg, fg, dot };
  }

  function resolveStrokeColor(color, theme) {
    if (!color || (theme.isDark && color.toLowerCase() === '#1e293b')) return theme.fg;
    return color;
  }

  function setVisible(visible) {
    const root = $('#notes-whiteboard');
    if (!root) return;
    root.hidden = !visible;
    if (visible) {
      const theme = getThemeColors();
      const colorEl = $('#wb-color');
      if (colorEl && theme.isDark && colorEl.value.toLowerCase() === '#1e293b') {
        colorEl.value = '#edf5ef';
      }
      resize();
      draw();
      renderLinksBar();
    } else {
      commitTextEditor();
    }
  }

  function updateZoomLabel() {
    const btn = $('#wb-zoom-reset');
    if (btn) btn.textContent = `${Math.round(appState.zoom * 100)}%`;
  }

  function screenToWorld(clientX, clientY) {
    const canvas = $('#wb-canvas');
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - appState.panX) / appState.zoom,
      y: (clientY - rect.top - appState.panY) / appState.zoom,
    };
  }

  function worldToScreen(wx, wy) {
    return {
      x: wx * appState.zoom + appState.panX,
      y: wy * appState.zoom + appState.panY,
    };
  }

  function getBounds(el) {
    if (el.type === 'pen' && Array.isArray(el.points) && el.points.length) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of el.points) {
        if (p[0] < minX) minX = p[0];
        if (p[1] < minY) minY = p[1];
        if (p[0] > maxX) maxX = p[0];
        if (p[1] > maxY) maxY = p[1];
      }
      return { x: minX, y: minY, w: Math.max(12, maxX - minX), h: Math.max(12, maxY - minY) };
    }
    const x = Math.min(el.x, el.x + (el.width || 0));
    const y = Math.min(el.y, el.y + (el.height || 0));
    const w = Math.abs(el.width || 0);
    const h = Math.abs(el.height || 0);
    return { x, y, w: Math.max(12, w), h: Math.max(12, h) };
  }

  function hitTest(wx, wy) {
    for (let i = elements.length - 1; i >= 0; i--) {
      const el = elements[i];
      const b = getBounds(el);
      const pad = 8 / appState.zoom;
      if (wx >= b.x - pad && wx <= b.x + b.w + pad && wy >= b.y - pad && wy <= b.y + b.h + pad) {
        return el;
      }
    }
    return null;
  }

  function resize() {
    const stage = $('#wb-stage');
    const canvas = $('#wb-canvas');
    if (!stage || !canvas) return;
    const rect = stage.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    draw();
  }

  function drawGrid(ctx, w, h, dotColor) {
    const step = 28 * appState.zoom;
    if (step < 8) return;
    const ox = ((appState.panX % step) + step) % step;
    const oy = ((appState.panY % step) + step) % step;
    ctx.save();
    ctx.fillStyle = dotColor || 'rgba(148, 163, 184, 0.32)';
    for (let x = ox; x < w; x += step) {
      for (let y = oy; y < h; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.9, Math.min(1.5, appState.zoom)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawElement(ctx, el, theme) {
    ctx.save();
    const stroke = resolveStrokeColor(el.color, theme);
    ctx.strokeStyle = stroke;
    ctx.fillStyle = el.fillColor || 'transparent';
    ctx.lineWidth = Number(el.strokeWidth) || 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (el.type === 'pen' && Array.isArray(el.points) && el.points.length) {
      ctx.beginPath();
      ctx.moveTo(el.points[0][0], el.points[0][1]);
      for (let i = 1; i < el.points.length; i++) {
        ctx.lineTo(el.points[i][0], el.points[i][1]);
      }
      ctx.stroke();
    } else if (el.type === 'rect') {
      const b = getBounds(el);
      if (el.fill) {
        ctx.fillStyle = (el.color || '#1e293b') + '22';
        ctx.fillRect(b.x, b.y, b.w, b.h);
      }
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    } else if (el.type === 'ellipse') {
      const b = getBounds(el);
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
      if (el.fill) {
        ctx.fillStyle = (el.color || '#1e293b') + '22';
        ctx.fill();
      }
      ctx.stroke();
    } else if (el.type === 'diamond') {
      const b = getBounds(el);
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      ctx.beginPath();
      ctx.moveTo(cx, b.y);
      ctx.lineTo(b.x + b.w, cy);
      ctx.lineTo(cx, b.y + b.h);
      ctx.lineTo(b.x, cy);
      ctx.closePath();
      if (el.fill) {
        ctx.fillStyle = (el.color || '#1e293b') + '22';
        ctx.fill();
      }
      ctx.stroke();
    } else if (el.type === 'line' || el.type === 'arrow') {
      const x1 = el.x;
      const y1 = el.y;
      const x2 = el.x + (el.width || 0);
      const y2 = el.y + (el.height || 0);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      if (el.type === 'arrow') {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const head = 14;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
      }
    } else if (el.type === 'text') {
      const fontSize = Number(el.fontSize) || 18;
      ctx.font = `${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.fillStyle = el.color || '#1e293b';
      ctx.textBaseline = 'top';
      const lines = String(el.text || '').split('\n');
      let maxW = 60;
      lines.forEach((line, idx) => {
        const w = ctx.measureText(line).width;
        if (w > maxW) maxW = w;
        // Highlight [[WikiLink]] tokens subtly
        ctx.fillText(line, el.x, el.y + idx * (fontSize * 1.35));
      });
      el.width = Math.max(60, Math.ceil(maxW + 8));
      el.height = Math.max(fontSize * 1.4, Math.ceil(lines.length * fontSize * 1.35 + 4));
    } else if (el.type === 'image' && el.src) {
      let img = imageCache.get(el.src);
      if (!img) {
        img = new Image();
        img.onload = () => draw();
        img.src = el.src;
        imageCache.set(el.src, img);
      }
      if (img.complete && img.naturalWidth > 0) {
        const b = getBounds(el);
        ctx.drawImage(img, b.x, b.y, b.w, b.h);
      }
    }
    ctx.restore();
  }

  function drawSelection(ctx, el) {
    const b = getBounds(el);
    ctx.save();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.5 / appState.zoom;
    ctx.setLineDash([5 / appState.zoom, 4 / appState.zoom]);
    ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
    ctx.setLineDash([]);
    const hs = 7 / appState.zoom;
    const pts = [
      [b.x - 4, b.y - 4], [b.x + b.w / 2, b.y - 4], [b.x + b.w + 4, b.y - 4],
      [b.x + b.w + 4, b.y + b.h / 2], [b.x + b.w + 4, b.y + b.h + 4],
      [b.x + b.w / 2, b.y + b.h + 4], [b.x - 4, b.y + b.h + 4], [b.x - 4, b.y + b.h / 2],
    ];
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#2563eb';
    for (const [px, py] of pts) {
      ctx.fillRect(px - hs / 2, py - hs / 2, hs, hs);
      ctx.strokeRect(px - hs / 2, py - hs / 2, hs, hs);
    }
    ctx.restore();
  }

  function draw() {
    const canvas = $('#wb-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const theme = getThemeColors();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);
    drawGrid(ctx, w, h, theme.dot);

    ctx.translate(appState.panX, appState.panY);
    ctx.scale(appState.zoom, appState.zoom);
    for (const el of elements) {
      drawElement(ctx, el, theme);
    }
    if (selectedId) {
      const sel = elements.find(e => e.id === selectedId);
      if (sel) drawSelection(ctx, sel);
    }
    ctx.restore();
  }

  function renderLinksBar() {
    const bar = $('#wb-links-bar');
    if (!bar) return;
    const titles = [];
    for (const el of elements) {
      if (!el.text) continue;
      let m;
      WIKI_RE.lastIndex = 0;
      while ((m = WIKI_RE.exec(el.text)) !== null) {
        const t = m[1].trim();
        if (t && !titles.includes(t)) titles.push(t);
      }
    }
    if (!titles.length) {
      bar.innerHTML = '';
      return;
    }
    const idx = callbacks.titleIndex();
    const esc = s => String(s).replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
    bar.innerHTML = `<span class="wb-links-label">画布链接：</span>` + titles.map(t => {
      const exists = idx.has(t.toLocaleLowerCase());
      return `<button type="button" class="wb-link-chip ${exists ? '' : 'missing'}" data-wb-wiki="${esc(t)}" title="${exists ? '跳转到笔记' : '点击创建并跳转'}">[[${esc(t)}]]${exists ? '' : ' ＋'}</button>`;
    }).join('');
    bar.querySelectorAll('[data-wb-wiki]').forEach(btn => {
      btn.addEventListener('click', () => callbacks.onWikiClick(btn.dataset.wbWiki));
    });
  }

  /* ---------- Inline Text Editor (double-click anywhere) ---------- */
  let editingTextEl = null;

  function openTextEditor(wx, wy, existing = null) {
    const ed = $('#wb-text-editor');
    if (!ed) return;
    commitTextEditor();
    editingTextEl = existing || {
      id: uid(),
      type: 'text',
      x: wx,
      y: wy,
      width: 180,
      height: 36,
      color: $('#wb-color')?.value || '#1e293b',
      fontSize: 18,
      text: '',
    };
    const pos = worldToScreen(editingTextEl.x, editingTextEl.y);
    ed.hidden = false;
    ed.style.left = `${Math.max(8, pos.x)}px`;
    ed.style.top = `${Math.max(8, pos.y)}px`;
    ed.style.color = editingTextEl.color || '#1e293b';
    ed.value = editingTextEl.text || '';
    ed.focus();
  }

  function commitTextEditor() {
    const ed = $('#wb-text-editor');
    if (!ed || ed.hidden || !editingTextEl) return;
    const text = ed.value.trimEnd();
    ed.hidden = true;
    const isExisting = elements.some(e => e.id === editingTextEl.id);
    if (text.trim()) {
      snapshot();
      editingTextEl.text = text;
      if (!isExisting) elements.push(editingTextEl);
      selectedId = editingTextEl.id;
      callbacks.markDirty();
      renderLinksBar();
    } else if (isExisting) {
      snapshot();
      elements = elements.filter(e => e.id !== editingTextEl.id);
      callbacks.markDirty();
      renderLinksBar();
    }
    editingTextEl = null;
    draw();
  }

  function setTool(nextTool) {
    tool = nextTool;
    document.querySelectorAll('[data-wb-tool]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.wbTool === nextTool);
    });
  }

  function bindEvents() {
    const canvas = $('#wb-canvas');
    const stage = $('#wb-stage');
    if (!canvas || !stage) return;

    document.querySelectorAll('[data-wb-tool]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.wbTool;
        if (t === 'image') {
          $('#wb-image-file')?.click();
          return;
        }
        setTool(t);
      });
    });

    $('#wb-image-file')?.addEventListener('change', ev => {
      const file = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const url = await callbacks.uploadImage(reader.result);
        if (!url) return;
        snapshot();
        const center = screenToWorld(stage.clientWidth / 2, stage.clientHeight / 2);
        const el = { id: uid(), type: 'image', x: center.x - 140, y: center.y - 100, width: 280, height: 200, src: url };
        elements.push(el);
        selectedId = el.id;
        callbacks.markDirty();
        draw();
      };
      reader.readAsDataURL(file);
    });

    $('#wb-text-editor')?.addEventListener('blur', commitTextEditor);
    $('#wb-text-editor')?.addEventListener('keydown', ev => {
      if (ev.key === 'Escape' || (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey))) {
        ev.preventDefault();
        commitTextEditor();
      }
    });

    canvas.addEventListener('dblclick', ev => {
      const w = screenToWorld(ev.clientX, ev.clientY);
      const hit = hitTest(w.x, w.y);
      if (hit && hit.type === 'text') {
        openTextEditor(hit.x, hit.y, hit);
      } else {
        openTextEditor(w.x, w.y, null);
      }
    });

    canvas.addEventListener('wheel', ev => {
      ev.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const sx = ev.clientX - rect.left;
      const sy = ev.clientY - rect.top;
      const factor = ev.deltaY < 0 ? 1.1 : 0.9;
      const nextZoom = Math.min(4, Math.max(0.2, appState.zoom * factor));
      appState.panX = sx - ((sx - appState.panX) / appState.zoom) * nextZoom;
      appState.panY = sy - ((sy - appState.panY) / appState.zoom) * nextZoom;
      appState.zoom = nextZoom;
      updateZoomLabel();
      draw();
    }, { passive: false });

    canvas.addEventListener('contextmenu', ev => ev.preventDefault());

    canvas.addEventListener('pointerdown', ev => {
      commitTextEditor();
      const w = screenToWorld(ev.clientX, ev.clientY);

      // Middle/Right click or hand tool => pan
      if (ev.button === 1 || ev.button === 2 || tool === 'hand') {
        const startX = ev.clientX;
        const startY = ev.clientY;
        const origPanX = appState.panX;
        const origPanY = appState.panY;
        const onMove = mv => {
          appState.panX = origPanX + (mv.clientX - startX);
          appState.panY = origPanY + (mv.clientY - startY);
          draw();
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      if (tool === 'text') {
        openTextEditor(w.x, w.y, null);
        return;
      }

      if (tool === 'eraser') {
        const hit = hitTest(w.x, w.y);
        if (hit) {
          snapshot();
          elements = elements.filter(e => e.id !== hit.id);
          if (selectedId === hit.id) selectedId = null;
          callbacks.markDirty();
          renderLinksBar();
          draw();
        }
        return;
      }

      if (tool === 'select') {
        const hit = hitTest(w.x, w.y);
        selectedId = hit ? hit.id : null;
        draw();
        if (!hit) return;
        snapshot();
        const startWx = w.x;
        const startWy = w.y;
        const origX = hit.x;
        const origY = hit.y;
        const origPts = Array.isArray(hit.points) ? hit.points.map(p => [...p]) : null;
        const onMove = mv => {
          const nw = screenToWorld(mv.clientX, mv.clientY);
          const dx = nw.x - startWx;
          const dy = nw.y - startWy;
          if (hit.type === 'pen' && origPts) {
            hit.points = origPts.map(p => [p[0] + dx, p[1] + dy]);
          } else {
            hit.x = origX + dx;
            hit.y = origY + dy;
          }
          draw();
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          callbacks.markDirty();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      // Drawing tools
      snapshot();
      const color = $('#wb-color')?.value || '#1e293b';
      const fill = !!$('#wb-fill')?.checked;
      const strokeWidth = Number($('#wb-width')?.value) || 4;
      let el;
      if (tool === 'pen') {
        el = { id: uid(), type: 'pen', points: [[w.x, w.y]], color, strokeWidth };
      } else {
        el = { id: uid(), type: tool, x: w.x, y: w.y, width: 1, height: 1, color, fill, strokeWidth };
      }
      elements.push(el);
      selectedId = el.id;

      const onMove = mv => {
        const nw = screenToWorld(mv.clientX, mv.clientY);
        if (el.type === 'pen') {
          el.points.push([nw.x, nw.y]);
        } else {
          el.width = nw.x - el.x;
          el.height = nw.y - el.y;
        }
        draw();
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (el.type !== 'pen' && Math.abs(el.width) < 6 && Math.abs(el.height) < 6) {
          el.width = 120;
          el.height = el.type === 'line' || el.type === 'arrow' ? 0 : 80;
        }
        callbacks.markDirty();
        draw();
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    });

    // Paste image onto whiteboard
    window.addEventListener('paste', async ev => {
      const root = $('#notes-whiteboard');
      if (!root || root.hidden) return;
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
      const items = ev.clipboardData && ev.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          ev.preventDefault();
          const file = item.getAsFile();
          if (!file) return;
          const reader = new FileReader();
          reader.onload = async () => {
            const url = await callbacks.uploadImage(reader.result);
            if (!url) return;
            snapshot();
            const center = screenToWorld(stage.clientWidth / 2, stage.clientHeight / 2);
            const el = { id: uid(), type: 'image', x: center.x - 140, y: center.y - 100, width: 280, height: 200, src: url };
            elements.push(el);
            selectedId = el.id;
            callbacks.markDirty();
            draw();
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    });

    $('#wb-undo')?.addEventListener('click', () => {
      if (!undoStack.length) return;
      redoStack.push(JSON.stringify(elements));
      elements = JSON.parse(undoStack.pop());
      selectedId = null;
      callbacks.markDirty();
      renderLinksBar();
      draw();
    });
    $('#wb-redo')?.addEventListener('click', () => {
      if (!redoStack.length) return;
      undoStack.push(JSON.stringify(elements));
      elements = JSON.parse(redoStack.pop());
      selectedId = null;
      callbacks.markDirty();
      renderLinksBar();
      draw();
    });
    $('#wb-delete')?.addEventListener('click', () => {
      if (!selectedId) return;
      snapshot();
      elements = elements.filter(e => e.id !== selectedId);
      selectedId = null;
      callbacks.markDirty();
      renderLinksBar();
      draw();
    });
    $('#wb-zoom-reset')?.addEventListener('click', () => {
      appState = { panX: 0, panY: 0, zoom: 1 };
      updateZoomLabel();
      draw();
    });
    $('#wb-clear')?.addEventListener('click', () => {
      if (!elements.length || !window.confirm('清空画板上的所有元素？')) return;
      snapshot();
      elements = [];
      selectedId = null;
      callbacks.markDirty();
      renderLinksBar();
      draw();
    });

    window.addEventListener('resize', () => {
      const root = $('#notes-whiteboard');
      if (root && !root.hidden) resize();
    });
  }

  function init(opts) {
    callbacks = { ...callbacks, ...opts };
    bindEvents();
  }

  window.NotesWhiteboard = {
    init,
    setData,
    getData,
    setVisible,
    resize,
    renderLinksBar,
  };
})();
