const test = require('node:test');
const assert = require('node:assert/strict');
const Copilot = require('../../smart_notes/frontend/ai-copilot.js');
const Snapshot = require('../../smart_notes/frontend/snapshot-undo.js');
const Storage = require('../../smart_notes/frontend/storage.js');

test('copilot: parseSseBuffer handles partial chunks and multiple SSE events', () => {
  const part1 = 'event: citations\ndata: {"citations":[{"index":1,"card_id":"5"}]}\n\nevent: del';
  const r1 = Copilot.parseSseBuffer(part1);
  assert.equal(r1.events.length, 1);
  assert.equal(r1.events[0].event, 'citations');
  assert.equal(r1.events[0].data.citations[0].card_id, '5');

  const part2 = r1.remainder + 'ta\ndata: {"text":"推导有效 [1]"}\n\n';
  const r2 = Copilot.parseSseBuffer(part2);
  assert.equal(r2.events.length, 1);
  assert.equal(r2.events[0].event, 'delta');
  assert.equal(r2.events[0].data.text, '推导有效 [1]');
  assert.equal(r2.remainder, '');
});

test('copilot: injectCitationBadges converts [1][2] into clickable buttons while protecting <code>', () => {
  const citations = [
    { index: 1, card_id: '10', node_id: 'n1', title: '定理A', paragraph_index: 2, excerpt: '边界条件' },
    { index: 2, card_id: '11', node_id: '', title: '定理B', paragraph_index: 0, excerpt: '反例' },
  ];
  const html = '<p>由 [1] 与 [2] 可知，数组 <code>arr[1]</code> 且忽略 [9]。</p>';
  const out = Copilot.injectCitationBadges(html, citations);
  assert.ok(out.includes('class="ai-cite-badge" data-cite-index="1" data-card-id="10" data-node-id="n1" data-para-idx="2"'));
  assert.ok(out.includes('class="ai-cite-badge" data-cite-index="2" data-card-id="11"'));
  assert.ok(out.includes('<code>arr[1]</code>'), 'should not rewrite code spans');
  assert.ok(out.includes('[9]'), 'should leave unknown citation index untouched');
});

test('copilot: collectScopedCards respects current_note, board_selection, notebook, and one_hop', () => {
  const n1 = { id: 1, title: '主定理', content: '依赖 [[引理1]]', notebookId: 100, biLinks: ['引理1'] };
  const n2 = { id: 2, title: '引理1', content: '基础性质', notebookId: 100, biLinks: [] };
  const n3 = { id: 3, title: '推论A', content: '引用 [[主定理]]', notebookId: 200, biLinks: ['主定理'] };
  const n4 = { id: 4, title: '无关笔记', content: '其它内容', notebookId: 300, biLinks: [] };
  const allNotes = [n1, n2, n3, n4];

  const cur = Copilot.collectScopedCards('current_note', { activeNote: n1, allNotes });
  assert.deepEqual(cur.map(c => c.card_id), ['1']);

  const nb = Copilot.collectScopedCards('notebook', { activeNote: n1, allNotes });
  assert.deepEqual(nb.map(c => c.card_id).sort(), ['1', '2']);

  const hop = Copilot.collectScopedCards('one_hop', { activeNote: n1, allNotes });
  assert.deepEqual(hop.map(c => c.card_id).sort(), ['1', '2', '3']);

  const board = Copilot.collectScopedCards('board_selection', {
    activeNote: n1,
    allNotes,
    whiteboardNodes: [{ id: 'wb_n2', cardId: '2' }, { id: 'wb_n4', cardId: '4' }],
  });
  assert.deepEqual(board.map(c => c.card_id).sort(), ['2', '4']);
  assert.equal(board[0].node_id, 'wb_n2');
});

test('snapshot-undo: auto-snapshot captures state before AI mutation and restores cleanly on undo', async () => {
  const store = Storage.createStorage({ indexedDB: null, syncEndpoint: '' });
  let docState = { content: '原始推导公式' };
  const restored = [];

  const mgr = Snapshot.createManager({
    storage: store,
    onRestore: async snap => {
      docState = snap.beforeState;
      restored.push(snap.actionLabel);
    },
  });

  await mgr.capture({ actionLabel: '公式规整', targetType: 'card', targetId: '1', beforeState: { ...docState } });
  docState.content = 'AI 改写后的公式 1';

  await mgr.capture({ actionLabel: '反例质疑', targetType: 'card', targetId: '1', beforeState: { ...docState } });
  docState.content = 'AI 改写后的公式 2';

  await mgr.undoLatest('1');
  assert.equal(docState.content, 'AI 改写后的公式 1');

  await mgr.undoLatest('1');
  assert.equal(docState.content, '原始推导公式');
  assert.deepEqual(restored, ['反例质疑', '公式规整']);
});
