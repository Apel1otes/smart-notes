/* =====================================================================
   Smart Notes · AI Write-Back Snapshot & One-Click Undo (snapshot-undo.js)
   Saves a lightweight JSON snapshot before every AI mutation to note
   content or whiteboard state, and provides one-click / Ctrl+Z rollback.
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartNotesSnapshot = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function createManager(options = {}) {
    let storage = options.storage || null;
    let restoreHandler = options.onRestore || (async () => {});
    let notify = options.onNotify || (() => {});
    let bannerEl = options.bannerEl || null;
    let latestSnap = null;

    function updateBanner() {
      if (!bannerEl) return;
      if (!latestSnap) {
        bannerEl.hidden = true;
        return;
      }
      const labelNode = bannerEl.querySelector('[data-undo-label]');
      if (labelNode) {
        labelNode.textContent = `已应用 AI 修改：${latestSnap.actionLabel || '写回'}`;
      }
      bannerEl.hidden = false;
    }

    async function capture({ actionLabel = 'AI 修改', targetType = 'card', targetId = '', beforeState }) {
      const stateCopy = JSON.parse(JSON.stringify(beforeState));
      if (storage && typeof storage.saveSnapshot === 'function') {
        latestSnap = await storage.saveSnapshot({
          actor: 'ai',
          actionLabel,
          targetType,
          targetId: String(targetId ?? ''),
          beforeState: stateCopy,
        });
      } else {
        latestSnap = {
          id: `mem_snap_${Date.now()}`,
          timestamp: new Date().toISOString(),
          actor: 'ai',
          actionLabel,
          targetType,
          targetId: String(targetId ?? ''),
          beforeState: stateCopy,
        };
      }
      updateBanner();
      return latestSnap;
    }

    async function undoLatest(targetId = null) {
      let snap = null;
      if (storage && typeof storage.popLatestSnapshot === 'function') {
        snap = await storage.popLatestSnapshot(targetId);
      } else if (latestSnap && (targetId === null || String(latestSnap.targetId) === String(targetId))) {
        snap = latestSnap;
      }
      if (!snap) {
        latestSnap = null;
        updateBanner();
        return null;
      }
      await restoreHandler(snap);
      if (storage && typeof storage.listSnapshots === 'function') {
        const remaining = await storage.listSnapshots();
        latestSnap = remaining[0] || null;
      } else {
        latestSnap = null;
      }
      updateBanner();
      notify(`已撤回 AI 修改：${snap.actionLabel || ''}`);
      return snap;
    }

    function bindDom(el) {
      bannerEl = el;
      if (!bannerEl) return;
      bannerEl.querySelector('[data-undo-trigger]')?.addEventListener('click', () => {
        undoLatest().catch(() => {});
      });
      bannerEl.querySelector('[data-undo-dismiss]')?.addEventListener('click', () => {
        bannerEl.hidden = true;
      });
      document.addEventListener('keydown', event => {
        if (!latestSnap || !bannerEl || bannerEl.hidden) return;
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
        if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
          event.preventDefault();
          undoLatest().catch(() => {});
        }
      });
    }

    return {
      setStorage: s => { storage = s; },
      setRestoreHandler: fn => { restoreHandler = fn; },
      setNotifier: fn => { notify = fn; },
      getLatest: () => latestSnap,
      capture,
      undoLatest,
      bindDom,
    };
  }

  return { createManager };
});
