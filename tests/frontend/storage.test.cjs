const test = require('node:test');
const assert = require('node:assert/strict');
const Storage = require('../../smart_notes/frontend/storage.js');

test('storage: Local-First Card CRUD, biLinks extraction, and version increment', async () => {
  const store = Storage.createStorage({ indexedDB: null, syncEndpoint: '' });
  assert.equal(store.driverKind, 'memory');

  const c1 = await store.saveCard({
    id: 'card_1',
    title: '拉格朗日力学',
    content: '基于 [[最小作用量原理]] 与 [[广义坐标|广义坐标 q]] 推导。',
    tags: ['物理', '力学'],
    templateType: 'concept',
    metadata: { domain: '理论力学', mastery: 'learning' },
  });
  assert.equal(c1.version, 1);
  assert.deepEqual(c1.biLinks, ['最小作用量原理', '广义坐标']);
  assert.equal(c1.metadata.mastery, 'learning');

  const c2 = await store.saveCard({ id: 'card_1', content: '补充 [[哈密顿量]] 变换' });
  assert.equal(c2.version, 2);
  assert.deepEqual(c2.biLinks, ['哈密顿量']);

  const all = await store.listCards();
  assert.equal(all.length, 1);
  assert.equal(all[0].title, '拉格朗日力学');

  await store.deleteCard('card_1');
  assert.equal((await store.listCards()).length, 0);
});

test('storage: decoupled Board references Card by cardId and exports JSON Canvas 1.0 + v3 bundle', async () => {
  const store = Storage.createStorage({ indexedDB: null, syncEndpoint: '' });
  const card = await store.saveCard({
    id: 'c_taylor',
    title: '泰勒展开',
    content: '$$f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(a)}{n!}(x-a)^n$$',
    metadata: { domain: '微积分', mastery: 'mastered' },
  });
  await store.saveBoard({
    id: 'b_calc',
    title: '微积分推演板',
    nodes: [
      { id: 'n1', kind: 'card', cardId: card.id, x: 100, y: 120, width: 260, height: 150 },
      { id: 'n2', kind: 'text', text: '高阶余项估计', x: 420, y: 120, width: 180, height: 60 },
    ],
    frames: [
      { id: 'f1', title: '级数近似区', x: 60, y: 80, width: 600, height: 260, color: '#2563eb' },
    ],
    edges: [
      { id: 'e1', sourceNodeId: 'n1', targetNodeId: 'n2', sourceCardId: card.id, type: 'derives', label: '拉格朗日余项' },
    ],
  });

  const bundle = await store.exportBundle();
  assert.equal(bundle.format, 'smart-notes-bundle');
  assert.equal(bundle.version, 3);
  assert.equal(bundle.cards.length, 1);
  assert.equal(bundle.boards.length, 1);
  assert.ok(bundle.jsonCanvas.b_calc);
  assert.equal(bundle.jsonCanvas.b_calc.nodes.some(n => n.type === 'group' && n.label === '级数近似区'), true);
  assert.equal(bundle.jsonCanvas.b_calc.nodes.some(n => n.type === 'file' && n.cardId === 'c_taylor'), true);
  assert.equal(bundle.jsonCanvas.b_calc.edges[0].edgeType, 'derives');

  // Roundtrip import into a clean store
  const store2 = Storage.createStorage({ indexedDB: null, syncEndpoint: '' });
  const imported = await store2.importBundle(bundle);
  assert.equal(imported.cards.length, 1);
  assert.equal(imported.boards.length, 1);

  // Also test standalone JSON Canvas 1.0 import
  const canvasOnly = await store2.importBundle({
    nodes: [{ id: 'jc1', type: 'text', text: 'Hello Canvas', x: 0, y: 0, width: 100, height: 50 }],
    edges: [],
  });
  assert.equal(canvasOnly.cards.length, 1);
  assert.equal(canvasOnly.cards[0].editorMode, 'whiteboard');
});

test('storage: snapshots keep rolling history and support popLatestSnapshot for AI undo', async () => {
  const store = Storage.createStorage({ indexedDB: null, syncEndpoint: '' });
  await store.saveSnapshot({
    actor: 'ai',
    actionLabel: '公式规整',
    targetType: 'card',
    targetId: 'c1',
    beforeState: { content: 'old formula' },
  });
  await store.saveSnapshot({
    actor: 'ai',
    actionLabel: '反例补充',
    targetType: 'card',
    targetId: 'c1',
    beforeState: { content: 'newer formula' },
  });
  const list = await store.listSnapshots();
  assert.equal(list.length, 2);
  const popped = await store.popLatestSnapshot('c1');
  assert.ok(popped);
  assert.equal(popped.beforeState.content, 'newer formula');
  assert.equal((await store.listSnapshots()).length, 1);
});

test('storage: exportCardMarkdown emits Frontmatter when absent', () => {
  const store = Storage.createStorage({ indexedDB: null, syncEndpoint: '' });
  const md = store.exportCardMarkdown({
    id: 'x',
    title: '麦克斯韦方程组',
    content: '## 核心公式\n$$\\nabla \\cdot \\mathbf{E} = \\rho / \\varepsilon_0$$',
    templateType: 'concept',
    tags: ['电磁学'],
    metadata: { domain: '物理', mastery: 'mastered' },
  });
  assert.match(md, /^---\n/);
  assert.match(md, /domain: 物理/);
  assert.match(md, /mastery: mastered/);
});
