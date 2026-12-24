/* =====================================================================
   Smart Notes · Tag-Driven Directed Knowledge Dependency Radar & Unlinked Mentions
   (graph-radar.js)
   - Built around Tags + Explicit Directed Semantic Edges + [[WikiLinks]]
   - Clickable #tag switcher pills + per-tag mastery progress bar
   - 1~2 hop directed local dependency SVG graph (upstream / downstream / tag peers)
   - Mastery coloring: unknown (red) / learning (yellow) / mastered (green)
   - Hover preview tooltip + One-click Socratic Tutor on weak prerequisites & tag peers
   - Unlinked Mentions scanner with one-click [[WikiLink]] completion
   ===================================================================== */
(() => {
  const $ = sel => document.querySelector(sel);
  let selectedRadarTag = '';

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

  function renderTagControls(active, allCards, tagClusters) {
    const tagsBox = $('#graph-radar-tags');
    const statsBox = $('#graph-radar-tag-stats');
    if (!tagsBox) return;

    const topo = window.SmartNotesTopology;
    const activeTags = active && topo?.normalizeCardTags ? topo.normalizeCardTags(active) : [];
    const activeTagSet = new Set(activeTags.map(t => t.toLowerCase()));

    // Keep selectedRadarTag valid if that tag still exists in vault
    if (selectedRadarTag && !tagClusters.some(c => c.tag.toLowerCase() === selectedRadarTag.toLowerCase())) {
      selectedRadarTag = '';
    }

    if (!tagClusters.length) {
      tagsBox.innerHTML = '<span class="notes-meta">给笔记添加标签后，可在此按标签聚合知识依赖图谱</span>';
      if (statsBox) statsBox.hidden = true;
      return;
    }

    // Order pills: active note's tags first, then other vault tags
    const ordered = [
      ...tagClusters.filter(c => activeTagSet.has(c.tag.toLowerCase())),
      ...tagClusters.filter(c => !activeTagSet.has(c.tag.toLowerCase())),
    ].slice(0, 10);

    tagsBox.innerHTML =
      `<button type="button" class="radar-tag-pill ${selectedRadarTag ? '' : 'active'}" data-radar-tag="">全部关联</button>` +
      ordered.map(c => {
        const isSelected = selectedRadarTag.toLowerCase() === c.tag.toLowerCase();
        const onCurrent = activeTagSet.has(c.tag.toLowerCase());
        return `<button type="button" class="radar-tag-pill ${isSelected ? 'active' : ''} ${onCurrent ? 'on-current' : ''}" data-radar-tag="${esc(c.tag)}" title="已掌握 ${c.mastered} · 学习中 ${c.learning} · 未掌握 ${c.unknown}">#${esc(c.tag)} <b>${c.count}</b></button>`;
      }).join('');

    tagsBox.querySelectorAll('[data-radar-tag]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedRadarTag = btn.dataset.radarTag || '';
        renderRadar();
      });
    });

    if (statsBox) {
      const targetCluster = selectedRadarTag
        ? tagClusters.find(c => c.tag.toLowerCase() === selectedRadarTag.toLowerCase())
        : (activeTags.length ? tagClusters.find(c => c.tag.toLowerCase() === activeTags[0].toLowerCase()) : null);
      if (targetCluster && targetCluster.count > 0) {
        const pctM = Math.round((targetCluster.mastered / targetCluster.count) * 100);
        const pctL = Math.round((targetCluster.learning / targetCluster.count) * 100);
        const pctU = Math.max(0, 100 - pctM - pctL);
        statsBox.hidden = false;
        statsBox.innerHTML = `
          <div class="radar-tag-stats-row">
            <strong>#${esc(targetCluster.tag)}</strong>
            <span>已掌握 ${targetCluster.mastered} · 学习中 ${targetCluster.learning} · 未掌握 ${targetCluster.unknown}</span>
          </div>
          <div class="radar-mastery-bar" aria-label="标签掌握度分布">
            <span class="seg-mastered" style="width:${pctM}%"></span>
            <span class="seg-learning" style="width:${pctL}%"></span>
            <span class="seg-unknown" style="width:${pctU}%"></span>
          </div>`;
      } else {
        statsBox.hidden = true;
      }
    }
  }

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
    const tagClusters = topo.buildTagClusters ? topo.buildTagClusters(allCards) : [];
    renderTagControls(active, allCards, tagClusters);

    if (!active && !selectedRadarTag) {
      svg.setAttribute('viewBox', '0 0 310 170');
      svg.innerHTML = `<text x="155" y="88" text-anchor="middle" fill="var(--muted)" font-size="12">选择一篇笔记或点击上方 #标签 查看知识依赖雷达</text>`;
      if (weakBox) weakBox.innerHTML = '';
      if (mentionsBox) mentionsBox.innerHTML = '';
      return;
    }

    const globalEdges = app.getStorage?.() ? await app.getStorage().listEdges() : [];
    const graph = topo.buildLocalDependencyGraph(
      active ? active.id : null,
      allCards,
      globalEdges,
      2,
      { filterTag: selectedRadarTag, includeTagLinks: true }
    );

    if (!graph.nodes.length) {
      svg.setAttribute('viewBox', '0 0 310 170');
      svg.innerHTML = `<text x="155" y="88" text-anchor="middle" fill="var(--muted)" font-size="12">当前范围暂无依赖节点</text>`;
      if (weakBox) weakBox.innerHTML = '';
    } else {
      // Layout: upstream left, center middle, downstream right, tag peers along bottom arc
      const W = 310;
      const up = graph.nodes.filter(n => n.role === 'upstream');
      const down = graph.nodes.filter(n => n.role === 'downstream');
      const peers = graph.nodes.filter(n => n.role === 'tag_peer');
      const center = graph.nodes.find(n => n.role === 'center');
      const maxCol = Math.max(1, up.length, down.length);
      const mainH = Math.max(150, maxCol * 48 + 30);
      const peerH = peers.length ? 68 : 0;
      const H = mainH + peerH;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

      const pos = new Map();
      if (center) pos.set(center.cardId, { x: W / 2, y: mainH / 2 + 4 });
      up.forEach((n, idx) => {
        const gap = (mainH - 18) / (up.length + 1);
        pos.set(n.cardId, { x: n.hop === 2 ? 32 : 68, y: 18 + gap * (idx + 1) });
      });
      down.forEach((n, idx) => {
        const gap = (mainH - 18) / (down.length + 1);
        pos.set(n.cardId, { x: n.hop === 2 ? W - 32 : W - 68, y: 18 + gap * (idx + 1) });
      });
      peers.forEach((n, idx) => {
        const gap = (W - 44) / (peers.length + 1);
        pos.set(n.cardId, { x: 22 + gap * (idx + 1), y: mainH + 26 });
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
      if (peers.length) {
        const peerHeader = selectedRadarTag ? `同标签 #${selectedRadarTag}` : '同标签关联';
        parts.push(`<text x="${W / 2}" y="${mainH + 2}" text-anchor="middle" fill="#0d9488" font-size="9" font-weight="700">${esc(peerHeader)}</text>`);
      }

      for (const e of graph.edges) {
        const p1 = pos.get(e.from);
        const p2 = pos.get(e.to);
        if (!p1 || !p2) continue;
        const edgeMeta = topo.EDGE_TYPES[e.type] || { color: '#94a3b8', dash: [] };
        if (e.type === 'tag') {
          parts.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${edgeMeta.color}" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.72"/>`);
        } else {
          const dash = e.type === 'depends_on' ? 'stroke-dasharray="5 3"' : (e.type === 'wiki' ? 'stroke-dasharray="2 3"' : '');
          const markerId = topo.EDGE_TYPES[e.type] ? `radar-arr-${e.type}` : 'radar-arr-wiki';
          parts.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="${edgeMeta.color}" stroke-width="1.6" ${dash} marker-end="url(#${markerId})" opacity="0.85"/>`);
        }
      }

      for (const node of graph.nodes) {
        const p = pos.get(node.cardId);
        if (!p) continue;
        const st = MASTERY_STYLE[node.mastery] || MASTERY_STYLE.learning;
        const r = node.role === 'center' ? 16 : (node.role === 'tag_peer' ? 12 : (node.hop === 1 ? 13 : 10));
        const shortTitle = node.title.length > 8 ? `${node.title.slice(0, 7)}…` : node.title;
        parts.push(`
          <g class="radar-node" data-radar-card="${esc(node.cardId)}" data-radar-role="${esc(node.role)}" style="cursor:pointer">
            <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${st.fill}" stroke="${st.stroke}" stroke-width="${node.role === 'center' ? 2.8 : 2}" />
            <text x="${p.x}" y="${p.y + r + 12}" text-anchor="middle" fill="var(--text)" font-size="10" font-weight="${node.role === 'center' ? 800 : 600}">${esc(shortTitle)}</text>
          </g>
        `);
      }

      svg.innerHTML = parts.join('');

      // Hover preview (with #tags) & Click open
      const nodeById = new Map(graph.nodes.map(n => [n.cardId, n]));
      svg.querySelectorAll('.radar-node').forEach(g => {
        const cid = g.dataset.radarCard;
        const info = nodeById.get(cid);
        g.addEventListener('mouseenter', () => {
          if (!tooltip || !info) return;
          const st = MASTERY_STYLE[info.mastery] || MASTERY_STYLE.learning;
          const tagChips = (info.tags || []).slice(0, 4).map(t => `<span class="radar-tip-tag">#${esc(t)}</span>`).join(' ');
          tooltip.hidden = false;
          tooltip.innerHTML = `<strong>${esc(info.title)}</strong> <span class="note-meta-chip mastery-${esc(info.mastery)}">${st.label}</span>${tagChips ? `<div class="radar-tip-tags">${tagChips}</div>` : ''}<p>${esc(info.excerpt || '（暂无正文摘录）')}</p>`;
        });
        g.addEventListener('mouseleave', () => {
          if (tooltip) tooltip.hidden = true;
        });
        g.addEventListener('click', () => {
          app.openNote(Number(cid) || cid);
        });
      });

      // Weak prerequisites & weak same-tag peers -> One-click Socratic Tutor
      if (weakBox) {
        const weakPrereqs = graph.weakPrerequisites || [];
        const weakPeers = graph.weakTagPeers || [];
        const combined = [
          ...weakPrereqs.map(n => ({ ...n, weakKind: 'prereq' })),
          ...weakPeers.map(n => ({ ...n, weakKind: 'tag' })),
        ];
        if (combined.length) {
          weakBox.innerHTML = `<div class="radar-weak-title">薄弱前置 / 同标签待攻克节点（可一键苏格拉底辅导）</div>` +
            combined.map(n => {
              const st = MASTERY_STYLE[n.mastery] || MASTERY_STYLE.unknown;
              const tagHint = n.weakKind === 'tag' && (n.sharedTags || []).length
                ? `<span class="radar-weak-tag">#${esc(n.sharedTags[0])}</span>`
                : '';
              return `<div class="radar-weak-row">
                <span class="note-meta-chip mastery-${esc(n.mastery)}">${st.label}</span>
                ${tagHint}
                <a class="radar-weak-link" data-open-card="${esc(n.cardId)}">${esc(n.title)}</a>
                <button type="button" class="quiet radar-tutor-btn" data-tutor-card="${esc(n.cardId)}" data-tutor-kind="${esc(n.weakKind)}" data-tutor-tag="${esc((n.sharedTags || [])[0] || '')}">🎓 导师辅导</button>
              </div>`;
            }).join('');
          weakBox.querySelectorAll('[data-open-card]').forEach(a => {
            a.addEventListener('click', () => app.openNote(Number(a.dataset.openCard) || a.dataset.openCard));
          });
          weakBox.querySelectorAll('[data-tutor-card]').forEach(btn => {
            btn.addEventListener('click', () => {
              const reason = btn.dataset.tutorKind === 'tag' && btn.dataset.tutorTag
                ? `同属 #${btn.dataset.tutorTag} 标签专题，当前掌握度尚未达到已掌握`
                : `作为「${active?.title || '当前主题'}」的前置依赖节点，当前掌握度尚未达到已掌握`;
              window.SmartNotesCopilot?.startTutorForCard?.(btn.dataset.tutorCard, reason);
            });
          });
        } else {
          weakBox.innerHTML = '';
        }
      }
    }

    // Unlinked Mentions Scanner
    if (mentionsBox) {
      if (!active) {
        mentionsBox.innerHTML = '';
        return;
      }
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
    window.addEventListener('smartnotes:tags-changed', () => renderRadar());
    window.addEventListener('smartnotes:tag-filter-changed', ev => {
      selectedRadarTag = ev.detail?.tag || '';
      renderRadar();
    });
    document.querySelector('.notes-ctx-tab[data-ctx-tab="graph"]')?.addEventListener('click', () => renderRadar());
    setTimeout(renderRadar, 350);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.SmartNotesGraphRadar = {
    renderRadar,
    setRadarTag: tag => { selectedRadarTag = String(tag || ''); renderRadar(); },
    getRadarTag: () => selectedRadarTag,
  };
})();
