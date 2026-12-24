/* =====================================================================
   Smart Notes · Local-First Storage Layer (storage.js)
   - IndexedDB primary persistence ('smart-notes-workbench' v1)
   - Decoupled Single-Source-of-Truth stores:
     cards, boards, edges, categories, snapshots, blobs, meta
   - Standard Markdown + JSON Canvas 1.0 + smart-notes-bundle v3 export/import
   - Optional Backend SyncAdapter (/api/notes/*) with graceful offline fallback
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartNotesStorage = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DB_NAME = 'smart-notes-workbench';
  const DB_VERSION = 1;
  const STORES = ['cards', 'boards', 'edges', 'categories', 'snapshots', 'blobs', 'meta'];

  const WIKI_RE = /\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]/g;

  function nowIso() {
    return new Date().toISOString();
  }

  function makeId(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function extractBiLinks(text) {
    const out = [];
    if (!text) return out;
    let m;
    WIKI_RE.lastIndex = 0;
    while ((m = WIKI_RE.exec(text)) !== null) {
      const title = m[1].trim();
      if (title && !out.includes(title)) out.push(title);
    }
    return out;
  }

  function buildPlainTextIndex(title, content, extraTexts = []) {
    const joined = [content || '', ...extraTexts].join('\n');
    const cleaned = joined
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/^---[\r\n][\s\S]*?[\r\n]---/m, ' ')
      .replace(WIKI_RE, (_m, target, alias) => alias || target)
      .replace(/[#>*`_\-\[\]()!]+/g, ' ');
    return `${title || ''} ${cleaned}`.replace(/\s+/g, ' ').trim().slice(0, 50000);
  }

  function normalizeCard(raw) {
    const now = nowIso();
    const content = typeof raw.content === 'string'
      ? raw.content
      : (raw.hybridData && typeof raw.hybridData.markdown === 'string' ? raw.hybridData.markdown : '');
    const editorMode = raw.editorMode === 'whiteboard' ? 'whiteboard' : 'hybrid';
    const hybridData = raw.hybridData && typeof raw.hybridData === 'object'
      ? {
          markdown: typeof raw.hybridData.markdown === 'string' ? raw.hybridData.markdown : content,
          floatingObjects: Array.isArray(raw.hybridData.floatingObjects) ? raw.hybridData.floatingObjects : [],
        }
      : { markdown: content, floatingObjects: [] };
    const whiteboardData = raw.whiteboardData && typeof raw.whiteboardData === 'object'
      ? raw.whiteboardData
      : (editorMode === 'whiteboard' ? { elements: [], appState: { panX: 0, panY: 0, zoom: 1 }, files: {}, frames: [], edges: [] } : null);
    const floatingTexts = (hybridData.floatingObjects || []).map(o => o && o.text).filter(Boolean);
    const wbTexts = whiteboardData && Array.isArray(whiteboardData.elements)
      ? whiteboardData.elements.map(e => e && e.text).filter(Boolean)
      : [];
    const biLinks = extractBiLinks([content, ...floatingTexts, ...wbTexts].join('\n'));
    return {
      id: raw.id !== undefined && raw.id !== null ? raw.id : makeId('card'),
      title: String(raw.title || '未命名笔记').trim().slice(0, 200) || '未命名笔记',
      content,
      summary: raw.summary ?? null,
      tags: Array.isArray(raw.tags) ? [...new Set(raw.tags.map(t => String(t).trim()).filter(Boolean))] : [],
      pinned: !!raw.pinned,
      group: raw.group ?? null,
      categoryId: raw.categoryId ?? null,
      notebookId: raw.notebookId ?? null,
      notebookName: raw.notebookName ?? null,
      sectionName: raw.sectionName ?? null,
      editorMode,
      templateType: raw.templateType || 'blank',
      metadata: raw.metadata && typeof raw.metadata === 'object' ? { ...raw.metadata } : {},
      hybridData,
      whiteboardData,
      boardId: raw.boardId ?? (editorMode === 'whiteboard' ? `board_${raw.id ?? ''}` : null),
      biLinks,
      plainTextIndex: raw.plainTextIndex || buildPlainTextIndex(raw.title, content, [...floatingTexts, ...wbTexts]),
      created_at: raw.created_at || raw.createdAt || now,
      updated_at: raw.updated_at || raw.updatedAt || now,
      version: Number(raw.version) || 1,
    };
  }

  /* ---------- In-Memory Driver (fallback + Node.js unit testing) ---------- */
  function createMemoryDriver() {
    const tables = {};
    for (const s of STORES) tables[s] = new Map();
    return {
      kind: 'memory',
      async getAll(store) {
        return [...tables[store].values()].map(v => JSON.parse(JSON.stringify(v)));
      },
      async get(store, key) {
        const v = tables[store].get(String(key));
        return v === undefined ? null : JSON.parse(JSON.stringify(v));
      },
      async put(store, value) {
        const key = String(value.id ?? value.key);
        tables[store].set(key, JSON.parse(JSON.stringify(value)));
        return value;
      },
      async remove(store, key) {
        return tables[store].delete(String(key));
      },
      async clear(store) {
        tables[store].clear();
      },
    };
  }

  /* ---------- Real Browser IndexedDB Driver ---------- */
  function createIndexedDBDriver(idbFactory) {
    let dbPromise = null;
    function openDb() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve, reject) => {
        const req = idbFactory.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          for (const store of STORES) {
            if (!db.objectStoreNames.contains(store)) {
              const keyPath = store === 'meta' ? 'key' : 'id';
              db.createObjectStore(store, { keyPath });
            }
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return dbPromise;
    }

    async function tx(store, mode, fn) {
      const db = await openDb();
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const objectStore = transaction.objectStore(store);
        let result;
        try {
          result = fn(objectStore);
        } catch (err) {
          reject(err);
          return;
        }
        if (result && typeof result.onsuccess !== 'undefined') {
          result.onsuccess = () => resolve(result.result);
          result.onerror = () => reject(result.error);
        } else {
          transaction.oncomplete = () => resolve(result);
          transaction.onerror = () => reject(transaction.error);
        }
      });
    }

    return {
      kind: 'indexeddb',
      async getAll(store) {
        return (await tx(store, 'readonly', os => os.getAll())) || [];
      },
      async get(store, key) {
        const val = await tx(store, 'readonly', os => os.get(key));
        if (val !== undefined) return val;
        // Try numeric vs string key tolerance
        const alt = typeof key === 'number' ? String(key) : Number(key);
        if (!Number.isNaN(alt) && alt !== key) {
          const second = await tx(store, 'readonly', os => os.get(alt));
          return second !== undefined ? second : null;
        }
        return null;
      },
      async put(store, value) {
        await tx(store, 'readwrite', os => os.put(value));
        return value;
      },
      async remove(store, key) {
        await tx(store, 'readwrite', os => os.delete(key));
        const alt = typeof key === 'number' ? String(key) : Number(key);
        if (!Number.isNaN(alt) && alt !== key) {
          await tx(store, 'readwrite', os => os.delete(alt));
        }
        return true;
      },
      async clear(store) {
        await tx(store, 'readwrite', os => os.clear());
      },
    };
  }

  /* ---------- JSON Canvas 1.0 Conversion Helpers ---------- */
  function boardToJsonCanvas(board, cardsById = new Map()) {
    const nodes = [];
    const edges = [];
    const frames = Array.isArray(board.frames) ? board.frames : [];
    for (const f of frames) {
      nodes.push({
        id: f.id,
        type: 'group',
        label: f.title || 'Group',
        x: Math.round(f.x || 0),
        y: Math.round(f.y || 0),
        width: Math.round(f.width || 320),
        height: Math.round(f.height || 240),
        color: f.color || undefined,
      });
    }
    const items = Array.isArray(board.nodes) ? board.nodes : (Array.isArray(board.elements) ? board.elements : []);
    for (const el of items) {
      if (el.kind === 'card' || el.type === 'card') {
        const refCard = cardsById.get(String(el.cardId));
        nodes.push({
          id: el.id,
          type: 'file',
          file: refCard ? `${refCard.title}.md` : `${el.cardId}.md`,
          cardId: el.cardId,
          x: Math.round(el.x || 0),
          y: Math.round(el.y || 0),
          width: Math.round(el.width || 240),
          height: Math.round(el.height || 140),
        });
      } else if (el.kind === 'text' || el.type === 'text') {
        nodes.push({
          id: el.id,
          type: 'text',
          text: el.text || '',
          x: Math.round(el.x || 0),
          y: Math.round(el.y || 0),
          width: Math.round(el.width || 180),
          height: Math.round(el.height || 60),
        });
      } else if (el.kind === 'image' || el.type === 'image') {
        nodes.push({
          id: el.id,
          type: 'link',
          url: el.src || '',
          x: Math.round(el.x || 0),
          y: Math.round(el.y || 0),
          width: Math.round(el.width || 240),
          height: Math.round(el.height || 180),
        });
      }
    }
    const boardEdges = Array.isArray(board.edges) ? board.edges : [];
    for (const e of boardEdges) {
      edges.push({
        id: e.id,
        fromNode: e.sourceNodeId,
        toNode: e.targetNodeId,
        label: e.label ? `[${e.type}] ${e.label}` : `[${e.type || 'derives'}]`,
        edgeType: e.type || 'derives',
        sourceCardId: e.sourceCardId || null,
        targetCardId: e.targetCardId || null,
      });
    }
    return { nodes, edges };
  }

  /* ---------- Storage Engine Factory ---------- */
  function createStorage(options = {}) {
    const idb = options.indexedDB !== undefined
      ? options.indexedDB
      : (typeof indexedDB !== 'undefined' ? indexedDB : null);
    const driver = options.driver || (idb ? createIndexedDBDriver(idb) : createMemoryDriver());
    const syncEndpoint = options.syncEndpoint !== undefined ? options.syncEndpoint : '/api/notes';
    const fetcher = options.fetch || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    const listeners = new Set();
    let online = false;

    function emit(event, detail) {
      for (const fn of listeners) {
        try { fn(event, detail); } catch (_) { /* ignore listener errors */ }
      }
    }

    async function listCards() {
      const cards = await driver.getAll('cards');
      return cards.sort((a, b) => {
        if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
        return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
      });
    }

    async function getCard(id) {
      return driver.get('cards', id);
    }

    async function saveCard(cardInput) {
      const existing = cardInput.id !== undefined ? await getCard(cardInput.id) : null;
      const merged = normalizeCard({
        ...(existing || {}),
        ...cardInput,
        updated_at: nowIso(),
        version: (existing ? Number(existing.version) || 1 : 0) + 1,
      });
      await driver.put('cards', merged);
      if (merged.editorMode === 'whiteboard' && merged.whiteboardData && Array.isArray(merged.whiteboardData.edges) && merged.id !== undefined && merged.id !== null) {
        await syncBoardEdges(merged.id, merged.whiteboardData.edges);
      }
      emit('card:saved', merged);
      return merged;
    }

    async function deleteCard(id) {
      await driver.remove('cards', id);
      emit('card:deleted', { id });
      return true;
    }

    async function listBoards() {
      return driver.getAll('boards');
    }

    async function getBoard(id) {
      return driver.get('boards', id);
    }

    async function saveBoard(boardInput) {
      const board = {
        id: boardInput.id || makeId('board'),
        ownerCardId: boardInput.ownerCardId ?? null,
        title: boardInput.title || 'Whiteboard',
        viewport: boardInput.viewport || { panX: 0, panY: 0, zoom: 1 },
        nodes: Array.isArray(boardInput.nodes) ? boardInput.nodes : [],
        frames: Array.isArray(boardInput.frames) ? boardInput.frames : [],
        edges: Array.isArray(boardInput.edges) ? boardInput.edges : [],
        updatedAt: nowIso(),
      };
      await driver.put('boards', board);
      emit('board:saved', board);
      return board;
    }

    async function listEdges() {
      return driver.getAll('edges');
    }

    async function saveEdge(edgeInput) {
      const edge = {
        id: edgeInput.id || makeId('edge'),
        boardId: edgeInput.boardId ?? null,
        sourceNodeId: edgeInput.sourceNodeId || '',
        targetNodeId: edgeInput.targetNodeId || '',
        sourceCardId: edgeInput.sourceCardId ?? null,
        targetCardId: edgeInput.targetCardId ?? null,
        type: ['derives', 'depends_on', 'conflicts', 'evidences'].includes(edgeInput.type)
          ? edgeInput.type
          : 'derives',
        label: String(edgeInput.label || '').slice(0, 120),
        createdAt: edgeInput.createdAt || nowIso(),
      };
      await driver.put('edges', edge);
      emit('edge:saved', edge);
      return edge;
    }

    async function deleteEdge(id) {
      await driver.remove('edges', id);
      emit('edge:deleted', { id });
      return true;
    }

    async function syncBoardEdges(boardId, boardEdges) {
      if (boardId === null || boardId === undefined || String(boardId) === '') return [];
      const key = String(boardId);
      const existing = await driver.getAll('edges');
      for (const e of existing) {
        if (String(e.boardId ?? '') === key) {
          await driver.remove('edges', e.id);
        }
      }
      const saved = [];
      for (const raw of Array.isArray(boardEdges) ? boardEdges : []) {
        if (!raw || typeof raw !== 'object') continue;
        const edge = {
          id: raw.id || makeId('edge'),
          boardId: key,
          sourceNodeId: raw.sourceNodeId || '',
          targetNodeId: raw.targetNodeId || '',
          sourceCardId: raw.sourceCardId ?? null,
          targetCardId: raw.targetCardId ?? null,
          type: ['derives', 'depends_on', 'conflicts', 'evidences'].includes(raw.type)
            ? raw.type
            : 'derives',
          label: String(raw.label || '').slice(0, 120),
          createdAt: raw.createdAt || nowIso(),
        };
        await driver.put('edges', edge);
        saved.push(edge);
      }
      emit('edges:synced', { boardId: key, edges: saved });
      return saved;
    }

    async function listCategories() {
      return driver.getAll('categories');
    }

    async function saveCategories(categoriesList) {
      await driver.clear('categories');
      for (const item of categoriesList || []) {
        await driver.put('categories', item);
      }
      emit('categories:saved', categoriesList);
    }

    /* ---------- Snapshots (AI safety & undo) ---------- */
    let snapshotSeq = 0;

    async function saveSnapshot({ actor = 'ai', actionLabel = 'AI 修改', targetType = 'card', targetId = '', beforeState }) {
      snapshotSeq += 1;
      const snap = {
        id: makeId('snap'),
        seq: snapshotSeq,
        timestamp: nowIso(),
        actor,
        actionLabel,
        targetType,
        targetId: String(targetId ?? ''),
        beforeState: JSON.parse(JSON.stringify(beforeState)),
      };
      await driver.put('snapshots', snap);
      // Keep last 30 snapshots
      const all = (await driver.getAll('snapshots')).sort((a, b) =>
        String(a.timestamp).localeCompare(String(b.timestamp)) || ((a.seq || 0) - (b.seq || 0))
      );
      if (all.length > 30) {
        for (const old of all.slice(0, all.length - 30)) {
          await driver.remove('snapshots', old.id);
        }
      }
      emit('snapshot:saved', snap);
      return snap;
    }

    async function listSnapshots() {
      const all = await driver.getAll('snapshots');
      return all.sort((a, b) =>
        String(b.timestamp).localeCompare(String(a.timestamp)) || ((b.seq || 0) - (a.seq || 0))
      );
    }

    async function popLatestSnapshot(targetId = null) {
      const all = await listSnapshots();
      const target = targetId !== null
        ? all.find(s => String(s.targetId) === String(targetId))
        : all[0];
      if (!target) return null;
      await driver.remove('snapshots', target.id);
      emit('snapshot:popped', target);
      return target;
    }

    /* ---------- Blobs (offline image storage) ---------- */
    async function saveBlob(dataUrl, mime = 'image/png') {
      const entry = { id: makeId('blob'), dataUrl, mime, createdAt: nowIso() };
      await driver.put('blobs', entry);
      return entry;
    }

    async function getBlob(id) {
      return driver.get('blobs', id);
    }

    /* ---------- Standard Markdown + JSON Canvas v3 Bundle Export / Import ---------- */
    async function exportBundle(overrideCards = null) {
      const cards = overrideCards ? overrideCards.map(normalizeCard) : await listCards();
      const boards = await listBoards();
      const edges = await listEdges();
      const categories = await listCategories();
      const byId = new Map(cards.map(c => [String(c.id), c]));

      const jsonCanvasByBoard = {};
      for (const b of boards) {
        jsonCanvasByBoard[b.id] = boardToJsonCanvas(b, byId);
      }
      // Also export embedded whiteboardData from whiteboard cards as JSON Canvas views
      for (const c of cards) {
        if (c.editorMode === 'whiteboard' && c.whiteboardData && !jsonCanvasByBoard[`board_${c.id}`]) {
          jsonCanvasByBoard[`board_${c.id}`] = boardToJsonCanvas(
            {
              id: `board_${c.id}`,
              title: c.title,
              nodes: c.whiteboardData.nodes || c.whiteboardData.elements || [],
              frames: c.whiteboardData.frames || [],
              edges: c.whiteboardData.edges || [],
            },
            byId
          );
        }
      }

      return {
        app: 'smart-notes',
        format: 'smart-notes-bundle',
        version: 3,
        exported_at: nowIso(),
        categories,
        cards,
        notes: cards.map(c => ({
          id: c.id,
          title: c.title,
          content: c.content,
          tags: c.tags,
          pinned: c.pinned,
          group: c.group,
          templateType: c.templateType,
          metadata: c.metadata,
          editorMode: c.editorMode,
          hybridData: c.hybridData,
          whiteboardData: c.whiteboardData,
        })),
        boards,
        edges,
        jsonCanvas: jsonCanvasByBoard,
      };
    }

    async function importBundle(parsed) {
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('无效的数据包格式');
      }
      const importedCards = [];
      // Support JSON Canvas 1.0 standalone (.canvas) file: { nodes: [...], edges: [...] }
      if (Array.isArray(parsed.nodes) && !Array.isArray(parsed.cards) && !Array.isArray(parsed.notes)) {
        const wbElements = parsed.nodes.map(n => ({
          id: n.id || makeId('wb'),
          type: n.type === 'text' ? 'text' : 'rect',
          x: Number(n.x) || 0,
          y: Number(n.y) || 0,
          width: Number(n.width) || 220,
          height: Number(n.height) || 100,
          text: n.text || n.label || n.file || '',
          color: n.color || '#1e293b',
        }));
        const card = await saveCard({
          title: parsed.title || '导入的 JSON Canvas',
          editorMode: 'whiteboard',
          whiteboardData: {
            elements: wbElements,
            frames: [],
            edges: (parsed.edges || []).map(e => ({
              id: e.id || makeId('edge'),
              sourceNodeId: e.fromNode,
              targetNodeId: e.toNode,
              type: e.edgeType || 'derives',
              label: e.label || '',
            })),
            appState: { panX: 0, panY: 0, zoom: 1 },
            files: {},
          },
        });
        importedCards.push(card);
        return { cards: importedCards, boards: [], edges: [] };
      }

      const rawCards = Array.isArray(parsed)
        ? parsed
        : (Array.isArray(parsed.cards) ? parsed.cards : (Array.isArray(parsed.notes) ? parsed.notes : []));
      for (const item of rawCards) {
        if (!item || typeof item.title !== 'string') continue;
        const saved = await saveCard(item);
        importedCards.push(saved);
      }
      const importedBoards = [];
      if (Array.isArray(parsed.boards)) {
        for (const b of parsed.boards) {
          if (b && typeof b === 'object') importedBoards.push(await saveBoard(b));
        }
      }
      const importedEdges = [];
      if (Array.isArray(parsed.edges)) {
        for (const e of parsed.edges) {
          if (e && typeof e === 'object') importedEdges.push(await saveEdge(e));
        }
      }
      return { cards: importedCards, boards: importedBoards, edges: importedEdges };
    }

    function exportCardMarkdown(card) {
      const normalized = normalizeCard(card);
      const body = normalized.content || '';
      if (/^---[\r\n]/.test(body)) return body;
      const lines = ['---', `title: ${JSON.stringify(normalized.title)}`];
      if (normalized.templateType && normalized.templateType !== 'blank') {
        lines.push(`template: ${normalized.templateType}`);
      }
      if (normalized.tags.length) {
        lines.push(`tags: [${normalized.tags.map(t => JSON.stringify(t)).join(', ')}]`);
      }
      for (const [k, v] of Object.entries(normalized.metadata || {})) {
        if (v !== undefined && v !== null && v !== '') {
          lines.push(`${k}: ${Array.isArray(v) ? JSON.stringify(v) : v}`);
        }
      }
      lines.push('---', '');
      return lines.join('\n') + body;
    }

    /* ---------- Optional Backend Mirror / Sync Adapter ---------- */
    async function syncFromBackend(remoteNotes) {
      const list = Array.isArray(remoteNotes) ? remoteNotes : [];
      for (const note of list) {
        const card = normalizeCard(note);
        await driver.put('cards', card);
        if (card.editorMode === 'whiteboard' && card.whiteboardData && Array.isArray(card.whiteboardData.edges) && card.id !== undefined && card.id !== null) {
          await syncBoardEdges(card.id, card.whiteboardData.edges);
        }
      }
      online = true;
      await driver.put('meta', { key: 'lastSyncAt', value: nowIso() });
      emit('sync:status', { online: true, count: list.length });
      return list.length;
    }

    async function checkBackendSync() {
      if (!fetcher || !syncEndpoint) return false;
      try {
        const res = await fetcher('/api/health', { cache: 'no-store' });
        online = res.ok;
      } catch (_) {
        online = false;
      }
      emit('sync:status', { online });
      return online;
    }

    function subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }

    return {
      driverKind: driver.kind,
      isOnline: () => online,
      subscribe,
      listCards,
      getCard,
      saveCard,
      deleteCard,
      listBoards,
      getBoard,
      saveBoard,
      listEdges,
      saveEdge,
      deleteEdge,
      syncBoardEdges,
      listCategories,
      saveCategories,
      saveSnapshot,
      listSnapshots,
      popLatestSnapshot,
      saveBlob,
      getBlob,
      exportBundle,
      importBundle,
      exportCardMarkdown,
      syncFromBackend,
      checkBackendSync,
    };
  }

  return {
    DB_NAME,
    DB_VERSION,
    STORES,
    createStorage,
    createMemoryDriver,
    normalizeCard,
    extractBiLinks,
    buildPlainTextIndex,
    boardToJsonCanvas,
  };
});
