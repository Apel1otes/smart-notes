/* =====================================================================
   Smart Notes · Mode B Infinite Canvas Whiteboard (Phase 2 Upgraded)
   - Single Source of Truth atomic Card reference nodes (cardId only)
   - Frame grouping containers + Smart alignment snap lines + Spatial Markdown export
   - 4 Semantic Directed Edges (derives / depends_on / conflicts / evidences) with inline label edit
   - Canvas-Aware AI topology serialization, focusNode(), and bidirectional write-back
   ===================================================================== */
(() => {
  let elements = [];
  let frames = [];
  let edges = [];
  let appState = { panX: 0, panY: 0, zoom: 1 };
  let tool = 'select';
  let selectedId = null;
  let selectedFrameId = null;
  let connectSourceId = null;
  let highlightedNodeId = null;
  let activeSnapGuides = [];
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
  const topo = () => window.SmartNotesTopology;

  function uid(prefix = 'wb') {
    return `${prefix}_` + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function getCardsMap() {
    const list = window.SmartNotesApp?.getNotes?.() || [];
    return new Map(list.map(c => [String(c.id), c]));
  }

  function snapshot() {
    undoStack.push(JSON.stringify({ elements, frames, edges }));
    if (undoStack.length > 60) undoStack.shift();
    redoStack = [];
  }

  function notifyEdgesChanged() {
    const boardId = window.SmartNotesApp?.getCurrentId?.();
    const storage = window.SmartNotesApp?.getStorage?.();
    if (boardId !== null && boardId !== undefined && storage?.syncBoardEdges) {
      storage.syncBoardEdges(boardId, edges)
        .catch(() => {})
        .finally(() => {
          window.dispatchEvent(new CustomEvent('smartnotes:edges-changed', { detail: { edges } }));
        });
      return;
    }
    window.dispatchEvent(new CustomEvent('smartnotes:edges-changed', { detail: { edges } }));
  }

  function setData(data) {
    const src = data && typeof data === 'object' ? data : {};
    elements = Array.isArray(src.elements)
      ? JSON.parse(JSON.stringify(src.elements))
      : (Array.isArray(src.nodes) ? JSON.parse(JSON.stringify(src.nodes)) : []);
    frames = Array.isArray(src.frames) ? JSON.parse(JSON.stringify(src.frames)) : [];
    edges = Array.isArray(src.edges) ? JSON.parse(JSON.stringify(src.edges)) : [];
    const st = src.appState && typeof src.appState === 'object' ? src.appState : {};
    appState = {
      panX: Number(st.panX) || 0,
      panY: Number(st.panY) || 0,
      zoom: Math.min(4, Math.max(0.2, Number(st.zoom) || 1)),
    };
    selectedId = null;
    selectedFrameId = null;
    connectSourceId = null;
    activeSnapGuides = [];
    undoStack = [];
    redoStack = [];
    updateZoomLabel();
    renderLinksBar();
    draw();
  }

  function getData() {
    return {
      elements: JSON.parse(JSON.stringify(elements)),
      nodes: JSON.parse(JSON.stringify(elements)),
      frames: JSON.parse(JSON.stringify(frames)),
      edges: JSON.parse(JSON.stringify(edges)),
      appState: { ...appState },
      files: {},
    };
  }

  function getThemeColors() {
    const cs = getComputedStyle(document.documentElement);
    const isDark = document.documentElement.dataset.theme === 'night';
    const bg = cs.getPropertyValue('--wb-bg').trim() || cs.getPropertyValue('--input').trim() || (isDark ? '#151d18' : '#ffffff');
    const fg = cs.getPropertyValue('--text').trim() || (isDark ? '#edf5ef' : '#1e293b');
    const muted = cs.getPropertyValue('--muted').trim() || '#64748b';
    const dot = cs.getPropertyValue('--wb-dot-color').trim() || (isDark ? 'rgba(167, 183, 172, 0.22)' : 'rgba(148, 163, 184, 0.34)');
    const cardBg = cs.getPropertyValue('--wb-card-bg').trim() || (isDark ? '#1e2822' : '#ffffff');
    const cardBorder = cs.getPropertyValue('--wb-card-border').trim() || (isDark ? '#3d4e43' : '#d5dde5');
    return { isDark, bg, fg, muted, dot, cardBg, cardBorder };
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

  function centerOf(el) {
    const b = getBounds(el);
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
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

  function hitTestFrame(wx, wy) {
    for (let i = frames.length - 1; i >= 0; i--) {
      const f = frames[i];
      // Header bar or border hit
      if (wx >= f.x && wx <= f.x + f.width && wy >= f.y && wy <= f.y + 34) {
        return f;
      }
    }
    return null;
  }

  function hitTestEdge(wx, wy) {
    const byId = new Map(elements.map(e => [e.id, e]));
    for (let i = edges.length - 1; i >= 0; i--) {
      const edge = edges[i];
      const src = byId.get(edge.sourceNodeId);
      const tgt = byId.get(edge.targetNodeId);
      if (!src || !tgt) continue;
      const a = centerOf(src);
      const b = centerOf(tgt);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      if (Math.hypot(wx - mx, wy - my) <= 24 / appState.zoom) return edge;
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

  function drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawFrame(ctx, frame, theme, isSelected) {
    ctx.save();
    const accent = frame.color || '#2563eb';
    drawRoundedRect(ctx, frame.x, frame.y, frame.width, frame.height, 14);
    ctx.fillStyle = theme.isDark ? 'rgba(76, 170, 115, 0.08)' : 'rgba(37, 99, 235, 0.045)';
    ctx.fill();
    ctx.strokeStyle = isSelected ? '#2563eb' : accent;
    ctx.lineWidth = isSelected ? 2.4 : 1.6;
    ctx.setLineDash([8, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Frame Header Pill
    ctx.fillStyle = accent;
    ctx.font = '700 13px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(`▣ ${frame.title || '分组 Frame'}`, frame.x + 12, frame.y + 10);
    ctx.restore();
  }

  function drawSemanticEdge(ctx, edge, byId, theme) {
    const src = byId.get(edge.sourceNodeId);
    const tgt = byId.get(edge.targetNodeId);
    if (!src || !tgt) return;
    const style = (topo()?.EDGE_TYPES?.[edge.type]) || { label: '推导', color: '#2563eb', dash: [], width: 2.2 };
    const sb = getBounds(src);
    const tb = getBounds(tgt);
    const a = { x: sb.x + sb.w / 2, y: sb.y + sb.h / 2 };
    const b = { x: tb.x + tb.w / 2, y: tb.y + tb.h / 2 };
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    // Clip arrow tip neatly to target box border approximation
    const rx = (tb.w / 2 + 4);
    const ry = (tb.h / 2 + 4);
    const tx = b.x - Math.cos(angle) * Math.min(rx, Math.hypot(b.x - a.x, b.y - a.y) * 0.45);
    const ty = b.y - Math.sin(angle) * Math.min(ry, Math.hypot(b.x - a.x, b.y - a.y) * 0.45);

    ctx.save();
    ctx.strokeStyle = style.color;
    ctx.fillStyle = style.color;
    ctx.lineWidth = style.width || 2.2;
    ctx.setLineDash(style.dash || []);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead
    const head = 12;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - head * Math.cos(angle - Math.PI / 6), ty - head * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(tx - head * Math.cos(angle + Math.PI / 6), ty - head * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    // Label pill at midpoint
    const text = edge.label ? `${style.label}: ${edge.label}` : style.label;
    const mx = (a.x + tx) / 2;
    const my = (a.y + ty) / 2;
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(text).width + 14;
    drawRoundedRect(ctx, mx - tw / 2, my - 11, tw, 22, 999);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = style.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, mx, my);
    ctx.restore();
  }

  function wrapCanvasText(ctx, text, maxWidth, maxLines) {
    const words = String(text || '');
    const lines = [];
    let cur = '';
    for (const ch of words) {
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        if (lines.length >= maxLines) break;
        continue;
      }
      const next = cur + ch;
      if (ctx.measureText(next).width > maxWidth && cur) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines) break;
      } else {
        cur = next;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function drawCardNode(ctx, el, theme, cardsById) {
    const b = getBounds(el);
    const resolved = topo()
      ? topo().resolveCardNode(el, cardsById)
      : { title: el.title || '卡片', excerpt: el.text || '', mastery: 'learning', domain: '' };
    const masteryColors = {
      unknown: '#dc2626',
      learning: '#d97706',
      mastered: '#16a34a',
    };
    const dotColor = masteryColors[resolved.mastery] || masteryColors.learning;

    ctx.save();
    drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = theme.cardBg;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.10)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = el.id === highlightedNodeId ? '#2563eb' : theme.cardBorder;
    ctx.lineWidth = el.id === highlightedNodeId ? 3 : 1.6;
    ctx.stroke();

    // Top mastery color bar
    ctx.fillStyle = dotColor;
    ctx.beginPath();
    ctx.arc(b.x + 16, b.y + 18, 5, 0, Math.PI * 2);
    ctx.fill();

    // Title
    ctx.fillStyle = theme.fg;
    ctx.font = '800 14px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'top';
    const titleLines = wrapCanvasText(ctx, resolved.title, b.w - 42, 1);
    ctx.fillText(titleLines[0] || '未命名卡片', b.x + 28, b.y + 11);

    // Domain badge
    if (resolved.domain) {
      ctx.fillStyle = theme.muted;
      ctx.font = '600 11px system-ui, -apple-system, sans-serif';
      ctx.fillText(resolved.domain, b.x + 14, b.y + 32);
    }

    // Live excerpt (Single Source of Truth)
    ctx.fillStyle = theme.muted;
    ctx.font = '400 12px system-ui, -apple-system, sans-serif';
    const bodyTop = resolved.domain ? b.y + 50 : b.y + 36;
    const excerptLines = wrapCanvasText(ctx, resolved.excerpt || '（双击打开原子卡片编辑正文）', b.w - 28, 4);
    excerptLines.forEach((line, i) => {
      ctx.fillText(line, b.x + 14, bodyTop + i * 18);
    });
    ctx.restore();
  }

  function drawElement(ctx, el, theme, cardsById) {
    if (el.kind === 'card' || el.type === 'card') {
      drawCardNode(ctx, el, theme, cardsById);
      return;
    }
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
      for (let i = 1; i < el.points.length; i++) ctx.lineTo(el.points[i][0], el.points[i][1]);
      ctx.stroke();
    } else if (el.type === 'rect') {
      const b = getBounds(el);
      if (el.fill) { ctx.fillStyle = (el.color || '#1e293b') + '22'; ctx.fillRect(b.x, b.y, b.w, b.h); }
      ctx.strokeRect(b.x, b.y, b.w, b.h);
    } else if (el.type === 'ellipse') {
      const b = getBounds(el);
      ctx.beginPath();
      ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
      if (el.fill) { ctx.fillStyle = (el.color || '#1e293b') + '22'; ctx.fill(); }
      ctx.stroke();
    } else if (el.type === 'diamond') {
      const b = getBounds(el);
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      ctx.beginPath();
      ctx.moveTo(cx, b.y); ctx.lineTo(b.x + b.w, cy); ctx.lineTo(cx, b.y + b.h); ctx.lineTo(b.x, cy); ctx.closePath();
      if (el.fill) { ctx.fillStyle = (el.color || '#1e293b') + '22'; ctx.fill(); }
      ctx.stroke();
    } else if (el.type === 'line' || el.type === 'arrow') {
      const x1 = el.x, y1 = el.y, x2 = el.x + (el.width || 0), y2 = el.y + (el.height || 0);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (el.type === 'arrow') {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const head = 14;
        ctx.beginPath();
        ctx.moveTo(x2, y2); ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(x2, y2); ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
      }
    } else if (el.type === 'text') {
      const fontSize = Number(el.fontSize) || 18;
      ctx.font = `${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.fillStyle = resolveStrokeColor(el.color, theme);
      ctx.textBaseline = 'top';
      const lines = String(el.text || '').split('\n');
      let maxW = 60;
      lines.forEach((line, idx) => {
        const w = ctx.measureText(line).width;
        if (w > maxW) maxW = w;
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

  function drawSnapGuides(ctx) {
    if (!activeSnapGuides.length) return;
    ctx.save();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1 / appState.zoom;
    ctx.setLineDash([4 / appState.zoom, 4 / appState.zoom]);
    for (const g of activeSnapGuides) {
      ctx.beginPath();
      if (g.orientation === 'v') {
        ctx.moveTo(g.pos, g.from);
        ctx.lineTo(g.pos, g.to);
      } else {
        ctx.moveTo(g.from, g.pos);
        ctx.lineTo(g.to, g.pos);
      }
      ctx.stroke();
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
    const cardsById = getCardsMap();
    const byId = new Map(elements.map(e => [e.id, e]));

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);
    drawGrid(ctx, w, h, theme.dot);

    ctx.translate(appState.panX, appState.panY);
    ctx.scale(appState.zoom, appState.zoom);

    for (const f of frames) {
      drawFrame(ctx, f, theme, f.id === selectedFrameId);
    }
    for (const edge of edges) {
      drawSemanticEdge(ctx, edge, byId, theme);
    }
    for (const el of elements) {
      drawElement(ctx, el, theme, cardsById);
    }
    if (selectedId) {
      const sel = elements.find(e => e.id === selectedId);
      if (sel) drawSelection(ctx, sel);
    }
    if (connectSourceId) {
      const src = byId.get(connectSourceId);
      if (src) drawSelection(ctx, src);
    }
    drawSnapGuides(ctx);
    ctx.restore();
  }

  function renderLinksBar() {
    const bar = $('#wb-links-bar');
    if (!bar) return;
    const cardsById = getCardsMap();
    const titles = [];
    for (const el of elements) {
      if ((el.kind === 'card' || el.type === 'card') && el.cardId) {
        const c = cardsById.get(String(el.cardId));
        if (c && !titles.includes(c.title)) titles.push(c.title);
      }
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

  /* ---------- Inline Text Editor ---------- */
  let editingTextEl = null;

  function openTextEditor(wx, wy, existing = null) {
    const ed = $('#wb-text-editor');
    if (!ed) return;
    commitTextEditor();
    editingTextEl = existing || {
      id: uid('wb'),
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

  function addCardReference(cardId, wx = null, wy = null) {
    const stage = $('#wb-stage');
    const center = (wx !== null && wy !== null)
      ? { x: wx, y: wy }
      : screenToWorld((stage?.clientWidth || 600) / 2, (stage?.clientHeight || 400) / 2);
    snapshot();
    const el = {
      id: uid('wb_card'),
      kind: 'card',
      type: 'card',
      cardId: String(cardId),
      frameId: null,
      x: Math.round(center.x - 125 + (elements.length % 4) * 18),
      y: Math.round(center.y - 70 + (elements.length % 4) * 16),
      width: 250,
      height: 140,
    };
    elements.push(el);
    selectedId = el.id;
    callbacks.markDirty();
    renderLinksBar();
    draw();
    return el;
  }

  function focusNode(nodeId, cardId = null) {
    const stage = $('#wb-stage');
    if (!stage) return;
    const target = elements.find(e => e.id === nodeId)
      || (cardId ? elements.find(e => String(e.cardId) === String(cardId)) : null);
    if (!target) return;
    const b = getBounds(target);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    appState.zoom = Math.max(0.85, Math.min(1.3, appState.zoom));
    appState.panX = stage.clientWidth / 2 - cx * appState.zoom;
    appState.panY = stage.clientHeight / 2 - cy * appState.zoom;
    selectedId = target.id;
    highlightedNodeId = target.id;
    updateZoomLabel();
    draw();
    setTimeout(() => {
      if (highlightedNodeId === target.id) { highlightedNodeId = null; draw(); }
    }, 2200);
  }

  function getSelectionContext() {
    const cardsById = getCardsMap();
    const selFrame = selectedFrameId ? frames.find(f => f.id === selectedFrameId) : null;
    let selectedNodes = [];
    if (selFrame && topo()) {
      selectedNodes = elements.filter(n => n.frameId === selFrame.id || topo().isNodeInsideFrame(n, selFrame));
    } else if (selectedId) {
      const hit = elements.find(e => e.id === selectedId);
      if (hit) selectedNodes = [hit];
    } else {
      selectedNodes = elements.filter(e => e.kind === 'card' || e.type === 'card' || e.type === 'text');
    }
    const selectedCardIds = selectedNodes.filter(n => n.cardId).map(n => String(n.cardId));
    const topology = topo()
      ? topo().serializeSelectionTopology({
          frame: selFrame,
          selectedNodes,
          allNodes: elements,
          edges,
          cardsById,
        })
      : null;
    return { selectedNodes, selectedCardIds, topology, selectedFrame: selFrame };
  }

  async function applyAiWriteback({ kind = 'card', text = '', mode = 'rag', edgeType = 'derives' }) {
    const app = window.SmartNotesApp;
    if (!app || !topo()) return;
    const anchor = selectedId ? elements.find(e => e.id === selectedId) : null;
    const modeNames = { verifier: '推导校验', tutor: '导师引导', synthesizer: '多源综合', rag: 'AI 问答' };
    const createdCards = [];
    const steps = kind === 'frame'
      ? topo().splitReplyIntoSteps(text, 4)
      : [{ title: `AI ${modeNames[mode] || '推演'}：${(text.replace(/[#>*`\n]+/g, ' ').trim()).slice(0, 18) || '新卡片'}`, content: text }];

    for (const step of steps) {
      const created = app.createCardQuiet
        ? await app.createCardQuiet({ title: step.title, content: step.content || text, templateType: 'concept' })
        : await app.createNoteWithMode('hybrid', 'blank', {});
      if (created) {
        createdCards.push({ id: created.id, title: step.title });
      }
    }
    snapshot();
    const planned = topo().planAiWriteback({
      kind,
      edgeType,
      anchorNode: anchor,
      existingNodes: elements,
      createdCards,
      frameTitle: `AI ${modeNames[mode] || '推演'}分组`,
    });
    if (planned.newFrame) frames.push(planned.newFrame);
    for (const n of planned.newNodes) elements.push(n);
    for (const e of planned.newEdges) {
      edges.push({ ...e, boardId: String(app.getCurrentId?.() ?? '') });
    }
    callbacks.markDirty();
    notifyEdgesChanged();
    renderLinksBar();
    draw();
  }

  function setTool(nextTool) {
    tool = nextTool;
    connectSourceId = null;
    document.querySelectorAll('[data-wb-tool]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.wbTool === nextTool);
    });
  }

  function bindEvents() {
    const canvas = $('#wb-canvas');
    const stage = $('#wb-stage');
    if (!canvas || !stage) return;

    // Single Source of Truth live sync whenever any Card changes
    window.addEventListener('smartnotes:note-saved', () => {
      const root = $('#notes-whiteboard');
      if (root && !root.hidden) { renderLinksBar(); draw(); }
    });
    window.addEventListener('smartnotes:notes-loaded', () => {
      const root = $('#notes-whiteboard');
      if (root && !root.hidden) { renderLinksBar(); draw(); }
    });

    // Drag-and-drop atomic Card from sidebar onto whiteboard
    stage.addEventListener('dragover', ev => {
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'copy';
    });
    stage.addEventListener('drop', ev => {
      ev.preventDefault();
      const cardId = ev.dataTransfer.getData('text/smart-note-id') || ev.dataTransfer.getData('text/plain');
      if (!cardId) return;
      const cards = getCardsMap();
      if (!cards.has(String(cardId))) return;
      const w = screenToWorld(ev.clientX, ev.clientY);
      addCardReference(cardId, w.x, w.y);
      window.SmartNotesApp?.toast?.('已拖入原子卡片（正文与原笔记实时同步）');
    });

    document.querySelectorAll('[data-wb-tool]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.wbTool;
        if (t === 'image') { $('#wb-image-file')?.click(); return; }
        if (t === 'card') {
          const notesList = (window.SmartNotesApp?.getNotes?.() || []).filter(n => n.id !== window.SmartNotesApp?.getCurrentId?.());
          if (!notesList.length) {
            window.SmartNotesApp?.toast?.('当前没有可引用的其他笔记，请先新建一张原子卡片');
            return;
          }
          const menu = notesList.slice(0, 12).map((n, i) => `${i + 1}. ${n.title}`).join('\n');
          const choice = window.prompt(`输入要添加到白板的卡片编号或标题（也可以直接从左侧列表拖入白板）：\n${menu}`, '1');
          if (!choice) return;
          const num = Number(choice);
          const picked = Number.isInteger(num) && num >= 1 && num <= notesList.length
            ? notesList[num - 1]
            : notesList.find(n => n.title.toLowerCase().includes(choice.trim().toLowerCase()));
          if (picked) addCardReference(picked.id);
          return;
        }
        setTool(t);
      });
    });

    $('#wb-export-frame')?.addEventListener('click', async () => {
      const app = window.SmartNotesApp;
      if (!app || !topo()) return;
      const selFrame = selectedFrameId ? frames.find(f => f.id === selectedFrameId) : (frames[0] || null);
      const md = topo().exportFrameToMarkdown(selFrame, elements, edges, getCardsMap());
      const created = await app.createNoteWithMode('hybrid', 'blank', {});
      if (created) {
        const titleInput = $('#note-title');
        if (titleInput) titleInput.value = selFrame ? `${selFrame.title}（白板导出）` : '白板推演汇总';
        app.setContent(md, { markDirty: true, render: true });
        await app.saveNote(true);
        app.toast('已按空间与拓扑顺序导出为结构化 Markdown 文档');
      }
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
        const el = { id: uid('wb'), type: 'image', x: center.x - 140, y: center.y - 100, width: 280, height: 200, src: url };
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
      // 1. Edge midpoint label edit
      const hitEdge = hitTestEdge(w.x, w.y);
      if (hitEdge) {
        const nextLabel = window.prompt('编辑语义边简短推导标注（如「泰勒展开」「量纲校验」）：', hitEdge.label || '');
        if (nextLabel !== null) {
          snapshot();
          hitEdge.label = nextLabel.trim().slice(0, 120);
          callbacks.markDirty();
          notifyEdgesChanged();
          draw();
        }
        return;
      }
      // 2. Frame header rename
      const hitFrame = hitTestFrame(w.x, w.y);
      if (hitFrame) {
        const nextTitle = window.prompt('重命名 Frame 分组容器：', hitFrame.title || '');
        if (nextTitle !== null && nextTitle.trim()) {
          snapshot();
          hitFrame.title = nextTitle.trim().slice(0, 80);
          callbacks.markDirty();
          draw();
        }
        return;
      }
      // 3. Card node -> open atomic Card in Document Editor
      const hit = hitTest(w.x, w.y);
      if (hit && (hit.kind === 'card' || hit.type === 'card') && hit.cardId) {
        window.SmartNotesApp?.openNote?.(Number(hit.cardId) || hit.cardId);
        return;
      }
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

      if (ev.button === 1 || ev.button === 2 || tool === 'hand') {
        const startX = ev.clientX, startY = ev.clientY;
        const origPanX = appState.panX, origPanY = appState.panY;
        const onMove = mv => { appState.panX = origPanX + (mv.clientX - startX); appState.panY = origPanY + (mv.clientY - startY); draw(); };
        const onUp = () => { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      if (tool === 'connect') {
        const hit = hitTest(w.x, w.y);
        if (!hit) { connectSourceId = null; draw(); return; }
        if (!connectSourceId) {
          connectSourceId = hit.id;
          selectedId = hit.id;
          draw();
          return;
        }
        if (connectSourceId !== hit.id) {
          const srcNode = elements.find(e => e.id === connectSourceId);
          const edgeType = $('#wb-edge-type')?.value || 'derives';
          snapshot();
          const newEdge = {
            id: uid('edge'),
            boardId: String(window.SmartNotesApp?.getCurrentId?.() ?? ''),
            sourceNodeId: connectSourceId,
            targetNodeId: hit.id,
            sourceCardId: srcNode?.cardId ? String(srcNode.cardId) : null,
            targetCardId: hit.cardId ? String(hit.cardId) : null,
            type: edgeType,
            label: '',
          };
          edges.push(newEdge);
          callbacks.markDirty();
          notifyEdgesChanged();
        }
        connectSourceId = null;
        draw();
        return;
      }

      if (tool === 'frame') {
        snapshot();
        const f = {
          id: uid('frame'),
          title: `研究分区 ${frames.length + 1}`,
          x: w.x,
          y: w.y,
          width: 10,
          height: 10,
          color: $('#wb-color')?.value || '#2563eb',
          collapsed: false,
        };
        frames.push(f);
        selectedFrameId = f.id;
        selectedId = null;
        const onMove = mv => {
          const nw = screenToWorld(mv.clientX, mv.clientY);
          f.width = Math.max(40, nw.x - f.x);
          f.height = Math.max(40, nw.y - f.y);
          draw();
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          if (f.width < 80 && f.height < 80) { f.width = 420; f.height = 280; }
          callbacks.markDirty();
          draw();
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
        const hitEdge = hitTestEdge(w.x, w.y);
        if (hitEdge) {
          snapshot();
          edges = edges.filter(e => e.id !== hitEdge.id);
          callbacks.markDirty();
          notifyEdgesChanged();
          draw();
          return;
        }
        const hit = hitTest(w.x, w.y);
        if (hit) {
          snapshot();
          elements = elements.filter(e => e.id !== hit.id);
          edges = edges.filter(e => e.sourceNodeId !== hit.id && e.targetNodeId !== hit.id);
          if (selectedId === hit.id) selectedId = null;
          callbacks.markDirty();
          notifyEdgesChanged();
          renderLinksBar();
          draw();
          return;
        }
        const hitF = hitTestFrame(w.x, w.y);
        if (hitF) {
          snapshot();
          frames = frames.filter(f => f.id !== hitF.id);
          if (selectedFrameId === hitF.id) selectedFrameId = null;
          callbacks.markDirty();
          draw();
        }
        return;
      }

      if (tool === 'select') {
        const hit = hitTest(w.x, w.y);
        if (hit) {
          selectedId = hit.id;
          selectedFrameId = null;
          draw();
          snapshot();
          const startWx = w.x, startWy = w.y;
          const origX = hit.x, origY = hit.y;
          const origPts = Array.isArray(hit.points) ? hit.points.map(p => [...p]) : null;
          const siblings = elements.filter(e => e.id !== hit.id).map(e => {
            const b = getBounds(e);
            return { x: b.x, y: b.y, width: b.w, height: b.h };
          });
          const onMove = mv => {
            const nw = screenToWorld(mv.clientX, mv.clientY);
            const dx = nw.x - startWx;
            const dy = nw.y - startWy;
            if (hit.type === 'pen' && origPts) {
              hit.points = origPts.map(p => [p[0] + dx, p[1] + dy]);
              activeSnapGuides = [];
            } else {
              const rawRect = { x: origX + dx, y: origY + dy, width: Math.abs(hit.width || 120), height: Math.abs(hit.height || 80) };
              if (topo()) {
                const snapped = topo().computeSnapAlignment(rawRect, siblings, 8 / appState.zoom);
                hit.x = snapped.x;
                hit.y = snapped.y;
                activeSnapGuides = snapped.guides;
              } else {
                hit.x = rawRect.x;
                hit.y = rawRect.y;
              }
            }
            draw();
          };
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            activeSnapGuides = [];
            // Update frame membership automatically
            if (topo()) {
              const host = frames.find(f => topo().isNodeInsideFrame(hit, f));
              hit.frameId = host ? host.id : null;
            }
            callbacks.markDirty();
            draw();
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
          return;
        }
        // Check Frame drag
        const hitF = hitTestFrame(w.x, w.y);
        selectedId = null;
        selectedFrameId = hitF ? hitF.id : null;
        draw();
        if (!hitF) return;
        snapshot();
        const startWx = w.x, startWy = w.y;
        const origFx = hitF.x, origFy = hitF.y;
        const enclosed = topo()
          ? elements.filter(n => n.frameId === hitF.id || topo().isNodeInsideFrame(n, hitF))
          : [];
        const enclosedOrig = enclosed.map(n => ({ n, x: n.x, y: n.y }));
        const onMove = mv => {
          const nw = screenToWorld(mv.clientX, mv.clientY);
          const dx = nw.x - startWx;
          const dy = nw.y - startWy;
          hitF.x = origFx + dx;
          hitF.y = origFy + dy;
          for (const item of enclosedOrig) {
            item.n.x = item.x + dx;
            item.n.y = item.y + dy;
          }
          draw();
        };
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          callbacks.markDirty();
          draw();
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }

      // Drawing shapes/pen
      snapshot();
      const color = $('#wb-color')?.value || '#1e293b';
      const fill = !!$('#wb-fill')?.checked;
      const strokeWidth = Number($('#wb-width')?.value) || 4;
      const el = tool === 'pen'
        ? { id: uid('wb'), type: 'pen', points: [[w.x, w.y]], color, strokeWidth }
        : { id: uid('wb'), type: tool, x: w.x, y: w.y, width: 1, height: 1, color, fill, strokeWidth };
      elements.push(el);
      selectedId = el.id;

      const onMove = mv => {
        const nw = screenToWorld(mv.clientX, mv.clientY);
        if (el.type === 'pen') el.points.push([nw.x, nw.y]);
        else { el.width = nw.x - el.x; el.height = nw.y - el.y; }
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
            const el = { id: uid('wb'), type: 'image', x: center.x - 140, y: center.y - 100, width: 280, height: 200, src: url };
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
      redoStack.push(JSON.stringify({ elements, frames, edges }));
      const prev = JSON.parse(undoStack.pop());
      elements = prev.elements || [];
      frames = prev.frames || [];
      edges = prev.edges || [];
      selectedId = null;
      selectedFrameId = null;
      callbacks.markDirty();
      notifyEdgesChanged();
      renderLinksBar();
      draw();
    });
    $('#wb-redo')?.addEventListener('click', () => {
      if (!redoStack.length) return;
      undoStack.push(JSON.stringify({ elements, frames, edges }));
      const next = JSON.parse(redoStack.pop());
      elements = next.elements || [];
      frames = next.frames || [];
      edges = next.edges || [];
      selectedId = null;
      selectedFrameId = null;
      callbacks.markDirty();
      notifyEdgesChanged();
      renderLinksBar();
      draw();
    });
    $('#wb-delete')?.addEventListener('click', () => {
      if (selectedId) {
        snapshot();
        elements = elements.filter(e => e.id !== selectedId);
        edges = edges.filter(e => e.sourceNodeId !== selectedId && e.targetNodeId !== selectedId);
        selectedId = null;
        callbacks.markDirty();
        notifyEdgesChanged();
        renderLinksBar();
        draw();
      } else if (selectedFrameId) {
        snapshot();
        frames = frames.filter(f => f.id !== selectedFrameId);
        selectedFrameId = null;
        callbacks.markDirty();
        draw();
      }
    });
    $('#wb-zoom-reset')?.addEventListener('click', () => {
      appState = { panX: 0, panY: 0, zoom: 1 };
      updateZoomLabel();
      draw();
    });
    $('#wb-clear')?.addEventListener('click', () => {
      if (!elements.length && !frames.length) return;
      if (!window.confirm('清空画板上的所有元素与分组？')) return;
      snapshot();
      elements = [];
      frames = [];
      edges = [];
      selectedId = null;
      selectedFrameId = null;
      callbacks.markDirty();
      notifyEdgesChanged();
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
    addCardReference,
    focusNode,
    getSelectionContext,
    applyAiWriteback,
  };
})();
