/* =====================================================================
   Smart Notes · Academic AI Research Copilot (ai-copilot.js)
   - 4 Specialized Modes (Verifier / Tutor / Synthesizer / Grounded RAG)
   - Explicit Context Scope Selector (current / board_selection / notebook / 1-hop)
   - SSE Streaming + Clickable [1][2] Citation Badges (Document & Whiteboard jump)
   - 4 Floating Selection Academic Micro-Actions with Inline Preview & Auto-Snapshot
   - Canvas-Aware Write-Back Actions (Phase 2 integration hooks included)
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartNotesCopilot = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
    }[c]));
  }

  /* ---------- Pure Helpers (exported & unit-tested in Node.js) ---------- */
  function parseSseBuffer(buffer) {
    const normalized = String(buffer || '').replace(/\r\n/g, '\n');
    const blocks = normalized.split('\n\n');
    const remainder = blocks.pop() || '';
    const events = [];
    for (const block of blocks) {
      if (!block.trim()) continue;
      let eventName = 'message';
      const dataLines = [];
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim());
      }
      const rawData = dataLines.join('\n');
      let data = rawData;
      try { data = JSON.parse(rawData); } catch (_) { /* keep raw string */ }
      events.push({ event: eventName, data });
    }
    return { events, remainder };
  }

  function injectCitationBadges(html, citations = []) {
    if (!html || !Array.isArray(citations) || !citations.length) return html;
    const byIdx = new Map(citations.map(c => [Number(c.index), c]));
    // Avoid modifying content inside <code>...</code> or HTML tags
    const parts = String(html).split(/(<code[\s\S]*?<\/code>|<[^>]+>)/gi);
    return parts.map(part => {
      if (!part || part.startsWith('<')) return part;
      return part.replace(/\[(\d{1,2})\]/g, (full, numStr) => {
        const idx = Number(numStr);
        const cite = byIdx.get(idx);
        if (!cite) return full;
        const tip = `${cite.title || ''}：${(cite.excerpt || '').slice(0, 90)}`;
        return `<button type="button" class="ai-cite-badge" data-cite-index="${idx}" data-card-id="${escapeHtml(cite.card_id || '')}" data-node-id="${escapeHtml(cite.node_id || '')}" data-para-idx="${Number(cite.paragraph_index) || 0}" title="${escapeHtml(tip)}">${idx}</button>`;
      });
    }).join('');
  }

  function collectScopedCards(scopeKind, { activeNote, allNotes = [], selectedCardIds = [], whiteboardNodes = [] }) {
    const notes = Array.isArray(allNotes) ? allNotes : [];
    const byId = new Map(notes.map(n => [String(n.id), n]));
    const byTitle = new Map(notes.map(n => [String(n.title || '').trim().toLowerCase(), n]));
    const toCtx = (note, nodeId = null) => ({
      card_id: String(note.id),
      node_id: nodeId,
      title: note.title || '未命名笔记',
      content: (note.hybridData && typeof note.hybridData.markdown === 'string')
        ? note.hybridData.markdown
        : (note.content || ''),
      metadata: note.metadata || {},
    });

    if (scopeKind === 'board_selection') {
      const out = [];
      const seen = new Set();
      for (const node of whiteboardNodes || []) {
        if (node.cardId && byId.has(String(node.cardId)) && !seen.has(String(node.cardId))) {
          seen.add(String(node.cardId));
          out.push(toCtx(byId.get(String(node.cardId)), node.id || null));
        } else if (node.text && node.text.trim()) {
          out.push({
            card_id: activeNote ? String(activeNote.id) : '',
            node_id: node.id || null,
            title: node.title || (activeNote ? activeNote.title : '白板节点'),
            content: node.text,
            metadata: {},
          });
        }
      }
      for (const cid of selectedCardIds || []) {
        if (byId.has(String(cid)) && !seen.has(String(cid))) {
          seen.add(String(cid));
          out.push(toCtx(byId.get(String(cid))));
        }
      }
      if (!out.length && activeNote) out.push(toCtx(activeNote));
      return out;
    }

    if (scopeKind === 'notebook' && activeNote) {
      const nbId = activeNote.notebookId || activeNote.categoryId || null;
      const groupName = activeNote.group || null;
      const matched = notes.filter(n => {
        if (nbId !== null) return n.notebookId === nbId || n.categoryId === nbId;
        if (groupName) return n.group === groupName;
        return true;
      });
      const ordered = [activeNote, ...matched.filter(n => String(n.id) !== String(activeNote.id))];
      return ordered.slice(0, 20).map(n => toCtx(n));
    }

    if (scopeKind === 'one_hop' && activeNote) {
      const picked = new Map();
      picked.set(String(activeNote.id), activeNote);
      const activeTitleLower = String(activeNote.title || '').trim().toLowerCase();
      // Outgoing wiki links
      for (const targetTitle of activeNote.biLinks || []) {
        const hit = byTitle.get(String(targetTitle).trim().toLowerCase());
        if (hit) picked.set(String(hit.id), hit);
      }
      // Incoming backlinks
      for (const other of notes) {
        if (String(other.id) === String(activeNote.id)) continue;
        const links = (other.biLinks || []).map(t => String(t).trim().toLowerCase());
        if (links.includes(activeTitleLower)) {
          picked.set(String(other.id), other);
        }
      }
      return [...picked.values()].slice(0, 20).map(n => toCtx(n));
    }

    return activeNote ? [toCtx(activeNote)] : [];
  }

  /* ---------- Browser Controller ---------- */
  let activeMode = 'verifier';
  let activeScope = 'current_note';
  let historyByMode = { verifier: [], tutor: [], synthesizer: [], rag: [] };
  let snapshotManager = null;
  let lastMicroPreview = null;
  let currentMicroTarget = { kind: 'textarea', start: 0, end: 0, floatingId: null };

  const MODE_META = {
    verifier: { label: '推导校验', placeholder: '输入需校验的公式/步骤，或直接回车全面审查当前笔记…', defaultPrompt: '请以审稿人视角逐行校验当前上下文中的数学/物理推导，指出隐藏假设、符号歧义、量纲错误与边界遗漏。' },
    tutor: { label: '苏格拉底导师', placeholder: '告诉我你卡在哪一步或哪个概念（不直接给答案，分步引导）…', defaultPrompt: '我在理解当前笔记的核心推导时有些卡壳，请不要直接给答案，用苏格拉底反问一步步引导我定位盲区。' },
    synthesizer: { label: '多源综合', placeholder: '输入要横向对比的主题（建议勾选「笔记本」或「白板选中卡片」）…', defaultPrompt: '请对当前范围内的多篇笔记/卡片进行综合对比，输出问题、方法、假设、结论与冲突点矩阵。' },
    rag: { label: '可溯源问答', placeholder: '基于勾选范围提问，每个论点将附带 [1][2] 溯源角标…', defaultPrompt: '请基于当前勾选上下文总结最核心的结论与公式，并标注引用出处。' },
  };

  const $ = sel => document.querySelector(sel);

  function captureCurrentSnapshot(actionLabel) {
    const app = window.SmartNotesApp;
    if (!app || !snapshotManager) return Promise.resolve(null);
    const mode = app.getCurrentMode();
    const id = app.getCurrentId();
    if (mode === 'whiteboard' && window.NotesWhiteboard) {
      return snapshotManager.capture({
        actionLabel,
        targetType: 'board',
        targetId: id,
        beforeState: { mode: 'whiteboard', whiteboardData: window.NotesWhiteboard.getData() },
      });
    }
    return snapshotManager.capture({
      actionLabel,
      targetType: 'card',
      targetId: id,
      beforeState: {
        mode: 'hybrid',
        content: app.getContent(),
        floatingObjects: window.NotesHybridLayer ? window.NotesHybridLayer.getObjects() : [],
      },
    });
  }

  async function restoreSnapshot(snap) {
    const app = window.SmartNotesApp;
    if (!app || !snap || !snap.beforeState) return;
    if (snap.targetId && String(app.getCurrentId()) !== String(snap.targetId)) {
      await app.openNote(Number(snap.targetId) || snap.targetId);
    }
    if (snap.beforeState.mode === 'whiteboard' && window.NotesWhiteboard) {
      window.NotesWhiteboard.setData(snap.beforeState.whiteboardData);
      await app.saveNote(true);
    } else {
      app.setContent(snap.beforeState.content || '', { markDirty: true, render: true });
      if (window.NotesHybridLayer && Array.isArray(snap.beforeState.floatingObjects)) {
        window.NotesHybridLayer.setObjects(snap.beforeState.floatingObjects);
      }
      await app.saveNote(true);
    }
  }

  function getLiveActiveNote(app) {
    const active = app?.getCurrentNote?.();
    if (!active) return null;
    if (app.getCurrentMode?.() === 'whiteboard') return active;
    const liveTitle = $('#note-title')?.value?.trim() || active.title;
    const liveContent = typeof app.getContent === 'function' ? app.getContent() : (active.content || '');
    return {
      ...active,
      title: liveTitle,
      content: liveContent,
      hybridData: { ...(active.hybridData || {}), markdown: liveContent },
    };
  }

  function getSelectedWhiteboardContext() {
    if (!window.NotesWhiteboard || typeof window.NotesWhiteboard.getSelectionContext !== 'function') {
      return { selectedNodes: [], selectedCardIds: [], topology: null };
    }
    return window.NotesWhiteboard.getSelectionContext();
  }

  function renderMarkdownSafe(md) {
    if (window.SmartNotesApp && typeof window.SmartNotesApp.renderMarkdown === 'function') {
      return window.SmartNotesApp.renderMarkdown(md);
    }
    return `<p>${escapeHtml(md).replace(/\n/g, '<br>')}</p>`;
  }

  function bindCitationClicks(container) {
    container.querySelectorAll('.ai-cite-badge').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', async () => {
        const cardId = btn.dataset.cardId;
        const nodeId = btn.dataset.nodeId;
        const paraIdx = Number(btn.dataset.paraIdx) || 0;
        const app = window.SmartNotesApp;
        if (app?.getCurrentMode() === 'whiteboard' && nodeId && window.NotesWhiteboard?.focusNode) {
          window.NotesWhiteboard.focusNode(nodeId, cardId);
          return;
        }
        if (cardId && app?.focusParagraph) {
          await app.focusParagraph(Number(cardId) || cardId, paraIdx);
        }
      });
    });
  }

  function bindMessageWritebackActions(msgNode, replyText) {
    const bar = msgNode.querySelector('.ai-msg-actions');
    if (!bar) return;
    bar.innerHTML = `
      <button type="button" class="quiet ai-wb-act" data-ai-write="append_doc" title="追加到当前笔记正文（自动保存快照）">写入正文</button>
      <button type="button" class="quiet ai-wb-act" data-ai-write="board_card" title="转为独立白板卡片">转白板卡</button>
      <button type="button" class="quiet ai-wb-act" data-ai-write="board_child" title="作为子节点连入当前选中白板卡片">连入子节点</button>
      <button type="button" class="quiet ai-wb-act" data-ai-write="board_frame" title="将拆解步骤/对比矩阵生成新 Frame 分组">生成 Frame</button>
    `;

    bar.querySelector('[data-ai-write="append_doc"]')?.addEventListener('click', async () => {
      const app = window.SmartNotesApp;
      if (!app || app.getCurrentId() === null) return;
      await captureCurrentSnapshot(`AI ${MODE_META[activeMode].label} 写入正文`);
      const cur = app.getContent();
      const sep = cur && !/\n\s*$/.test(cur) ? '\n\n' : '';
      app.setContent(`${cur}${sep}${replyText}`, { markDirty: true, render: true });
      await app.saveNote(true);
      app.toast('已写入正文（可一键撤回）');
    });

    bar.querySelector('[data-ai-write="board_card"]')?.addEventListener('click', async () => {
      await writeBackToWhiteboard('card', replyText);
    });
    bar.querySelector('[data-ai-write="board_child"]')?.addEventListener('click', async () => {
      await writeBackToWhiteboard('child', replyText);
    });
    bar.querySelector('[data-ai-write="board_frame"]')?.addEventListener('click', async () => {
      await writeBackToWhiteboard('frame', replyText);
    });
  }

  async function writeBackToWhiteboard(kind, replyText) {
    const app = window.SmartNotesApp;
    if (!app) return;
    if (app.getCurrentMode() !== 'whiteboard' || !window.NotesWhiteboard?.applyAiWriteback) {
      // Fallback: create a standalone card in vault if not currently viewing a whiteboard
      const created = await app.createNoteWithMode('hybrid', 'blank', {});
      if (created) {
        app.setContent(replyText, { markDirty: true, render: true });
        await app.saveNote(true);
        app.toast('当前为文档模式，已将 AI 输出保存为新笔记卡片');
      }
      return;
    }
    let edgeType = 'derives';
    if (kind === 'child') {
      const pick = window.prompt('选择有向语义边类型：derives（推导）/ depends_on（前置依赖）/ conflicts（反例冲突）/ evidences（实验验证）', 'derives');
      if (pick === null) return;
      if (['derives', 'depends_on', 'conflicts', 'evidences'].includes(pick.trim())) {
        edgeType = pick.trim();
      }
    }
    await captureCurrentSnapshot(`AI 写回白板 (${kind})`);
    await window.NotesWhiteboard.applyAiWriteback({
      kind,
      text: replyText,
      mode: activeMode,
      edgeType,
    });
    await app.saveNote(true);
    app.toast('已写回白板（可一键撤回）');
  }

  async function sendCopilotMessage(promptOverride = null) {
    const app = window.SmartNotesApp;
    const input = $('#ai-copilot-input');
    const thread = $('#ai-copilot-messages');
    const submitBtn = $('#ai-copilot-send');
    if (!thread || !app) return;

    const rawPrompt = (promptOverride !== null ? promptOverride : (input?.value || '')).trim() || MODE_META[activeMode].defaultPrompt;
    if (input && promptOverride === null) input.value = '';

    // Append user bubble
    const userMsg = document.createElement('div');
    userMsg.className = 'ai-copilot-msg user';
    userMsg.textContent = rawPrompt;
    thread.appendChild(userMsg);

    // Append streaming assistant bubble
    const botMsg = document.createElement('div');
    botMsg.className = 'ai-copilot-msg assistant';
    botMsg.innerHTML = `<div class="ai-msg-meta">${escapeHtml(MODE_META[activeMode].label)}</div><div class="ai-msg-body markdown">思考中…</div><div class="ai-msg-citations"></div><div class="ai-msg-actions"></div>`;
    thread.appendChild(botMsg);
    thread.scrollTop = thread.scrollHeight;

    const wbCtx = getSelectedWhiteboardContext();
    const liveActive = getLiveActiveNote(app);
    const liveNotes = (app.getNotes() || []).map(n =>
      liveActive && String(n.id) === String(liveActive.id) ? liveActive : n
    );
    const contextCards = collectScopedCards(activeScope, {
      activeNote: liveActive,
      allNotes: liveNotes,
      selectedCardIds: wbCtx.selectedCardIds,
      whiteboardNodes: wbCtx.selectedNodes,
    });

    const payload = {
      mode: activeMode,
      prompt: rawPrompt,
      conversation_id: `copilot-${activeMode}-${app.getCurrentId() || 'global'}`,
      scope: {
        kind: activeScope,
        active_card_id: app.getCurrentId() ? String(app.getCurrentId()) : null,
        selected_card_ids: wbCtx.selectedCardIds || [],
        notebook_id: app.getCurrentNote()?.notebookId ? String(app.getCurrentNote().notebookId) : null,
      },
      context_cards: contextCards,
      topology: wbCtx.topology || null,
      history: (historyByMode[activeMode] || []).slice(-6),
    };

    if (submitBtn) submitBtn.disabled = true;
    let citations = [];
    let fullText = '';
    const bodyNode = botMsg.querySelector('.ai-msg-body');
    const citesNode = botMsg.querySelector('.ai-msg-citations');

    try {
      const response = await fetch('/api/ai/copilot/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok || !response.body) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || `HTTP ${response.status}`);
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parsed = parseSseBuffer(buffer);
        buffer = parsed.remainder;
        for (const evt of parsed.events) {
          if (evt.event === 'citations') {
            citations = evt.data.citations || [];
            if (citations.length && citesNode) {
              citesNode.innerHTML = citations.map(c =>
                `<button type="button" class="ai-cite-badge" data-cite-index="${c.index}" data-card-id="${escapeHtml(c.card_id)}" data-node-id="${escapeHtml(c.node_id || '')}" data-para-idx="${c.paragraph_index}" title="${escapeHtml(c.excerpt)}">[${c.index}] ${escapeHtml(c.title.slice(0, 14))}</button>`
              ).join(' ');
              bindCitationClicks(citesNode);
            }
          } else if (evt.event === 'delta') {
            fullText += evt.data.text || '';
            bodyNode.innerHTML = injectCitationBadges(renderMarkdownSafe(fullText), citations);
            bindCitationClicks(bodyNode);
            thread.scrollTop = thread.scrollHeight;
          } else if (evt.event === 'error') {
            throw new Error(evt.data.detail || 'AI 响应失败');
          } else if (evt.event === 'done') {
            if (evt.data.reply) fullText = evt.data.reply;
            if (evt.data.citations) citations = evt.data.citations;
          }
        }
      }
      bodyNode.innerHTML = injectCitationBadges(renderMarkdownSafe(fullText), citations);
      bindCitationClicks(bodyNode);
      bindMessageWritebackActions(botMsg, fullText);
      historyByMode[activeMode].push({ role: 'user', content: rawPrompt }, { role: 'assistant', content: fullText });
    } catch (error) {
      botMsg.classList.add('error');
      bodyNode.textContent = `AI 暂不可用：${error.message}`;
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      thread.scrollTop = thread.scrollHeight;
    }
  }

  /* ---------- 4 Academic Micro-Actions on Floating Selection Bar ---------- */
  function getActiveSelectionText() {
    const area = $('#note-content');
    if (area && area.selectionEnd > area.selectionStart) {
      currentMicroTarget = { kind: 'textarea', start: area.selectionStart, end: area.selectionEnd, floatingId: null };
      return area.value.slice(area.selectionStart, area.selectionEnd).trim();
    }
    if (window.NotesHybridLayer && typeof window.NotesHybridLayer.getSelectedObject === 'function') {
      const obj = window.NotesHybridLayer.getSelectedObject();
      if (obj && obj.text) {
        currentMicroTarget = { kind: 'floating', start: 0, end: 0, floatingId: obj.id };
        return obj.text.trim();
      }
    }
    const sel = window.getSelection?.()?.toString()?.trim();
    if (sel) {
      currentMicroTarget = { kind: 'append', start: 0, end: 0, floatingId: null };
      return sel;
    }
    return (area?.value || '').trim().slice(0, 1500);
  }

  function closeMicroPreview() {
    const box = $('#ai-micro-preview');
    if (box) box.hidden = true;
    lastMicroPreview = null;
  }

  async function runMicroAction(action) {
    const app = window.SmartNotesApp;
    if (!app || app.getCurrentId() === null) {
      app?.toast('请先选择或新建一篇笔记');
      return;
    }
    const text = getActiveSelectionText();
    if (!text) {
      app.toast('请先选中一段文本或公式');
      return;
    }
    const box = $('#ai-micro-preview');
    const bodyEl = $('#ai-micro-preview-body');
    const titleEl = $('#ai-micro-preview-title');
    const actionsEl = $('#ai-micro-preview-actions');
    if (!box || !bodyEl) return;

    const labels = {
      latex_normalize: '公式规整预览',
      counterexample: '反例 / 边界质疑预览',
      feynman_quiz: '费曼自测卡预览',
      suggest_links: '推荐双链候选',
    };
    if (titleEl) titleEl.textContent = labels[action] || 'AI 预览';
    bodyEl.innerHTML = '<p class="notes-meta">正在生成预览…</p>';
    if (actionsEl) actionsEl.innerHTML = '';
    box.hidden = false;

    const candidateTitles = (app.getNotes() || [])
      .filter(n => n.id !== app.getCurrentId())
      .map(n => n.title);

    try {
      const res = await fetch('/api/ai/micro-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          text,
          card_id: String(app.getCurrentId()),
          title: $('#note-title')?.value?.trim() || app.getCurrentNote()?.title || '',
          candidate_titles: candidateTitles,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      lastMicroPreview = data;
      bodyEl.innerHTML = renderMarkdownSafe(data.preview_markdown || '');

      const buttons = [];
      if (action === 'suggest_links' && Array.isArray(data.link_candidates) && data.link_candidates.length) {
        buttons.push(...data.link_candidates.map(c =>
          `<button type="button" class="quiet" data-micro-link="${escapeHtml(c.title)}">＋ 插入 [[${escapeHtml(c.title)}]]</button>`
        ));
      } else {
        buttons.push(`<button type="button" data-micro-apply="replace">采纳并替换/写入</button>`);
        buttons.push(`<button type="button" class="quiet" data-micro-apply="append">追加到文末</button>`);
      }
      if (data.suggested_card || action === 'counterexample' || action === 'feynman_quiz') {
        buttons.push(`<button type="button" class="quiet" data-micro-apply="new_card">一键转为新卡片</button>`);
      }
      buttons.push(`<button type="button" class="quiet" data-micro-apply="cancel">取消</button>`);
      actionsEl.innerHTML = buttons.join('');

      actionsEl.querySelectorAll('[data-micro-link]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const linkTitle = btn.dataset.microLink;
          await captureCurrentSnapshot(`插入建议双链 [[${linkTitle}]]`);
          insertTextAtTarget(` [[${linkTitle}]]`, 'after');
          await app.saveNote(true);
          app.toast(`已插入 [[${linkTitle}]]（可一键撤回）`);
        });
      });

      actionsEl.querySelector('[data-micro-apply="replace"]')?.addEventListener('click', async () => {
        await captureCurrentSnapshot(labels[action]);
        insertTextAtTarget(data.preview_markdown || '', 'replace');
        await app.saveNote(true);
        closeMicroPreview();
        app.toast('已采纳修改（可一键撤回）');
      });

      actionsEl.querySelector('[data-micro-apply="append"]')?.addEventListener('click', async () => {
        await captureCurrentSnapshot(labels[action]);
        insertTextAtTarget(data.preview_markdown || '', 'append');
        await app.saveNote(true);
        closeMicroPreview();
        app.toast('已追加到文末（可一键撤回）');
      });

      actionsEl.querySelector('[data-micro-apply="new_card"]')?.addEventListener('click', async () => {
        const cardDraft = data.suggested_card || {
          title: `${action === 'feynman_quiz' ? '费曼自测：' : '质疑卡片：'}${app.getCurrentNote()?.title || '笔记'}`,
          content: data.preview_markdown || '',
          templateType: 'concept',
        };
        const created = await app.createNoteWithMode('hybrid', 'blank', {});
        if (created) {
          const titleInput = $('#note-title');
          if (titleInput) titleInput.value = cardDraft.title;
          app.setContent(cardDraft.content || data.preview_markdown || '', { markDirty: true, render: true });
          await app.saveNote(true);
          closeMicroPreview();
          app.toast(`已新建卡片「${cardDraft.title}」`);
        }
      });

      actionsEl.querySelector('[data-micro-apply="cancel"]')?.addEventListener('click', closeMicroPreview);
    } catch (error) {
      bodyEl.innerHTML = `<p class="notes-meta" style="color:#b83a32">生成失败：${escapeHtml(error.message)}</p>`;
      actionsEl.innerHTML = `<button type="button" class="quiet" data-micro-apply="cancel">关闭</button>`;
      actionsEl.querySelector('[data-micro-apply="cancel"]')?.addEventListener('click', closeMicroPreview);
    }
  }

  function insertTextAtTarget(text, placement) {
    const app = window.SmartNotesApp;
    if (!app) return;
    if (currentMicroTarget.kind === 'floating' && window.NotesHybridLayer?.updateObjectText) {
      window.NotesHybridLayer.updateObjectText(currentMicroTarget.floatingId, text, placement === 'after');
      return;
    }
    const cur = app.getContent();
    if (placement === 'replace' && currentMicroTarget.kind === 'textarea' && currentMicroTarget.end > currentMicroTarget.start) {
      const next = cur.slice(0, currentMicroTarget.start) + text + cur.slice(currentMicroTarget.end);
      app.setContent(next, { markDirty: true, render: true });
      return;
    }
    if (placement === 'after' && currentMicroTarget.kind === 'textarea' && currentMicroTarget.end > 0) {
      const next = cur.slice(0, currentMicroTarget.end) + text + cur.slice(currentMicroTarget.end);
      app.setContent(next, { markDirty: true, render: true });
      return;
    }
    const sep = cur && !/\n\s*$/.test(cur) ? '\n\n' : '';
    app.setContent(`${cur}${sep}${text}`, { markDirty: true, render: true });
  }

  /* ---------- Textarea Floating Micro-Action Bar ---------- */
  function bindSelectionFloatingBar() {
    const area = $('#note-content');
    const bar = $('#text-ai-bar');
    if (!area || !bar) return;

    const syncBar = () => {
      const hasSel = area.selectionEnd > area.selectionStart && area.value.slice(area.selectionStart, area.selectionEnd).trim().length > 0;
      bar.hidden = !hasSel;
    };
    area.addEventListener('mouseup', syncBar);
    area.addEventListener('keyup', syncBar);
    area.addEventListener('select', syncBar);
    document.addEventListener('mousedown', event => {
      if (!bar.hidden && !bar.contains(event.target) && event.target !== area) {
        bar.hidden = true;
      }
    });
  }

  function switchMode(mode) {
    if (!MODE_META[mode]) return;
    activeMode = mode;
    document.querySelectorAll('#ai-mode-capsules [data-copilot-mode]').forEach(btn => {
      const on = btn.dataset.copilotMode === mode;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    const input = $('#ai-copilot-input');
    if (input) input.placeholder = MODE_META[mode].placeholder;
  }

  function switchScope(scope) {
    activeScope = scope;
    document.querySelectorAll('#ai-scope-bar [data-copilot-scope]').forEach(btn => {
      const on = btn.dataset.copilotScope === scope;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }

  async function startTutorForCard(cardId, reason = '') {
    const app = window.SmartNotesApp;
    if (!app) return;
    await app.openNote(Number(cardId) || cardId);
    // Activate right AI tab
    document.querySelector('.notes-ctx-tab[data-ctx-tab="ai"]')?.click();
    switchMode('tutor');
    switchScope('one_hop');
    const note = app.getCurrentNote();
    const prompt = reason
      ? `请以苏格拉底导师模式针对前置薄弱节点「${note?.title || ''}」进行专项辅导（关注点：${reason}），不要直接给最终答案，请用引导式问题带我打通。`
      : `请以苏格拉底导师模式辅导我攻克薄弱知识点「${note?.title || ''}」，先提 2~3 个关键诊断问题。`;
    await sendCopilotMessage(prompt);
  }

  function init() {
    if (window.SmartNotesSnapshot) {
      snapshotManager = window.SmartNotesSnapshot.createManager({
        storage: window.SmartNotesApp?.getStorage?.() || null,
        onRestore: restoreSnapshot,
        onNotify: msg => window.SmartNotesApp?.toast?.(msg),
      });
      snapshotManager.bindDom($('#ai-undo-banner'));
    }

    document.querySelectorAll('#ai-mode-capsules [data-copilot-mode]').forEach(btn => {
      btn.addEventListener('click', () => switchMode(btn.dataset.copilotMode));
    });
    document.querySelectorAll('#ai-scope-bar [data-copilot-scope]').forEach(btn => {
      btn.addEventListener('click', () => switchScope(btn.dataset.copilotScope));
    });

    $('#ai-copilot-form')?.addEventListener('submit', event => {
      event.preventDefault();
      sendCopilotMessage();
    });

    document.querySelectorAll('[data-ai-micro]').forEach(btn => {
      btn.addEventListener('click', () => runMicroAction(btn.dataset.aiMicro));
    });

    $('#ai-micro-preview-close')?.addEventListener('click', closeMicroPreview);
    bindSelectionFloatingBar();
    switchMode('verifier');
    switchScope('current_note');

    // Reflect MOCK_AI status on header badge if enabled
    fetch('/api/ai/status', { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null))
      .then(st => {
        if (st?.mock_ai) {
          const badge = $('#ai-health-badge');
          if (badge) {
            badge.textContent = 'AI · MOCK 离线模式';
            badge.className = 'status good';
          }
        }
      })
      .catch(() => {});
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else setTimeout(init, 0);
  }

  return {
    parseSseBuffer,
    injectCitationBadges,
    collectScopedCards,
    MODE_META,
    init,
    switchMode,
    switchScope,
    sendCopilotMessage,
    runMicroAction,
    startTutorForCard,
    captureCurrentSnapshot,
    getSnapshotManager: () => snapshotManager,
  };
});
