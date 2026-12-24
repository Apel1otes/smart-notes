const test = require('node:test');
const assert = require('node:assert/strict');
const Topo = require('../../smart_notes/frontend/board-topology.js');
const Storage = require('../../smart_notes/frontend/storage.js');
const Snapshot = require('../../smart_notes/frontend/snapshot-undo.js');

test('phase2: atomic Card Single-Source-of-Truth syncs live across multiple whiteboards', () => {
  const cards = new Map([
    ['c1', { id: 'c1', title: '欧拉公式', content: '---\ndomain: 复分析\nmastery: learning\n---\ne^{i\\pi}+1=0', metadata: { domain: '复分析', mastery: 'learning' } }],
  ]);
  const boardA = { id: 'bA', nodes: [{ id: 'nA1', kind: 'card', cardId: 'c1', x: 10, y: 20, width: 240, height: 130 }] };
  const boardB = { id: 'bB', nodes: [{ id: 'nB1', kind: 'card', cardId: 'c1', x: 80, y: 90, width: 240, height: 130 }] };

  assert.deepEqual(Topo.findBoardsReferencingCard('c1', [boardA, boardB]), ['bA', 'bB']);
  assert.equal(Topo.resolveCardNode(boardA.nodes[0], cards).mastery, 'learning');

  // Mutate the atomic Card once -> BOTH boards immediately resolve the updated content & mastery
  cards.set('c1', {
    id: 'c1',
    title: '欧拉公式（已修订）',
    content: '---\ndomain: 复分析\nmastery: mastered\n---\n由泰勒级数展开证明。',
    metadata: { domain: '复分析', mastery: 'mastered' },
  });
  const resA = Topo.resolveCardNode(boardA.nodes[0], cards);
  const resB = Topo.resolveCardNode(boardB.nodes[0], cards);
  assert.equal(resA.title, '欧拉公式（已修订）');
  assert.equal(resB.mastery, 'mastered');
  assert.ok(resB.excerpt.includes('泰勒级数'));
});

test('phase2: smart alignment snap aligns within threshold and emits guides', () => {
  const res = Topo.computeSnapAlignment(
    { x: 105, y: 196, width: 200, height: 100 },
    [{ x: 100, y: 200, width: 200, height: 100 }],
    8
  );
  assert.equal(res.x, 100);
  assert.equal(res.y, 200);
  assert.equal(res.guides.length, 2);
});

test('phase2: Frame spatial + topological Markdown export and topology serialization', () => {
  const cards = new Map([
    ['c1', { id: 'c1', title: '泰勒展开', content: '多项式逼近', metadata: { mastery: 'mastered' } }],
    ['c2', { id: 'c2', title: '欧拉公式', content: '复指数关系', metadata: { mastery: 'learning' } }],
    ['c3', { id: 'c3', title: '傅里叶级数', content: '周期函数分解', metadata: { mastery: 'unknown' } }],
  ]);
  const frame = { id: 'f1', title: '复分析主线', x: 0, y: 0, width: 800, height: 400 };
  // Put c2 visually to the left of c1, yet c1 derives c2 -> topological order MUST place c1 before c2!
  const nodes = [
    { id: 'n2', kind: 'card', cardId: 'c2', frameId: 'f1', x: 50, y: 80, width: 200, height: 120 },
    { id: 'n1', kind: 'card', cardId: 'c1', frameId: 'f1', x: 320, y: 80, width: 200, height: 120 },
    { id: 'n3', kind: 'card', cardId: 'c3', frameId: 'f1', x: 560, y: 80, width: 200, height: 120 },
  ];
  const edges = [
    { id: 'e1', sourceNodeId: 'n1', targetNodeId: 'n2', sourceCardId: 'c1', targetCardId: 'c2', type: 'derives', label: '令 x=iθ' },
    { id: 'e2', sourceNodeId: 'n2', targetNodeId: 'n3', sourceCardId: 'c2', targetCardId: 'c3', type: 'evidences', label: '正交基验证' },
  ];

  const md = Topo.exportFrameToMarkdown(frame, nodes, edges, cards);
  assert.ok(md.includes('# 复分析主线'));
  assert.ok(md.indexOf('## 泰勒展开') < md.indexOf('## 欧拉公式'));
  assert.ok(md.includes('令 x=iθ'));

  const serialized = Topo.serializeSelectionTopology({ frame, selectedNodes: nodes, allNodes: nodes, edges, cardsById: cards });
  assert.equal(serialized.frame_title, '复分析主线');
  assert.ok(serialized.text.includes('泰勒展开 --[derives: 令 x=iθ]--> 欧拉公式'));
  assert.ok(serialized.text.includes('欧拉公式 --[evidences: 正交基验证]--> 傅里叶级数'));
});

