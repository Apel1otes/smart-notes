const test = require('node:test');
const assert = require('node:assert/strict');
const Stem = require('../../smart_notes/frontend/stem-editor.js');
const katex = require('../../smart_notes/frontend/assets/katex/katex.min.js');

test('stem-editor: all 4 STEM templates produce Frontmatter metadata and structured headings', () => {
  const concept = Stem.buildStemTemplate('concept', { domain: '量子力学', mastery: 'unknown' }, 'zh-CN');
  assert.equal(concept.metadata.domain, '量子力学');
  assert.equal(concept.metadata.mastery, 'unknown');
  for (const h of ['精确定义', '直观理解', '核心公式', '关键推导', '适用边界', '典型反例']) {
    assert.ok(concept.content.includes(h), `concept missing ${h}`);
  }
  const parsedConcept = Stem.parseFrontmatter(concept.content);
  assert.equal(parsedConcept.metadata.domain, '量子力学');
  assert.equal(parsedConcept.metadata.mastery, 'unknown');

  const paper = Stem.buildStemTemplate('paper', { authors: 'Einstein', year: '1905', sourceUrl: 'https://example.org' });
  for (const h of ['核心问题', '创新方法', '关键图表', '局限性', '与已有笔记联系']) {
    assert.ok(paper.content.includes(h), `paper missing ${h}`);
  }
  assert.equal(Stem.parseFrontmatter(paper.content).metadata.authors, 'Einstein');

  const exp = Stem.buildStemTemplate('experiment', { date: '2026-12-24', status: 'running' });
  for (const h of ['假设与目标', '参数 / 条件', '原始图像 / 数据', '异常现象', '结论与下一步']) {
    assert.ok(exp.content.includes(h), `experiment missing ${h}`);
  }
  assert.equal(Stem.parseFrontmatter(exp.content).metadata.status, 'running');

  const errRev = Stem.buildStemTemplate('error_review', { errorTags: '量纲错误, 隐含假设', mastery: 'unknown' });
  for (const h of ['原题 / 问题', '错误思路', '卡点原因', '正确突破口', '同类迁移']) {
    assert.ok(errRev.content.includes(h), `error_review missing ${h}`);
  }
  assert.deepEqual(Stem.parseFrontmatter(errRev.content).metadata.errorTags, ['量纲错误', '隐含假设']);
});

test('stem-editor: KaTeX renders inline and display math with STEM macros', () => {
  const inlineHtml = Stem.renderMathWithMacros('\\E[X] \\in \\R, \\norm{v} = \\abs{x}', false, katex);
  assert.ok(inlineHtml.includes('class="katex"'));
  assert.ok(!inlineHtml.includes('math-fallback'));

  const displayHtml = Stem.renderMathWithMacros('\\pdv{\\psi}{t} = \\ket{\\phi}', true, katex);
  assert.ok(displayHtml.includes('katex-display'));
});

test('stem-editor: code highlighter covers Python, C++, JS, LaTeX and escapes HTML safely', () => {
  const py = Stem.highlightCode('def solve(x):\n    # comment\n    return x * 2  # <script>', 'python');
  assert.equal(py.language, 'python');
  assert.ok(py.html.includes('tok-kw'));
  assert.ok(py.html.includes('tok-com'));
  assert.ok(!py.html.includes('<script>'));
  assert.ok(py.html.includes('&lt;script&gt;'));

  const cpp = Stem.highlightCode('std::vector<double> v; // fast', 'cpp');
  assert.equal(cpp.language, 'cpp');
  assert.ok(cpp.html.includes('tok-type'));
  assert.ok(cpp.html.includes('tok-com'));

  const js = Stem.highlightCode('const fn = x => Math.sqrt(x);', 'js');
  assert.equal(js.language, 'javascript');
  assert.ok(js.html.includes('tok-kw'));

  const tex = Stem.highlightCode('\\begin{equation}\\alpha + 1\\end{equation} % eq', 'latex');
  assert.equal(tex.language, 'latex');
  assert.ok(tex.html.includes('tok-cmd'));
  assert.ok(tex.html.includes('tok-com'));
});

test('stem-editor: Callout headers and Frontmatter update work cleanly', () => {
  const thm = Stem.parseCalloutHeader('[!THEOREM] 柯西-施瓦茨不等式');
  assert.equal(thm.type, 'theorem');
  assert.equal(thm.title, '柯西-施瓦茨不等式');

  const updated = Stem.updateFrontmatter('---\nmastery: unknown\ndomain: 数学\n---\nBody text', { mastery: 'mastered' });
  const parsed = Stem.parseFrontmatter(updated);
  assert.equal(parsed.metadata.mastery, 'mastered');
  assert.equal(parsed.metadata.domain, '数学');
  assert.equal(parsed.body, 'Body text');
});
