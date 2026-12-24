/* =====================================================================
   Smart Notes · Phase 2 Pure Topology, Frame, Canvas-Aware AI & Radar Engine
   (board-topology.js — dual Browser + CommonJS module)
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartNotesTopology = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const EDGE_TYPES = {
    derives: { label: '推导', color: '#2563eb', dash: [], width: 2.4 },
    depends_on: { label: '前置依赖', color: '#64748b', dash: [7, 5], width: 2.2 },
    conflicts: { label: '反例/冲突', color: '#dc2626', dash: [], width: 2.6 },
    evidences: { label: '实验验证', color: '#16a34a', dash: [], width: 2.4 },
    tag: { label: '同标签', color: '#0d9488', dash: [3, 3], width: 1.6 },
  };

  function normalizeCardTags(card) {
    const out = [];
    const seen = new Set();
    const push = raw => {
      const t = String(raw || '').trim().replace(/^#/, '');
      if (!t) return;
      const key = t.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push(t);
    };
    if (Array.isArray(card?.tags)) card.tags.forEach(push);
    const metaTags = card?.metadata?.tags;
    if (Array.isArray(metaTags)) metaTags.forEach(push);
    else if (typeof metaTags === 'string') metaTags.split(/[,，]/).forEach(push);
    return out;
  }

  function buildTagClusters(allCards = []) {
    const map = new Map();
    for (const card of allCards || []) {
      const tags = normalizeCardTags(card);
      const mastery = card?.metadata?.mastery || 'learning';
      for (const tag of tags) {
        const key = tag.toLowerCase();
        if (!map.has(key)) {
          map.set(key, { tag, count: 0, mastered: 0, learning: 0, unknown: 0, cardIds: [] });
        }
        const entry = map.get(key);
        entry.count += 1;
        entry.cardIds.push(String(card.id));
        if (mastery === 'mastered') entry.mastered += 1;
        else if (mastery === 'unknown') entry.unknown += 1;
        else entry.learning += 1;
      }
    }
    return [...map.values()].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh'));
  }

  function stripFrontmatter(md) {
    return String(md || '').replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, '').trim();
  }

  /* ---------- 1. Atomic Card Single-Source-of-Truth Resolution ---------- */
  function resolveCardNode(node, cardsById) {
    if (!node || (node.kind !== 'card' && node.type !== 'card') || !node.cardId) {
      return {
        title: node?.title || node?.text || '未命名节点',
        excerpt: String(node?.text || '').slice(0, 120),
        content: String(node?.text || ''),
        mastery: 'learning',
        domain: '',
        missing: false,
      };
    }
    const card = cardsById instanceof Map
      ? cardsById.get(String(node.cardId))
      : cardsById?.[String(node.cardId)];
    if (!card) {
      return {
        title: `卡片 #${node.cardId}（已删除）`,
        excerpt: '',
        content: '',
        mastery: 'unknown',
        domain: '',
        missing: true,
      };
    }
    const rawMd = (card.hybridData && typeof card.hybridData.markdown === 'string')
      ? card.hybridData.markdown
      : (card.content || '');
    const body = stripFrontmatter(rawMd);
    const clean = body.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();
    return {
      title: card.title || '未命名笔记',
      excerpt: clean.slice(0, 140),
      content: rawMd,
      mastery: card.metadata?.mastery || 'learning',
      domain: card.metadata?.domain || '',
      missing: false,
    };
  }

  function findBoardsReferencingCard(cardId, allBoards = []) {
    const key = String(cardId);
    const hits = [];
    for (const board of allBoards || []) {
      const nodes = board.nodes || board.elements || [];
      if (nodes.some(n => (n.kind === 'card' || n.type === 'card') && String(n.cardId) === key)) {
        hits.push(board.id);
      }
    }
    return hits;
  }

  /* ---------- 2. Smart Alignment Snap Lines ---------- */
  function computeSnapAlignment(movingRect, siblingRects = [], threshold = 8) {
    let dx = 0;
    let dy = 0;
    let bestX = threshold + 1;
    let bestY = threshold + 1;
    const guides = [];

    const mLeft = movingRect.x;
    const mCenterX = movingRect.x + movingRect.width / 2;
    const mRight = movingRect.x + movingRect.width;
    const mTop = movingRect.y;
    const mCenterY = movingRect.y + movingRect.height / 2;
    const mBottom = movingRect.y + movingRect.height;

    let guideX = null;
    let guideY = null;

    for (const s of siblingRects) {
      const sLeft = s.x;
      const sCenterX = s.x + s.width / 2;
      const sRight = s.x + s.width;
      const sTop = s.y;
      const sCenterY = s.y + s.height / 2;
      const sBottom = s.y + s.height;

      for (const [mx, sx] of [
        [mLeft, sLeft], [mLeft, sRight], [mCenterX, sCenterX], [mRight, sLeft], [mRight, sRight],
      ]) {
        const dist = Math.abs(sx - mx);
        if (dist < bestX) {
          bestX = dist;
          dx = sx - mx;
          guideX = {
            orientation: 'v',
            pos: sx,
            from: Math.min(mTop, sTop) - 24,
            to: Math.max(mBottom, sBottom) + 24,
          };
        }
      }
      for (const [my, sy] of [
        [mTop, sTop], [mTop, sBottom], [mCenterY, sCenterY], [mBottom, sTop], [mBottom, sBottom],
      ]) {
        const dist = Math.abs(sy - my);
        if (dist < bestY) {
          bestY = dist;
          dy = sy - my;
          guideY = {
            orientation: 'h',
            pos: sy,
            from: Math.min(mLeft, sLeft) - 24,
            to: Math.max(mRight, sRight) + 24,
          };
        }
      }
    }

    if (guideX) guides.push(guideX);
    if (guideY) guides.push(guideY);
    return {
      x: Math.round(movingRect.x + dx),
      y: Math.round(movingRect.y + dy),
      dx,
      dy,
      guides,
    };
  }

  /* ---------- 3. Frame Enclosure & Spatial + Topological Markdown Export ---------- */
  function isNodeInsideFrame(node, frame) {
    if (!node || !frame) return false;
    const cx = (node.x || 0) + (node.width || 0) / 2;
    const cy = (node.y || 0) + (node.height || 0) / 2;
    return cx >= frame.x && cx <= frame.x + frame.width && cy >= frame.y && cy <= frame.y + frame.height;
  }

  function orderNodesSpatiallyAndTopologically(nodes, edges = []) {
    const list = [...(nodes || [])];
    const idSet = new Set(list.map(n => n.id));
    // Spatial reading comparator (row buckets of 60px -> left-to-right)
    const spatialCmp = (a, b) => {
      const rowA = Math.round((a.y || 0) / 60);
      const rowB = Math.round((b.y || 0) / 60);
      if (rowA !== rowB) return rowA - rowB;
      return (a.x || 0) - (b.x || 0);
    };

    const indegree = new Map(list.map(n => [n.id, 0]));
    const adj = new Map(list.map(n => [n.id, []]));
    for (const e of edges || []) {
      if (!idSet.has(e.sourceNodeId) || !idSet.has(e.targetNodeId)) continue;
      if (e.sourceNodeId === e.targetNodeId) continue;
      if (e.type === 'derives' || e.type === 'depends_on') {
        adj.get(e.sourceNodeId).push(e.targetNodeId);
        indegree.set(e.targetNodeId, (indegree.get(e.targetNodeId) || 0) + 1);
      }
    }

    const byId = new Map(list.map(n => [n.id, n]));
    const ready = list.filter(n => (indegree.get(n.id) || 0) === 0).sort(spatialCmp);
    const ordered = [];
    const visited = new Set();

    while (ready.length) {
      const cur = ready.shift();
      if (visited.has(cur.id)) continue;
      visited.add(cur.id);
      ordered.push(cur);
      for (const nextId of adj.get(cur.id) || []) {
        const nextDeg = (indegree.get(nextId) || 1) - 1;
        indegree.set(nextId, nextDeg);
        if (nextDeg <= 0 && !visited.has(nextId)) {
          ready.push(byId.get(nextId));
          ready.sort(spatialCmp);
        }
      }
    }
    // Append any cycle members in spatial order
    const remaining = list.filter(n => !visited.has(n.id)).sort(spatialCmp);
    return [...ordered, ...remaining];
  }

  function exportFrameToMarkdown(frame, allNodes, allEdges, cardsById) {
    const inside = frame
      ? (allNodes || []).filter(n => n.frameId === frame.id || isNodeInsideFrame(n, frame))
      : [...(allNodes || [])];
    const ordered = orderNodesSpatiallyAndTopologically(inside, allEdges);
    const idSet = new Set(ordered.map(n => n.id));
    const lines = [`# ${frame?.title || '白板导出文档'}`, ''];

    for (const node of ordered) {
      const resolved = resolveCardNode(node, cardsById);
      const body = stripFrontmatter(resolved.content);
      lines.push(`## ${resolved.title}`);
      if (body && body !== resolved.title) {
        lines.push('', body);
      }
      const outgoing = (allEdges || []).filter(e => e.sourceNodeId === node.id && idSet.has(e.targetNodeId));
      if (outgoing.length) {
        lines.push('');
        for (const e of outgoing) {
          const tgtNode = ordered.find(n => n.id === e.targetNodeId);
          const tgtTitle = tgtNode ? resolveCardNode(tgtNode, cardsById).title : e.targetNodeId;
          const etype = EDGE_TYPES[e.type]?.label || e.type;
          const note = e.label ? `（${e.label}）` : '';
          lines.push(`> → **[${etype}]** [[${tgtTitle}]]${note}`);
        }
      }
      lines.push('');
    }
    return lines.join('\n').trim() + '\n';
  }

  /* ---------- 4. Canvas-Aware Topology Serialization ---------- */
  function serializeSelectionTopology({ frame = null, selectedNodes = [], allNodes = [], edges = [], cardsById = new Map() }) {
    const scopeNodes = frame
      ? (allNodes || []).filter(n => n.frameId === frame.id || isNodeInsideFrame(n, frame))
      : (selectedNodes.length ? selectedNodes : allNodes);
    const nodeIds = new Set(scopeNodes.map(n => n.id));
    const nodeSummaries = scopeNodes.map(n => {
      const resolved = resolveCardNode(n, cardsById);
      return {
        node_id: n.id,
        card_id: n.cardId ? String(n.cardId) : '',
        title: resolved.title,
        mastery: resolved.mastery,
      };
    });
    const nameById = new Map(nodeSummaries.map(n => [n.node_id, n.title]));
    const relEdges = (edges || [])
      .filter(e => nodeIds.has(e.sourceNodeId) || nodeIds.has(e.targetNodeId))
      .map(e => ({
        source: nameById.get(e.sourceNodeId) || e.sourceNodeId,
        target: nameById.get(e.targetNodeId) || e.targetNodeId,
        type: e.type || 'derives',
        label: e.label || '',
      }));

    const textLines = [];
    if (frame?.title) textLines.push(`Frame: ${frame.title}`);
    for (const e of relEdges) {
      const tag = e.label ? `${e.type}: ${e.label}` : e.type;
      textLines.push(`${e.source} --[${tag}]--> ${e.target}`);
    }
    return {
      frame_title: frame?.title || '',
      nodes: nodeSummaries,
      edges: relEdges,
      text: textLines.join('\n'),
    };
  }

  /* ---------- 5. Canvas-Aware AI Write-Back Planner ---------- */
  function splitReplyIntoSteps(markdown, maxCards = 5) {
    const sections = [];
    const lines = String(markdown || '').replace(/\r\n/g, '\n').split('\n');
    let curTitle = '';
    let curBody = [];
    for (const line of lines) {
      const h = line.match(/^#{1,3}\s+(.*)$/);
      const numbered = !h && line.match(/^\d+\.\s+\*\*([^*]+)\*\*[：:]?(.*)$/);
      if (h) {
        if (curTitle || curBody.length) sections.push({ title: curTitle || 'AI 要点', content: curBody.join('\n').trim() });
        curTitle = h[1].trim();
        curBody = [];
      } else if (numbered) {
        if (curTitle || curBody.length) sections.push({ title: curTitle || 'AI 要点', content: curBody.join('\n').trim() });
        curTitle = numbered[1].trim();
        curBody = numbered[2].trim() ? [numbered[2].trim()] : [];
      } else {
        curBody.push(line);
      }
    }
    if (curTitle || curBody.length) sections.push({ title: curTitle || 'AI 总结', content: curBody.join('\n').trim() });
    const filtered = sections.filter(s => s.title || s.content).slice(0, maxCards);
    return filtered.length ? filtered : [{ title: 'AI 推演结果', content: String(markdown || '').trim() }];
  }

  function planAiWriteback({
    kind = 'card',
    edgeType = 'derives',
    anchorNode = null,
    existingNodes = [],
    createdCards = [],
    frameTitle = 'AI 推演分组',
  }) {
    const baseX = anchorNode ? (anchorNode.x || 0) + (anchorNode.width || 240) + 70 : 120 + (existingNodes.length % 4) * 40;
    const baseY = anchorNode ? (anchorNode.y || 0) : 120 + (existingNodes.length % 4) * 36;
    const newNodes = [];
    const newEdges = [];
    let newFrame = null;
    const ts = Date.now().toString(36);

    if (kind === 'frame') {
      const cols = Math.min(2, Math.max(1, createdCards.length));
      const cardW = 240;
      const cardH = 132;
      const gapX = 48;
      const gapY = 44;
      const pad = 32;
      const frameId = `frame_${ts}_${Math.random().toString(36).slice(2, 6)}`;
      createdCards.forEach((card, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const nodeId = `wb_card_${ts}_${idx}`;
        newNodes.push({
          id: nodeId,
          kind: 'card',
          type: 'card',
          cardId: String(card.id),
          frameId,
          x: Math.round(baseX + pad + col * (cardW + gapX)),
          y: Math.round(baseY + pad + 26 + row * (cardH + gapY)),
          width: cardW,
          height: cardH,
        });
        if (idx > 0) {
          newEdges.push({
            id: `edge_${ts}_${idx}`,
            sourceNodeId: newNodes[idx - 1].id,
            targetNodeId: nodeId,
            sourceCardId: String(createdCards[idx - 1].id),
            targetCardId: String(card.id),
            type: 'derives',
            label: `步骤 ${idx}`,
          });
        }
      });
      const rows = Math.ceil(createdCards.length / cols);
      newFrame = {
        id: frameId,
        title: frameTitle,
        x: Math.round(baseX),
        y: Math.round(baseY),
        width: Math.round(pad * 2 + cols * cardW + Math.max(0, cols - 1) * gapX),
        height: Math.round(pad * 2 + 26 + rows * cardH + Math.max(0, rows - 1) * gapY),
        color: '#2563eb',
        collapsed: false,
      };
      return { newNodes, newEdges, newFrame };
    }

    const firstCard = createdCards[0];
    if (!firstCard) return { newNodes, newEdges, newFrame };
    const nodeId = `wb_card_${ts}_${Math.random().toString(36).slice(2, 6)}`;
    newNodes.push({
      id: nodeId,
      kind: 'card',
      type: 'card',
      cardId: String(firstCard.id),
      frameId: anchorNode?.frameId || null,
      x: Math.round(baseX),
      y: Math.round(baseY),
      width: 250,
      height: 140,
    });
    if (kind === 'child' && anchorNode) {
      newEdges.push({
        id: `edge_${ts}_${Math.random().toString(36).slice(2, 6)}`,
        sourceNodeId: anchorNode.id,
        targetNodeId: nodeId,
        sourceCardId: anchorNode.cardId ? String(anchorNode.cardId) : null,
        targetCardId: String(firstCard.id),
        type: EDGE_TYPES[edgeType] ? edgeType : 'derives',
        label: 'AI 衍生',
      });
    }
    return { newNodes, newEdges, newFrame };
  }

  /* ---------- 6. 1~2 Hop Directed & Tag-Driven Knowledge Dependency Radar ---------- */
  function buildLocalDependencyGraph(centerCardId, allCards = [], globalEdges = [], maxHops = 2, options = {}) {
    const opts = options && typeof options === 'object' ? options : {};
    const filterTag = String(opts.filterTag || '').trim();
    const filterTagLower = filterTag.toLowerCase();
    const includeTagLinks = opts.includeTagLinks !== false;

    const cards = Array.isArray(allCards) ? allCards : [];
    const byId = new Map(cards.map(c => [String(c.id), c]));
    const byTitle = new Map(cards.map(c => [String(c.title || '').trim().toLowerCase(), c]));
    const tagsById = new Map(cards.map(c => [String(c.id), normalizeCardTags(c)]));
    const tagClusters = buildTagClusters(cards);

    // Collect directed relations: source -> target (for depends_on, B depends_on A => A is upstream of B)
    const dirEdges = [];
    const seenEdge = new Set();
    const addEdge = (fromId, toId, type, label = '') => {
      const f = String(fromId);
      const t = String(toId);
      if (!f || !t || f === t || !byId.has(f) || !byId.has(t)) return;
      const key = `${f}->${t}:${type}`;
      if (seenEdge.has(key)) return;
      seenEdge.add(key);
      dirEdges.push({ from: f, to: t, type, label });
    };

    // 1) Explicit typed edges from globalEdges and embedded whiteboardData.edges
    const collectedEdges = [...(globalEdges || [])];
    for (const card of cards) {
      const wbEdges = card.whiteboardData?.edges || [];
      for (const e of wbEdges) collectedEdges.push(e);
    }
    for (const e of collectedEdges) {
      if (!e || !e.sourceCardId || !e.targetCardId) continue;
      if (e.type === 'depends_on') {
        addEdge(e.targetCardId, e.sourceCardId, 'depends_on', e.label || '前置依赖');
      } else {
        addEdge(e.sourceCardId, e.targetCardId, e.type || 'derives', e.label || '');
      }
    }

    // 2) Implicit wiki biLinks: if A mentions [[B]], B is upstream context for A
    for (const card of cards) {
      for (const linkTitle of card.biLinks || []) {
        const target = byTitle.get(String(linkTitle).trim().toLowerCase());
        if (target) {
          addEdge(target.id, card.id, 'wiki', '引用');
        }
      }
    }

    const toNode = (id, hop, role, sharedTags = []) => {
      const c = byId.get(id);
      const resolved = resolveCardNode({ kind: 'card', cardId: id }, byId);
      return {
        cardId: id,
        title: c.title,
        mastery: resolved.mastery,
        domain: resolved.domain,
        excerpt: resolved.excerpt,
        tags: tagsById.get(id) || [],
        sharedTags,
        hop,
        role, // 'center' | 'upstream' | 'downstream' | 'tag_peer'
      };
    };

    // Tag-filtered cluster mode: focus radar on all cards carrying filterTag
    if (filterTagLower) {
      const tagCards = cards.filter(c =>
        (tagsById.get(String(c.id)) || []).some(t => t.toLowerCase() === filterTagLower)
      );
      if (!tagCards.length) {
        return {
          centerId: centerCardId ? String(centerCardId) : '',
          activeTag: filterTag,
          nodes: [],
          edges: [],
          weakPrerequisites: [],
          weakTagPeers: [],
          tagClusters,
        };
      }
      const tagIdSet = new Set(tagCards.map(c => String(c.id)));
      const requestedCenter = centerCardId !== null && centerCardId !== undefined ? String(centerCardId) : '';
      let centerKey = tagIdSet.has(requestedCenter) ? requestedCenter : '';
      if (!centerKey) {
        // Pick highest-degree card inside the tag cluster as anchor
        const deg = new Map(tagCards.map(c => [String(c.id), 0]));
        for (const e of dirEdges) {
          if (tagIdSet.has(e.from) && tagIdSet.has(e.to)) {
            deg.set(e.from, (deg.get(e.from) || 0) + 1);
            deg.set(e.to, (deg.get(e.to) || 0) + 1);
          }
        }
        centerKey = [...deg.entries()].sort((a, b) => b[1] - a[1])[0][0];
      }

      const nodeInfo = new Map();
      nodeInfo.set(centerKey, toNode(centerKey, 0, 'center', [filterTag]));
      const clusterDirEdges = dirEdges.filter(e => tagIdSet.has(e.from) && tagIdSet.has(e.to));

      // Upstream & downstream within the tag cluster
      let frontier = [centerKey];
      for (let hop = 1; hop <= maxHops; hop++) {
        const next = [];
        for (const cur of frontier) {
          for (const e of clusterDirEdges) {
            if (e.to === cur && !nodeInfo.has(e.from)) {
              nodeInfo.set(e.from, toNode(e.from, hop, 'upstream', [filterTag]));
              next.push(e.from);
            }
          }
        }
        frontier = next;
      }
      frontier = [centerKey];
      for (let hop = 1; hop <= maxHops; hop++) {
        const next = [];
        for (const cur of frontier) {
          for (const e of clusterDirEdges) {
            if (e.from === cur && !nodeInfo.has(e.to)) {
              nodeInfo.set(e.to, toNode(e.to, hop, 'downstream', [filterTag]));
              next.push(e.to);
            }
          }
        }
        frontier = next;
      }

      // Remaining cards in the same tag become tag_peer nodes linked to center
      const tagEdges = [];
      for (const c of tagCards) {
        const id = String(c.id);
        if (!nodeInfo.has(id)) {
          nodeInfo.set(id, toNode(id, 1, 'tag_peer', [filterTag]));
          tagEdges.push({ from: centerKey, to: id, type: 'tag', label: `#${filterTag}` });
        }
      }

      const nodes = [...nodeInfo.values()];
      const weakPrerequisites = nodes.filter(
        n => n.role === 'upstream' && (n.mastery === 'unknown' || n.mastery === 'learning')
      );
      const weakTagPeers = nodes.filter(
        n => n.role === 'tag_peer' && (n.mastery === 'unknown' || n.mastery === 'learning')
      );
      return {
        centerId: centerKey,
        activeTag: filterTag,
        nodes,
        edges: [...clusterDirEdges, ...tagEdges],
        weakPrerequisites,
        weakTagPeers,
        tagClusters,
      };
    }

    const centerKey = String(centerCardId ?? '');
    if (!byId.has(centerKey)) {
      return {
        centerId: centerKey,
        activeTag: '',
        nodes: [],
        edges: [],
        weakPrerequisites: [],
        weakTagPeers: [],
        tagClusters,
      };
    }

    const centerTags = tagsById.get(centerKey) || [];
    const centerTagSet = new Set(centerTags.map(t => t.toLowerCase()));
    const sharedWithCenter = id => (tagsById.get(id) || []).filter(t => centerTagSet.has(t.toLowerCase()));

    // BFS upstream (predecessors) & downstream (successors) up to maxHops
    const nodeInfo = new Map();
    nodeInfo.set(centerKey, toNode(centerKey, 0, 'center', centerTags));

    let frontier = [centerKey];
    for (let hop = 1; hop <= maxHops; hop++) {
      const next = [];
      for (const cur of frontier) {
        for (const e of dirEdges) {
          if (e.to === cur && !nodeInfo.has(e.from)) {
            nodeInfo.set(e.from, toNode(e.from, hop, 'upstream', sharedWithCenter(e.from)));
            next.push(e.from);
          }
        }
      }
      frontier = next;
    }

    frontier = [centerKey];
    for (let hop = 1; hop <= maxHops; hop++) {
      const next = [];
      for (const cur of frontier) {
        for (const e of dirEdges) {
          if (e.from === cur && !nodeInfo.has(e.to)) {
            nodeInfo.set(e.to, toNode(e.to, hop, 'downstream', sharedWithCenter(e.to)));
            next.push(e.to);
          }
        }
      }
      frontier = next;
    }

    // 3) Tag-driven co-occurrence peers (cards sharing >= 1 tag with center)
    const tagEdges = [];
    if (includeTagLinks && centerTagSet.size) {
      const peers = [];
      for (const card of cards) {
        const id = String(card.id);
        if (id === centerKey) continue;
        const shared = sharedWithCenter(id);
        if (!shared.length) continue;
        if (!nodeInfo.has(id)) {
          peers.push({ id, shared });
        }
      }
      // Prioritize cards sharing more tags, cap at 8 peers so SVG stays clean
      peers.sort((a, b) => b.shared.length - a.shared.length);
      for (const peer of peers.slice(0, 8)) {
        nodeInfo.set(peer.id, toNode(peer.id, 1, 'tag_peer', peer.shared));
        tagEdges.push({
          from: centerKey,
          to: peer.id,
          type: 'tag',
          label: peer.shared.map(t => `#${t}`).join(' '),
        });
      }
    }

    const visibleIds = new Set(nodeInfo.keys());
    const visibleEdges = [
      ...dirEdges.filter(e => visibleIds.has(e.from) && visibleIds.has(e.to)),
      ...tagEdges,
    ];
    const nodes = [...nodeInfo.values()];
    const weakPrerequisites = nodes.filter(
      n => n.role === 'upstream' && (n.mastery === 'unknown' || n.mastery === 'learning')
    );
    const weakTagPeers = nodes.filter(
      n => n.role === 'tag_peer' && (n.mastery === 'unknown' || n.mastery === 'learning')
    );

    return {
      centerId: centerKey,
      activeTag: '',
      nodes,
      edges: visibleEdges,
      weakPrerequisites,
      weakTagPeers,
      tagClusters,
    };
  }

  /* ---------- 7. Unlinked Mentions Scanner ---------- */
  function findUnlinkedMentions(activeCard, allCards = []) {
    if (!activeCard) return [];
    const raw = (activeCard.hybridData && typeof activeCard.hybridData.markdown === 'string')
      ? activeCard.hybridData.markdown
      : (activeCard.content || '');
    const stripped = stripFrontmatter(raw)
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/\$\$[\s\S]*?\$\$/g, ' ')
      .replace(/\[\[[^\]]+\]\]/g, ' ');
    const lowered = stripped.toLowerCase();
    const linkedSet = new Set((activeCard.biLinks || []).map(t => String(t).trim().toLowerCase()));
    const results = [];

    for (const other of allCards || []) {
      if (String(other.id) === String(activeCard.id)) continue;
      const title = String(other.title || '').trim();
      if (title.length < 2) continue;
      if (linkedSet.has(title.toLowerCase())) continue;
      const idx = lowered.indexOf(title.toLowerCase());
      if (idx < 0) continue;
      const start = Math.max(0, idx - 20);
      const end = Math.min(stripped.length, idx + title.length + 28);
      results.push({
        cardId: String(other.id),
        title,
        snippet: stripped.slice(start, end).replace(/\s+/g, ' ').trim(),
      });
    }
    return results.slice(0, 12);
  }

  function linkFirstMention(markdown, title) {
    if (!markdown || !title) return markdown;
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<!\\[\\[)${escaped}(?!\\]\\])`, 'i');
    // Skip YAML frontmatter
    const fmMatch = markdown.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/);
    if (fmMatch) {
      const head = fmMatch[0];
      const rest = markdown.slice(head.length);
      return head + rest.replace(re, `[[${title}]]`);
    }
    return markdown.replace(re, `[[${title}]]`);
  }

  return {
    EDGE_TYPES,
    normalizeCardTags,
    buildTagClusters,
    resolveCardNode,
    findBoardsReferencingCard,
    computeSnapAlignment,
    isNodeInsideFrame,
    orderNodesSpatiallyAndTopologically,
    exportFrameToMarkdown,
    serializeSelectionTopology,
    splitReplyIntoSteps,
    planAiWriteback,
    buildLocalDependencyGraph,
    findUnlinkedMentions,
    linkFirstMention,
  };
});