test('phase2: Canvas-Aware AI write-back plans card, typed child edge, and Frame with snapshot rollback', async () => {
  const store = Storage.createStorage({ indexedDB: null, syncEndpoint: '' });
  let boardState = {
    nodes: [{ id: 'n_root', kind: 'card', cardId: '10', x: 100, y: 100, width: 240, height: 130 }],
    frames: [],
    edges: [],
  };
  const mgr = Snapshot.createManager({
    storage: store,
    onRestore: async snap => { boardState = snap.beforeState; },
  });

  // 1) Child write-back with 'conflicts' edge
  await mgr.capture({ actionLabel: 'AI 写回反例节点', targetType: 'board', targetId: 'b1', beforeState: boardState });
  const childPlan = Topo.planAiWriteback({
    kind: 'child',
    edgeType: 'conflicts',
    anchorNode: boardState.nodes[0],
    existingNodes: boardState.nodes,
    createdCards: [{ id: '21', title: '反例卡片' }],
  });
  boardState = {
    nodes: [...boardState.nodes, ...childPlan.newNodes],
    frames: boardState.frames,
    edges: [...boardState.edges, ...childPlan.newEdges],
  };
  assert.equal(boardState.nodes.length, 2);
  assert.equal(boardState.edges[0].type, 'conflicts');
  assert.equal(boardState.edges[0].targetCardId, '21');

  // Rollback restores exact pre-AI whiteboard state
  await mgr.undoLatest('b1');
  assert.equal(boardState.nodes.length, 1);
  assert.equal(boardState.edges.length, 0);

  // 2) Frame write-back splits multi-step markdown into connected cards inside a new Frame
  const steps = Topo.splitReplyIntoSteps('## 步骤一\n定义变量\n## 步骤二\n变分求极值\n## 步骤三\n边界验证');
  assert.equal(steps.length, 3);
  const framePlan = Topo.planAiWriteback({
    kind: 'frame',
    existingNodes: boardState.nodes,
    createdCards: steps.map((s, i) => ({ id: String(30 + i), title: s.title })),
    frameTitle: 'AI 推导拆解',
  });
  assert.ok(framePlan.newFrame);
  assert.equal(framePlan.newNodes.length, 3);
  assert.equal(framePlan.newEdges.length, 2);
  assert.equal(framePlan.newNodes[0].frameId, framePlan.newFrame.id);
});

test('phase2: 1~2 hop directed knowledge dependency radar & Unlinked Mentions', () => {
  const cards = [
    { id: '1', title: '极限定义', content: 'ε-δ 语言', metadata: { mastery: 'unknown' }, biLinks: [] },
    { id: '2', title: '导数定义', content: '基于 [[极限定义]] 构造差商极限', metadata: { mastery: 'learning' }, biLinks: ['极限定义'] },
    { id: '3', title: '泰勒定理', content: '使用导数定义和拉格朗日中值定理推出多项式展开。', metadata: { mastery: 'mastered' }, biLinks: [] },
    { id: '4', title: '牛顿迭代法', content: '由 [[泰勒定理]] 一阶线性化得到', metadata: { mastery: 'learning' }, biLinks: ['泰勒定理'] },
    { id: '5', title: '拉格朗日中值定理', content: '存在中值点 ξ', metadata: { mastery: 'mastered' }, biLinks: [] },
  ];
  const edges = [
    { sourceCardId: '3', targetCardId: '2', type: 'depends_on', label: '高阶导数' },
  ];

  const graph = Topo.buildLocalDependencyGraph('3', cards, edges, 2);
  const byId = new Map(graph.nodes.map(n => [n.cardId, n]));
  assert.equal(byId.get('3').role, 'center');
  assert.equal(byId.get('2').role, 'upstream');
  assert.equal(byId.get('2').hop, 1);
  assert.equal(byId.get('1').role, 'upstream');
  assert.equal(byId.get('1').hop, 2);
  assert.equal(byId.get('4').role, 'downstream');
  assert.equal(byId.get('4').hop, 1);

  // Weak prerequisites should flag both '1' (unknown) and '2' (learning)
  assert.deepEqual(graph.weakPrerequisites.map(n => n.cardId).sort(), ['1', '2']);

  // Unlinked Mentions on card '3' should catch '导数定义' and '拉格朗日中值定理'
  const mentions = Topo.findUnlinkedMentions(cards[2], cards);
  const titles = mentions.map(m => m.title);
  assert.ok(titles.includes('拉格朗日中值定理'));
  assert.ok(titles.includes('导数定义'));

  const linked = Topo.linkFirstMention('---\nmastery: mastered\n---\n使用拉格朗日中值定理推出。', '拉格朗日中值定理');
  assert.ok(linked.includes('[[拉格朗日中值定理]]'));
  assert.ok(linked.startsWith('---\nmastery: mastered\n---'));
});

test('phase2: tag-driven knowledge dependency radar links shared-tag peers and supports tag cluster mode', () => {
  const cards = [
    { id: '1', title: '波函数诠释', content: '概率幅', tags: ['量子力学', '基础概念'], metadata: { mastery: 'unknown' }, biLinks: [] },
    { id: '2', title: '薛定谔方程', content: '定态与含时方程', tags: ['量子力学'], metadata: { mastery: 'learning' }, biLinks: [] },
    { id: '3', title: '不确定性原理', content: 'ΔxΔp >= ħ/2', tags: ['量子力学'], metadata: { mastery: 'mastered' }, biLinks: [] },
    { id: '4', title: '卡诺循环', content: '热机效率', tags: ['热力学'], metadata: { mastery: 'mastered' }, biLinks: [] },
  ];

  const clusters = Topo.buildTagClusters(cards);
  const qm = clusters.find(c => c.tag === '量子力学');
  assert.ok(qm);
  assert.equal(qm.count, 3);
  assert.equal(qm.mastered, 1);
  assert.equal(qm.learning, 1);
  assert.equal(qm.unknown, 1);

  // Local mode around card '2' auto-links shared-tag peers '1' and '3', excluding '4'
  const local = Topo.buildLocalDependencyGraph('2', cards, [], 2);
  const peerIds = local.nodes.filter(n => n.role === 'tag_peer').map(n => n.cardId).sort();
  assert.deepEqual(peerIds, ['1', '3']);
  assert.ok(local.edges.every(e => e.type === 'tag'));
  assert.deepEqual(local.weakTagPeers.map(n => n.cardId), ['1']);

  // Tag cluster mode works even without a selected center card
  const tagGraph = Topo.buildLocalDependencyGraph(null, cards, [], 2, { filterTag: '量子力学' });
  assert.equal(tagGraph.activeTag, '量子力学');
  assert.deepEqual(tagGraph.nodes.map(n => n.cardId).sort(), ['1', '2', '3']);
});
