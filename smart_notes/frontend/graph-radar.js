/* =====================================================================
   Smart Notes · Directed Knowledge Dependency Radar & Unlinked Mentions
   (graph-radar.js)
   - 1~2 hop directed local dependency SVG graph (upstream vs downstream)
   - Mastery coloring: unknown (red) / learning (yellow) / mastered (green)
   - Hover preview tooltip + One-click Socratic Tutor on weak prerequisites
   - Unlinked Mentions scanner with one-click [[WikiLink]] completion
   ===================================================================== */
(() => {
  const $ = sel => document.querySelector(sel);

  function esc(s) {
    return String(s ?? '').replace(/[&<>'"]/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
    }[c]));
  }

  const MASTERY_STYLE = {
    unknown: { fill: '#fee2e2', stroke: '#dc2626', text: '#991b1b', label: '未掌握' },
    learning: { fill: '#fef3c7', stroke: '#d97706', text: '#92400e', label: '学习中' },
    mastered: { fill: '#dcfce7', stroke: '#16a34a', text: '#166534', label: '已掌握' },
  };

  async function renderRadar() {
    const app = window.SmartNotesApp;
    const topo = window.SmartNotesTopology;
    const svg = $('#graph-radar-svg');
    const weakBox = $('#graph-radar-weak');
    const mentionsBox = $('#note-unlinked-mentions');
    const tooltip = $('#graph-radar-tooltip');
    if (!app || !topo || !svg) return;

    const active = app.getCurrentNote();
    const allCards = app.getNotes() || [];
    if (!active) {
      svg.innerHTML = `<text x="150" y="90" text-anchor="middle" fill="var(--muted)" font-size="12">选择一篇笔记查看 1~2 跳知识依赖雷达</text>`;
      if (weakBox) weakBox.innerHTML = '';
      if (mentionsBox) mentionsBox.innerHTML = '';
      return;
    }

    const globalEdges = app.getStorage?.() ? await app.getStorage().listEdges() : [];
    const graph = topo.buildLocalDependencyGraph(active.id, allCards, globalEdges, 2);

    // Layout: upstream on left (x=54), center in middle (x=155), downstream on right (x=256)
    const W = 310;
    const up = graph.nodes.filter(n => n.role === 'upstream');
    const down = graph.nodes.filter(n => n.role === 'downstream');
    const center = graph.nodes.find(n => n.role === 'center');
    const maxCol = Math.max(1, up.length, down.length);
    const H = Math.max(170, maxCol * 48 + 36);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

    const pos = new Map();
    if (center) pos.set(center.cardId, { x: W / 2, y: H / 2 });
    up.forEach((n, idx) => {
      const gap = H / (up.length + 1);
      pos.set(n.cardId, { x: n.hop === 2 ? 32 : 68, y: gap * (idx + 1) });
    });
    down.forEach((n, idx) => {
      const gap = H / (down.length + 1);
      pos.set(n.cardId, { x: n.hop === 2 ? W - 32 : W - 68, y: gap * (idx + 1) });
    });

    const parts = [
      `<defs>
        <marker id="radar-arr-derives" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#2563eb"/></marker>
        <marker id="radar-arr-depends_on" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#64748b"/></marker>
        <marker id="radar-arr-conflicts" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#dc2626"/></marker>
        <marker id="radar-arr-evidences" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#16a34a"/></marker>
        <marker id="radar-arr-wiki" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#94a3b8"/></marker>
      </defs>`,
      `<text x="48" y="14" text-anchor="middle" fill="var(--muted)" font-size="9" font-weight="700">上游前置</text>`,
      `<text x="${W - 48}" y="14" text-anchor="middle" fill="var(--muted)" font-size="9" font-weight="700">下游衍生</text>`,
    ];

    for (const e of graph.edges) {
      const p1 = pos.get(e.from);
      const p2 = pos.get(e.to);
      if (!p1 || !p2) continue;
      const edgeMeta = topo.EDGE_TYPES[e.type] || { color: '#94a3b8', dash: [] };
      const dash = e.type === 'depends_on' ? 'stroke-dasharray="5 3"' : (e.type === 'wiki' ? 'stroke-dasharray="2 3"' : '');
      const markerId = topo.EDGE_TYPES[e.type] ? `radar-arr-${e.type}` : 'radar-arr-wiki';
      parts.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${edgeMeta.color}" stroke-width="1.6" ${dash} marker-end="url(#${markerId})" opacity="0.85"/>`);
    }

    for (const node of graph.nodes) {
      const p = pos.get(node.cardId);
      if (!p) continue;
      const st = MASTERY_STYLE[node.mastery] || MASTERY_STYLE.learning;
      const r = node.role === 'center' ? 16 : (node.hop === 1 ? 13 : 10);
      const shortTitle = node.title.length > 8 ? `${node.title.slice(0, 7)}…` : node.title;
      parts.push(`
        <g class="radar-node" data-radar-card="${esc(node.cardId)}" style="cursor:pointer">
          <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="${node.role === 'center' ? 2.8 : 2}" />
          <text x="${p.x}" y="${p.y + r + 12}" text-anchor="middle" fill="var(--text)" font-size="10" font-weight="${node.role === 'center' ? 800 : 600}">${esc(shortTitle)}</text>
        </g>
      `);
    }

    svg.innerHTML = parts.join('');

    // Hover preview & Click open
    const nodeById = new Map(graph.nodes.map(n => [n.cardId, n]));
    svg.querySelectorAll('.radar-node').forEach(g => {
      const cid = g.dataset.radarCard;
      const info = nodeById.get(cid);
      g.addEventListener('mouseenter', () => {
        if (!tooltip || !info) return;
        const st = MASTERY_STYLE[info.mastery] || MASTERY_STYLE.learning;
        tooltip.hidden = false;
        tooltip.innerHTML = `<strong>${esc(info.title)}</strong> <span class="note-meta-chip mastery-${esc(info.mastery)}">${st.label}</span><p>${esc(info.excerpt || '（暂无正文摘录）')}</p>`;
      });
      g.addEventListener('mouseleave', () => {
        if (tooltip) tooltip.hidden = true;
      });
      g.addEventListener('click', () => {
        app.openNote(Number(cid) || cid);
      });
    });

    // Weak prerequisites -> One-click Socratic Tutor
    if (weakBox) {
      if (graph.weakPrerequisites.length) {
        weakBox.innerHTML = `<div class="radar-weak-title">薄弱前置节点（可一键苏格拉底辅导）</div>` +
          graph.weakPrerequisites.map(n => {
            const st = MASTERY_STYLE[n.mastery] || MASTERY_STYLE.unknown;
            return `<div class="radar-weak-row">
              <span class="note-meta-chip mastery-${esc(n.mastery)}">${st.label}</span>
              <a class="radar-weak-link" data-open-card="${esc(n.cardId)}">${esc(n.title)}</a>
              <button type="button" class="quiet radar-tutor-btn" data-tutor-card="${esc(n.cardId)}" data-tutor-title="${esc(n.title)}">🎓 导师辅导</button>
            </div>`;
          }).join('');
        weakBox.querySelectorAll('[data-open-card]').forEach(a => {
          a.addEventListener('click', () => app.openNote(Number(a.dataset.openCard) || a.dataset.openCard));
        });
        weakBox.querySelectorAll('[data-tutor-card]').forEach(btn => {
          btn.addEventListener('click', () => {
            window.SmartNotesCopilot?.startTutorForCard?.(
              btn.dataset.tutorCard,
              `作为「${active.title}」的前置依赖节点，当前掌握度尚未达到已掌握`
            );
          });
        });
      } else {
        weakBox.innerHTML = '';
      }
    }

    // Unlinked Mentions Scanner
    if (mentionsBox) {
      const mentions = topo.findUnlinkedMentions(active, allCards);
      if (!mentions.length) {
        mentionsBox.innerHTML = '<li class="notes-meta">未发现未链接提及</li>';
      } else {
        mentionsBox.innerHTML = mentions.map(m => `
          <li class="notes-link unlinked-row">
            <div>
              <strong>${esc(m.title)}</strong>
              <span class="notes-reason">${esc(m.snippet)}</span>
            </div>
            <button type="button" class="quiet" data-link-mention="${esc(m.title)}">＋ 补全 [[双链]]</button>
          </li>
        `).join('');
        mentionsBox.querySelectorAll('[data-link-mention]').forEach(btn => {
          btn.addEventListener('click', async () => {
            const targetTitle = btn.dataset.linkMention;
            await window.SmartNotesCopilot?.captureCurrentSnapshot?.(`补全双链 [[${targetTitle}]]`);
            const nextMd = topo.linkFirstMention(app.getContent(), targetTitle);
            app.setContent(nextMd, { markDirty: true, render: true });
            await app.saveNote(true);
            app.toast(`已将「${targetTitle}」转为 [[${targetTitle}]]`);
            renderRadar();
          });
        });
      }
    }
  }

  function init() {
    window.addEventListener('smartnotes:note-opened', () => renderRadar());
    window.addEventListener('smartnotes:note-cleared', () => renderRadar());
    window.addEventListener('smartnotes:note-saved', () => renderRadar());
    window.addEventListener('smartnotes:notes-loaded', () => renderRadar());
    window.addEventListener('smartnotes:edges-changed', () => renderRadar());
    document.querySelector('.notes-ctx-tab[data-ctx-tab="graph"]')?.addEventListener('click', () => renderRadar());
    setTimeout(renderRadar, 350);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.SmartNotesGraphRadar = { renderRadar };
})();
