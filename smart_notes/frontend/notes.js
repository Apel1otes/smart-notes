const language = localStorage.getItem('smart-notes-lang') === 'en' ? 'en' : 'zh-CN';
const text = language === 'en' ? {
  heading: 'Smart Notes', ask: 'Chat with notes',
  search: 'Search notes…', create: '＋ New', empty: 'No notes yet. Click New to start.',
  titlePlaceholder: 'Note title…', contentPlaceholder: 'Write something… use [[Title]] to link notes, $x$ or $$x$$ for LaTeX.',
  preview: 'Preview', edit: 'Edit', pin: 'Pin', unpin: 'Unpin', save: 'Save', delete: 'Delete', confirmDelete: 'Delete this note?',
  none: 'No note selected', saved: 'Saved', savedAt: 'Last saved', unsaved: 'Unsaved changes', saving: 'Saving…',
  summary: 'Summary', tags: 'Tags', links: 'Links', backlinks: 'Backlinks', related: 'AI related notes',
  expand: 'AI expand / continue', expandPlaceholder: 'Optional instruction, e.g. "add an example"', expandRun: 'Generate & insert',
  scan: 'Scan handwriting', scanning: 'Recognizing handwriting…', scanDone: 'Recognition inserted', scanNoNote: 'Select or create a note first', scanFailed: 'Recognition failed: ',
  organize: 'AI organize', organizing: 'Organizing…', organizeRun: 'Generate tidy draft', organizeReady: 'Tidy draft ready', organizeEmpty: 'Nothing to organize yet', organizePlaceholder: 'Optional: how to organize, e.g. "group by topic, use lists"',
  organizeReplace: 'Replace content', organizeAppend: 'Append to end', organizeDiscard: 'Discard',
  aiSummary: 'AI summary', aiTags: 'AI tags', aiRelated: 'AI related', a11ySummary: 'AI summarize',
  askPlaceholder: 'Ask something, e.g. "what review methods did I note?"', send: 'Send',
  generating: 'Generating…', thinking: 'Thinking…', failed: 'Failed: ', aiFailed: 'AI unavailable: ',
  linkMissing: 'not created yet', akiRelatedEmpty: 'No related notes yet.',
  draw: 'Draw', drawInsert: 'Insert into note', drawInserted: 'Drawing inserted', drawNoNote: 'Select or create a note first',
  drawClearConfirm: 'Clear all objects on the board?', drawInvalidFunction: 'Invalid function: ',
  drawHint: 'Scroll to zoom · drag empty space to pan · snaps to grid/points/curves · Move: drag a point or click to select',
  drawToolLabels: {move: 'Move', point: 'Point', segment: 'Segment', line: 'Line', circle: 'Circle', polygon: 'Polygon', midpoint: 'Midpoint', parallel: 'Parallel', perpendicular: 'Perpendicular', intersect: 'Intersection', vertex: 'Vertex', focus: 'Focus', inflection: 'Inflection', tangent: 'Tangent', directrix: 'Directrix', arrow: 'Arrow', rect: 'Rectangle', ellipse: 'Ellipse', triangle: 'Triangle', pen: 'Pen', highlighter: 'Highlighter', pencil: 'Pencil', eraser: 'Eraser', lasso: 'Lasso'},
  inkWidth: 'Thickness', inkClear: 'Clear ink', inkDelete: 'Delete selection', inkPressure: 'Pen pressure',
  inkClearConfirm: 'Clear all ink on the board?',
  drawFuncPlaceholder: 'e.g. x^2+y^2=25 or \\frac{x^2}{4}+\\frac{y^2}{9}=1',
  drawEquationLabel: 'Equation',
  drawNeedLine: 'Select a line or segment first', drawNeedObject: 'Select a curve or shape object',
  drawNoIntersection: 'No intersection found', drawNoVertex: 'No vertex found on this object', drawNoInflection: 'No inflection point found',
  drawNeedConic: 'Select a conic section (circle, ellipse, parabola, hyperbola)', drawNoConicFeature: 'Not a recognized conic section', drawNoTangent: 'No tangent found',
  drawPlot: 'Plot', drawUndo: 'Undo', drawRedo: 'Redo', drawDelete: 'Delete selected', drawResetView: 'Reset view', drawClear: 'Clear', drawColor: 'Color',
  drawMorePoints: 'More point tools', drawMoreLines: 'More line tools', drawMoreTools: 'More tools',
  figCrop: 'Crop', figLeft: 'Left', figCenter: 'Center', figRight: 'Right', figReset: 'Reset', figDelete: 'Delete',
  figDeleteConfirm: 'Delete this image?',
  importNote: 'Import', importing: 'Importing…', imported: 'Document imported',
  exportWord: 'Export Word', exportPdf: 'Export PDF', exporting: 'Exporting…', exportDone: 'Exported', exportNoNote: 'Select a note first'
} : {
  heading: '智慧笔记', ask: '与笔记对话',
  search: '搜索笔记…', create: '＋ 新建', empty: '还没有笔记，点「新建」开始记录吧。',
  titlePlaceholder: '笔记标题…', contentPlaceholder: '开始写点什么…  用 [[标题]] 链接笔记，用 $公式$ 或 $$公式$$ 输入 LaTeX。',
  preview: '预览', edit: '编辑', pin: '置顶', unpin: '取消置顶', save: '保存', delete: '删除', confirmDelete: '确定删除这篇笔记？',
  none: '未选择笔记', saved: '已保存', savedAt: '上次保存', unsaved: '有未保存修改', saving: '正在保存…',
  summary: '摘要', tags: '标签', links: '链接', backlinks: '反向链接', related: 'AI 相关笔记',
  expand: 'AI 扩写 / 续写', expandPlaceholder: '可选：给 AI 一个指令，如「补充示例」', expandRun: '生成并插入',
  scan: '手写识别', scanning: '正在识别手写材料…', scanDone: '已插入识别结果', scanNoNote: '请先选择或新建一篇笔记', scanFailed: '识别失败：',
  organize: 'AI 整理', organizing: '正在整理…', organizeRun: '生成整理稿', organizeReady: '已生成整理稿', organizeEmpty: '笔记内容为空，无法整理', organizePlaceholder: '可选：整理要求，如「按主题分节、列表化」',
  organizeReplace: '替换正文', organizeAppend: '追加到末尾', organizeDiscard: '放弃',
  aiSummary: 'AI 摘要', aiTags: 'AI 标签', aiRelated: 'AI 相关', a11ySummary: 'AI 生成摘要',
  askPlaceholder: '问点什么，比如「我之前记过哪些复习方法？」', send: '发送',
  generating: '正在生成…', thinking: '正在思考…', failed: '操作失败：', aiFailed: 'AI 暂不可用：',
  linkMissing: '尚未创建', akiRelatedEmpty: '暂无相关笔记。',
  draw: '画图', drawInsert: '插入笔记', drawInserted: '已插入画图', drawNoNote: '请先选择或新建一篇笔记',
  drawClearConfirm: '清空画板上的所有对象？', drawInvalidFunction: '函数表达式无效：',
  drawHint: '滚轮缩放 · 拖拽空白平移 · 自动吸附网格/点/曲线 · 「移动」拖动点或点击选中',
  drawToolLabels: {move: '移动', point: '点', segment: '线段', line: '直线', circle: '圆', polygon: '多边形', midpoint: '中点', parallel: '平行线', perpendicular: '垂线', intersect: '交点', vertex: '顶点', focus: '焦点', inflection: '拐点', tangent: '切线', directrix: '准线', arrow: '箭头', rect: '矩形', ellipse: '椭圆', triangle: '三角形', pen: '钢笔', highlighter: '荧光笔', pencil: '铅笔', eraser: '橡皮', lasso: '套索'},
  inkWidth: '粗细', inkClear: '清空墨迹', inkDelete: '删除所选', inkPressure: '笔压',
  inkClearConfirm: '清空画板上的所有墨迹？',
  drawFuncPlaceholder: '如 x^2+y^2=25 或 \\frac{x^2}{4}+\\frac{y^2}{9}=1',
  drawEquationLabel: '方程',
  drawNeedLine: '请先选择一条直线或线段', drawNeedObject: '请选择一个曲线或图形对象',
  drawNoIntersection: '没有找到交点', drawNoVertex: '该对象没有可识别的顶点', drawNoInflection: '没有找到拐点',
  drawNeedConic: '请选择一个圆锥曲线（圆、椭圆、抛物线、双曲线）', drawNoConicFeature: '该对象不是可识别的圆锥曲线', drawNoTangent: '无法生成切线',
  drawPlot: '绘制', drawUndo: '撤销', drawRedo: '重做', drawDelete: '删除选中', drawResetView: '重置视图', drawClear: '清空', drawColor: '颜色',
  drawMorePoints: '更多点工具', drawMoreLines: '更多线工具', drawMoreTools: '更多工具',
  figCrop: '裁剪', figLeft: '左对齐', figCenter: '居中', figRight: '右对齐', figReset: '重置', figDelete: '删除',
  figDeleteConfirm: '删除这张图片？',
  importNote: '导入', importing: '正在导入…', imported: '已导入文档',
  exportWord: '导出 Word', exportPdf: '导出 PDF', exporting: '正在导出…', exportDone: '已导出', exportNoNote: '请先选择一篇笔记'
};

const uiText = source => window.AILifeUICopy.text(source);

document.documentElement.lang = language;
document.documentElement.dataset.theme = ['forest', 'ocean', 'violet', 'night'].includes(localStorage.getItem('smart-notes-theme'))
  ? localStorage.getItem('smart-notes-theme') : 'forest';
document.title = language === 'en' ? 'Smart Notes' : `${text.heading} · Smart Notes`;

const $ = selector => document.querySelector(selector);
$('#notes-heading').textContent = text.heading;
$('#notes-ask-open').textContent = text.ask;
$('#notes-search').placeholder = text.search;
$('#note-new').textContent = text.create;
$('#note-title').placeholder = text.titlePlaceholder;
$('#note-content').placeholder = text.contentPlaceholder;
$('#note-save').textContent = text.save;
$('#note-delete').textContent = text.delete;
$('#note-pin').textContent = text.pin;
$('#notes-list-empty').textContent = text.empty;
$('#note-import').textContent = text.importNote;
$('#note-export-docx').textContent = text.exportWord;
$('#note-export-pdf').textContent = text.exportPdf;
$('#expand-instruction').placeholder = text.expandPlaceholder;
$('#expand-run').textContent = text.expandRun;
$('#note-scan').textContent = text.scan;
$('#notes-tab-edit').textContent = text.edit;
$('#notes-tab-preview').textContent = text.preview;
$('#notes-tab-draw').textContent = text.draw;
$('#draw-insert').textContent = text.drawInsert;
$('#draw-clear').textContent = text.drawClear;
$('#draw-undo').textContent = text.drawUndo;
$('#draw-redo').textContent = text.drawRedo;
$('#draw-delete').textContent = text.drawDelete;
$('#draw-reset-view').textContent = text.drawResetView;
$('#draw-function-add').textContent = text.drawPlot;
$('#draw-function').placeholder = text.drawFuncPlaceholder;
$('#draw-color').title = text.drawColor;
$('#notes-draw-hint').textContent = text.drawHint;
document.querySelectorAll('#notes-draw .notes-tool').forEach(button => {
  const label = text.drawToolLabels[button.dataset.tool];
  if (!label) return;
  const span = button.querySelector('.notes-tool-label');
  if (span) span.textContent = label; else button.textContent = label;
});
document.querySelectorAll('#notes-draw .notes-tool-menu-item').forEach(item => {
  const label = text.drawToolLabels[item.dataset.tool];
  if (label) item.textContent = label;
});
document.querySelectorAll('#notes-draw .notes-tool-caret-btn').forEach(button => { button.title = text.drawMoreTools; });
document.querySelectorAll('#note-ink-bar [data-inktool]').forEach(button => {
  const label = text.drawToolLabels[button.dataset.inktool];
  if (!label) return;
  const span = button.querySelector('.notes-tool-label');
  if (span) span.textContent = label; else button.textContent = label;
});
document.querySelectorAll('#note-ink-bar .notes-tool-caret-btn').forEach(button => { button.title = text.drawMoreTools; });
$('#draw-func-prefix').textContent = text.drawEquationLabel;
$('#draw-width-label').textContent = text.inkWidth;
$('#draw-ink-clear').textContent = text.inkClear;
$('#organize-run').textContent = text.organizeRun;
$('#organize-instruction').placeholder = text.organizePlaceholder;
$('#organize-replace').textContent = text.organizeReplace;
$('#organize-append').textContent = text.organizeAppend;
$('#organize-discard').textContent = text.organizeDiscard;
$('#notes-ask-input').placeholder = text.askPlaceholder;
$('#notes-ask-form button').textContent = text.send;

let notes = [];
let currentId = null;
let currentEditorMode = 'hybrid';
let currentCategoryId = null;
let dirty = false;
let view = 'edit';
let activeTag = '';
let activeGroup = '';
let activeMastery = '';
let currentTags = [];
let activeCategoryId = null; // null=all, 0=uncategorized, >0=notebook or section id
let categoryTree = { notebooks: [], uncategorizedCount: 0 };
const collapsedNotebooks = new Set();
let customGroups = loadCustomGroups();
const localStore = window.SmartNotesStorage ? window.SmartNotesStorage.createStorage() : null;

function mergeTagLists(...sources) {
  const out = [];
  const seen = new Set();
  for (const src of sources) {
    const arr = Array.isArray(src)
      ? src
      : (typeof src === 'string' ? src.split(/[,，\s]+/) : []);
    for (const raw of arr) {
      const cleaned = String(raw || '').trim().replace(/^#/, '').slice(0, 40);
      if (!cleaned) continue;
      const key = cleaned.toLocaleLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
}

function enrichNoteMeta(note) {
  if (!note) return note;
  const rawContent = (note.hybridData && typeof note.hybridData.markdown === 'string')
    ? note.hybridData.markdown
    : (note.content || '');
  const parsed = window.SmartNotesStem ? window.SmartNotesStem.parseFrontmatter(rawContent) : { metadata: {} };
  const mergedMeta = { ...(note.metadata || {}), ...(parsed.metadata || {}) };
  const mergedTags = mergeTagLists(note.tags, mergedMeta.tags);
  return {
    ...note,
    tags: mergedTags,
    metadata: mergedMeta,
    templateType: note.templateType || mergedMeta?.template || 'blank',
  };
}

function setSyncPill(mode) {
  const pill = $('#storage-sync-pill');
  if (!pill) return;
  if (mode === 'synced') {
    pill.textContent = language === 'en' ? 'IndexedDB · Synced' : 'IndexedDB · 已同步';
    pill.className = 'sync-pill local';
  } else if (mode === 'offline') {
    pill.textContent = language === 'en' ? 'IndexedDB · Local' : 'IndexedDB · 本地离线';
    pill.className = 'sync-pill';
  }
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}

function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => node.classList.remove('show'), 2400);
}

/* ---------- bottom progress ---------- */
function showProgress(label) {
  const box = $('#notes-progress');
  if (!box) return;
  box.hidden = false;
  setProgress(label, null);
}
function setProgress(label, pct) {
  $('#notes-progress-label').textContent = label;
  const fill = $('#notes-progress-fill');
  const pctNode = $('#notes-progress-pct');
  if (pct === null || pct === undefined) {
    fill.classList.add('indeterminate');
    fill.style.width = '';
    pctNode.textContent = '';
  } else {
    fill.classList.remove('indeterminate');
    fill.style.width = `${Math.round(pct * 100)}%`;
    pctNode.textContent = `${Math.round(pct * 100)}%`;
  }
}
function hideProgress() {
  const box = $('#notes-progress');
  if (box) box.hidden = true;
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function request(url, options) {
  const response = await fetch(url, options);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || `${response.status}`);
  return body;
}

/* ---------- Markdown ---------- */
function safeLinkUrl(url, { image = false } = {}) {
  const value = String(url ?? '').trim();
  // 控制字符可被浏览器从 scheme 中剥离，需先去掉再判断，防止 java\tscript: 之类绕过。
  const probe = value.replace(/[\u0000-\u0020\u007f]/g, '');
  const match = probe.match(/^([a-zA-Z][a-zA-Z0-9+.\-]*):/);
  if (!match) return value; // 相对路径 / 锚点 / 无 scheme
  const scheme = match[1].toLowerCase();
  if (['http', 'https', 'mailto', 'tel'].includes(scheme)) return value;
  if (image && /^data:image\/(png|jpe?g|gif|webp);/i.test(value)) return value;
  return null; // 禁止 javascript:、data:（非图片）、vbscript:、file: 等
}

function renderMath(latex, displayMode) {
  if (window.SmartNotesStem) {
    return window.SmartNotesStem.renderMathWithMacros(latex, displayMode, window.katex);
  }
  if (window.katex && typeof window.katex.renderToString === 'function') {
    try {
      return window.katex.renderToString(latex, {displayMode, throwOnError: false, output: 'html'});
    } catch (_) { /* fall back to plain text below */ }
  }
  const kind = displayMode ? 'math-fallback math-display' : 'math-fallback';
  return `<span class="${kind}">${escapeHtml(latex)}</span>`;
}

function renderMarkdown(src) {
  const store = [];
  const put = html => { store.push(html); return `\u0000${store.length - 1}\u0000`; };
  const fmParsed = window.SmartNotesStem ? window.SmartNotesStem.parseFrontmatter(src || '') : { metadata: {}, body: src || '' };
  const metaHtml = window.SmartNotesStem ? window.SmartNotesStem.renderMetadataBarHtml(fmParsed.metadata, language) : '';
  let text = (fmParsed.body || '').replace(/\r\n/g, '\n').replace(/<!--\s*ink:[A-Za-z0-9+/=]*\s*-->/g, '');
  text = text.replace(/<!--pdf:[^>]+-->/g, '');
  text = text.replace(/```([a-zA-Z0-9_+-]*)[ \t]*\n?([\s\S]*?)```/g, (_m, lang, code) => {
    if (window.SmartNotesStem) {
      const hl = window.SmartNotesStem.highlightCode(code, lang);
      const badge = hl.language ? `<span class="code-lang-badge">${escapeHtml(hl.language)}</span>` : '';
      return put(`<pre class="code-block" data-lang="${escapeHtml(hl.language)}">${badge}<code>${hl.html}</code></pre>`);
    }
    return put(`<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
  });
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, tex) => put(renderMath(tex.trim(), true)));
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_m, tex) => put(renderMath(tex.trim(), true)));
  text = text.replace(/`([^`\n]+)`/g, (_m, code) => put(`<code>${escapeHtml(code)}</code>`));
  text = text.replace(/\\\(([\s\S]+?)\\\)/g, (_m, tex) => put(renderMath(tex.trim(), false)));
  text = text.replace(/\$([^$\n]+?)\$/g, (_m, tex) => put(renderMath(tex.trim(), false)));
  text = escapeHtml(text);
  text = text.replace(/\[\[([^\[\]|]+?)(?:\|([^\[\]]+?))?\]\]/g, (_m, target, alias) =>
    `<a class="wiki-link" data-wiki="${target.trim()}">${(alias || target).trim()}</a>`);
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)(?:\{([^}]*)\})?/g, (_m, alt, srcUrl, attrText) => {
    const safe = safeLinkUrl(srcUrl, {image: true});
    if (safe === null) return `<span>${alt}</span>`;
    if (!attrText) return `<img alt="${alt}" src="${safe}" loading="lazy">`;
    const parsed = parseFigureAttrs(attrText);
    const keys = attrText.split(';').map(part => part.split('=')[0].trim()).filter(Boolean);
    if (keys.length && keys.every(key => key === 'w' || key === 'h')) {
      return put(`<img class="note-page" src="${safe}" alt="${alt}" width="${parsed.w}" height="${parsed.h}">`);
    }
    return put(figureHtml(alt, safe, parsed));
  });
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) => {
    const safe = safeLinkUrl(href);
    return safe === null ? `<span>${label}</span>` : `<a href="${safe}" target="_blank" rel="noopener">${label}</a>`;
  });
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  const out = [];
  let para = [];
  let listType = null;
  let quoteBlock = null; // { callout: {type,title,icon}|null, lines: [] }
  let paraIdx = 0;

  const flushPara = () => {
    if (para.length) {
      out.push(`<p data-para-idx="${paraIdx++}">${para.join('<br>')}</p>`);
      para = [];
    }
  };
  const closeList = () => { if (listType) { out.push(`</${listType}>`); listType = null; } };
  const closeQuote = () => {
    if (!quoteBlock) return;
    if (quoteBlock.callout) {
      const c = quoteBlock.callout;
      const bodyLines = quoteBlock.lines.map(l => `<p>${l}</p>`).join('') || '<p></p>';
      out.push(`<div class="note-callout callout-${escapeHtml(c.type)}" data-para-idx="${paraIdx++}"><div class="note-callout-title"><span>${c.icon}</span><span>${escapeHtml(c.title)}</span></div><div class="note-callout-body">${bodyLines}</div></div>`);
    } else {
      out.push(`<blockquote data-para-idx="${paraIdx++}">${quoteBlock.lines.join('<br>')}</blockquote>`);
    }
    quoteBlock = null;
  };
  const closeAll = () => { flushPara(); closeList(); closeQuote(); };

  const lines = text.split('\n');
  const splitTableRow = rowLine => rowLine.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(cell => cell.trim());
  const isTableSep = rowLine => /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(rowLine.trim());

  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (!t) { closeAll(); continue; }
    let m;
    if (/^\u0000\d+\u0000$/.test(t)) { closeAll(); out.push(`<div data-para-idx="${paraIdx++}">${t}</div>`); continue; }
    if ((m = t.match(/^(#{1,6})\s+(.*)$/))) { closeAll(); const lvl = m[1].length; out.push(`<h${lvl} data-para-idx="${paraIdx++}">${m[2]}</h${lvl}>`); continue; }
    if (/^(---+|\*\*\*+)$/.test(t)) { closeAll(); out.push('<hr>'); continue; }
    if (t.includes('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      closeAll();
      const headers = splitTableRow(t);
      const bodyRows = [];
      i += 1;
      while (i + 1 < lines.length && lines[i + 1].trim() && lines[i + 1].includes('|')) {
        i += 1;
        bodyRows.push(splitTableRow(lines[i]));
      }
      const thead = `<thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>`;
      const tbody = bodyRows.length
        ? `<tbody>${bodyRows.map(r => `<tr>${headers.map((_h, col) => `<td>${r[col] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody>`
        : '';
      out.push(`<div class="note-table-wrap" data-para-idx="${paraIdx++}"><table>${thead}${tbody}</table></div>`);
      continue;
    }
    if ((m = t.match(/^&gt;\s?(.*)$/))) {
      flushPara();
      closeList();
      const bodyLine = m[1];
      const callout = !quoteBlock && window.SmartNotesStem ? window.SmartNotesStem.parseCalloutHeader(bodyLine) : null;
      if (callout) {
        quoteBlock = { callout, lines: [] };
      } else if (quoteBlock) {
        quoteBlock.lines.push(bodyLine);
      } else {
        quoteBlock = { callout: null, lines: [bodyLine] };
      }
      continue;
    }
    closeQuote();
    if ((m = t.match(/^[-*]\s+(.*)$/))) { flushPara(); if (listType !== 'ul') { closeList(); out.push('<ul>'); listType = 'ul'; } out.push(`<li>${m[1]}</li>`); continue; }
    if ((m = t.match(/^\d+\.\s+(.*)$/))) { flushPara(); if (listType !== 'ol') { closeList(); out.push('<ol>'); listType = 'ol'; } out.push(`<li>${m[1]}</li>`); continue; }
    para.push(t);
  }
  closeAll();
  const bodyHtml = out.join('\n').replace(/\u0000(\d+)\u0000/g, (_m, i) => store[+i]);
  return (metaHtml + bodyHtml) || `<p class="notes-empty-hint">（空）</p>`;
}

/* ---------- editable image figures ---------- */
function parseFigureAttrs(raw) {
  const out = {w: 360, h: 240, l: 0, t: 0, r: 0, b: 0, dx: 0, dy: 0, align: 'left'};
  for (const part of String(raw || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (['w', 'h', 'l', 't', 'r', 'b', 'dx', 'dy'].includes(key)) {
      const num = Number(value);
      if (Number.isFinite(num)) out[key] = num;
    } else if (key === 'align' && ['left', 'center', 'right'].includes(value)) {
      out.align = value;
    }
  }
  return out;
}
function figureAttrsText(fig) {
  const d = fig.dataset;
  const round = key => Math.round(Number(d[key]) || 0);
  return `{w=${round('w')};h=${round('h')};l=${round('l')};t=${round('t')};r=${round('r')};b=${round('b')};dx=${round('dx')};dy=${round('dy')};align=${d.align}}`;
}
function figureHtml(alt, src, attrs) {
  const handles = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']
    .map(name => `<span class="note-handle note-handle-${name}" data-handle="${name}"></span>`).join('');
  return `<figure class="note-figure align-${attrs.align}" data-url="${src}"`
    + ` data-w="${attrs.w}" data-h="${attrs.h}" data-l="${attrs.l}" data-t="${attrs.t}" data-r="${attrs.r}" data-b="${attrs.b}"`
    + ` data-dx="${attrs.dx}" data-dy="${attrs.dy}" data-align="${attrs.align}">`
    + `<div class="note-figure-frame"><img alt="${alt}" src="${src}" draggable="false"></div>`
    + `<div class="note-figure-bar" role="toolbar">`
    + `<button type="button" data-fig="crop" data-i18n="fig.crop">${escapeHtml(text.figCrop)}</button>`
    + `<button type="button" data-fig="left">${escapeHtml(text.figLeft)}</button>`
    + `<button type="button" data-fig="center">${escapeHtml(text.figCenter)}</button>`
    + `<button type="button" data-fig="right">${escapeHtml(text.figRight)}</button>`
    + `<button type="button" data-fig="reset">${escapeHtml(text.figReset)}</button>`
    + `<button type="button" data-fig="delete" class="danger">${escapeHtml(text.figDelete)}</button>`
    + `</div>${handles}</figure>`;
}
function layoutFigure(fig) {
  const img = fig.querySelector('img');
  const frame = fig.querySelector('.note-figure-frame');
  if (!img || !frame) return;
  const w = Number(fig.dataset.w) || 320, h = Number(fig.dataset.h) || 200;
  const l = Number(fig.dataset.l) || 0, t = Number(fig.dataset.t) || 0;
  const r = Number(fig.dataset.r) || 0, b = Number(fig.dataset.b) || 0;
  const nw = img.naturalWidth || w, nh = img.naturalHeight || h;
  const vw = Math.max(1, nw - l - r), vh = Math.max(1, nh - t - b);
  frame.style.width = `${w}px`;
  frame.style.height = `${h}px`;
  img.style.width = `${w * nw / vw}px`;
  img.style.height = `${h * nh / vh}px`;
  img.style.left = `${-l * w / vw}px`;
  img.style.top = `${-t * h / vh}px`;
  fig.style.transform = `translate(${Number(fig.dataset.dx) || 0}px, ${Number(fig.dataset.dy) || 0}px)`;
}
function selectFigure(fig) {
  document.querySelectorAll('.note-figure.selected').forEach(item => { if (item !== fig) item.classList.remove('selected'); });
  fig.classList.add('selected');
}
async function saveFigure(fig) {
  const url = fig.dataset.url;
  const area = $('#note-content');
  if (!area || !url) return;
  const wasCropping = !!fig._crop;
  const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(!\\[[^\\]]*\\]\\(${escaped}\\))(\\{[^}]*\\})?`);
  if (!pattern.test(area.value)) return;
  area.value = area.value.replace(pattern, `$1${figureAttrsText(fig)}`);
  setDirty(true);
  await saveNote(true);
  const again = document.querySelector(`.note-figure[data-url="${url}"]`);
  if (again) {
    selectFigure(again);
    if (wasCropping) { again._crop = true; again.classList.add('cropping'); }
  }
}
function deleteFigure(fig) {
  const url = fig.dataset.url;
  const area = $('#note-content');
  if (!area || !url) return;
  if (!window.confirm(text.figDeleteConfirm)) return;
  const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\n?!\\[[^\\]]*\\]\\(${escaped}\\)(\\{[^}]*\\})?\\n?`);
  area.value = area.value.replace(pattern, '\n');
  setDirty(true);
  saveNote(true);
}
function onFigureAction(action, fig) {
  if (action === 'crop') {
    fig._crop = !fig._crop;
    fig.classList.toggle('cropping', fig._crop);
    return;
  }
  if (action === 'delete') { deleteFigure(fig); return; }
  if (action === 'reset') {
    fig.dataset.l = 0; fig.dataset.t = 0; fig.dataset.r = 0; fig.dataset.b = 0;
    fig.dataset.dx = 0; fig.dataset.dy = 0;
    layoutFigure(fig);
    saveFigure(fig);
    return;
  }
  if (['left', 'center', 'right'].includes(action)) {
    fig.dataset.align = action;
    fig.classList.remove('align-left', 'align-center', 'align-right');
    fig.classList.add(`align-${action}`);
    saveFigure(fig);
  }
}
function onFigurePointerDown(event, fig) {
  if (event.target.closest('.note-figure-bar')) return;
  event.preventDefault();
  selectFigure(fig);
  const handle = event.target.closest('.note-handle');
  const img = fig.querySelector('img');
  const nw = img.naturalWidth || 1, nh = img.naturalHeight || 1;
  const start = {
    x: event.clientX, y: event.clientY,
    w: Number(fig.dataset.w) || 320, h: Number(fig.dataset.h) || 200,
    l: Number(fig.dataset.l) || 0, t: Number(fig.dataset.t) || 0,
    r: Number(fig.dataset.r) || 0, b: Number(fig.dataset.b) || 0,
    dx: Number(fig.dataset.dx) || 0, dy: Number(fig.dataset.dy) || 0
  };
  const mode = handle ? (fig._crop ? 'crop' : 'resize') : 'move';
  let changed = false;
  try { fig.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
  const move = moveEvent => {
    const deltaX = moveEvent.clientX - start.x, deltaY = moveEvent.clientY - start.y;
    if (Math.abs(deltaX) + Math.abs(deltaY) < 1) return;
    changed = true;
    if (mode === 'move') {
      fig.dataset.dx = String(Math.round(start.dx + deltaX));
      fig.dataset.dy = String(Math.round(start.dy + deltaY));
    } else if (mode === 'resize') {
      const dir = handle.dataset.handle;
      const left = dir.includes('w'), right = dir.includes('e');
      const top = dir.includes('n'), bottom = dir.includes('s');
      const sx = left ? -1 : right ? 1 : 0;
      const sy = top ? -1 : bottom ? 1 : 0;
      let w = start.w + sx * deltaX, h = start.h + sy * deltaY;
      if ((left || right) && !(top || bottom)) h = start.h * (w / start.w);
      else if ((top || bottom) && !(left || right)) w = start.w * (h / start.h);
      else if ((left || right) && (top || bottom) && !moveEvent.shiftKey) h = start.h * (w / start.w);
      w = Math.max(48, w); h = Math.max(36, h);
      fig.dataset.w = String(Math.round(w));
      fig.dataset.h = String(Math.round(h));
      if (left) fig.dataset.dx = String(Math.round(start.dx + (start.w - w)));
      if (top) fig.dataset.dy = String(Math.round(start.dy + (start.h - h)));
    } else {
      const dir = handle.dataset.handle;
      const vw = nw - start.l - start.r, vh = nh - start.t - start.b;
      const scaleX = vw / start.w, scaleY = vh / start.h;
      if (dir.includes('w')) fig.dataset.l = String(Math.round(Math.min(Math.max(0, start.l + deltaX * scaleX), nw - start.r - 4)));
      if (dir.includes('e')) fig.dataset.r = String(Math.round(Math.min(Math.max(0, start.r - deltaX * scaleX), nw - start.l - 4)));
      if (dir.includes('n')) fig.dataset.t = String(Math.round(Math.min(Math.max(0, start.t + deltaY * scaleY), nh - start.b - 4)));
      if (dir.includes('s')) fig.dataset.b = String(Math.round(Math.min(Math.max(0, start.b - deltaY * scaleY), nh - start.t - 4)));
    }
    layoutFigure(fig);
  };
  const up = () => {
    fig.removeEventListener('pointermove', move);
    fig.removeEventListener('pointerup', up);
    fig.removeEventListener('pointercancel', up);
    if (changed) saveFigure(fig);
  };
  fig.addEventListener('pointermove', move);
  fig.addEventListener('pointerup', up);
  fig.addEventListener('pointercancel', up);
}
function bindNoteFigures(root) {
  root.querySelectorAll('.note-figure').forEach(fig => {
    const img = fig.querySelector('img');
    const relayout = () => layoutFigure(fig);
    if (img.complete && img.naturalWidth) relayout(); else img.addEventListener('load', relayout);
    fig.addEventListener('pointerdown', event => onFigurePointerDown(event, fig));
    const bar = fig.querySelector('.note-figure-bar');
    if (bar) bar.addEventListener('click', event => {
      const button = event.target.closest('button[data-fig]');
      if (!button) return;
      event.stopPropagation();
      onFigureAction(button.dataset.fig, fig);
    });
  });
}
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('.note-figure')) {
    document.querySelectorAll('.note-figure.selected').forEach(fig => fig.classList.remove('selected'));
  }
});

/* ---------- note preview ink annotation ---------- */
let noteInk = [];
let inkMode = false;
let inkTool = 'pen';
let inkColor = '#e2231a';
let inkWidth = 3;
let inkStroke = null;
let inkErasing = false;
let inkUndoStack = [];
let inkRedoStack = [];
let inkShape = 'line';      // line | arrow | rect | ellipse
let inkSelection = [];      // ids of selected strokes
let inkSelectRect = null;   // {x0,y0,x1,y1} rubber band (canvas coords)
let inkMoving = null;       // {start, orig: Map<id, points>}
let inkLassoFree = false;   // 自由套索模式
let inkLassoPath = [];      // 自由套索路径（canvas 坐标）
let inkFingerScroll = false; // 手指滚动（笔才书写）
let inkPenSeen = false;      // 是否检测到触控笔（用于手掌抑制）
let inkShapeFill = false;    // 形状填充
let inkShapeDash = false;    // 形状虚线
let inkRulerOn = false;      // 标尺
let inkRuler = {cx: 0, cy: 0, angle: 0, len: 0};
let zoomOn = false;         // 放大书写框
let currentPage = 1;        // 预览分页导航

function inkEncode(strokes) { try { return btoa(unescape(encodeURIComponent(JSON.stringify(strokes)))); } catch (_) { return ''; } }
function inkDecode(text2) { try { return JSON.parse(decodeURIComponent(escape(atob(text2)))); } catch (_) { return []; } }
function extractInk(content) {
  const match = /<!--\s*ink:([A-Za-z0-9+/=]*)\s*-->/.exec(content || '');
  const clean = (content || '').replace(/\n?<!--\s*ink:[A-Za-z0-9+/=]*\s*-->\n?/g, '').replace(/\s+$/, '');
  return {clean, strokes: match ? inkDecode(match[1]) : []};
}
function inkComment() { return noteInk.length ? `\n\n<!--ink:${inkEncode(noteInk)}-->` : ''; }
let notePaper = 'blank';
function paperComment() { return notePaper && notePaper !== 'blank' ? `\n\n<!--paper:${notePaper}-->` : ''; }
function extractPaper(content) {
  const match = /<!--\s*paper:(blank|lined|grid|dotted)\s*-->/.exec(content || '');
  const clean = (content || '').replace(/\n?<!--\s*paper:(blank|lined|grid|dotted)\s*-->\n?/g, '').replace(/\s+$/, '');
  return {clean, paper: match ? match[1] : 'blank'};
}
function applyPaper() {
  const node = document.querySelector('#note-preview');
  if (!node) return;
  node.classList.remove('paper-blank', 'paper-lined', 'paper-grid', 'paper-dotted');
  if (notePaper && notePaper !== 'blank') node.classList.add(`paper-${notePaper}`);
  const sel = document.querySelector('#note-paper');
  if (sel) sel.value = notePaper;
}
let noteBoxes = [];
function boxComment() { return noteBoxes.length ? `\n\n<!--boxes:${inkEncode(noteBoxes)}-->` : ''; }
function extractBoxes(content) {
  const match = /<!--\s*boxes:([A-Za-z0-9+/=]*)\s*-->/.exec(content || '');
  const clean = (content || '').replace(/\n?<!--\s*boxes:[A-Za-z0-9+/=]*\s*-->\n?/g, '').replace(/\s+$/, '');
  return {clean, boxes: match ? inkDecode(match[1]) : []};
}
function mountBoxes() {
  const preview = document.querySelector('#note-preview');
  if (!preview || preview.hidden) return;
  let layer = preview.querySelector('#note-box-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'note-box-layer';
    layer.className = 'note-box-layer';
    preview.appendChild(layer);
  }
  let topLayer = preview.querySelector('#note-box-top-layer');
  if (!topLayer) {
    topLayer = document.createElement('div');
    topLayer.id = 'note-box-top-layer';
    topLayer.className = 'note-box-top-layer';
    preview.appendChild(topLayer);
  }
  layer.innerHTML = '';
  topLayer.innerHTML = '';
  noteBoxes.forEach((box, index) => {
    const el = document.createElement('div');
    el.className = 'note-box';
    el.style.left = `${box.x}px`;
    el.style.top = `${box.y}px`;
    el.style.width = `${box.w}px`;
    el.style.fontSize = `${box.fontSize || 16}px`;
    el.style.color = box.color || '#22303c';

    const handle = document.createElement('div');
    handle.className = 'note-box-handle';
    handle.textContent = '⠿';
    handle.title = uiText('拖动文本框');

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'note-box-del';
    del.textContent = '×';
    del.title = uiText('删除文本框');
    del.addEventListener('click', () => {
      noteBoxes.splice(index, 1);
      mountBoxes();
      setDirty(true);
      saveNote(true, {skipPreview: true});
    });

    const editor = document.createElement('div');
    editor.className = 'note-box-editor';
    editor.contentEditable = 'true';
    editor.textContent = box.text || '';
    editor.addEventListener('input', () => {
      box.text = editor.innerText;
      setDirty(true);
      saveNote(true, {skipPreview: true});
    });

    let drag = null;
    handle.addEventListener('pointerdown', event => {
      event.preventDefault();
      drag = {sx: event.clientX, sy: event.clientY, x: box.x, y: box.y};
      try { handle.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
    });
    handle.addEventListener('pointermove', event => {
      if (!drag) return;
      box.x = Math.max(0, drag.x + (event.clientX - drag.sx));
      box.y = Math.max(0, drag.y + (event.clientY - drag.sy));
      el.style.left = `${box.x}px`;
      el.style.top = `${box.y}px`;
    });
    const endDrag = () => {
      if (!drag) return;
      drag = null;
      setDirty(true);
      saveNote(true, {skipPreview: true});
    };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);

    const zbtn = document.createElement('button');
    zbtn.type = 'button';
    zbtn.className = 'note-box-z';
    zbtn.textContent = box.top ? '↓' : '↑';
    zbtn.title = box.top ? uiText('置于墨迹下方') : uiText('置于墨迹上方');
    zbtn.addEventListener('click', () => {
      box.top = !box.top;
      mountBoxes();
      setDirty(true);
      saveNote(true, {skipPreview: true});
    });

    el.appendChild(handle);
    el.appendChild(zbtn);
    el.appendChild(del);
    el.appendChild(editor);
    (box.top ? topLayer : layer).appendChild(el);
  });
}
function inkOpacity(tool) { return tool === 'highlighter' ? 0.32 : tool === 'pencil' ? 0.72 : 1; }
function inkWidthFor(tool) { return tool === 'highlighter' ? inkWidth * 3.2 : tool === 'pencil' ? Math.max(1, inkWidth * 0.7) : inkWidth; }
let pdfZoom = Number(localStorage.getItem('smart-notes-pdf-zoom')) || 1;
function inkPreview() { return $('#note-preview'); }
function inkPageImages() { const preview = inkPreview(); return preview ? [...preview.querySelectorAll('.note-page')] : []; }
function inkPageRect(img, canvas) {
  const r = img.getBoundingClientRect();
  const c = canvas.getBoundingClientRect();
  return {left: r.left - c.left, top: r.top - c.top, width: r.width, height: r.height};
}
function inkPageRectByKey(key) {
  const canvas = document.querySelector('#note-ink-canvas');
  const preview = inkPreview();
  if (!canvas || !preview || !key) return null;
  const img = preview.querySelector(`.note-page[src="${key}"]`);
  return img ? inkPageRect(img, canvas) : null;
}
function inkPageAt(canvas, point) {
  for (const img of inkPageImages()) {
    const rect = inkPageRect(img, canvas);
    if (rect.width && rect.height && point.x >= rect.left && point.x <= rect.left + rect.width && point.y >= rect.top && point.y <= rect.top + rect.height) {
      return {key: img.getAttribute('src'), rect};
    }
  }
  return null;
}
function inkStrokeMapper(stroke) {
  const canvas = document.querySelector('#note-ink-canvas');
  if (stroke.page) {
    const preview = inkPreview();
    const img = preview ? preview.querySelector(`.note-page[src="${stroke.page}"]`) : null;
    if (!img || !canvas) return null;
    const rect = inkPageRect(img, canvas);
    return p => ({x: rect.left + p.x * rect.width, y: rect.top + p.y * rect.height});
  }
  return p => ({x: p.x, y: p.y});
}
function inkMakePoint(stroke, localPoint, pressure) {
  if (stroke.page) {
    const rect = inkPageRectByKey(stroke.page);
    if (rect && rect.width && rect.height) {
      return {x: (localPoint.x - rect.left) / rect.width, y: (localPoint.y - rect.top) / rect.height, p: pressure};
    }
  }
  return {x: localPoint.x, y: localPoint.y, p: pressure};
}
function inkPaintStroke(ctx, stroke, toScreen) {
  const map = toScreen || (p => p);
  const pts = stroke.points || [];
  if (!pts.length) return;
  if (stroke.shape) {
    const a = map(pts[0]);
    const b = map(pts[pts.length - 1]);
    ctx.save();
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.globalAlpha = stroke.opacity ?? 1;
    ctx.lineWidth = Math.max(1, stroke.width || 3);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (stroke.dashed) ctx.setLineDash([8, 6]);
    const baseAlpha = stroke.opacity ?? 1;
    if (stroke.shape === 'rect') {
      if (stroke.fill) {
        ctx.globalAlpha = baseAlpha * 0.22;
        ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
        ctx.globalAlpha = baseAlpha;
      }
      ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    } else if (stroke.shape === 'ellipse') {
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
      if (stroke.fill) {
        ctx.globalAlpha = baseAlpha * 0.22;
        ctx.fill();
        ctx.globalAlpha = baseAlpha;
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      if (stroke.shape === 'arrow') {
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const h = Math.max(10, (stroke.width || 3) * 3.2);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - h * Math.cos(ang - Math.PI / 7), b.y - h * Math.sin(ang - Math.PI / 7));
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - h * Math.cos(ang + Math.PI / 7), b.y - h * Math.sin(ang + Math.PI / 7));
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.globalAlpha = stroke.opacity ?? 1;
  if (stroke.dashed) ctx.setLineDash([8, 6]);
  if (stroke.tool === 'highlighter') ctx.globalCompositeOperation = 'multiply';
  const width = stroke.width || 3;
  if (pts.length === 1) {
    const p = map(pts[0]);
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, width / 2), 0, Math.PI * 2); ctx.fill();
  } else {
    for (let i = 1; i < pts.length; i += 1) {
      const a = map(pts[i - 1]), b = map(pts[i]);
      const press = ((pts[i - 1].p ?? 0.5) + (pts[i].p ?? 0.5)) / 2;
      ctx.lineWidth = stroke.tool === 'pen' ? Math.max(0.6, width * (0.35 + press * 1.3)) : Math.max(0.8, width);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  ctx.restore();
}
function inkRedrawOverlay() {
  const canvas = document.querySelector('#note-ink-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
  for (const stroke of noteInk) {
    const map = inkStrokeMapper(stroke);
    if (map) inkPaintStroke(ctx, stroke, map);
  }
  if (inkSelection.length) {
    const b = inkSelectionBounds();
    if (b) {
      ctx.save();
      ctx.strokeStyle = '#1f6feb';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
      ctx.restore();
    }
  }
  if (inkSelectRect) {
    const x = Math.min(inkSelectRect.x0, inkSelectRect.x1);
    const y = Math.min(inkSelectRect.y0, inkSelectRect.y1);
    const w = Math.abs(inkSelectRect.x1 - inkSelectRect.x0);
    const h = Math.abs(inkSelectRect.y1 - inkSelectRect.y0);
    ctx.save();
    ctx.strokeStyle = '#1f6feb';
    ctx.fillStyle = 'rgba(31,111,235,0.10)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
  if (inkLassoPath.length) {
    ctx.save();
    ctx.strokeStyle = '#1f6feb';
    ctx.fillStyle = 'rgba(31,111,235,0.08)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(inkLassoPath[0].x, inkLassoPath[0].y);
    for (const p of inkLassoPath) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  inkSyncSelectionUI();
  if (zoomOn) renderZoom();
}
function mountInkOverlay() {
  const preview = $('#note-preview');
  if (!preview || preview.hidden) return;
  let canvas = preview.querySelector('#note-ink-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'note-ink-canvas';
    canvas.className = 'note-ink-canvas';
    preview.appendChild(canvas);
    inkBindCanvas(canvas);
  }
  const width = preview.clientWidth;
  const height = Math.max(preview.clientHeight, preview.scrollHeight);
  const dpr = window.devicePixelRatio || 1;
  canvas.classList.toggle('active', inkMode);
  canvas.classList.toggle('eraser', inkMode && inkTool === 'eraser');
  canvas.classList.toggle('finger-scroll', inkMode && inkFingerScroll);
  // 只有尺寸/像素比变化时才重建画布，避免缩放页面时反复清空重绘造成闪动。
  const layoutKey = `${width}x${height}@${dpr}`;
  if (canvas.dataset.layoutKey === layoutKey) return;
  if (inkStroke) return; // 正在书写时不打断
  canvas.dataset.layoutKey = layoutKey;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  inkRedrawOverlay();
}
function inkEventPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {x: event.clientX - rect.left, y: event.clientY - rect.top};
}
function inkPressure(event) { return event.pointerType === 'pen' && event.pressure > 0 ? event.pressure : 0.5; }
function inkPushUndo() { inkUndoStack.push(JSON.stringify(noteInk)); if (inkUndoStack.length > 40) inkUndoStack.shift(); inkRedoStack = []; }
function inkPointSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
  if (!len2) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function inkStrokeNear(stroke, point, radius) {
  const map = inkStrokeMapper(stroke);
  if (!map) return false;
  const pts = (stroke.points || []).map(map);
  if (pts.length === 1) return Math.hypot(pts[0].x - point.x, pts[0].y - point.y) <= radius;
  for (let i = 1; i < pts.length; i += 1) if (inkPointSeg(point, pts[i - 1], pts[i]) <= radius) return true;
  return false;
}
function inkEraseAt(point) {
  const radius = Math.max(8, inkWidthFor('pen') * 2.2);
  const before = noteInk.length;
  noteInk = noteInk.filter(stroke => !inkStrokeNear(stroke, point, radius));
  return before !== noteInk.length;
}
function inkMarkDirty() { setDirty(true); saveNote(true, {skipPreview: true}); }
function inkSelectionBounds() {
  const canvas = document.querySelector('#note-ink-canvas');
  if (!canvas || !inkSelection.length) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const stroke of inkSelection) {
    const map = inkStrokeMapper(stroke);
    if (!map) continue;
    for (const p of stroke.points) {
      const m = map(p);
      if (m.x < minX) minX = m.x;
      if (m.y < minY) minY = m.y;
      if (m.x > maxX) maxX = m.x;
      if (m.y > maxY) maxY = m.y;
    }
  }
  if (minX === Infinity) return null;
  const pad = 6;
  return {x0: minX - pad, y0: minY - pad, x1: maxX + pad, y1: maxY + pad};
}
function inkRectHasStroke(stroke, rect) {
  const map = inkStrokeMapper(stroke);
  if (!map) return false;
  for (const p of stroke.points) {
    const m = map(p);
    if (m.x >= rect.x0 && m.x <= rect.x1 && m.y >= rect.y0 && m.y <= rect.y1) return true;
  }
  return false;
}
function inkPointInPolygon(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
    const hit = ((yi > pt.y) !== (yj > pt.y)) && (pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}
function inkStrokeInPolygon(stroke, poly) {
  const map = inkStrokeMapper(stroke);
  if (!map) return false;
  for (const p of stroke.points) {
    if (inkPointInPolygon(map(p), poly)) return true;
  }
  return false;
}
function inkSyncSelectionUI() {
  const del = document.querySelector('#ink-delete-select');
  if (del) del.hidden = inkSelection.length === 0;
}
function inkClearSelection() {
  inkSelection = [];
  inkSelectRect = null;
  inkLassoPath = [];
  inkMoving = null;
}
function inkMoveSelection(dx, dy) {
  if (!inkMoving) return;
  for (const stroke of inkSelection) {
    const map = inkStrokeMapper(stroke);
    const orig = map ? inkMoving.orig.get(stroke) : null;
    if (!orig) continue;
    for (let i = 0; i < stroke.points.length; i += 1) {
      const m = map(orig[i]);
      stroke.points[i] = inkMakePoint(stroke, {x: m.x + dx, y: m.y + dy}, orig[i].p);
    }
  }
}
function inkDeleteSelection() {
  if (!inkSelection.length) return;
  inkPushUndo();
  noteInk = noteInk.filter(stroke => !inkSelection.includes(stroke));
  inkClearSelection();
  inkRedrawOverlay();
  inkMarkDirty();
}
function inkRecolorSelection(color) {
  if (!inkSelection.length) return;
  inkPushUndo();
  inkSelection.forEach(stroke => { stroke.color = color; });
  inkRedrawOverlay();
  inkMarkDirty();
}
function inkBindCanvas(canvas) {
  canvas.addEventListener('pointerdown', event => {
    if (!inkMode) return;
    if (event.pointerType === 'pen') inkPenSeen = true;
    // 手掌/手指抑制：手指滚动开启、或已检测到触控笔时，用触摸不书写（交给滚动/缩放）
    if (event.pointerType === 'touch' && (inkFingerScroll || inkPenSeen)) return;
    event.preventDefault();
    const point = inkEventPoint(event, canvas);
    try { canvas.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }

    if (inkTool === 'eraser') {
      inkPushUndo();
      inkErasing = true;
      if (inkEraseAt(point)) inkRedrawOverlay();
      return;
    }

    if (inkTool === 'select') {
      const bounds = inkSelectionBounds();
      if (bounds && point.x >= bounds.x0 && point.x <= bounds.x1 && point.y >= bounds.y0 && point.y <= bounds.y1) {
        inkPushUndo();
        inkMoving = {start: point, orig: new Map(inkSelection.map(s => [s, s.points.map(p => ({...p}))]))};
      } else if (inkLassoFree) {
        inkSelection = [];
        inkLassoPath = [{x: point.x, y: point.y}];
      } else {
        inkSelection = [];
        inkSelectRect = {x0: point.x, y0: point.y, x1: point.x, y1: point.y};
      }
      inkRedrawOverlay();
      return;
    }

    inkPushUndo();
    const page = inkPageAt(canvas, point);
    const stroke = {
      tool: inkTool,
      shape: inkTool === 'shape' ? inkShape : undefined,
      fill: inkTool === 'shape' ? inkShapeFill : undefined,
      dashed: inkShapeDash ? true : undefined,
      color: inkColor,
      width: inkWidthFor(inkTool),
      opacity: inkOpacity(inkTool),
      page: page ? page.key : null,
      points: [],
    };
    let firstPt = inkMakePoint(stroke, point, inkPressure(event));
    if (inkRulerOn && !stroke.page && !stroke.shape) firstPt = rulerProject(firstPt);
    stroke.points.push(firstPt);
    inkStroke = stroke;
    noteInk.push(stroke);
    inkRedrawOverlay();
  });
  canvas.addEventListener('pointermove', event => {
    if (!inkMode) return;
    const point = inkEventPoint(event, canvas);
    if (inkErasing) { if (inkEraseAt(point)) inkRedrawOverlay(); return; }
    if (inkMoving) {
      inkMoveSelection(point.x - inkMoving.start.x, point.y - inkMoving.start.y);
      inkRedrawOverlay();
      return;
    }
    if (inkLassoPath.length) {
      inkLassoPath.push({x: point.x, y: point.y});
      inkRedrawOverlay();
      return;
    }
    if (inkSelectRect) {
      inkSelectRect.x1 = point.x;
      inkSelectRect.y1 = point.y;
      inkRedrawOverlay();
      return;
    }
    if (inkStroke) {
      if (inkStroke.shape) {
        inkStroke.points = [inkStroke.points[0], inkMakePoint(inkStroke, point, inkPressure(event))];
        inkRedrawOverlay();
        return;
      }
      const map = inkStrokeMapper(inkStroke);
      const mapped = map ? inkStroke.points.map(map) : [];
      const last = mapped[mapped.length - 1];
      if (!last || Math.hypot(point.x - last.x, point.y - last.y) >= 1.2) {
        let nextPt = inkMakePoint(inkStroke, point, inkPressure(event));
        if (inkRulerOn && !inkStroke.page && !inkStroke.shape) nextPt = rulerProject(nextPt);
        inkStroke.points.push(nextPt);
        inkRedrawOverlay();
      }
    }
  });
  const finish = () => {
    if (inkErasing) { inkErasing = false; inkMarkDirty(); }
    if (inkMoving) { inkMoving = null; inkMarkDirty(); }
    if (inkLassoPath.length) {
      inkSelection = noteInk.filter(stroke => inkStrokeInPolygon(stroke, inkLassoPath));
      inkLassoPath = [];
      inkRedrawOverlay();
    }
    if (inkSelectRect) {
      const rect = {
        x0: Math.min(inkSelectRect.x0, inkSelectRect.x1),
        y0: Math.min(inkSelectRect.y0, inkSelectRect.y1),
        x1: Math.max(inkSelectRect.x0, inkSelectRect.x1),
        y1: Math.max(inkSelectRect.y0, inkSelectRect.y1),
      };
      inkSelection = noteInk.filter(stroke => inkRectHasStroke(stroke, rect));
      inkSelectRect = null;
      inkRedrawOverlay();
    }
    if (inkStroke) { inkStroke = null; inkMarkDirty(); }
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
}
function inkSetTool(tool) {
  inkTool = tool;
  if (tool !== 'select') { inkSelection = []; inkSelectRect = null; inkMoving = null; }
  const pens = ['pen', 'highlighter', 'pencil'];
  const main = document.querySelector('#ink-tool-main');
  if (main) {
    if (pens.includes(tool)) {
      main.dataset.inktool = tool;
      const mainLabel = main.querySelector('.notes-tool-label');
      if (mainLabel) mainLabel.textContent = text.drawToolLabels[tool];
    }
    main.classList.toggle('active', pens.includes(tool));
  }
  document.querySelectorAll('#note-ink-bar .notes-tool-menu-item[data-inktool]').forEach(item => item.classList.toggle('active', item.dataset.inktool === tool));
  const eraser = document.querySelector('#ink-tool-eraser');
  if (eraser) eraser.classList.toggle('active', tool === 'eraser');
  const shapeBtn = document.querySelector('#ink-tool-shape');
  if (shapeBtn) shapeBtn.classList.toggle('active', tool === 'shape');
  const selectBtn = document.querySelector('#ink-tool-select');
  if (selectBtn) selectBtn.classList.toggle('active', tool === 'select');
  const deleteBtn = document.querySelector('#ink-delete-select');
  if (deleteBtn) deleteBtn.hidden = inkSelection.length === 0;
  const canvas = document.querySelector('#note-ink-canvas');
  if (canvas) {
    canvas.classList.toggle('eraser', inkMode && tool === 'eraser');
    canvas.classList.toggle('ink-select', inkMode && tool === 'select');
  }
  drawCloseToolMenus();
  inkRedrawOverlay();
}
function toggleInkMode(on) {
  inkMode = on;
  const toggle = document.querySelector('#note-annotate');
  toggle.classList.toggle('active', on);
  toggle.setAttribute('aria-pressed', String(on));
  document.querySelector('#note-ink-bar').hidden = !on;
  if (on && view !== 'preview') { view = 'preview'; applyView(); }
  else mountInkOverlay();
}
document.querySelector('#note-annotate').addEventListener('click', () => toggleInkMode(!inkMode));
document.querySelector('#ink-exit').addEventListener('click', () => toggleInkMode(false));
document.querySelectorAll('#note-ink-bar [data-inktool]').forEach(button => {
  button.addEventListener('click', event => {
    if (!button.dataset.inktool) return;
    event.stopPropagation();
    inkSetTool(button.dataset.inktool);
  });
});
function syncInkColorBtn() {
  const btn = document.querySelector('#ink-color-btn');
  if (btn) btn.style.setProperty('--sw', inkColor);
}
document.querySelectorAll('#ink-palette .ink-swatch').forEach(button => button.addEventListener('click', () => {
  inkColor = button.dataset.color;
  document.querySelectorAll('#ink-palette .ink-swatch').forEach(item => item.classList.toggle('active', item === button));
  if (inkSelection.length) inkRecolorSelection(button.dataset.color);
  syncInkColorBtn();
}));
const inkColorInput = document.querySelector('#ink-color');
if (inkColorInput) inkColorInput.addEventListener('input', event => {
  inkColor = event.target.value;
  document.querySelectorAll('#ink-palette .ink-swatch').forEach(item => item.classList.remove('active'));
  if (inkSelection.length) inkRecolorSelection(inkColor);
  syncInkColorBtn();
});
const inkColorBtn = document.querySelector('#ink-color-btn');
const inkColorPopover = document.querySelector('#ink-color-popover');
if (inkColorBtn && inkColorPopover) {
  const placeColorPop = () => {
    const r = inkColorBtn.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    inkColorPopover.style.maxHeight = 'none';
    const w = 196;
    const natural = inkColorPopover.scrollHeight || 150;
    const h = Math.min(natural, vh - 16);
    const left = Math.max(8, Math.min(r.left, vw - w - 8));
    const below = vh - r.bottom - 10;
    const top = below >= h ? r.bottom + 6 : Math.max(8, r.top - 6 - h);
    inkColorPopover.style.position = 'fixed';
    inkColorPopover.style.left = `${Math.round(left)}px`;
    inkColorPopover.style.top = `${Math.round(top)}px`;
    inkColorPopover.style.maxHeight = `${Math.round(h)}px`;
    inkColorPopover.style.overflowY = 'auto';
  };
  inkColorBtn.addEventListener('click', event => {
    event.stopPropagation();
    if (inkColorPopover.hidden) { inkColorPopover.hidden = false; requestAnimationFrame(placeColorPop); }
    else inkColorPopover.hidden = true;
  });
  window.addEventListener('resize', () => { if (!inkColorPopover.hidden) placeColorPop(); });
  window.addEventListener('scroll', () => { if (!inkColorPopover.hidden) placeColorPop(); }, true);
  document.addEventListener('click', event => {
    if (!inkColorPopover.hidden && !inkColorPopover.contains(event.target) && event.target !== inkColorBtn) {
      inkColorPopover.hidden = true;
    }
  });
}
syncInkColorBtn();
function syncInkSizeBtns() {
  document.querySelectorAll('#ink-size-wrap .ink-size').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.width) === inkWidth);
  });
}
document.querySelector('#ink-width').addEventListener('input', event => { inkWidth = Number(event.target.value) || 3; syncInkSizeBtns(); });
document.querySelectorAll('#ink-size-wrap .ink-size').forEach(btn => btn.addEventListener('click', () => {
  inkWidth = Number(btn.dataset.width) || 3;
  const slider = document.querySelector('#ink-width');
  if (slider) slider.value = String(inkWidth);
  syncInkSizeBtns();
}));
syncInkSizeBtns();
document.querySelector('#ink-undo').addEventListener('click', () => {
  if (!inkUndoStack.length) return;
  inkRedoStack.push(JSON.stringify(noteInk));
  noteInk = JSON.parse(inkUndoStack.pop());
  inkClearSelection();
  inkRedrawOverlay();
  inkMarkDirty();
});
const inkRedoBtn = document.querySelector('#ink-redo');
if (inkRedoBtn) inkRedoBtn.addEventListener('click', () => {
  if (!inkRedoStack.length) return;
  inkUndoStack.push(JSON.stringify(noteInk));
  noteInk = JSON.parse(inkRedoStack.pop());
  inkClearSelection();
  inkRedrawOverlay();
  inkMarkDirty();
});
document.querySelector('#ink-clear').addEventListener('click', () => {
  if (!noteInk.length) return;
  if (!window.confirm(text.inkClearConfirm)) return;
  inkPushUndo();
  noteInk = [];
  inkClearSelection();
  inkRedrawOverlay();
  inkMarkDirty();
});
document.querySelectorAll('#note-ink-bar [data-inkshape]').forEach(item => item.addEventListener('click', event => {
  event.stopPropagation();
  inkShape = item.dataset.inkshape;
  document.querySelectorAll('#note-ink-bar [data-inkshape]').forEach(el => el.classList.toggle('active', el === item));
  const mainShape = document.querySelector('#ink-tool-shape');
  if (mainShape) {
    const shapeLabel = mainShape.querySelector('.notes-tool-label');
    if (shapeLabel) shapeLabel.textContent = (text.drawShapeLabels && text.drawShapeLabels[inkShape]) || item.textContent;
  }
  drawCloseToolMenus();
  inkSetTool('shape');
}));
const inkDeleteSel = document.querySelector('#ink-delete-select');
if (inkDeleteSel) inkDeleteSel.addEventListener('click', () => inkDeleteSelection());
function noteInkToDataURL() {
  const preview = inkPreview();
  if (!preview) return '';
  const width = preview.clientWidth;
  const height = Math.max(preview.clientHeight, preview.scrollHeight);
  const dpr = 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const stroke of noteInk) {
    const map = inkStrokeMapper(stroke);
    if (map) inkPaintStroke(ctx, stroke, map);
  }
  return canvas.toDataURL('image/png');
}
const ocrInkBtn = document.querySelector('#note-ocr-ink');
if (ocrInkBtn) ocrInkBtn.addEventListener('click', () => {
  if (currentId === null) { toast(uiText('请先选择或新建一篇笔记')); return; }
  if (!noteInk.length) { toast(uiText('本页还没有批注')); return; }
  runScan(noteInkToDataURL());
});
const inkShapeFillBtn = document.querySelector('#ink-shape-fill');
if (inkShapeFillBtn) inkShapeFillBtn.addEventListener('click', () => {
  inkShapeFill = !inkShapeFill;
  inkShapeFillBtn.classList.toggle('active', inkShapeFill);
  inkShapeFillBtn.setAttribute('aria-pressed', String(inkShapeFill));
});
const inkShapeDashBtn = document.querySelector('#ink-shape-dash');
if (inkShapeDashBtn) inkShapeDashBtn.addEventListener('click', () => {
  inkShapeDash = !inkShapeDash;
  inkShapeDashBtn.classList.toggle('active', inkShapeDash);
  inkShapeDashBtn.setAttribute('aria-pressed', String(inkShapeDash));
});
const inkFingerScrollBtn = document.querySelector('#ink-finger-scroll');
if (inkFingerScrollBtn) inkFingerScrollBtn.addEventListener('click', () => {
  inkFingerScroll = !inkFingerScroll;
  inkFingerScrollBtn.classList.toggle('active', inkFingerScroll);
  inkFingerScrollBtn.setAttribute('aria-pressed', String(inkFingerScroll));
  const canvas = document.querySelector('#note-ink-canvas');
  if (canvas) canvas.classList.toggle('finger-scroll', inkMode && inkFingerScroll);
});
const inkLassoFreeBtn = document.querySelector('#ink-lasso-free');
if (inkLassoFreeBtn) inkLassoFreeBtn.addEventListener('click', () => {
  inkLassoFree = !inkLassoFree;
  inkLassoFreeBtn.classList.toggle('active', inkLassoFree);
  inkLassoFreeBtn.setAttribute('aria-pressed', String(inkLassoFree));
  if (inkLassoFree) inkSetTool('select');
});
document.querySelector('#ink-width-label').textContent = text.inkWidth;
document.querySelectorAll('#ink-palette .ink-swatch').forEach(item => item.classList.toggle('active', item.dataset.color === inkColor));
inkSetTool('pen');
let inkResizeTimer = 0;
window.addEventListener('resize', () => {
  if (!inkMode) return;
  clearTimeout(inkResizeTimer);
  inkResizeTimer = setTimeout(() => { if (inkMode) mountInkOverlay(); }, 200);
});
const paperSelectInit = document.querySelector('#note-paper');
if (paperSelectInit) {
  paperSelectInit.addEventListener('change', () => {
    notePaper = paperSelectInit.value || 'blank';
    applyPaper();
    setDirty(true);
    saveNote(true);
  });
}
document.addEventListener('keydown', event => {
  if (!inkMode) return;
  const target = event.target;
  if (target && target.closest && target.closest('input, textarea, [contenteditable="true"]')) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && key === 'z') {
    event.preventDefault();
    document.querySelector(event.shiftKey ? '#ink-redo' : '#ink-undo')?.click();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && key === 'y') {
    event.preventDefault();
    document.querySelector('#ink-redo')?.click();
    return;
  }
  if (key === 'escape') { toggleInkMode(false); return; }
  if (key === 'delete' || key === 'backspace') {
    if (inkSelection.length) { event.preventDefault(); inkDeleteSelection(); }
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const toolMap = {p: 'pen', h: 'highlighter', l: 'pencil', e: 'eraser', s: 'select', x: 'shape'};
  if (toolMap[key]) { event.preventDefault(); inkSetTool(toolMap[key]); }
});

const addBoxBtnInit = document.querySelector('#note-add-box');
if (addBoxBtnInit) {
  addBoxBtnInit.addEventListener('click', () => {
    if (currentId === null) { toast(uiText('请先选择或新建一篇笔记')); return; }
    if (view !== 'preview') { view = 'preview'; applyView(); }
    noteBoxes.push({
      id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      x: 60, y: 60 + noteBoxes.length * 56, w: 240, text: '', fontSize: 16, color: '#22303c',
    });
    mountBoxes();
    setDirty(true);
    saveNote(true, {skipPreview: true});
  });
}

function buildExportHtml() {
  const preview = $('#note-preview');
  const clone = preview.cloneNode(true);
  clone.querySelectorAll('.note-ink-canvas, .note-figure-bar, .note-handle').forEach(node => node.remove());
  if (noteInk.length) {
    const width = preview.clientWidth;
    const height = Math.max(preview.clientHeight, preview.scrollHeight);
    const dpr = window.devicePixelRatio || 1;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const stroke of noteInk) {
      const map = inkStrokeMapper(stroke);
      if (map) inkPaintStroke(ctx, stroke, map);
    }
    const img = document.createElement('img');
    img.className = 'note-ink-export';
    img.src = canvas.toDataURL('image/png');
    img.setAttribute('style', `position:absolute;left:0;top:0;width:${width}px;`);
    clone.insertBefore(img, clone.firstChild);
  }
  return clone.innerHTML;
}
function buildAnnotatedPages() {
  const canvas = document.querySelector('#note-ink-canvas');
  const preview = inkPreview();
  if (!canvas || !preview || !noteInk.length) return [];
  const pages = [];
  for (const img of preview.querySelectorAll('.note-page')) {
    const naturalWidth = img.naturalWidth, naturalHeight = img.naturalHeight;
    if (!naturalWidth || !naturalHeight) continue;
    const rect = inkPageRect(img, canvas);
    if (!rect.width || !rect.height) continue;
    const out = document.createElement('canvas');
    out.width = naturalWidth;
    out.height = naturalHeight;
    const ctx = out.getContext('2d');
    try { ctx.drawImage(img, 0, 0, naturalWidth, naturalHeight); } catch (_) { continue; }
    const sx = naturalWidth / rect.width, sy = naturalHeight / rect.height;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, naturalWidth, naturalHeight);
    ctx.clip();
    ctx.translate(-rect.left * sx, -rect.top * sy);
    ctx.scale(sx, sy);
    for (const stroke of noteInk) {
      const map = inkStrokeMapper(stroke);
      if (map) inkPaintStroke(ctx, stroke, map);
    }
    ctx.restore();
    pages.push({image: out.toDataURL('image/png'), width: naturalWidth, height: naturalHeight});
  }
  return pages;
}
function applyPdfZoom() {
  const preview = inkPreview();
  if (!preview) return;
  preview.style.setProperty('--pdf-zoom', String(pdfZoom));
  const hasPages = inkPageImages().length > 0;
  const bar = document.querySelector('#pdf-zoom');
  if (bar) bar.hidden = !hasPages;
  const label = document.querySelector('#pdf-zoom-label');
  if (label) label.textContent = `${Math.round(pdfZoom * 100)}%`;
  mountInkOverlay();
  inkRedrawOverlay();
}
document.querySelector('#pdf-zoom-in').addEventListener('click', () => {
  pdfZoom = Math.min(4, Math.round((pdfZoom + 0.25) * 100) / 100);
  localStorage.setItem('smart-notes-pdf-zoom', String(pdfZoom));
  applyPdfZoom();
});
document.querySelector('#pdf-zoom-out').addEventListener('click', () => {
  pdfZoom = Math.max(0.4, Math.round((pdfZoom - 0.25) * 100) / 100);
  localStorage.setItem('smart-notes-pdf-zoom', String(pdfZoom));
  applyPdfZoom();
});
document.querySelector('#pdf-zoom-reset').addEventListener('click', () => {
  pdfZoom = 1;
  localStorage.setItem('smart-notes-pdf-zoom', '1');
  applyPdfZoom();
});
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* ---------- notes list ---------- */
function titleIndex() {
  const map = new Map();
  notes.forEach(note => {
    const key = note.title.trim().toLocaleLowerCase();
    if (key && !map.has(key)) map.set(key, note.id);
  });
  return map;
}

function setFilterSummary(kind, label, count) {
  const section = document.querySelector(`.notes-filter[data-filter-section="${kind}"]`);
  if (!section) return;
  const summary = section.querySelector('.notes-filter-summary');
  const countEl = section.querySelector('.notes-filter-count');
  if (summary) summary.textContent = label;
  if (countEl) countEl.textContent = count ? String(count) : '';
}

function renderTags() {
  const counts = new Map();
  notes.forEach(note => (note.tags || []).forEach(tag => counts.set(tag, (counts.get(tag) || 0) + 1)));
  const box = $('#notes-tags');
  const section = document.querySelector('.notes-filter[data-filter-section="tags"]');
  if (section) section.hidden = false;
  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh'));
  const datalist = $('#notes-tag-datalist');
  if (datalist) {
    datalist.innerHTML = entries.map(([tag]) => `<option value="${escapeHtml(tag)}"></option>`).join('');
  }
  if (!entries.length && !activeTag) {
    box.innerHTML = `<span class="notes-meta">${language === 'en' ? 'No tags yet — add tags above a note' : '暂无标签，可在笔记顶部栏快速添加'}</span>`;
    setFilterSummary('tags', uiText('全部'), 0);
    return;
  }
  box.innerHTML = `<button class="notes-tag ${activeTag ? '' : 'active'}" data-tag="">${uiText("全部")}</button>` +
    entries.map(([tag, count]) => `<button class="notes-tag ${activeTag === tag ? 'active' : ''}" data-tag="${escapeHtml(tag)}">#${escapeHtml(tag)} <b>${count}</b></button>`).join('');
  setFilterSummary('tags', activeTag ? `#${activeTag}` : uiText("全部"), entries.length);
}

function renderEditorTagBar() {
  const bar = $('#note-tag-bar');
  const pills = $('#note-tag-pills');
  if (!bar || !pills) return;
  bar.hidden = currentId === null;
  if (currentId === null) {
    pills.innerHTML = '';
    return;
  }
  pills.innerHTML = currentTags.map(tag => `
    <span class="note-tag-pill">
      <button type="button" class="note-tag-pill-text" data-filter-tag="${escapeHtml(tag)}" title="点击按此标签筛选并聚焦知识雷达">#${escapeHtml(tag)}</button>
      <button type="button" class="note-tag-pill-del" data-remove-tag="${escapeHtml(tag)}" aria-label="移除标签 ${escapeHtml(tag)}">×</button>
    </span>
  `).join('');
  const ctxTags = $('#note-tags');
  if (ctxTags) {
    ctxTags.innerHTML = currentTags.length
      ? currentTags.map(tag => `<span class="notes-tag">#${escapeHtml(tag)}</span>`).join('')
      : '<span class="notes-meta">' + uiText("（没有标签，点「AI 标签」生成）") + '</span>';
  }
}

async function addNoteTags(raw) {
  if (currentId === null) return;
  const next = mergeTagLists(currentTags, raw);
  if (next.length === currentTags.length) return;
  currentTags = next;
  notes = notes.map(n => n.id === currentId ? { ...n, tags: [...currentTags] } : n);
  renderEditorTagBar();
  renderTags();
  renderList();
  window.dispatchEvent(new CustomEvent('smartnotes:tags-changed', { detail: { noteId: currentId, tags: currentTags } }));
  await saveNote(true);
}

async function removeNoteTag(tag) {
  if (currentId === null) return;
  const target = String(tag || '').toLocaleLowerCase();
  const next = currentTags.filter(t => t.toLocaleLowerCase() !== target);
  if (next.length === currentTags.length) return;
  currentTags = next;
  notes = notes.map(n => n.id === currentId ? { ...n, tags: [...currentTags] } : n);
  renderEditorTagBar();
  renderTags();
  renderList();
  window.dispatchEvent(new CustomEvent('smartnotes:tags-changed', { detail: { noteId: currentId, tags: currentTags } }));
  await saveNote(true);
}

function loadCustomGroups() {
  try {
    const raw = localStorage.getItem('smart-notes-groups');
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter(name => typeof name === 'string' && name.trim()) : [];
  } catch (_) { return []; }
}

function saveCustomGroups() {
  try { localStorage.setItem('smart-notes-groups', JSON.stringify(customGroups)); } catch (_) {}
}

function allGroupNames() {
  const set = new Set(customGroups);
  notes.forEach(note => { if (note.group) set.add(note.group); });
  return [...set].sort((a, b) => a.localeCompare(b, 'zh'));
}

function createGroup(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  if (!customGroups.includes(trimmed)) { customGroups.push(trimmed); saveCustomGroups(); }
  return trimmed;
}

async function loadCategories() {
  try {
    categoryTree = await request('/api/notes/categories');
  } catch (_) {
    categoryTree = { notebooks: [], uncategorizedCount: 0 };
  }
  renderGroups();
  renderCategorySelects();
}

function categoryAllowedIds(catId) {
  if (catId === null || catId === undefined) return null;
  if (catId === 0) return new Set([0]);
  const ids = new Set([catId]);
  (categoryTree.notebooks || []).forEach(nb => {
    if (nb.id === catId) {
      (nb.sections || []).forEach(sec => ids.add(sec.id));
    }
  });
  return ids;
}

function findCategoryLabel(catId) {
  if (!catId) return uiText('全部');
  for (const nb of categoryTree.notebooks || []) {
    if (nb.id === catId) return nb.name;
    for (const sec of nb.sections || []) {
      if (sec.id === catId) return `${nb.name} / ${sec.name}`;
    }
  }
  return uiText('全部');
}

function renderCategorySelects() {
  const options = [`<option value="">${uiText('未分类')}</option>`];
  (categoryTree.notebooks || []).forEach(nb => {
    if (nb.sections && nb.sections.length) {
      options.push(`<optgroup label="📓 ${escapeHtml(nb.name)}">`);
      nb.sections.forEach(sec => {
        options.push(`<option value="${sec.id}">${escapeHtml(nb.name)} / ${escapeHtml(sec.name)}</option>`);
      });
      options.push('</optgroup>');
    } else {
      options.push(`<option value="${nb.id}">📓 ${escapeHtml(nb.name)}</option>`);
    }
  });
  const html = options.join('');
  const editorSel = $('#note-category-select');
  if (editorSel) {
    editorSel.innerHTML = html;
    editorSel.value = currentCategoryId ? String(currentCategoryId) : '';
  }
  const modalSel = $('#note-new-category-select');
  if (modalSel) {
    modalSel.innerHTML = html;
    modalSel.value = activeCategoryId && activeCategoryId > 0 ? String(activeCategoryId) : '';
  }
}

function renderGroups() {
  const box = $('#notes-groups');
  if (!box) return;
  const notebooks = categoryTree.notebooks || [];
  const uncategorized = notes.filter(n => !n.categoryId).length;

  let html = `
    <div class="nb-tree-quick">
      <button type="button" class="notes-tag ${activeCategoryId === null ? 'active' : ''}" data-cat-id="">${uiText('全部')} <b>${notes.length}</b></button>
      <button type="button" class="notes-tag ${activeCategoryId === 0 ? 'active' : ''}" data-cat-id="0">${uiText('未分类')} <b>${uncategorized}</b></button>
    </div>
    <div class="nb-tree-list">
  `;
  notebooks.forEach(nb => {
    const collapsed = collapsedNotebooks.has(nb.id);
    const nbActive = activeCategoryId === nb.id;
    const secHtml = (nb.sections || []).map(sec => `
      <div class="nb-section-row ${activeCategoryId === sec.id ? 'active' : ''}" data-cat-row="${sec.id}">
        <button type="button" class="nb-section-btn" data-cat-id="${sec.id}">
          <span class="nb-section-bar"></span>
          <span class="nb-section-name">${escapeHtml(sec.name)}</span>
          <span class="nb-cat-count">${sec.noteCount || 0}</span>
        </button>
        <span class="nb-cat-actions">
          <button type="button" class="nb-cat-act" data-cat-rename="${sec.id}" data-cat-name="${escapeHtml(sec.name)}" title="重命名分区">✎</button>
          <button type="button" class="nb-cat-act danger" data-cat-del="${sec.id}" data-cat-name="${escapeHtml(sec.name)}" title="删除分区">×</button>
        </span>
      </div>
    `).join('');

    html += `
      <div class="nb-notebook-node">
        <div class="nb-notebook-row ${nbActive ? 'active' : ''}">
          <button type="button" class="nb-chevron" data-nb-toggle="${nb.id}" title="展开/收起">${collapsed ? '▸' : '▾'}</button>
          <button type="button" class="nb-notebook-btn" data-cat-id="${nb.id}">
            <span class="nb-notebook-icon">📓</span>
            <span class="nb-notebook-name">${escapeHtml(nb.name)}</span>
            <span class="nb-cat-count">${nb.noteCount || 0}</span>
          </button>
          <span class="nb-cat-actions">
            <button type="button" class="nb-cat-act" data-sec-add="${nb.id}" title="新建分区">＋</button>
            <button type="button" class="nb-cat-act" data-cat-rename="${nb.id}" data-cat-name="${escapeHtml(nb.name)}" title="重命名笔记本">✎</button>
            <button type="button" class="nb-cat-act danger" data-cat-del="${nb.id}" data-cat-name="${escapeHtml(nb.name)}" title="删除笔记本">×</button>
          </span>
        </div>
        ${collapsed ? '' : `<div class="nb-sections-wrap">${secHtml || `<div class="nb-section-empty">暂无分区，点 ＋ 新建</div>`}</div>`}
      </div>
    `;
  });
  html += `</div>
    <button type="button" class="notes-tag notes-new-group nb-add-notebook" data-nb-add="1">＋ ${uiText('新建笔记本')}</button>`;
  box.innerHTML = html;

  const section = document.querySelector('.notes-filter[data-filter-section="groups"]');
  if (section) section.hidden = false;
  const label = activeCategoryId === null ? uiText('全部')
    : activeCategoryId === 0 ? uiText('未分类')
    : findCategoryLabel(activeCategoryId);
  setFilterSummary('groups', label, notebooks.length);
  renderGroupOptions(allGroupNames());
}

function renderGroupOptions(names) {
  const datalist = $('#notes-group-list');
  if (!datalist) return;
  datalist.innerHTML = names.map(name => `<option value="${escapeHtml(name)}"></option>`).join('');
}

function closeNoteMenu() {
  document.querySelectorAll('.notes-ctx-menu').forEach(el => el.remove());
}

async function assignNoteCategory(noteId, catId) {
  const targetId = catId ? Number(catId) : 0;
  const detail = await request(`/api/notes/${noteId}`, {
    method: 'PUT', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({categoryId: targetId}),
  });
  notes = notes.map(item => item.id === noteId ? {
    ...item,
    categoryId: detail.categoryId,
    group: detail.group,
    notebookId: detail.notebookId,
    notebookName: detail.notebookName,
    sectionName: detail.sectionName,
  } : item);
  if (currentId === noteId) {
    currentCategoryId = detail.categoryId || null;
    const sel = $('#note-category-select');
    if (sel) sel.value = currentCategoryId ? String(currentCategoryId) : '';
  }
  await loadCategories();
  renderList();
  return detail;
}

function openNoteMenu(event, noteId) {
  closeNoteMenu();
  const note = notes.find(item => item.id === noteId);
  const menu = document.createElement('div');
  menu.className = 'notes-ctx-menu';
  const rows = [`<div class="notes-ctx-title">${uiText("移动到笔记本 / 分区")}</div>`];
  rows.push(`<button class="notes-ctx-item ${!note || !note.categoryId ? 'active' : ''}" data-note-cat="0">${uiText("移出分类（未分类）")}</button>`);
  (categoryTree.notebooks || []).forEach(nb => {
    if (nb.sections && nb.sections.length) {
      rows.push(`<div class="notes-ctx-subtitle">📓 ${escapeHtml(nb.name)}</div>`);
      nb.sections.forEach(sec => rows.push(
        `<button class="notes-ctx-item ${note && note.categoryId === sec.id ? 'active' : ''}" data-note-cat="${sec.id}">↳ ${escapeHtml(sec.name)}</button>`
      ));
    } else {
      rows.push(`<button class="notes-ctx-item ${note && note.categoryId === nb.id ? 'active' : ''}" data-note-cat="${nb.id}">📓 ${escapeHtml(nb.name)}</button>`);
    }
  });
  rows.push(`<button class="notes-ctx-item notes-ctx-new" data-note-new-nb="1">＋ ${uiText("新建笔记本并移入…")}</button>`);
  menu.innerHTML = rows.join('');
  document.body.appendChild(menu);
  const pad = 8;
  const rect = menu.getBoundingClientRect();
  menu.style.left = Math.min(event.clientX, window.innerWidth - rect.width - pad) + 'px';
  menu.style.top = Math.min(event.clientY, window.innerHeight - rect.height - pad) + 'px';
  menu.addEventListener('click', async menuEvent => {
    const button = menuEvent.target.closest('.notes-ctx-item');
    if (!button) return;
    menuEvent.stopPropagation();
    if (button.dataset.noteNewNb) {
      const nbName = (window.prompt(uiText("新建笔记本名称"), '') || '').trim();
      if (nbName) {
        const nb = await request('/api/notes/categories', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({name: nbName, parentId: null}),
        });
        const secName = (window.prompt(uiText("新建分区名称（可选）"), '默认分区') || '').trim();
        let targetCatId = nb.id;
        if (secName) {
          const sec = await request('/api/notes/categories', {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({name: secName, parentId: nb.id}),
          });
          targetCatId = sec.id;
        }
        await assignNoteCategory(noteId, targetCatId);
      }
      closeNoteMenu();
      return;
    }
    await assignNoteCategory(noteId, Number(button.dataset.noteCat || 0));
    closeNoteMenu();
  });
}

function renderList() {
  const query = $('#notes-search').value.trim().toLocaleLowerCase();
  const list = $('#notes-list');
  const allowedCats = categoryAllowedIds(activeCategoryId);
  const items = notes.filter(note => {
    if (allowedCats) {
      if (activeCategoryId === 0) { if (note.categoryId) return false; }
      else if (!allowedCats.has(note.categoryId)) return false;
    }
    if (activeTag && !note.tags.includes(activeTag)) return false;
    if (activeMastery && (note.metadata?.mastery || '') !== activeMastery) return false;
    if (!query) return true;
    const domain = (note.metadata?.domain || '').toLocaleLowerCase();
    return note.title.toLocaleLowerCase().includes(query)
      || domain.includes(query)
      || (note.plainTextIndex || '').toLocaleLowerCase().includes(query)
      || (note.content || '').toLocaleLowerCase().includes(query)
      || note.tags.some(tag => tag.toLocaleLowerCase().includes(query));
  });
  const emptyState = $('#notes-empty-state');
  if (emptyState) emptyState.hidden = items.length > 0;
  $('#notes-list-empty').hidden = items.length > 0;
  const masteryLabels = language === 'en'
    ? { unknown: 'Unknown', learning: 'Learning', mastered: 'Mastered' }
    : { unknown: '未掌握', learning: '学习中', mastered: '已掌握' };
  list.innerHTML = items.map(note => {
    const shownTags = note.tags.slice(0, 4);
    const hiddenTags = note.tags.slice(4);
    const catLabel = note.sectionName ? `${note.notebookName} / ${note.sectionName}` : (note.notebookName || note.group || '');
    const modeBadge = note.editorMode === 'whiteboard' ? `<span class="notes-item-mode">🎨 白板</span>` : '';
    const mKey = note.metadata?.mastery;
    const masteryBadge = mKey && masteryLabels[mKey] ? `<span class="note-meta-chip mastery-${escapeHtml(mKey)}">${escapeHtml(masteryLabels[mKey])}</span>` : '';
    const domainBadge = note.metadata?.domain ? `<span>${escapeHtml(note.metadata.domain)}</span>` : '';
    return `
    <li class="notes-item ${note.id === currentId ? 'active' : ''}" data-id="${note.id}" draggable="true">
      <div class="notes-item-title">${note.pinned ? `<span class="notes-pin-dot" title="${uiText('置顶')}">●</span>` : ''}${escapeHtml(note.title) || uiText('未命名')}</div>
      <div class="notes-item-meta"><span class="notes-item-date">${escapeHtml((note.updated_at || '').replace('T', ' ').slice(0, 16))}</span> ${escapeHtml((note.summary || note.plainTextIndex || note.content || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim().slice(0, 48))}</div>
      ${(modeBadge || masteryBadge || domainBadge || catLabel || note.tags.length) ? `<div class="notes-item-tags">${modeBadge}${masteryBadge}${domainBadge}${catLabel ? `<span class="notes-item-group">📓 ${escapeHtml(catLabel)}</span>` : ''}${shownTags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}${hiddenTags.length ? `<span class="notes-item-tag-more" title="${escapeHtml(hiddenTags.join('、'))}">+${hiddenTags.length}</span>` : ''}</div>` : ''}
    </li>`;
  }).join('');
}

async function loadNotes(keepCurrent = true) {
  try {
    const remote = await request('/api/notes');
    notes = (remote || []).map(enrichNoteMeta);
    if (localStore) {
      await localStore.syncFromBackend(notes);
      setSyncPill('synced');
    }
  } catch (err) {
    if (localStore) {
      notes = (await localStore.listCards()).map(enrichNoteMeta);
      setSyncPill('offline');
    } else {
      throw err;
    }
  }
  if (!keepCurrent || !notes.some(note => note.id === currentId)) {
    if (currentId !== null && !notes.some(note => note.id === currentId)) {
      currentId = null;
      clearEditor();
    }
  }
  renderTags();
  try { await loadCategories(); } catch (_) { /* offline */ }
  renderList();
  window.dispatchEvent(new CustomEvent('smartnotes:notes-loaded', { detail: { notes } }));
}

/* ---------- editor ---------- */
function clearEditor() {
  noteInk = [];
  inkUndoStack = [];
  currentEditorMode = 'hybrid';
  currentCategoryId = null;
  currentTags = [];
  $('#note-title').value = '';
  $('#note-content').value = '';
  $('#note-preview').innerHTML = '';
  if ($('#note-category-select')) $('#note-category-select').value = '';
  if ($('#note-mode-badge')) $('#note-mode-badge').hidden = true;
  renderEditorTagBar();
  window.NotesHybridLayer?.clear();
  window.NotesHybridLayer?.setVisible(false);
  window.NotesWhiteboard?.setVisible(false);
  $('#notes-status').textContent = text.none;
  $('#notes-saved-at').textContent = '';
  renderContext(null);
  setDirty(false);
  window.dispatchEvent(new CustomEvent('smartnotes:note-cleared'));
}

function setDirty(value) {
  dirty = value;
  if (currentId !== null) $('#notes-status').textContent = value ? text.unsaved : text.saved;
}

function renderPreview() {
  const html = renderMarkdown($('#note-content').value);
  const node = $('#note-preview');
  node.innerHTML = html;
  node.querySelectorAll('.wiki-link').forEach(link => {
    const title = link.dataset.wiki;
    const id = titleIndex().get(title.trim().toLocaleLowerCase());
    if (!id) link.classList.add('missing');
    link.addEventListener('click', async event => {
      event.preventDefault();
      const target = titleIndex().get(title.trim().toLocaleLowerCase());
      if (target) { await openNote(target); }
      else {
        const created = await request('/api/notes', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({title: title.trim(), content: ''}),
        });
        await loadNotes(false);
        await openNote(created.id);
      }
    });
  });
  bindNoteFigures(node);
  applyPdfZoom();
  applyPaper();
  mountBoxes();
  renderPages(node);
  rulerRender();
}

function setViewTab(active) {
  ['edit', 'preview', 'draw'].forEach(name => {
    const button = $(`#notes-tab-${name}`);
    const on = name === active;
    button.classList.toggle('active', on);
    button.setAttribute('aria-selected', String(on));
  });
}

function applyView() {
  const isWhiteboard = currentEditorMode === 'whiteboard';
  const viewTabs = document.querySelector('.notes-view-tabs');
  const annotateBtn = $('#note-annotate');
  const addBoxBtn = $('#note-add-box');
  const modeBadge = $('#note-mode-badge');
  if (modeBadge) {
    modeBadge.hidden = currentId === null;
    modeBadge.textContent = isWhiteboard ? '🎨 无限白板' : '📝 文档混排';
    modeBadge.classList.toggle('is-whiteboard', isWhiteboard);
  }
  if (viewTabs) viewTabs.hidden = isWhiteboard;
  if (annotateBtn) annotateBtn.hidden = isWhiteboard;
  if (addBoxBtn) addBoxBtn.hidden = isWhiteboard;
  if (isWhiteboard) {
    if (typeof inkMode !== 'undefined' && inkMode && typeof toggleInkMode === 'function') toggleInkMode(false);
    $('#note-content').hidden = true;
    $('#note-preview').hidden = true;
    $('#notes-draw').hidden = true;
    window.NotesHybridLayer?.setVisible(false);
    window.NotesWhiteboard?.setVisible(true);
    return;
  }
  window.NotesWhiteboard?.setVisible(false);
  const previewing = view === 'preview';
  const drawing = view === 'draw';
  $('#note-content').hidden = previewing || drawing;
  $('#note-preview').hidden = !previewing;
  $('#notes-draw').hidden = !drawing;
  if (drawing) {
    window.NotesHybridLayer?.setVisible(false);
  } else if (previewing) {
    window.NotesHybridLayer?.setVisible(currentId !== null, { readonly: true });
  } else {
    window.NotesHybridLayer?.setVisible(currentId !== null, { readonly: false });
  }
  setViewTab(view);
  if (previewing) renderPreview();
  if (drawing) drawResize();
}

async function openNote(id) {
  if (dirty && currentId !== null && currentId !== id) await saveNote(true);
  let detail;
  try {
    detail = enrichNoteMeta(await request(`/api/notes/${id}`));
    if (localStore) await localStore.saveCard(detail);
  } catch (err) {
    if (localStore) {
      detail = enrichNoteMeta(await localStore.getCard(id));
      if (!detail) throw err;
    } else {
      throw err;
    }
  }
  currentId = detail.id;
  currentEditorMode = detail.editorMode === 'whiteboard' ? 'whiteboard' : 'hybrid';
  currentCategoryId = detail.categoryId || null;
  currentTags = mergeTagLists(detail.tags);
  if ($('#note-category-select')) {
    $('#note-category-select').value = currentCategoryId ? String(currentCategoryId) : '';
  }
  renderEditorTagBar();

  if (currentEditorMode === 'whiteboard') {
    noteInk = [];
    notePaper = 'blank';
    noteBoxes = [];
    $('#note-content').value = '';
    window.NotesHybridLayer?.clear();
    window.NotesWhiteboard?.setData(detail.whiteboardData || { elements: [], appState: {}, files: {} });
  } else {
    const hybridMd = detail.hybridData && typeof detail.hybridData.markdown === 'string'
      ? detail.hybridData.markdown
      : (detail.content || '');
    const inkParsed = extractInk(hybridMd);
    const paperParsed = extractPaper(inkParsed.clean);
    const boxParsed = extractBoxes(paperParsed.clean);
    noteInk = inkParsed.strokes;
    notePaper = paperParsed.paper;
    noteBoxes = boxParsed.boxes;
    inkUndoStack = [];
    inkRedoStack = [];
    inkClearSelection();
    $('#note-content').value = boxParsed.clean;
    window.NotesHybridLayer?.setObjects((detail.hybridData && detail.hybridData.floatingObjects) || []);
  }

  $('#note-title').value = detail.title;
  $('#note-pin').textContent = detail.pinned ? text.unpin : text.pin;
  $('#note-pin').classList.toggle('active', detail.pinned);
  $('#note-group').value = detail.group || '';
  $('#notes-saved-at').textContent = detail.updated_at ? `${text.savedAt} ${detail.updated_at.replace('T', ' ').slice(0, 16)}` : '';
  notes = notes.map(note => note.id === id
    ? {
        ...note,
        title: detail.title,
        content: detail.content,
        summary: detail.summary,
        tags: detail.tags,
        pinned: detail.pinned,
        group: detail.group,
        categoryId: detail.categoryId,
        editorMode: detail.editorMode,
        plainTextIndex: detail.plainTextIndex,
        notebookId: detail.notebookId,
        notebookName: detail.notebookName,
        sectionName: detail.sectionName,
        updated_at: detail.updated_at,
      }
    : note);
  renderList();
  renderContext(detail);
  applyView();
  setDirty(false);
  window.dispatchEvent(new CustomEvent('smartnotes:note-opened', { detail: { note: detail } }));
}

function renderContext(detail) {
  const has = !!detail;
  $('#block-expand').hidden = !has;
  $('#block-summary').hidden = !has;
  $('#block-tags').hidden = !has;
  $('#block-related').hidden = !has;
  $('#block-organize').hidden = !has;
  if (!has) {
    clearOrganize();
    $('#note-summary').textContent = '';
    $('#note-tags').innerHTML = '';
    $('#note-links').innerHTML = '';
    $('#note-backlinks').innerHTML = '';
    $('#note-related').innerHTML = '';
    $('#link-count').textContent = '0';
    $('#backlink-count').textContent = '0';
    return;
  }
  $('#note-summary').textContent = detail.summary || uiText('（还没有摘要，点上方「AI 摘要」生成）');
  $('#note-tags').innerHTML = detail.tags.length
    ? detail.tags.map(tag => `<span class="notes-tag">${escapeHtml(tag)}</span>`).join('')
    : '<span class="notes-meta">' + uiText("（没有标签，点「AI 标签」生成）") + '</span>';
  const links = detail.links || [];
  const backlinks = detail.backlinks || [];
  $('#link-count').textContent = String(links.length);
  $('#backlink-count').textContent = String(backlinks.length);
  $('#note-links').innerHTML = links.length ? links.map(link => `
    <li class="notes-link ${link.exists ? '' : 'missing'}">
      <a data-id="${link.note_id ?? ''}" data-title="${escapeHtml(link.title)}">${escapeHtml(link.title)}</a>
      ${link.exists
        ? `<span class="notes-link-kind ${link.kind}">${link.kind === 'ai' ? 'AI' : ''}</span>`
        : `<button type="button" class="quiet notes-link-create" data-create-wiki="${escapeHtml(link.title)}" title="一键创建并打开此笔记">＋ 创建</button>`}
    </li>`).join('') : '<li class="notes-meta">' + uiText("用 [[标题]] 添加链接") + '</li>';
  $('#note-backlinks').innerHTML = backlinks.length ? backlinks.map(link => `
    <li class="notes-link"><a data-id="${link.note_id}">${escapeHtml(link.title)}</a>${link.editorMode === 'whiteboard' ? '<span class="notes-link-kind">白板</span>' : ''}</li>`).join('')
    : '<li class="notes-meta">' + uiText("还没有其它笔记链接到这里") + '</li>';
  $('#note-related').innerHTML = '<li class="notes-meta">' + uiText("点上方「AI 相关」查找相关笔记") + '</li>';
  [['#note-links'], ['#note-backlinks']].forEach(([sel]) => {
    $(sel).querySelectorAll('a[data-id]').forEach(link => link.addEventListener('click', async () => {
      const target = link.dataset.id || titleIndex().get((link.dataset.title || '').toLocaleLowerCase());
      if (target) {
        await openNote(Number(target));
      } else if (link.dataset.title) {
        await createAndOpenWikiNote(link.dataset.title);
      }
    }));
  });
  $('#note-links').querySelectorAll('[data-create-wiki]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await createAndOpenWikiNote(btn.dataset.createWiki);
    });
  });
}

async function createAndOpenWikiNote(rawTitle) {
  const title = (rawTitle || '').trim();
  if (!title) return;
  const existing = titleIndex().get(title.toLocaleLowerCase());
  if (existing) {
    await openNote(existing);
    return;
  }
  const created = await request('/api/notes', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      title,
      content: '',
      editorMode: 'hybrid',
      categoryId: currentCategoryId || undefined,
    }),
  });
  await loadNotes(false);
  await openNote(created.id);
}

async function saveNote(silent = false, options = {}) {
  if (currentId === null) return;
  $('#notes-status').textContent = text.saving;
  const titleVal = $('#note-title').value.trim() || uiText('未命名笔记');
  let payload;
  if (currentEditorMode === 'whiteboard') {
    const wbData = window.NotesWhiteboard ? window.NotesWhiteboard.getData() : { elements: [], appState: {}, files: {} };
    payload = {
      title: titleVal,
      content: '',
      tags: currentTags,
      editorMode: 'whiteboard',
      whiteboardData: wbData,
      categoryId: currentCategoryId ? Number(currentCategoryId) : 0,
    };
  } else {
    const fullContent = $('#note-content').value + paperComment() + boxComment() + inkComment();
    const floatingObjects = window.NotesHybridLayer ? window.NotesHybridLayer.getObjects() : [];
    const parsedFm = window.SmartNotesStem ? window.SmartNotesStem.parseFrontmatter(fullContent) : { metadata: {} };
    const mergedTags = mergeTagLists(currentTags, parsedFm.metadata?.tags);
    currentTags = mergedTags;
    payload = {
      title: titleVal,
      content: fullContent,
      tags: mergedTags,
      editorMode: 'hybrid',
      hybridData: { markdown: fullContent, floatingObjects },
      categoryId: currentCategoryId ? Number(currentCategoryId) : 0,
    };
  }
  try {
    let detail;
    if (localStore) {
      await localStore.saveCard({ id: currentId, ...payload });
    }
    try {
      detail = enrichNoteMeta(await request(`/api/notes/${currentId}`, {
        method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload),
      }));
      if (localStore) {
        await localStore.saveCard(detail);
        setSyncPill('synced');
      }
    } catch (netErr) {
      if (!localStore) throw netErr;
      detail = enrichNoteMeta(await localStore.getCard(currentId));
      setSyncPill('offline');
    }
    notes = notes.map(note => note.id === currentId
      ? enrichNoteMeta({
          ...note,
          title: detail.title,
          content: detail.content,
          summary: detail.summary,
          tags: detail.tags,
          pinned: detail.pinned,
          group: detail.group,
          categoryId: detail.categoryId,
          editorMode: detail.editorMode,
          metadata: detail.metadata,
          templateType: detail.templateType,
          hybridData: detail.hybridData,
          whiteboardData: detail.whiteboardData,
          plainTextIndex: detail.plainTextIndex,
          notebookId: detail.notebookId,
          notebookName: detail.notebookName,
          sectionName: detail.sectionName,
          updated_at: detail.updated_at,
        })
      : note);
    renderList();
    renderTags();
    renderEditorTagBar();
    renderContext(detail);
    if (currentEditorMode === 'whiteboard') {
      window.NotesWhiteboard?.renderLinksBar();
    } else if (view === 'preview' && !options.skipPreview) {
      renderPreview();
    }
    $('#notes-saved-at').textContent = `${text.savedAt} ${(detail.updated_at || '').replace('T', ' ').slice(0, 16)}`;
    setDirty(false);
    window.dispatchEvent(new CustomEvent('smartnotes:note-saved', { detail: { note: detail } }));
    if (!silent) toast(text.saved);
  } catch (error) {
    $('#notes-status').textContent = text.failed + error.message;
    toast(text.failed + error.message);
  }
}

/* ---------- AI ---------- */
async function ensureSaved() {
  if (currentId === null) return false;
  if (dirty) await saveNote(true);
  return true;
}

async function runSummary(refresh = false) {
  if (currentId === null) return;
  await ensureSaved();
  $('#notes-status').textContent = text.generating;
  showProgress(text.generating);
  try {
    const result = await request(`/api/notes/${currentId}/ai/summary${refresh ? '?refresh=true' : ''}`, {method: 'POST'});
    notes = notes.map(note => note.id === currentId ? {...note, summary: result.summary} : note);
    $('#note-summary').textContent = result.summary;
    renderList();
    $('#notes-status').textContent = text.saved;
  } catch (error) { $('#notes-status').textContent = text.aiFailed + error.message; }
  finally { hideProgress(); }
}

async function runTags() {
  if (currentId === null) return;
  await ensureSaved();
  $('#notes-status').textContent = text.generating;
  showProgress(text.generating);
  try {
    const result = await request(`/api/notes/${currentId}/ai/tags`, {method: 'POST'});
    currentTags = mergeTagLists(result.tags);
    notes = notes.map(note => note.id === currentId ? {...note, tags: currentTags} : note);
    if (localStore) {
      const cur = notes.find(n => n.id === currentId);
      if (cur) await localStore.saveCard(cur);
    }
    renderEditorTagBar();
    renderTags(); renderList();
    window.dispatchEvent(new CustomEvent('smartnotes:tags-changed', { detail: { noteId: currentId, tags: currentTags } }));
    $('#notes-status').textContent = text.saved;
  } catch (error) { $('#notes-status').textContent = text.aiFailed + error.message; }
  finally { hideProgress(); }
}

async function runRelated() {
  if (currentId === null) return;
  await ensureSaved();
  $('#notes-status').textContent = text.generating;
  showProgress(text.generating);
  try {
    const result = await request(`/api/notes/${currentId}/ai/related`, {method: 'POST'});
    const box = $('#note-related');
    box.innerHTML = result.related.length ? result.related.map(item => `
      <li class="notes-link">
        <a data-id="${item.note_id}">${escapeHtml(item.title)}</a>
        ${item.reason ? `<span class="notes-reason">${escapeHtml(item.reason)}</span>` : ''}
      </li>`).join('') : `<li class="notes-meta">${text.akiRelatedEmpty}</li>`;
    box.querySelectorAll('a[data-id]').forEach(link => link.addEventListener('click', () => openNote(Number(link.dataset.id))));
    $('#notes-status').textContent = text.saved;
  } catch (error) { $('#notes-status').textContent = text.aiFailed + error.message; }
  finally { hideProgress(); }
}

let organizeResult = '';

async function runOrganize() {
  if (currentId === null) { toast(text.scanNoNote); return; }
  await ensureSaved();
  const instruction = $('#organize-instruction').value.trim();
  $('#notes-status').textContent = text.organizing;
  showProgress(text.organizing);
  try {
    const result = await request(`/api/notes/${currentId}/ai/organize`, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({instruction}),
    });
    organizeResult = result.text;
    const preview = $('#organize-preview');
    preview.innerHTML = renderMarkdown(result.text);
    preview.hidden = false;
    $('#organize-actions').hidden = false;
    $('#notes-status').textContent = text.organizeReady;
    toast(text.organizeReady);
  } catch (error) {
    $('#notes-status').textContent = text.aiFailed + error.message;
    toast(text.aiFailed + error.message);
  }
  hideProgress();
}

function applyOrganize(mode) {
  if (!organizeResult) return;
  window.SmartNotesCopilot?.captureCurrentSnapshot?.(mode === 'replace' ? 'AI 整理替换正文' : 'AI 整理追加到末尾');
  const area = $('#note-content');
  if (mode === 'replace') {
    area.value = organizeResult;
  } else {
    const prefix = area.value && !/\n\s*$/.test(area.value) ? '\n\n' : '';
    area.value = area.value + prefix + organizeResult;
  }
  setDirty(true);
  if (view === 'preview') renderPreview();
  clearOrganize();
  $('#notes-status').textContent = text.unsaved;
}

function clearOrganize() {
  organizeResult = '';
  $('#organize-preview').innerHTML = '';
  $('#organize-preview').hidden = true;
  $('#organize-actions').hidden = true;
}

async function runExpand() {
  if (currentId === null) return;
  await ensureSaved();
  const area = $('#note-content');
  const selection = area.value.substring(area.selectionStart, area.selectionEnd);
  const instruction = $('#expand-instruction').value.trim();
  $('#notes-status').textContent = text.generating;
  showProgress(text.generating);
  try {
    const result = await request(`/api/notes/${currentId}/ai/expand`, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({instruction, selection}),
    });
    await window.SmartNotesCopilot?.captureCurrentSnapshot?.('AI 扩写 / 续写');
    const insertAt = area.selectionEnd || area.value.length;
    const prefix = area.value && !/\n\s*$/.test(area.value.slice(0, insertAt)) ? '\n\n' : '';
    area.value = area.value.slice(0, insertAt) + prefix + result.text + area.value.slice(insertAt);
    setDirty(true);
    if (view === 'preview') renderPreview();
    $('#notes-status').textContent = text.unsaved;
  } catch (error) { $('#notes-status').textContent = text.aiFailed + error.message; }
  hideProgress();
}

/* ---------- handwriting scan ---------- */
function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(uiText('读取图片失败')));
    reader.readAsDataURL(file);
  });
}

function shrinkImage(dataUrl, maxSide = 1600) {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      if (scale >= 1 || !image.width || !image.height) { resolve(dataUrl); return; }
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const isPng = dataUrl.startsWith('data:image/png');
      resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.85));
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}

async function runScan(dataUrl) {
  if (currentId === null) { toast(text.scanNoNote); return; }
  $('#notes-status').textContent = text.scanning;
  showProgress(text.scanning);
  try {
    const started = await request(`/api/notes/${currentId}/handwriting`, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({image: dataUrl}),
    });
    let result = null;
    const deadline = Date.now() + 15 * 60 * 1000;
    while (Date.now() < deadline) {
      await sleep(1200);
      const job = await request(`/api/notes/jobs/${started.job_id}`);
      setProgress(job.message || text.scanning, job.total ? job.progress : null);
      if (job.status === 'done') { result = job.result; break; }
      if (job.status === 'error') { throw new Error(job.error || uiText('识别失败')); }
    }
    if (!result) throw new Error(uiText('识别超时，请重试或减少页数'));
    const area = $('#note-content');
    const insertAt = area.selectionEnd || area.value.length;
    const prefix = area.value && !/\n\s*$/.test(area.value.slice(0, insertAt)) ? '\n\n' : '';
    const block = `${result.image_markdown}\n\n${result.text}`;
    area.value = area.value.slice(0, insertAt) + prefix + block + area.value.slice(insertAt);
    setDirty(true);
    if (view === 'preview') renderPreview();
    await saveNote(true);
    toast(text.scanDone);
  } catch (error) {
    $('#notes-status').textContent = text.scanFailed + error.message;
    toast(text.scanFailed + error.message);
  } finally {
    hideProgress();
  }
}

async function scanFile(file) {
  if (!file) return;
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
  if (!isPdf && !file.type.startsWith('image/')) { toast(text.scanFailed + 'unsupported file'); return; }
  try {
    const raw = await readImageFile(file);
    runScan(isPdf ? raw : await shrinkImage(raw));
  } catch (error) {
    toast(text.scanFailed + error.message);
  }
}

/* ---------- GeoGebra-lite drawing board ---------- */
const drawState = {
  canvas: null, ctx: null, dpr: 1, scale: 44, origin: {x: 0, y: 0}, initialized: false,
  tool: 'move', color: '#22303c', penWidth: 3, objects: [], nextId: 1, pending: [], pendingObjects: [],
  selected: null, drag: null, snap: null, viewVersion: 0, stroke: null, lasso: null, erasing: false,
  inkSelection: [], inkSelectionBBox: null,
  mouse: {x: 0, y: 0, world: {x: 0, y: 0}}, undoStack: [], redoStack: []
};
const drawInkTools = ['pen', 'highlighter', 'pencil'];
const drawShapeTools = ['arrow', 'rect', 'ellipse', 'triangle'];
function drawInkOpacity(tool) {
  if (tool === 'highlighter') return 0.32;
  if (tool === 'pencil') return 0.72;
  return 1;
}
function drawInkWidth(tool) {
  const base = drawState.penWidth;
  if (tool === 'highlighter') return base * 3.2;
  if (tool === 'pencil') return Math.max(1, base * 0.7);
  return base;
}
function drawPressure(event) {
  if (event && event.pointerType === 'pen' && event.pressure > 0) return event.pressure;
  return 0.5;
}
function drawEraserRadius() { return Math.max(6, drawInkWidth('pen') * 2.2) / drawState.scale; }
function drawStrokeNear(o, world, radius) {
  const pts = o.points || [];
  if (pts.length === 1) return drawDistance(pts[0], world) <= radius;
  for (let i = 1; i < pts.length; i += 1) {
    if (drawPointToSegment(world, pts[i - 1], pts[i], false) <= radius) return true;
  }
  return false;
}
function drawEraseInkAt(world, radius) {
  const before = drawState.objects.length;
  drawState.objects = drawState.objects.filter(o => !(o.type === 'ink' && drawStrokeNear(o, world, radius)));
  return before !== drawState.objects.length;
}
function drawPointInPolygon(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const a = poly[i], b = poly[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
function drawInkSelectionBox() {
  const points = [];
  for (const o of drawState.objects) {
    if (o.type === 'ink' && drawState.inkSelection.includes(o.id)) points.push(...o.points);
  }
  if (!points.length) return null;
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  return {minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys)};
}
function drawLassoSelect(poly) {
  if (poly.length < 3) { drawState.inkSelection = []; return; }
  const selected = [];
  for (const o of drawState.objects) {
    if (o.type !== 'ink' || !o.points.length) continue;
    let inside = 0;
    for (const p of o.points) if (drawPointInPolygon(p, poly)) inside += 1;
    if (inside >= Math.max(1, o.points.length * 0.6)) selected.push(o.id);
  }
  drawState.inkSelection = selected;
  drawState.inkSelectionBBox = drawInkSelectionBox();
}
function drawPointInRect(p, box) {
  const pad = 2 / drawState.scale;
  return p.x >= box.minX - pad && p.x <= box.maxX + pad && p.y >= box.minY - pad && p.y <= box.maxY + pad;
}
function drawSelectedStrokes() {
  return drawState.objects.filter(o => o.type === 'ink' && drawState.inkSelection.includes(o.id));
}
function drawApplyInkStyleToSelection() {
  if (!drawState.inkSelection.length) return;
  for (const o of drawSelectedStrokes()) {
    o.color = drawState.color;
    o.width = drawInkWidth(o.tool);
  }
  drawRender();
}
function drawInkStroke(ctx, o, selected) {
  const pts = o.points || [];
  if (!pts.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = o.color;
  ctx.fillStyle = o.color;
  if (selected) {
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#1f6feb';
    ctx.lineWidth = (o.width || 3) + 4;
    if (pts.length === 1) {
      const s = drawW2S(pts[0]);
      ctx.beginPath(); ctx.arc(s.x, s.y, (o.width || 3) / 2 + 3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath();
      for (let i = 1; i < pts.length; i += 1) { const a = drawW2S(pts[i - 1]), b = drawW2S(pts[i]); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      ctx.stroke();
    }
    ctx.globalAlpha = o.opacity ?? 1;
    ctx.strokeStyle = o.color;
  } else {
    ctx.globalAlpha = o.opacity ?? 1;
  }
  if (o.tool === 'highlighter') ctx.globalCompositeOperation = 'multiply';
  if (pts.length === 1) {
    const s = drawW2S(pts[0]);
    ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(1, (o.width || 3) / 2), 0, Math.PI * 2); ctx.fill();
  } else {
    for (let i = 1; i < pts.length; i += 1) {
      const a = drawW2S(pts[i - 1]), b = drawW2S(pts[i]);
      const press = ((pts[i - 1].p ?? 0.5) + (pts[i].p ?? 0.5)) / 2;
      ctx.lineWidth = o.tool === 'pen' ? Math.max(0.6, (o.width || 3) * (0.35 + press * 1.3)) : Math.max(0.8, o.width || 3);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  ctx.restore();
}
const drawSegCache = new WeakMap();

const drawMathScope = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, abs: Math.abs, log: Math.log,
  ln: Math.log, exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign,
  min: Math.min, max: Math.max, pow: Math.pow, pi: Math.PI, e: Math.E
};
const drawFnNames = Object.keys(drawMathScope);
const drawFnValues = drawFnNames.map(name => drawMathScope[name]);

function drawW2S(p) { return {x: drawState.origin.x + p.x * drawState.scale, y: drawState.origin.y - p.y * drawState.scale}; }
function drawS2W(p) { return {x: (p.x - drawState.origin.x) / drawState.scale, y: (drawState.origin.y - p.y) / drawState.scale}; }
function drawDistance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function drawPointById(id) { return drawState.objects.find(o => o.id === id) || null; }
function drawHexAlpha(hex, alpha) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match) return `rgba(226,35,26,${alpha})`;
  const num = parseInt(match[1], 16);
  return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${alpha})`;
}

function drawInit() {
  drawState.canvas = $('#notes-draw-canvas');
  if (!drawState.canvas) return;
  drawState.ctx = drawState.canvas.getContext('2d');
  drawBind();
  if (window.ResizeObserver) new ResizeObserver(() => drawResize()).observe($('#notes-draw-stage'));
  window.addEventListener('resize', () => drawResize());
}

function drawResize() {
  const canvas = drawState.canvas;
  if (!canvas) return;
  const stage = $('#notes-draw-stage');
  const rect = stage.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = window.devicePixelRatio || 1;
  drawState.dpr = dpr;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  if (!drawState.initialized) {
    drawState.origin = {x: rect.width / 2, y: rect.height / 2};
    drawState.initialized = true;
  }
  drawRender();
}

/* ---- history ---- */
function drawSnapshot() {
  drawState.undoStack.push(JSON.stringify({objects: drawState.objects, nextId: drawState.nextId}));
  if (drawState.undoStack.length > 60) drawState.undoStack.shift();
  drawState.redoStack.length = 0;
}
function drawRestore(json) {
  const data = JSON.parse(json);
  drawState.objects = data.objects.map(o => {
    if (o.type !== 'curve') return o;
    const compiled = drawTryCompileEquation(o.text);
    return compiled ? {...o, F: compiled.F, fn: compiled.fn} : {...o, F: null, fn: null};
  });
  drawState.nextId = data.nextId;
  drawState.selected = null;
  drawState.pending = [];
  drawState.pendingObjects = [];
  drawRender();
}
function drawUndo() {
  if (!drawState.undoStack.length) return;
  drawState.redoStack.push(JSON.stringify({objects: drawState.objects, nextId: drawState.nextId}));
  drawRestore(drawState.undoStack.pop());
}
function drawRedo() {
  if (!drawState.redoStack.length) return;
  drawState.undoStack.push(JSON.stringify({objects: drawState.objects, nextId: drawState.nextId}));
  drawRestore(drawState.redoStack.pop());
}

/* ---- construction helpers ---- */
function drawNextName() {
  const used = new Set(drawState.objects.filter(o => o.type === 'point').map(o => o.name));
  for (let i = 0; i < 26; i += 1) {
    const name = String.fromCharCode(65 + i);
    if (!used.has(name)) return name;
  }
  return `P${drawState.nextId}`;
}
function drawAddPoint(world) {
  const point = {id: drawState.nextId++, type: 'point', x: world.x, y: world.y, name: drawNextName(), color: drawState.color};
  drawState.objects.push(point);
  return point;
}
function drawGetOrCreatePoint(screen, excludeId) {
  const snap = drawSnapWorld(screen, excludeId);
  if (snap.snap && snap.kind === 'point') {
    const point = drawPointById(snap.pointId);
    if (point) return point;
  }
  return drawAddPoint(snap.world);
}
function drawPointToSegment(p, a, b, infinite) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (!len2) return drawDistance(p, a);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  if (!infinite) t = Math.max(0, Math.min(1, t));
  return drawDistance(p, {x: a.x + t * dx, y: a.y + t * dy});
}
function drawProjectToSegment(p, a, b, infinite) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (!len2) return {x: a.x, y: a.y};
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  if (!infinite) t = Math.max(0, Math.min(1, t));
  return {x: a.x + t * dx, y: a.y + t * dy};
}
function drawLineGeometry(o) {
  if (o.a !== undefined && o.b !== undefined) {
    const a = drawPointById(o.a), b = drawPointById(o.b);
    return a && b ? {a, b} : null;
  }
  if (o.through !== undefined && o.dir) {
    const p = drawPointById(o.through);
    return p ? {a: p, b: {x: p.x + o.dir.x, y: p.y + o.dir.y}} : null;
  }
  if (o.at && o.dir) return {a: o.at, b: {x: o.at.x + o.dir.x, y: o.at.y + o.dir.y}};
  return null;
}
function drawIsConic(o) {
  return o.type === 'curve' || o.type === 'circle';
}
function drawShapeCorners(o) {
  const a = drawPointById(o.a), b = drawPointById(o.b);
  return a && b ? {a, b} : null;
}
function drawShapeOutline(type, a, b) {
  const segs = [];
  const add = (p, q) => segs.push({a: p, b: q});
  const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y), maxY = Math.max(a.y, b.y);
  if (type === 'arrow') {
    add(a, b);
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, size = Math.min(len * 0.35, 14 / drawState.scale);
    add(b, {x: b.x - ux * size - uy * size * 0.5, y: b.y - uy * size + ux * size * 0.5});
    add(b, {x: b.x - ux * size + uy * size * 0.5, y: b.y - uy * size - ux * size * 0.5});
    return segs;
  }
  if (type === 'rect') {
    const c1 = {x: minX, y: minY}, c2 = {x: maxX, y: minY}, c3 = {x: maxX, y: maxY}, c4 = {x: minX, y: maxY};
    add(c1, c2); add(c2, c3); add(c3, c4); add(c4, c1);
    return segs;
  }
  if (type === 'triangle') {
    const top = {x: (minX + maxX) / 2, y: minY}, left = {x: minX, y: maxY}, right = {x: maxX, y: maxY};
    add(top, left); add(left, right); add(right, top);
    return segs;
  }
  if (type === 'ellipse') {
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, rx = (maxX - minX) / 2, ry = (maxY - minY) / 2;
    let prev = {x: cx + rx, y: cy};
    for (let i = 1; i <= 72; i += 1) {
      const t = (i / 72) * Math.PI * 2;
      const p = {x: cx + rx * Math.cos(t), y: cy + ry * Math.sin(t)};
      add(prev, p); prev = p;
    }
    return segs;
  }
  return segs;
}
function drawImplicitScalar(o) {
  if (o.type === 'line' || o.type === 'segment') {
    const g = drawLineGeometry(o);
    if (!g) return null;
    const {a, b} = g;
    return (x, y) => (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x);
  }
  if (o.type === 'circle') {
    const c = drawPointById(o.center), t = drawPointById(o.through);
    if (!c || !t) return null;
    const r2 = drawDistance(c, t) ** 2;
    return (x, y) => (x - c.x) ** 2 + (y - c.y) ** 2 - r2;
  }
  if (o.type === 'curve') {
    if (o.F) return o.F;
    if (o.fn) return (x, y) => y - o.fn(x);
  }
  return null;
}
function drawCurveSegments(o) {
  const width = drawState.canvas.width / drawState.dpr;
  const height = drawState.canvas.height / drawState.dpr;
  const left = drawS2W({x: 0, y: 0}).x, right = drawS2W({x: width, y: 0}).x;
  const top = drawS2W({x: 0, y: 0}).y, bottom = drawS2W({x: 0, y: height}).y;
  if (o.fn) {
    const segs = [];
    const samples = Math.max(200, Math.floor(width / 2));
    let prev = null;
    for (let i = 0; i <= samples; i += 1) {
      const x = left + (right - left) * (i / samples);
      const y = o.fn(x);
      if (!Number.isFinite(y)) { prev = null; continue; }
      const p = {x, y};
      if (prev && Math.abs(drawW2S(p).y - drawW2S(prev).y) < 4000) segs.push({a: prev, b: p});
      prev = p;
    }
    return segs;
  }
  if (o.F) return drawImplicitSegments(o.F, left, right, bottom, top, width, height);
  return [];
}
function drawImplicitSegments(F, left, right, bottom, top, width, height) {
  const cols = Math.max(8, Math.ceil(width / 8));
  const rows = Math.max(8, Math.ceil(height / 8));
  const dx = (right - left) / cols, dy = (top - bottom) / rows;
  const stride = cols + 1;
  const vals = new Float64Array(stride * (rows + 1));
  for (let j = 0; j <= rows; j += 1) {
    const y = bottom + j * dy;
    for (let i = 0; i <= cols; i += 1) {
      const v = F(left + i * dx, y);
      vals[j * stride + i] = Number.isFinite(v) ? v : NaN;
    }
  }
  const segs = [];
  const lerp = (va, vb, pa, pb) => {
    const t = -va / (vb - va);
    return {x: pa.x + (pb.x - pa.x) * t, y: pa.y + (pb.y - pa.y) * t};
  };
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const vTL = vals[(j + 1) * stride + i], vTR = vals[(j + 1) * stride + i + 1];
      const vBL = vals[j * stride + i], vBR = vals[j * stride + i + 1];
      if (![vTL, vTR, vBL, vBR].every(Number.isFinite)) continue;
      const x0 = left + i * dx, x1 = x0 + dx, y0 = bottom + j * dy, y1 = y0 + dy;
      const pTL = {x: x0, y: y1}, pTR = {x: x1, y: y1}, pBL = {x: x0, y: y0}, pBR = {x: x1, y: y0};
      const crossings = [];
      const edge = (va, vb, pa, pb) => { if ((va < 0 && vb >= 0) || (va >= 0 && vb < 0)) crossings.push(lerp(va, vb, pa, pb)); };
      edge(vTL, vTR, pTL, pTR);
      edge(vTR, vBR, pTR, pBR);
      edge(vBR, vBL, pBR, pBL);
      edge(vBL, vTL, pBL, pTL);
      if (crossings.length === 2) segs.push({a: crossings[0], b: crossings[1]});
      else if (crossings.length === 4) { segs.push({a: crossings[0], b: crossings[1]}); segs.push({a: crossings[2], b: crossings[3]}); }
    }
  }
  return segs;
}
function drawShapeSegments(o) {
  if (o.type === 'segment' || o.type === 'line') {
    const g = drawLineGeometry(o);
    if (!g) return [];
    if (o.type === 'line') {
      const width = drawState.canvas.width / drawState.dpr, height = drawState.canvas.height / drawState.dpr;
      const ext = drawExtendLine(drawW2S(g.a), drawW2S(g.b), width, height);
      return [{a: drawS2W(ext.p1), b: drawS2W(ext.p2)}];
    }
    return [{a: g.a, b: g.b}];
  }
  if (o.type === 'circle') {
    const c = drawPointById(o.center), t = drawPointById(o.through);
    if (!c || !t) return [];
    const r = drawDistance(c, t), segs = [], n = 96;
    for (let i = 0; i < n; i += 1) {
      const a1 = (i / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2;
      segs.push({a: {x: c.x + r * Math.cos(a1), y: c.y + r * Math.sin(a1)}, b: {x: c.x + r * Math.cos(a2), y: c.y + r * Math.sin(a2)}});
    }
    return segs;
  }
  if (o.type === 'polygon') {
    const pts = o.points.map(drawPointById).filter(Boolean), segs = [];
    for (let i = 0; i < pts.length; i += 1) segs.push({a: pts[i], b: pts[(i + 1) % pts.length]});
    return segs;
  }
  if (o.type === 'curve') return drawCurveSegments(o);
  if (o.type === 'ink') {
    const segs = [];
    const pts = o.points || [];
    if (pts.length === 1) segs.push({a: pts[0], b: pts[0]});
    for (let i = 1; i < pts.length; i += 1) segs.push({a: pts[i - 1], b: pts[i]});
    return segs;
  }
  if (drawShapeTools.includes(o.type)) {
    const corners = drawShapeCorners(o);
    return corners ? drawShapeOutline(o.type, corners.a, corners.b) : [];
  }
  return [];
}
function drawObjectSegments(o) {
  const cached = drawSegCache.get(o);
  if (cached && cached.version === drawState.viewVersion) return cached.segments;
  const segments = drawShapeSegments(o);
  drawSegCache.set(o, {version: drawState.viewVersion, segments});
  return segments;
}
function drawProjectToObject(o, world) {
  if (o.type === 'segment' || o.type === 'line') {
    const g = drawLineGeometry(o);
    return g ? drawProjectToSegment(world, g.a, g.b, o.type === 'line') : null;
  }
  if (o.type === 'circle') {
    const c = drawPointById(o.center), t = drawPointById(o.through);
    if (!c || !t) return null;
    const r = drawDistance(c, t), d = drawDistance(world, c);
    if (!d) return {x: c.x + r, y: c.y};
    return {x: c.x + (world.x - c.x) / d * r, y: c.y + (world.y - c.y) / d * r};
  }
  const segs = drawObjectSegments(o);
  let best = null, bestD = Infinity;
  for (const s of segs) {
    const p = drawProjectToSegment(world, s.a, s.b, false);
    const d = drawDistance(p, world);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
function drawSnapWorld(screen, excludeId) {
  const world = drawS2W(screen);
  const tol = 10 / drawState.scale;
  let best = null, bestD = tol;
  for (const o of drawState.objects) {
    if (o.type !== 'point' || o.id === excludeId) continue;
    const d = drawDistance(o, world);
    if (d < bestD) { bestD = d; best = {world: {x: o.x, y: o.y}, snap: true, kind: 'point', pointId: o.id}; }
  }
  if (best) return best;
  for (const o of drawState.objects) {
    if (o.type === 'point' || o.type === 'ink') continue;
    const p = drawProjectToObject(o, world);
    if (p) {
      const d = drawDistance(p, world);
      if (d < bestD) { bestD = d; best = {world: p, snap: true, kind: 'object'}; }
    }
  }
  if (best) return best;
  const step = drawGridStep();
  const gx = Math.round(world.x / step) * step, gy = Math.round(world.y / step) * step;
  if (Math.hypot(gx - world.x, gy - world.y) <= 8 / drawState.scale) return {world: {x: gx, y: gy}, snap: true, kind: 'grid'};
  if (Math.abs(world.y) <= 8 / drawState.scale) return {world: {x: world.x, y: 0}, snap: true, kind: 'axis'};
  if (Math.abs(world.x) <= 8 / drawState.scale) return {world: {x: 0, y: world.y}, snap: true, kind: 'axis'};
  return {world, snap: false, kind: null};
}
function drawHitTest(screen) {
  const world = drawS2W(screen);
  const tol = 10 / drawState.scale;
  const objects = drawState.objects;
  for (let i = objects.length - 1; i >= 0; i -= 1) {
    if (objects[i].type === 'point' && drawDistance(objects[i], world) <= tol) return objects[i];
  }
  for (let i = objects.length - 1; i >= 0; i -= 1) {
    const o = objects[i];
    if (o.type === 'point') continue;
    for (const s of drawObjectSegments(o)) {
      if (drawPointToSegment(world, s.a, s.b, false) <= tol) return o;
    }
  }
  return null;
}

/* ---- equation parsing (LaTeX input, explicit functions and implicit conics) ---- */
const drawLatexFunctions = {
  arcsin: 'asin', arccos: 'acos', arctan: 'atan', sin: 'sin', cos: 'cos', tan: 'tan',
  sinh: 'sinh', cosh: 'cosh', tanh: 'tanh', log: 'log', ln: 'ln', exp: 'exp',
  min: 'min', max: 'max', abs: 'abs', sqrt: 'sqrt', pow: 'pow', floor: 'floor', ceil: 'ceil', round: 'round'
};
function drawReadGroup(s, i) {
  if (s[i] !== '{') return null;
  let depth = 0;
  for (let j = i; j < s.length; j += 1) {
    if (s[j] === '{') depth += 1;
    else if (s[j] === '}') { depth -= 1; if (!depth) return {content: s.slice(i + 1, j), end: j + 1}; }
  }
  return null;
}
function drawLatexExpandSqrt(s) {
  let out = '', i = 0;
  while (i < s.length) {
    if (s.startsWith('\\sqrt', i) && !/[a-zA-Z]/.test(s[i + 5] || '')) {
      let j = i + 5;
      while (s[j] === ' ') j += 1;
      let degree = null;
      if (s[j] === '[') { const close = s.indexOf(']', j); if (close > -1) { degree = s.slice(j + 1, close); j = close + 1; } }
      while (s[j] === ' ') j += 1;
      if (s[j] === '{') {
        const group = drawReadGroup(s, j);
        if (group) {
          const inner = drawLatexToExpr(group.content);
          out += degree ? `((${inner})^(1/(${drawLatexToExpr(degree)})))` : `sqrt(${inner})`;
          i = group.end;
          continue;
        }
      }
    }
    out += s[i]; i += 1;
  }
  return out;
}
function drawLatexExpandFrac(s) {
  let out = '', i = 0;
  while (i < s.length) {
    const match = /^\\(?:d|t)?frac/.exec(s.slice(i));
    if (match && !/[a-zA-Z]/.test(s[i + match[0].length] || '')) {
      let j = i + match[0].length;
      while (s[j] === ' ') j += 1;
      const a = drawReadGroup(s, j);
      if (a) {
        let k = a.end;
        while (s[k] === ' ') k += 1;
        const b = drawReadGroup(s, k);
        if (b) {
          out += `((${drawLatexToExpr(a.content)})/(${drawLatexToExpr(b.content)}))`;
          i = b.end;
          continue;
        }
      }
    }
    out += s[i]; i += 1;
  }
  return out;
}
function drawLatexToExpr(input) {
  let s = String(input || '').replace(/\$/g, '');
  s = s.replace(/\\left|\\right/g, '');
  s = s.replace(/\\[,;:!]/g, ' ');
  s = s.replace(/\\cdot|\\times|\\ast/g, '*');
  s = s.replace(/\\div/g, '/');
  s = drawLatexExpandFrac(s);
  s = drawLatexExpandSqrt(s);
  s = s.replace(/\\([a-zA-Z]+)/g, (_m, name) => {
    const lower = name.toLowerCase();
    if (drawLatexFunctions[lower]) return drawLatexFunctions[lower];
    if (lower === 'pi') return 'pi';
    if (lower === 'infty') return 'Infinity';
    return lower;
  });
  s = s.replace(/_\{[^{}]*\}/g, '');
  s = s.replace(/_/g, '');
  s = s.replace(/\{/g, '(').replace(/\}/g, ')');
  s = s.replace(/pi(?=[a-zA-Z0-9(])/g, 'pi*');
  return s;
}
function drawCompileExpr(raw, vars) {
  let expr = String(raw || '').trim();
  if (!expr) throw new Error('empty');
  expr = expr.replace(/\s+/g, '');
  expr = expr.replace(/(\d)(?=[a-zA-Z(])/g, '$1*').replace(/\)(?=[\dx(])/g, ')*');
  const identifiers = expr.match(/[a-zA-Z]+/g) || [];
  for (const id of identifiers) {
    if (!vars.includes(id) && !drawFnNames.includes(id) && !['Infinity'].includes(id)) throw new Error(id);
  }
  if (!/^[0-9a-zA-Z+\-*/().,^]+$/.test(expr)) throw new Error(expr);
  const code = expr.replace(/\^/g, '**');
  const fn = new Function(...drawFnNames, 'Infinity', ...vars, `"use strict"; return (${code});`);
  if (typeof fn(...drawFnValues, Infinity, ...vars.map(() => 1)) !== 'number') throw new Error(expr);
  return (...args) => Number(fn(...drawFnValues, Infinity, ...args));
}
function drawCompileEquation(raw) {
  const label = drawLatexToExpr(raw).trim();
  const parts = label.split('=');
  if (parts.length !== 2) throw new Error('need "="');
  const left = drawCompileExpr(parts[0], ['x', 'y']);
  const right = drawCompileExpr(parts[1], ['x', 'y']);
  const F = (x, y) => left(x, y) - right(x, y);
  const lhs = parts[0].replace(/\s/g, '').toLowerCase();
  const rhs = parts[1].replace(/\s/g, '').toLowerCase();
  let fn = null;
  try {
    if (lhs === 'y') { const g = drawCompileExpr(parts[1], ['x']); fn = x => g(x); }
    else if (rhs === 'y') { const g = drawCompileExpr(parts[0], ['x']); fn = x => g(x); }
  } catch (_) { fn = null; }
  return {F, fn, text: String(raw || '').trim(), label};
}
function drawTryCompileEquation(text) {
  try { return drawCompileEquation(text); } catch (_) { return null; }
}

/* ---- derived geometry ---- */
function drawDedupePoints(points, tol = 1e-6) {
  const out = [];
  for (const p of points) {
    if (!out.some(q => drawDistance(p, q) < tol)) out.push(p);
  }
  return out;
}
function drawDirectionOf(o) {
  if (o.type === 'segment' || o.type === 'line') {
    const g = drawLineGeometry(o);
    if (!g) return null;
    const dx = g.b.x - g.a.x, dy = g.b.y - g.a.y, n = Math.hypot(dx, dy) || 1;
    return {x: dx / n, y: dy / n};
  }
  return null;
}
function drawPointInSegmentBounds(p, o) {
  const g = drawLineGeometry(o);
  if (!g) return false;
  const e = 1e-9;
  return p.x >= Math.min(g.a.x, g.b.x) - e && p.x <= Math.max(g.a.x, g.b.x) + e
    && p.y >= Math.min(g.a.y, g.b.y) - e && p.y <= Math.max(g.a.y, g.b.y) + e;
}
function drawIntersections(o1, o2) {
  const f2 = drawImplicitScalar(o2);
  if (f2) return drawIntersectionsSolve(drawObjectSegments(o1), f2, o2);
  const f1 = drawImplicitScalar(o1);
  if (f1) return drawIntersectionsSolve(drawObjectSegments(o2), f1, o1);
  return [];
}
function drawSubdivideSegment(s) {
  const screenLength = drawDistance(s.a, s.b) * drawState.scale;
  const parts = Math.max(1, Math.min(1200, Math.ceil(screenLength / 3)));
  if (parts === 1) return [s];
  const out = [];
  let prev = s.a;
  for (let i = 1; i <= parts; i += 1) {
    const t = i / parts;
    const next = {x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t};
    out.push({a: prev, b: next});
    prev = next;
  }
  return out;
}
function drawIntersectionsSolve(segments, f, other) {
  const found = [];
  const within = p => !other || other.type !== 'segment' || drawPointInSegmentBounds(p, other);
  const push = p => { if (within(p) && !found.some(q => drawDistance(p, q) < 1e-4)) found.push(p); };
  for (const raw of segments) {
    for (const s of drawSubdivideSegment(raw)) {
      const va = f(s.a.x, s.a.y), vb = f(s.b.x, s.b.y);
      if (!Number.isFinite(va) || !Number.isFinite(vb)) continue;
      if (Math.abs(va) < 1e-12) push(s.a);
      if (Math.abs(vb) < 1e-12) push(s.b);
      if (va * vb < 0) {
        let a = s.a, b = s.b, fa = va, fb = vb;
        for (let k = 0; k < 50; k += 1) {
          const m = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
          const fm = f(m.x, m.y);
          if (!Number.isFinite(fm)) break;
          if (fa * fm <= 0) { b = m; fb = fm; } else { a = m; fa = fm; }
        }
        push({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
      }
    }
  }
  return found;
}
function drawConicCoeffs(o) {
  if (o.type === 'circle') {
    const c = drawPointById(o.center), t = drawPointById(o.through);
    if (!c || !t) return null;
    const r2 = drawDistance(c, t) ** 2;
    return {A: 1, B: 0, C: 1, D: -2 * c.x, E: -2 * c.y, F: c.x * c.x + c.y * c.y - r2};
  }
  const F = o.type === 'curve' && o.F ? o.F : null;
  if (!F) return null;
  const f00 = F(0, 0), f10 = F(1, 0), fm10 = F(-1, 0), f01 = F(0, 1), f0m1 = F(0, -1), f11 = F(1, 1);
  if (![f00, f10, fm10, f01, f0m1, f11].every(Number.isFinite)) return null;
  const A = (f10 + fm10) / 2 - f00, D = (f10 - fm10) / 2;
  const C = (f01 + f0m1) / 2 - f00, E = (f01 - f0m1) / 2;
  const B = f11 - f00 - A - C - D - E;
  const approx = (x, y) => A * x * x + B * x * y + C * y * y + D * x + E * y + f00;
  for (const [x, y] of [[0.5, 0.3], [-1.3, 2.1], [2.5, -1.7], [1.1, 0.5], [-2.2, -1.4]]) {
    const fa = approx(x, y), fb = F(x, y);
    if (!Number.isFinite(fb) || Math.abs(fa - fb) > 1e-6 * (1 + Math.abs(fb))) return null;
  }
  return {A, B, C, D, E, F: f00};
}
function drawConicVertices(o) {
  const c = drawConicCoeffs(o);
  if (!c) return null;
  const {A, B, C, D, E, F} = c;
  const disc = B * B - 4 * A * C;
  const scale = Math.max(1, Math.abs(A) + Math.abs(B) + Math.abs(C));
  const det = 4 * A * C - B * B;
  if (Math.abs(det) < 1e-9 * scale) return null;
  const x0 = (B * E - 2 * C * D) / det, y0 = (B * D - 2 * A * E) / det;
  const k = F + A * x0 * x0 + B * x0 * y0 + C * y0 * y0 + D * x0 + E * y0;
  const T = A + C, Dt = A * C - (B * B) / 4;
  const rad = Math.sqrt(Math.max(0, (T * T) / 4 - Dt));
  const l1 = T / 2 + rad, l2 = T / 2 - rad;
  const eigen = lam => {
    let vx = B / 2, vy = -(A - lam);
    if (Math.abs(vx) < 1e-12 && Math.abs(vy) < 1e-12) { vx = 1; vy = 0; }
    const n = Math.hypot(vx, vy) || 1;
    return {x: vx / n, y: vy / n};
  };
  const pts = [];
  const axis = (lam, e) => {
    const val = -k / lam;
    if (val > 1e-12) { const s = Math.sqrt(val); pts.push({x: x0 + s * e.x, y: y0 + s * e.y}, {x: x0 - s * e.x, y: y0 - s * e.y}); }
  };
  axis(l1, eigen(l1));
  axis(l2, eigen(l2));
  return Math.abs(disc) < 1e-9 * scale ? null : drawDedupePoints(pts, 1e-6);
}
function drawCurvatureNumeric(o, p) {
  const F = o.type === 'curve' ? (o.F || (o.fn ? (x, y) => y - o.fn(x) : null)) : null;
  if (!F) return null;
  const h = 1e-3;
  const fx1 = F(p.x + h, p.y), fx0 = F(p.x - h, p.y), fy1 = F(p.x, p.y + h), fy0 = F(p.x, p.y - h), f0 = F(p.x, p.y);
  const Fx = (fx1 - fx0) / (2 * h), Fy = (fy1 - fy0) / (2 * h);
  const Fxx = (fx1 - 2 * f0 + fx0) / (h * h), Fyy = (fy1 - 2 * f0 + fy0) / (h * h);
  const Fxy = (F(p.x + h, p.y + h) - F(p.x + h, p.y - h) - F(p.x - h, p.y + h) + F(p.x - h, p.y - h)) / (4 * h * h);
  const value = Fxx * Fy * Fy - 2 * Fxy * Fx * Fy + Fyy * Fx * Fx;
  return Number.isFinite(value) ? value : null;
}
function drawMaxCurvaturePoint(o) {
  let best = null, bestValue = 0;
  for (const s of drawObjectSegments(o)) {
    for (const p of [s.a, s.b]) {
      const n = drawCurvatureNumeric(o, p);
      if (n != null && Number.isFinite(n) && Math.abs(n) > Math.abs(bestValue)) { bestValue = n; best = {x: p.x, y: p.y}; }
    }
  }
  return best;
}
function drawVertexPoints(o) {
  if (o.type === 'polygon') return o.points.map(drawPointById).filter(Boolean).map(p => ({x: p.x, y: p.y}));
  if (o.type === 'curve') {
    const v = drawConicVertices(o);
    if (v && v.length) return v;
    const m = drawMaxCurvaturePoint(o);
    return m ? [m] : [];
  }
  return [];
}
function drawInflectionPoints(o) {
  const found = [];
  for (const s of drawObjectSegments(o)) {
    const na = drawCurvatureNumeric(o, s.a), nb = drawCurvatureNumeric(o, s.b);
    if (na == null || nb == null || na * nb >= 0) continue;
    let a = s.a, b = s.b, fa = na, fb = nb;
    for (let k = 0; k < 40; k += 1) {
      const m = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
      const fm = drawCurvatureNumeric(o, m);
      if (fm == null || !Number.isFinite(fm)) break;
      if (fa * fm <= 0) { b = m; fb = fm; } else { a = m; fa = fm; }
    }
    const p = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
    if (!found.some(q => drawDistance(p, q) < 1e-3)) found.push(p);
  }
  return found;
}

function drawDistanceToImplicit(F, p) {
  const h = 1e-3;
  const Fx = (F(p.x + h, p.y) - F(p.x - h, p.y)) / (2 * h);
  const Fy = (F(p.x, p.y + h) - F(p.x, p.y - h)) / (2 * h);
  const g = Math.hypot(Fx, Fy);
  return g < 1e-12 ? Math.abs(F(p.x, p.y)) : Math.abs(F(p.x, p.y)) / g;
}
function drawConicGeometry(o) {
  const c = drawConicCoeffs(o);
  if (!c) return null;
  const {A, B, C, D, E, F} = c;
  const disc = B * B - 4 * A * C;
  const scale = Math.max(1, Math.abs(A) + Math.abs(B) + Math.abs(C));
  const det = 4 * A * C - B * B;
  if (Math.abs(disc) < 1e-9 * scale) return drawParabolaGeometry(o);
  if (Math.abs(det) < 1e-12 * scale) return null;
  const x0 = (B * E - 2 * C * D) / det, y0 = (B * D - 2 * A * E) / det;
  const k = F + A * x0 * x0 + B * x0 * y0 + C * y0 * y0 + D * x0 + E * y0;
  const T = A + C, Dt = A * C - (B * B) / 4;
  const rad = Math.sqrt(Math.max(0, (T * T) / 4 - Dt));
  const l1 = T / 2 + rad, l2 = T / 2 - rad;
  const eigen = lam => {
    let vx = B / 2, vy = -(A - lam);
    if (Math.abs(vx) < 1e-12 && Math.abs(vy) < 1e-12) { vx = 1; vy = 0; }
    const n = Math.hypot(vx, vy) || 1;
    return {x: vx / n, y: vy / n};
  };
  const a2 = -k / l1, b2 = -k / l2;
  if (a2 > 0 && b2 > 0) {
    const majorIs1 = a2 >= b2;
    const a = Math.sqrt(Math.max(a2, b2)), b = Math.sqrt(Math.min(a2, b2));
    const eMajor = majorIs1 ? eigen(l1) : eigen(l2);
    const eMinor = majorIs1 ? eigen(l2) : eigen(l1);
    const cc = Math.sqrt(Math.max(0, a * a - b * b));
    return {type: Math.abs(a - b) < 1e-9 * Math.max(1, a) ? 'circle' : 'ellipse', center: {x: x0, y: y0}, a, b, c: cc, eMajor, eMinor};
  }
  if (a2 > 0 || b2 > 0) {
    const transIs1 = a2 > 0;
    const a = Math.sqrt(transIs1 ? a2 : b2), b = Math.sqrt(-(transIs1 ? b2 : a2));
    const eMajor = transIs1 ? eigen(l1) : eigen(l2);
    const eMinor = transIs1 ? eigen(l2) : eigen(l1);
    const cc = Math.sqrt(a * a + b * b);
    return {type: 'hyperbola', center: {x: x0, y: y0}, a, b, c: cc, eMajor, eMinor};
  }
  return null;
}
function drawParabolaGeometry(o) {
  const c = drawConicCoeffs(o);
  if (!c) return null;
  const {A, B, C} = c;
  const T = A + C, Dt = A * C - (B * B) / 4;
  const rad = Math.sqrt(Math.max(0, (T * T) / 4 - Dt));
  const l1 = T / 2 + rad, l2 = T / 2 - rad;
  const lamAxis = Math.abs(l1) < Math.abs(l2) ? l1 : l2;
  let vx = B / 2, vy = -(A - lamAxis);
  if (Math.abs(vx) < 1e-12 && Math.abs(vy) < 1e-12) { vx = 1; vy = 0; }
  let e0 = {x: vx, y: vy};
  const n = Math.hypot(e0.x, e0.y) || 1;
  e0 = {x: e0.x / n, y: e0.y / n};
  const vertex = drawMaxCurvaturePoint(o);
  if (!vertex) return null;
  const F = drawImplicitScalar(o);
  const num = drawCurvatureNumeric(o, vertex);
  if (num == null || !F) return null;
  const h = 1e-3;
  const Fx = (F(vertex.x + h, vertex.y) - F(vertex.x - h, vertex.y)) / (2 * h);
  const Fy = (F(vertex.x, vertex.y + h) - F(vertex.x, vertex.y - h)) / (2 * h);
  const grad = Math.hypot(Fx, Fy);
  if (grad < 1e-9) return null;
  const curvature = Math.abs(num) / (grad ** 3);
  if (!Number.isFinite(curvature) || curvature < 1e-9) return null;
  const focal = 1 / (2 * curvature);
  const segs = drawObjectSegments(o);
  let sample = null, far = 0;
  for (const s of segs) {
    const d = drawDistance(s.a, vertex);
    if (d > far) { far = d; sample = s.a; }
  }
  if (sample && (sample.x - vertex.x) * e0.x + (sample.y - vertex.y) * e0.y < 0) e0 = {x: -e0.x, y: -e0.y};
  const focus = {x: vertex.x + focal * e0.x, y: vertex.y + focal * e0.y};
  const directrix = {at: {x: vertex.x - focal * e0.x, y: vertex.y - focal * e0.y}, dir: {x: -e0.y, y: e0.x}};
  return {type: 'parabola', center: vertex, a: focal, c: focal, eMajor: e0, vertex, focus, directrix};
}
function drawConicFocusDirectrix(o) {
  const g = drawConicGeometry(o);
  if (!g) return null;
  if (g.type === 'parabola') return {foci: [g.focus], directrices: [g.directrix]};
  if (g.type === 'circle') return {foci: [g.center], directrices: []};
  const {center, a, c, eMajor, eMinor} = g;
  const foci = [
    {x: center.x + c * eMajor.x, y: center.y + c * eMajor.y},
    {x: center.x - c * eMajor.x, y: center.y - c * eMajor.y}
  ];
  const directrices = [];
  if (c > 1e-9) {
    const dist = a * a / c;
    directrices.push(
      {at: {x: center.x + dist * eMajor.x, y: center.y + dist * eMajor.y}, dir: eMinor},
      {at: {x: center.x - dist * eMajor.x, y: center.y - dist * eMajor.y}, dir: eMinor}
    );
  }
  return {foci, directrices};
}
function drawTangentLines(o, p) {
  const F = drawImplicitScalar(o);
  if (!F) return {dirs: [], contacts: []};
  if (drawDistanceToImplicit(F, p) < 3 / drawState.scale) {
    const h = 1e-3;
    const Fx = (F(p.x + h, p.y) - F(p.x - h, p.y)) / (2 * h);
    const Fy = (F(p.x, p.y + h) - F(p.x, p.y - h)) / (2 * h);
    const n = Math.hypot(Fx, Fy);
    if (n < 1e-9) return {dirs: [], contacts: []};
    return {dirs: [{x: -Fy / n, y: Fx / n}], contacts: []};
  }
  const c = drawConicCoeffs(o);
  if (!c) return {dirs: [], contacts: []};
  const {A, B, C, D, E, F: F0} = c;
  const lx = A * p.x + (B * p.y) / 2 + D / 2;
  const ly = (B * p.x) / 2 + C * p.y + E / 2;
  const lz = (D * p.x) / 2 + (E * p.y) / 2 + F0;
  const n = Math.hypot(lx, ly);
  if (n < 1e-12) return {dirs: [], contacts: []};
  const dx = -ly / n, dy = lx / n;
  const ox = -lz * lx / (n * n), oy = -lz * ly / (n * n);
  const viewW = drawState.canvas.width / drawState.dpr / drawState.scale;
  const viewH = drawState.canvas.height / drawState.dpr / drawState.scale;
  const reach = 3 * (viewW + viewH) + 10;
  const contacts = drawIntersectionsSolve(
    [{a: {x: ox + dx * reach, y: oy + dy * reach}, b: {x: ox - dx * reach, y: oy - dy * reach}}],
    F, null
  );
  const dirs = [];
  for (const t of contacts) {
    const vx = t.x - p.x, vy = t.y - p.y, m = Math.hypot(vx, vy);
    if (m > 1e-9) dirs.push({x: vx / m, y: vy / m});
  }
  return {dirs, contacts};
}

/* ---- rendering ---- */
function drawGridStep() {
  const target = 54 / drawState.scale;
  const pow = Math.pow(10, Math.floor(Math.log10(target)));
  for (const factor of [1, 2, 5]) {
    if (pow * factor >= target) return pow * factor;
  }
  return pow * 10;
}
function drawFormatNumber(value) { return String(Math.round(value * 1000) / 1000); }
function drawExtendLine(p1, p2, width, height) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  if (!dx && !dy) return {p1, p2};
  const k = (width + height) * 2 / Math.hypot(dx, dy);
  return {p1: {x: p1.x - dx * k, y: p1.y - dy * k}, p2: {x: p2.x + dx * k, y: p2.y + dy * k}};
}
function drawCurveOnCanvas(ctx, object) {
  const segs = drawObjectSegments(object);
  ctx.beginPath();
  for (const s of segs) {
    const a = drawW2S(s.a), b = drawW2S(s.b);
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}
function drawEquationLabel(ctx, object, color) {
  const segs = drawObjectSegments(object);
  if (!segs.length) return;
  const mid = segs[Math.floor(segs.length / 2)].a;
  const s = drawW2S(mid);
  ctx.fillStyle = color;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  ctx.fillText(object.label || object.text, s.x + 6, s.y - 4);
}
function drawObject(ctx, o, selected) {
  const color = o.color || '#e2231a';
  ctx.save();
  if (selected && o.type !== 'ink') { ctx.shadowColor = 'rgba(40,120,220,.65)'; ctx.shadowBlur = 9; }
  if (o.type === 'point') {
    const s = drawW2S(o);
    ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#33414f'; ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText(o.name, s.x + 7, s.y - 5);
  } else if (o.type === 'segment' || o.type === 'line') {
    const g = drawLineGeometry(o);
    if (g) {
      let p1 = drawW2S(g.a), p2 = drawW2S(g.b);
      if (o.type === 'line') ({p1, p2} = drawExtendLine(p1, p2, drawState.canvas.width / drawState.dpr, drawState.canvas.height / drawState.dpr));
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    }
  } else if (o.type === 'circle') {
    const c = drawPointById(o.center), t = drawPointById(o.through);
    if (c && t) {
      const cs = drawW2S(c);
      ctx.beginPath(); ctx.arc(cs.x, cs.y, drawDistance(c, t) * drawState.scale, 0, Math.PI * 2);
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    }
  } else if (o.type === 'polygon') {
    const pts = o.points.map(drawPointById).filter(Boolean).map(drawW2S);
    if (pts.length >= 2) {
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = drawHexAlpha(color, 0.14); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    }
  } else if (o.type === 'curve') {
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    drawCurveOnCanvas(ctx, o);
    drawEquationLabel(ctx, o, color);
  } else if (o.type === 'ink') {
    drawInkStroke(ctx, o, selected);
  } else if (drawShapeTools.includes(o.type)) {
    const corners = drawShapeCorners(o);
    if (corners) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const s of drawShapeOutline(o.type, corners.a, corners.b)) {
        const p1 = drawW2S(s.a), p2 = drawW2S(s.b);
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}
function drawPending(ctx) {
  const pending = drawState.pending;
  const cursor = drawW2S(drawState.mouse.world);
  ctx.save();
  ctx.strokeStyle = drawState.color;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  if (pending.length) {
    ctx.beginPath();
    if (drawState.tool === 'polygon') {
      const pts = pending.map(drawW2S);
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineTo(cursor.x, cursor.y);
    } else if (drawState.tool === 'midpoint' && pending.length === 1) {
      const a = drawW2S(pending[0]);
      ctx.moveTo(a.x, a.y); ctx.lineTo(cursor.x, cursor.y);
    } else if (pending.length === 1) {
      const a = drawW2S(pending[0]);
      if (drawState.tool === 'circle') ctx.arc(a.x, a.y, Math.hypot(cursor.x - a.x, cursor.y - a.y), 0, Math.PI * 2);
      else { ctx.moveTo(a.x, a.y); ctx.lineTo(cursor.x, cursor.y); }
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const o of drawState.pendingObjects) {
    for (const s of drawObjectSegments(o)) {
      const a = drawW2S(s.a), b = drawW2S(s.b);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = '#1f6feb'; ctx.lineWidth = 3; ctx.stroke();
    }
  }
  if (drawState.lasso && drawState.lasso.length) {
    const first = drawW2S(drawState.lasso[0]);
    ctx.beginPath(); ctx.moveTo(first.x, first.y);
    for (let i = 1; i < drawState.lasso.length; i += 1) { const p = drawW2S(drawState.lasso[i]); ctx.lineTo(p.x, p.y); }
    ctx.closePath();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#1f6feb'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.setLineDash([]);
  }
  if (drawState.tool === 'eraser') {
    ctx.beginPath();
    ctx.arc(cursor.x, cursor.y, drawEraserRadius() * drawState.scale, 0, Math.PI * 2);
    ctx.strokeStyle = '#b83a32'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  ctx.restore();
}
function drawSnapIndicator(ctx) {
  const snap = drawState.snap;
  if (!snap || !snap.snap) return;
  const s = drawW2S(snap.world);
  ctx.save();
  ctx.strokeStyle = snap.kind === 'point' ? '#1f6feb' : '#ef8f2f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (snap.kind === 'point') ctx.arc(s.x, s.y, 7, 0, Math.PI * 2);
  else { ctx.moveTo(s.x - 6, s.y); ctx.lineTo(s.x + 6, s.y); ctx.moveTo(s.x, s.y - 6); ctx.lineTo(s.x, s.y + 6); }
  ctx.stroke();
  ctx.restore();
}
function drawRender() {
  const ctx = drawState.ctx;
  if (!ctx) return;
  drawState.viewVersion += 1;
  const canvas = drawState.canvas;
  const dpr = drawState.dpr;
  const width = canvas.width / dpr, height = canvas.height / dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  const step = drawGridStep();
  const left = drawS2W({x: 0, y: 0}).x, right = drawS2W({x: width, y: 0}).x;
  const top = drawS2W({x: 0, y: 0}).y, bottom = drawS2W({x: 0, y: height}).y;
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#e8edf3';
  ctx.beginPath();
  for (let gx = Math.ceil(left / step) * step; gx <= right; gx += step) {
    const s = drawW2S({x: gx, y: 0});
    ctx.moveTo(Math.round(s.x) + 0.5, 0); ctx.lineTo(Math.round(s.x) + 0.5, height);
  }
  for (let gy = Math.ceil(bottom / step) * step; gy <= top; gy += step) {
    const s = drawW2S({x: 0, y: gy});
    ctx.moveTo(0, Math.round(s.y) + 0.5); ctx.lineTo(width, Math.round(s.y) + 0.5);
  }
  ctx.stroke();
  const origin = drawW2S({x: 0, y: 0});
  ctx.strokeStyle = '#5b6b7b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, Math.round(origin.y) + 0.5); ctx.lineTo(width, Math.round(origin.y) + 0.5);
  ctx.moveTo(Math.round(origin.x) + 0.5, 0); ctx.lineTo(Math.round(origin.x) + 0.5, height);
  ctx.stroke();
  ctx.fillStyle = '#7a8896';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let gx = Math.ceil(left / step) * step; gx <= right; gx += step) {
    if (Math.abs(gx) < step / 2) continue;
    const s = drawW2S({x: gx, y: 0});
    ctx.fillText(drawFormatNumber(gx), s.x, Math.min(height - 14, Math.max(2, origin.y + 4)));
  }
  ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
  for (let gy = Math.ceil(bottom / step) * step; gy <= top; gy += step) {
    if (Math.abs(gy) < step / 2) continue;
    const s = drawW2S({x: 0, y: gy});
    ctx.fillText(drawFormatNumber(gy), Math.max(26, origin.x - 5), s.y);
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  ctx.fillText('0', origin.x + 4, origin.y + 13);
  for (const o of drawState.objects) {
    const selected = o === drawState.selected || (o.type === 'ink' && drawState.inkSelection.includes(o.id));
    drawObject(ctx, o, selected);
  }
  if (drawState.inkSelectionBBox) {
    const box = drawState.inkSelectionBBox;
    const p1 = drawW2S({x: box.minX, y: box.maxY}), p2 = drawW2S({x: box.maxX, y: box.minY});
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#1f6feb';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p1.x - 3, p1.y - 3, (p2.x - p1.x) + 6, (p2.y - p1.y) + 6);
    ctx.restore();
  }
  drawPending(ctx);
  drawSnapIndicator(ctx);
}

/* ---- interactions ---- */
function drawEventPoint(event) {
  const rect = drawState.canvas.getBoundingClientRect();
  return {x: event.clientX - rect.left, y: event.clientY - rect.top};
}
function drawClosePolygon() {
  if (drawState.pending.length < 3) { drawState.pending = []; drawRender(); return; }
  drawSnapshot();
  drawState.objects.push({id: drawState.nextId++, type: 'polygon', points: drawState.pending.map(p => p.id), color: drawState.color});
  drawState.pending = [];
  drawRender();
}
function drawRemoveObject(id) {
  const object = drawPointById(id);
  if (!object) return;
  drawState.objects = drawState.objects.filter(o => o.id !== id);
  if (object.type === 'point') {
    drawState.objects = drawState.objects.filter(o =>
      !((o.type === 'segment' || o.type === 'line') && (o.a === id || o.b === id || o.through === id)) &&
      !(o.type === 'circle' && (o.center === id || o.through === id)) &&
      !(o.type === 'polygon' && o.points.includes(id)));
  }
}
function drawDeleteSelected() {
  if (drawState.inkSelection.length) {
    drawSnapshot();
    drawState.objects = drawState.objects.filter(o => !(o.type === 'ink' && drawState.inkSelection.includes(o.id)));
    drawState.inkSelection = [];
    drawState.inkSelectionBBox = null;
    drawRender();
    return;
  }
  if (!drawState.selected) return;
  drawSnapshot();
  drawRemoveObject(drawState.selected.id);
  drawState.selected = null;
  drawRender();
}
function drawPointerDown(event) {
  const screen = drawEventPoint(event);
  drawState.mouse = {x: screen.x, y: screen.y, world: drawS2W(screen)};
  if (event.button === 1) {
    drawState.drag = {mode: 'pan', start: screen, origin: {...drawState.origin}};
    drawState.canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
    return;
  }
  if (event.button !== 0) return;
  const tool = drawState.tool;
  if (drawInkTools.includes(tool)) {
    drawSnapshot();
    const world = drawS2W(screen);
    drawState.stroke = {id: drawState.nextId++, type: 'ink', tool, color: drawState.color, width: drawInkWidth(tool), opacity: drawInkOpacity(tool), points: [{x: world.x, y: world.y, p: drawPressure(event)}]};
    drawState.objects.push(drawState.stroke);
    drawState.canvas.setPointerCapture(event.pointerId);
    drawRender();
    return;
  }
  if (tool === 'eraser') {
    drawSnapshot();
    drawState.erasing = true;
    drawEraseInkAt(drawS2W(screen), drawEraserRadius());
    drawState.canvas.setPointerCapture(event.pointerId);
    drawRender();
    return;
  }
  if (tool === 'lasso') {
    const world = drawS2W(screen);
    if (drawState.inkSelection.length && drawState.inkSelectionBBox && drawPointInRect(world, drawState.inkSelectionBBox)) {
      drawSnapshot();
      drawState.drag = {mode: 'inkmove', world, originals: drawSelectedStrokes().map(o => ({id: o.id, points: o.points.map(p => ({...p}))}))};
      drawState.canvas.setPointerCapture(event.pointerId);
      return;
    }
    drawState.lasso = [world];
    drawState.inkSelection = [];
    drawState.inkSelectionBBox = null;
    drawState.canvas.setPointerCapture(event.pointerId);
    drawRender();
    return;
  }
  if (tool === 'move') {
    const hit = drawHitTest(screen);
    if (hit && hit.type === 'point') {
      drawSnapshot();
      drawState.selected = hit;
      drawState.drag = {mode: 'point', id: hit.id};
      drawState.canvas.setPointerCapture(event.pointerId);
    } else if (hit) {
      drawState.selected = hit;
    } else {
      drawState.selected = null;
      drawState.drag = {mode: 'pan', start: screen, origin: {...drawState.origin}};
      drawState.canvas.setPointerCapture(event.pointerId);
    }
    drawRender();
    return;
  }
  if (tool === 'point') {
    drawSnapshot();
    drawAddPoint(drawSnapWorld(screen).world);
    drawRender();
    return;
  }
  if (tool === 'segment' || tool === 'line' || tool === 'circle' || drawShapeTools.includes(tool)) {
    drawSnapshot();
    drawState.pending.push(drawGetOrCreatePoint(screen));
    if (drawState.pending.length === 2) {
      const [p1, p2] = drawState.pending;
      if (tool === 'circle') drawState.objects.push({id: drawState.nextId++, type: 'circle', center: p1.id, through: p2.id, color: drawState.color});
      else drawState.objects.push({id: drawState.nextId++, type: tool, a: p1.id, b: p2.id, color: drawState.color});
      drawState.pending = [];
    }
    drawRender();
    return;
  }
  if (tool === 'polygon') {
    const first = drawState.pending[0];
    if (first && drawDistance(first, drawS2W(screen)) <= 10 / drawState.scale) { drawClosePolygon(); return; }
    drawSnapshot();
    drawState.pending.push(drawGetOrCreatePoint(screen));
    drawRender();
    return;
  }
  if (tool === 'midpoint') {
    drawState.pending.push(drawGetOrCreatePoint(screen));
    if (drawState.pending.length === 2) {
      const [a, b] = drawState.pending;
      drawSnapshot();
      drawState.objects.push({id: drawState.nextId++, type: 'point', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, name: drawNextName(), color: drawState.color});
      drawState.pending = [];
    }
    drawRender();
    return;
  }
  if (tool === 'parallel' || tool === 'perpendicular') {
    if (!drawState.pendingObjects.length) {
      const ref = drawHitTest(screen);
      if (!ref || (ref.type !== 'line' && ref.type !== 'segment')) { toast(text.drawNeedLine); return; }
      drawState.pendingObjects = [ref];
      drawRender();
      return;
    }
    const dir = drawDirectionOf(drawState.pendingObjects[0]);
    if (!dir) { drawState.pendingObjects = []; drawRender(); return; }
    const through = drawGetOrCreatePoint(screen);
    const lineDir = tool === 'parallel' ? dir : {x: -dir.y, y: dir.x};
    drawSnapshot();
    drawState.objects.push({id: drawState.nextId++, type: 'line', through: through.id, dir: lineDir, color: drawState.color});
    drawState.pendingObjects = [];
    drawRender();
    return;
  }
  if (tool === 'focus' || tool === 'directrix') {
    const target = drawHitTest(screen);
    if (!target || !drawIsConic(target)) { toast(text.drawNeedConic); return; }
    const data = drawConicFocusDirectrix(target);
    if (!data) { toast(text.drawNoConicFeature); return; }
    drawSnapshot();
    if (tool === 'focus') {
      for (const p of data.foci) drawState.objects.push({id: drawState.nextId++, type: 'point', x: p.x, y: p.y, name: drawNextName(), color: drawState.color});
    } else {
      for (const d of data.directrices) drawState.objects.push({id: drawState.nextId++, type: 'line', at: d.at, dir: d.dir, color: drawState.color});
    }
    drawRender();
    return;
  }
  if (tool === 'tangent') {
    if (!drawState.pendingObjects.length) {
      const target = drawHitTest(screen);
      if (!target || !drawIsConic(target)) { toast(text.drawNeedConic); return; }
      drawState.pendingObjects = [target];
      drawRender();
      return;
    }
    const conic = drawState.pendingObjects[0];
    const hit = drawHitTest(screen);
    let point;
    if (hit && hit.type === 'point') point = hit;
    else { drawSnapshot(); point = drawAddPoint(drawSnapWorld(screen).world); }
    const result = drawTangentLines(conic, point);
    if (!result.dirs.length) { toast(text.drawNoTangent); drawState.pendingObjects = []; drawRender(); return; }
    drawSnapshot();
    for (const t of result.contacts) drawState.objects.push({id: drawState.nextId++, type: 'point', x: t.x, y: t.y, name: drawNextName(), color: drawState.color});
    for (const dir of result.dirs) drawState.objects.push({id: drawState.nextId++, type: 'line', at: {x: point.x, y: point.y}, dir, color: drawState.color});
    drawState.pendingObjects = [];
    drawRender();
    return;
  }
  if (tool === 'intersect' || tool === 'vertex' || tool === 'inflection') {
    const target = drawHitTest(screen);
    if (!target || target.type === 'point') { toast(text.drawNeedObject); return; }
    if (tool === 'intersect') {
      if (drawState.pendingObjects[0] === target) { drawRender(); return; }
      drawState.pendingObjects.push(target);
      if (drawState.pendingObjects.length === 2) {
        const points = drawIntersections(drawState.pendingObjects[0], drawState.pendingObjects[1]);
        drawSnapshot();
        if (!points.length) toast(text.drawNoIntersection);
        for (const p of points) drawState.objects.push({id: drawState.nextId++, type: 'point', x: p.x, y: p.y, name: drawNextName(), color: drawState.color});
        drawState.pendingObjects = [];
      }
      drawRender();
      return;
    }
    const points = tool === 'vertex' ? drawVertexPoints(target) : drawInflectionPoints(target);
    if (!points.length) { toast(tool === 'vertex' ? text.drawNoVertex : text.drawNoInflection); return; }
    drawSnapshot();
    for (const p of points) drawState.objects.push({id: drawState.nextId++, type: 'point', x: p.x, y: p.y, name: drawNextName(), color: drawState.color});
    drawRender();
  }
}
function drawPointerMove(event) {
  const screen = drawEventPoint(event);
  drawState.mouse = {x: screen.x, y: screen.y, world: drawS2W(screen)};
  if (drawState.stroke) {
    const world = drawS2W(screen);
    const points = drawState.stroke.points;
    const last = points[points.length - 1];
    if (drawDistance(last, world) * drawState.scale >= 1.2) {
      points.push({x: world.x, y: world.y, p: drawPressure(event)});
      drawRender();
    }
    return;
  }
  if (drawState.erasing) {
    if (drawEraseInkAt(drawS2W(screen), drawEraserRadius())) drawRender();
    return;
  }
  if (drawState.lasso) {
    const world = drawS2W(screen);
    const last = drawState.lasso[drawState.lasso.length - 1];
    if (drawDistance(last, world) * drawState.scale >= 1.2) { drawState.lasso.push(world); drawRender(); }
    return;
  }
  const drag = drawState.drag;
  if (drag) {
    if (drag.mode === 'pan') {
      drawState.origin = {x: drag.origin.x + (screen.x - drag.start.x), y: drag.origin.y + (screen.y - drag.start.y)};
      drawState.snap = null;
    } else if (drag.mode === 'point') {
      const snap = drawSnapWorld(screen, drag.id);
      drawState.snap = snap.snap ? snap : null;
      const point = drawPointById(drag.id);
      if (point) { point.x = snap.world.x; point.y = snap.world.y; }
    } else if (drag.mode === 'inkmove') {
      const world = drawS2W(screen);
      const dx = world.x - drag.world.x, dy = world.y - drag.world.y;
      for (const rec of drag.originals) {
        const o = drawPointById(rec.id);
        if (o) o.points = rec.points.map(p => ({x: p.x + dx, y: p.y + dy, p: p.p}));
      }
      drawState.inkSelectionBBox = drawInkSelectionBox();
    }
  } else {
    const snap = drawSnapWorld(screen, null);
    drawState.snap = snap.snap ? snap : null;
  }
  drawRender();
}
function drawPointerUp(event) {
  if (drawState.stroke) { drawState.stroke = null; drawRender(); return; }
  if (drawState.erasing) { drawState.erasing = false; return; }
  if (drawState.lasso) {
    const poly = drawState.lasso;
    drawState.lasso = null;
    drawLassoSelect(poly);
    drawRender();
    return;
  }
  if (drawState.drag) {
    try { drawState.canvas.releasePointerCapture(event.pointerId); } catch (_) { /* ignore */ }
  }
  drawState.drag = null;
}
function drawWheel(event) {
  event.preventDefault();
  const screen = drawEventPoint(event);
  const before = drawS2W(screen);
  drawState.scale = Math.max(6, Math.min(400, drawState.scale * Math.exp(-event.deltaY * 0.0015)));
  const after = drawW2S(before);
  drawState.origin.x += screen.x - after.x;
  drawState.origin.y += screen.y - after.y;
  drawRender();
}
function drawKeydown(event) {
  if ($('#notes-draw').hidden) return;
  const target = event.target;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
  if (event.key === 'Escape') {
    drawState.pending = []; drawState.pendingObjects = []; drawState.selected = null;
    drawState.lasso = null; drawState.inkSelection = []; drawState.inkSelectionBBox = null; drawState.stroke = null;
    drawRender();
  }
  else if (event.key === 'Enter' && drawState.tool === 'polygon') drawClosePolygon();
  else if ((event.key === 'Delete' || event.key === 'Backspace') && (drawState.selected || drawState.inkSelection.length)) { event.preventDefault(); drawDeleteSelected(); }
}
function drawBind() {
  const canvas = drawState.canvas;
  canvas.addEventListener('pointerdown', drawPointerDown);
  canvas.addEventListener('pointermove', drawPointerMove);
  canvas.addEventListener('pointerup', drawPointerUp);
  canvas.addEventListener('pointercancel', drawPointerUp);
  canvas.addEventListener('wheel', drawWheel, {passive: false});
  canvas.addEventListener('dblclick', () => { if (drawState.tool === 'polygon') drawClosePolygon(); });
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  document.addEventListener('keydown', drawKeydown);
}

/* ---- board actions ---- */
function drawAddEquation() {
  const input = $('#draw-function');
  const raw = input.value.trim();
  if (!raw) return;
  let compiled;
  try { compiled = drawCompileEquation(raw); }
  catch (error) { toast(text.drawInvalidFunction + error.message); return; }
  drawSnapshot();
  drawState.objects.push({id: drawState.nextId++, type: 'curve', text: raw, label: compiled.label, F: compiled.F, fn: compiled.fn, color: drawState.color});
  input.value = '';
  drawRender();
}
function drawResetView() {
  const width = drawState.canvas.width / drawState.dpr, height = drawState.canvas.height / drawState.dpr;
  drawState.scale = 44;
  drawState.origin = {x: width / 2, y: height / 2};
  drawRender();
}
function drawClear() {
  if (!drawState.objects.length) return;
  if (!window.confirm(text.drawClearConfirm)) return;
  drawSnapshot();
  drawState.objects = [];
  drawState.pending = [];
  drawState.selected = null;
  drawRender();
}
function drawExportDataUrl() {
  const canvas = drawState.canvas;
  const out = document.createElement('canvas');
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, 0, 0);
  return out.toDataURL('image/png');
}
async function drawInsertToNote() {
  if (currentId === null) { toast(text.drawNoNote); return; }
  const dataUrl = drawExportDataUrl();
  try {
    const result = await request(`/api/notes/${currentId}/images`, {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({image: dataUrl}),
    });
    const area = $('#note-content');
    const stage = $('#notes-draw-stage').getBoundingClientRect();
    const width = Math.max(80, Math.round(stage.width));
    const height = Math.max(60, Math.round(stage.height));
    const attrs = `{w=${width};h=${height};l=0;t=0;r=0;b=0;dx=0;dy=0;align=left}`;
    const insertAt = area.selectionEnd || area.value.length;
    const prefix = area.value && !/\n\s*$/.test(area.value.slice(0, insertAt)) ? '\n\n' : '';
    area.value = area.value.slice(0, insertAt) + prefix + result.image_markdown + attrs + '\n' + area.value.slice(insertAt);
    setDirty(true);
    await saveNote(true);
    if (view === 'preview') renderPreview();
    toast(text.drawInserted);
  } catch (error) {
    toast(text.failed + error.message);
  }
}
function drawCloseToolMenus() {
  document.querySelectorAll('.notes-tool-menu').forEach(menu => { menu.hidden = true; });
  document.querySelectorAll('.notes-tool-caret-btn').forEach(button => button.setAttribute('aria-expanded', 'false'));
}
function drawSetTool(tool) {
  drawState.tool = tool;
  drawState.pending = [];
  drawState.pendingObjects = [];
  document.querySelectorAll('#notes-draw .notes-tool').forEach(item => {
    if (item.classList.contains('group-main')) return;
    item.classList.toggle('active', item.dataset.tool === tool);
  });
  document.querySelectorAll('#notes-draw .notes-tool-menu-item').forEach(item => item.classList.toggle('active', item.dataset.tool === tool));
  document.querySelectorAll('#notes-draw .notes-toolgroup').forEach(group => {
    const main = group.querySelector('.group-main');
    const tools = [...group.querySelectorAll('.notes-tool-menu-item')].map(item => item.dataset.tool);
    const belongs = tools.includes(tool);
    main.classList.toggle('active', belongs);
    if (belongs) {
      main.dataset.tool = tool;
      main.querySelector('.notes-tool-label').textContent = text.drawToolLabels[tool];
    }
  });
  drawCloseToolMenus();
  drawRender();
}
document.querySelectorAll('#notes-draw .notes-tool').forEach(button => button.addEventListener('click', () => drawSetTool(button.dataset.tool)));
document.querySelectorAll('.notes-tool-caret-btn').forEach(button => button.addEventListener('click', event => {
  event.stopPropagation();
  const menu = button.parentElement.querySelector('.notes-tool-menu');
  const willOpen = menu.hidden;
  drawCloseToolMenus();
  menu.hidden = !willOpen;
  button.setAttribute('aria-expanded', String(willOpen));
}));
document.querySelectorAll('#notes-draw .notes-tool-menu-item').forEach(item => item.addEventListener('click', event => {
  event.stopPropagation();
  const main = item.closest('.notes-toolgroup').querySelector('.group-main');
  main.dataset.tool = item.dataset.tool;
  main.querySelector('.notes-tool-label').textContent = text.drawToolLabels[item.dataset.tool];
  drawSetTool(item.dataset.tool);
}));
document.addEventListener('click', () => drawCloseToolMenus());
document.querySelectorAll('#draw-palette .ink-swatch').forEach(button => button.addEventListener('click', () => {
  drawState.color = button.dataset.color;
  document.querySelectorAll('#draw-palette .ink-swatch').forEach(item => item.classList.toggle('active', item === button));
  $('#draw-color').value = button.dataset.color;
  drawApplyInkStyleToSelection();
}));
$('#draw-color').addEventListener('input', event => {
  drawState.color = event.target.value;
  document.querySelectorAll('#draw-palette .ink-swatch').forEach(item => item.classList.remove('active'));
  drawApplyInkStyleToSelection();
});
$('#draw-width').addEventListener('input', event => {
  drawState.penWidth = Number(event.target.value) || 3;
  drawApplyInkStyleToSelection();
});
document.querySelectorAll('#draw-palette .ink-swatch').forEach(item => item.classList.toggle('active', item.dataset.color === drawState.color));
$('#draw-ink-clear').addEventListener('click', () => {
  if (!drawState.objects.some(o => o.type === 'ink')) return;
  if (!window.confirm(text.inkClearConfirm)) return;
  drawSnapshot();
  drawState.objects = drawState.objects.filter(o => o.type !== 'ink');
  drawState.inkSelection = [];
  drawState.inkSelectionBBox = null;
  drawRender();
});
$('#draw-undo').addEventListener('click', drawUndo);
$('#draw-redo').addEventListener('click', drawRedo);
$('#draw-delete').addEventListener('click', drawDeleteSelected);
$('#draw-reset-view').addEventListener('click', drawResetView);
$('#draw-clear').addEventListener('click', drawClear);
$('#draw-insert').addEventListener('click', drawInsertToNote);
$('#draw-function-add').addEventListener('click', drawAddEquation);
$('#draw-function').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); drawAddEquation(); } });

/* ---------- ask dialog ---------- */
function appendAsk(role, content) {
  const box = $('#notes-ask-messages');
  const node = document.createElement('div');
  node.className = `notes-ask-msg ${role}`;
  if (role === 'assistant') node.innerHTML = renderMarkdown(content);
  else node.textContent = content;
  box.appendChild(node);
  box.scrollTop = box.scrollHeight;
  return node;
}

async function ask(question) {
  appendAsk('user', question);
  const pending = appendAsk('assistant', text.thinking);
  try {
    const result = await request('/api/notes/chat', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({question}),
    });
    pending.className = 'notes-ask-msg assistant';
    pending.innerHTML = renderMarkdown(result.reply)
      + (result.sources && result.sources.length
        ? `<div class="notes-ask-sources">${language === 'en' ? 'Sources: ' : '来源：'}${result.sources.map(s => `<a data-id="${s.note_id}">${escapeHtml(s.title)}</a>`).join('、')}</div>`
        : '');
    pending.querySelectorAll('a[data-id]').forEach(link => link.addEventListener('click', () => {
      $('#notes-ask-dialog').close();
      openNote(Number(link.dataset.id));
    }));
  } catch (error) {
    pending.className = 'notes-ask-msg assistant error';
    pending.textContent = text.aiFailed + error.message;
  }
}

/* ---------- events ---------- */
$('#notes-search').addEventListener('input', renderList);
$('#notes-tags').addEventListener('click', event => {
  const button = event.target.closest('.notes-tag');
  if (!button) return;
  activeTag = button.dataset.tag || '';
  renderTags(); renderList();
  window.dispatchEvent(new CustomEvent('smartnotes:tag-filter-changed', { detail: { tag: activeTag } }));
});
$('#note-tag-input')?.addEventListener('keydown', async event => {
  if (event.key === 'Enter' || event.key === ',' || event.key === '，') {
    event.preventDefault();
    const input = event.currentTarget;
    const raw = input.value.trim();
    if (!raw) return;
    input.value = '';
    await addNoteTags(raw);
  }
});
$('#note-tag-pills')?.addEventListener('click', async event => {
  const delBtn = event.target.closest('[data-remove-tag]');
  if (delBtn) {
    await removeNoteTag(delBtn.dataset.removeTag);
    return;
  }
  const filterBtn = event.target.closest('[data-filter-tag]');
  if (filterBtn) {
    const chosen = filterBtn.dataset.filterTag || '';
    activeTag = activeTag === chosen ? '' : chosen;
    renderTags(); renderList();
    window.dispatchEvent(new CustomEvent('smartnotes:tag-filter-changed', { detail: { tag: activeTag } }));
  }
});
$('#note-tag-ai-btn')?.addEventListener('click', () => runTags());
$('#notes-groups').addEventListener('click', async event => {
  const toggleBtn = event.target.closest('[data-nb-toggle]');
  if (toggleBtn) {
    const nbId = Number(toggleBtn.dataset.nbToggle);
    if (collapsedNotebooks.has(nbId)) collapsedNotebooks.delete(nbId);
    else collapsedNotebooks.add(nbId);
    renderGroups();
    return;
  }
  if (event.target.closest('[data-nb-add]')) {
    const name = (window.prompt(uiText('新建笔记本名称'), '') || '').trim();
    if (!name) return;
    const nb = await request('/api/notes/categories', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({name, parentId: null}),
    });
    activeCategoryId = nb.id;
    await loadCategories();
    renderList();
    return;
  }
  const addSecBtn = event.target.closest('[data-sec-add]');
  if (addSecBtn) {
    const parentId = Number(addSecBtn.dataset.secAdd);
    const name = (window.prompt(uiText('新建分区名称'), '') || '').trim();
    if (!name) return;
    const sec = await request('/api/notes/categories', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({name, parentId}),
    });
    collapsedNotebooks.delete(parentId);
    activeCategoryId = sec.id;
    await loadCategories();
    renderList();
    return;
  }
  const renameBtn = event.target.closest('[data-cat-rename]');
  if (renameBtn) {
    const catId = Number(renameBtn.dataset.catRename);
    const oldName = renameBtn.dataset.catName || '';
    const nextName = (window.prompt(uiText('重命名分类'), oldName) || '').trim();
    if (!nextName || nextName === oldName) return;
    await request(`/api/notes/categories/${catId}`, {
      method: 'PUT', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({name: nextName}),
    });
    await loadNotes(true);
    return;
  }
  const delBtn = event.target.closest('[data-cat-del]');
  if (delBtn) {
    const catId = Number(delBtn.dataset.catDel);
    const catName = delBtn.dataset.catName || '';
    if (!window.confirm(`确定删除「${catName}」吗？其中的笔记会保留并移至「未分类」。`)) return;
    await request(`/api/notes/categories/${catId}`, { method: 'DELETE' });
    if (activeCategoryId === catId) activeCategoryId = null;
    await loadNotes(true);
    return;
  }
  const catBtn = event.target.closest('[data-cat-id]');
  if (catBtn) {
    const raw = catBtn.dataset.catId;
    activeCategoryId = raw === '' ? null : Number(raw);
    renderGroups();
    renderList();
  }
});

$('#note-category-select')?.addEventListener('change', async event => {
  if (currentId === null) return;
  const val = event.target.value ? Number(event.target.value) : 0;
  await assignNoteCategory(currentId, val);
  toast(uiText('已更新笔记所属分区'));
});
document.addEventListener('click', event => {
  if (!event.target.closest('.notes-ctx-menu')) closeNoteMenu();
});
document.addEventListener('contextmenu', event => {
  if (!event.target.closest('.notes-ctx-menu')) closeNoteMenu();
}, true);
$('#notes-list').addEventListener('click', event => {
  const item = event.target.closest('.notes-item');
  if (item) openNote(Number(item.dataset.id));
});
$('#notes-list').addEventListener('dragstart', event => {
  const item = event.target.closest('.notes-item');
  if (!item || !event.dataTransfer) return;
  event.dataTransfer.setData('text/smart-note-id', item.dataset.id);
  event.dataTransfer.setData('text/plain', item.dataset.id);
  event.dataTransfer.effectAllowed = 'copy';
});
$('#notes-list').addEventListener('contextmenu', event => {
  const item = event.target.closest('.notes-item');
  if (!item) return;
  event.preventDefault();
  openNoteMenu(event, Number(item.dataset.id));
});
function renderTemplateMetaFields(kind) {
  const box = $('#note-tpl-meta-fields');
  if (!box) return;
  const en = language === 'en';
  if (kind === 'concept') {
    box.hidden = false;
    box.innerHTML = `
      <label><span>${en ? 'Domain' : '学科 / 领域'}</span><input id="tpl-meta-domain" type="text" placeholder="${en ? 'e.g. Quantum Mechanics' : '如：量子力学 / 实分析'}"></label>
      <label><span>${en ? 'Mastery' : '掌握度'}</span><select id="tpl-meta-mastery">
        <option value="unknown">${en ? 'Unknown' : '未掌握'}</option>
        <option value="learning" selected>${en ? 'Learning' : '学习中'}</option>
        <option value="mastered">${en ? 'Mastered' : '已掌握'}</option>
      </select></label>`;
  } else if (kind === 'paper') {
    box.hidden = false;
    box.innerHTML = `
      <label><span>${en ? 'Authors' : '作者'}</span><input id="tpl-meta-authors" type="text" placeholder="Vaswani et al."></label>
      <label><span>${en ? 'Year' : '年份'}</span><input id="tpl-meta-year" type="text" value="${new Date().getFullYear()}"></label>
      <label><span>${en ? 'Source URL / DOI' : '来源链接 / DOI'}</span><input id="tpl-meta-sourceUrl" type="url" placeholder="https://arxiv.org/abs/..."></label>`;
  } else if (kind === 'experiment') {
    box.hidden = false;
    box.innerHTML = `
      <label><span>${en ? 'Date' : '实验日期'}</span><input id="tpl-meta-date" type="date" value="${new Date().toISOString().slice(0, 10)}"></label>
      <label><span>${en ? 'Status' : '实验状态'}</span><select id="tpl-meta-status">
        <option value="planned">${en ? 'Planned' : '计划中'}</option>
        <option value="running" selected>${en ? 'Running' : '进行中'}</option>
        <option value="completed">${en ? 'Completed' : '已完成'}</option>
        <option value="blocked">${en ? 'Blocked' : '受阻'}</option>
      </select></label>`;
  } else if (kind === 'error_review') {
    box.hidden = false;
    box.innerHTML = `
      <label><span>${en ? 'Error Tags (comma separated)' : '错因标签（逗号分隔）'}</span><input id="tpl-meta-errorTags" type="text" placeholder="${en ? 'sign-error, boundary-case' : '量纲遗漏, 边界条件'}"></label>
      <label><span>${en ? 'Mastery' : '掌握度'}</span><select id="tpl-meta-mastery">
        <option value="unknown" selected>${en ? 'Unknown' : '未掌握'}</option>
        <option value="learning">${en ? 'Learning' : '学习中'}</option>
        <option value="mastered">${en ? 'Mastered' : '已掌握'}</option>
      </select></label>`;
  } else {
    box.hidden = true;
    box.innerHTML = '';
  }
}

function collectTemplateMeta(kind) {
  const val = id => ($(`#tpl-meta-${id}`)?.value || '').trim();
  if (kind === 'concept') return { domain: val('domain'), mastery: val('mastery') || 'learning' };
  if (kind === 'paper') return { authors: val('authors'), year: val('year'), sourceUrl: val('sourceUrl') };
  if (kind === 'experiment') return { date: val('date'), status: val('status') || 'running' };
  if (kind === 'error_review') return { errorTags: val('errorTags'), mastery: val('mastery') || 'unknown' };
  return {};
}

function noteTemplate(kind, metaOverrides = null) {
  if (window.SmartNotesStem) {
    return window.SmartNotesStem.buildStemTemplate(kind, metaOverrides || collectTemplateMeta(kind), language);
  }
  return { title: uiText('未命名笔记'), content: '' };
}
$('#note-new').addEventListener('click', () => {
  const modal = $('#note-new-modal');
  if (!modal) return;
  if ($('#note-new-title-input')) $('#note-new-title-input').value = '';
  if ($('#note-new-tags-input')) $('#note-new-tags-input').value = activeTag || '';
  renderCategorySelects();
  renderTemplateMetaFields($('#note-template')?.value || 'concept');
  if (typeof modal.showModal === 'function') modal.showModal();
  else modal.setAttribute('open', '');
});

$('#note-new-modal-close')?.addEventListener('click', () => {
  const modal = $('#note-new-modal');
  if (modal?.close) modal.close();
  else modal?.removeAttribute('open');
});

async function createNoteWithMode(mode, explicitTpl = null, explicitMeta = null) {
  const modal = $('#note-new-modal');
  const titleInput = ($('#note-new-title-input')?.value || '').trim();
  const initialTags = mergeTagLists($('#note-new-tags-input')?.value || '');
  const catVal = $('#note-new-category-select')?.value;
  const categoryId = catVal ? Number(catVal) : undefined;
  const sel = document.querySelector('#note-template');
  const tplKind = explicitTpl || (sel ? sel.value : 'concept');
  const tpl = noteTemplate(tplKind, explicitMeta);
  const title = titleInput || (mode === 'whiteboard' ? uiText('未命名白板') : tpl.title);
  const content = mode === 'whiteboard' ? '' : tpl.content;
  const body = mode === 'whiteboard'
    ? { title, content: '', tags: initialTags, editorMode: 'whiteboard', whiteboardData: { elements: [], appState: { panX: 0, panY: 0, zoom: 1 }, files: {}, frames: [], edges: [] }, categoryId }
    : { title, content, tags: initialTags, editorMode: 'hybrid', hybridData: { markdown: content, floatingObjects: [] }, categoryId };
  let created;
  try {
    created = await request('/api/notes', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
    });
    if (localStore) await localStore.saveCard({ ...created, templateType: tpl.templateType, metadata: tpl.metadata });
  } catch (err) {
    if (!localStore) throw err;
    created = await localStore.saveCard({ ...body, templateType: tpl.templateType, metadata: tpl.metadata });
    setSyncPill('offline');
  }
  if (modal?.close) modal.close();
  else modal?.removeAttribute('open');
  await loadNotes(false);
  await openNote(created.id);
  $('#note-title').focus();
  return created;
}

$('#note-create-hybrid')?.addEventListener('click', () => createNoteWithMode('hybrid'));
$('#note-create-whiteboard')?.addEventListener('click', () => createNoteWithMode('whiteboard'));

/* ---------- Minimalist UI: Template Pills, Mode Badge, Sidebar More, Context Tabs ---------- */
$('#note-new-templates')?.addEventListener('click', event => {
  const pill = event.target.closest('.note-tpl-pill');
  if (!pill) return;
  const tpl = pill.dataset.tpl || 'concept';
  document.querySelectorAll('#note-new-templates .note-tpl-pill').forEach(p => p.classList.toggle('active', p === pill));
  const sel = $('#note-template');
  if (sel) sel.value = tpl;
  renderTemplateMetaFields(tpl);
});
$('#notes-meta-filter')?.addEventListener('click', event => {
  const btn = event.target.closest('[data-mastery-filter]');
  if (!btn) return;
  activeMastery = btn.dataset.masteryFilter || '';
  document.querySelectorAll('#notes-meta-filter [data-mastery-filter]').forEach(el =>
    el.classList.toggle('active', el === btn)
  );
  renderList();
});

$('#note-mode-badge')?.addEventListener('click', async () => {
  if (currentId === null || currentEditorMode === 'whiteboard') return;
  if (!window.confirm(uiText('将当前笔记切换为「无限画布白板模式」？原 Markdown 正文将保留在笔记数据中。'))) return;
  currentEditorMode = 'whiteboard';
  setDirty(true);
  applyView();
  await saveNote(true);
  toast(uiText('已切换为无限白板模式'));
});

(() => {
  const btn = $('#nb-sidebar-more-btn');
  const menu = $('#nb-sidebar-more-menu');
  if (btn && menu) {
    btn.addEventListener('click', event => {
      event.stopPropagation();
      const nextHidden = !menu.hidden;
      menu.hidden = nextHidden;
      btn.setAttribute('aria-expanded', String(!nextHidden));
    });
    menu.addEventListener('click', () => {
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    });
    document.addEventListener('click', event => {
      if (!menu.hidden && !event.target.closest('.nb-sidebar-more')) {
        menu.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  const switchCtxTab = targetTab => {
    document.querySelectorAll('.notes-ctx-tab').forEach(t => {
      const on = t.dataset.ctxTab === targetTab;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    });
    document.querySelectorAll('.notes-ctx-pane').forEach(p => {
      p.hidden = p.dataset.ctxPane !== targetTab;
    });
  };
  document.querySelectorAll('.notes-ctx-tab').forEach(tab => {
    tab.addEventListener('click', () => switchCtxTab(tab.dataset.ctxTab));
  });
  document.querySelectorAll('[data-ai]').forEach(b => {
    b.addEventListener('click', () => switchCtxTab('ai'));
  });
})();
$('#notes-export-all').addEventListener('click', async () => {
  try {
    let all = notes;
    try { all = await request('/api/notes'); } catch (_) { /* use local IndexedDB notes */ }
    const backup = localStore
      ? await localStore.exportBundle(all)
      : {
          app: 'smart-notes',
          format: 'smart-notes-bundle',
          version: 3,
          exported_at: new Date().toISOString(),
          notes: (all || []).map(n => ({
            title: n.title,
            content: n.content,
            tags: n.tags,
            pinned: n.pinned,
            group: n.group,
            editorMode: n.editorMode || 'hybrid',
            hybridData: n.hybridData || null,
            whiteboardData: n.whiteboardData || null,
          })),
        };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-notes-bundle-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    const totalCount = (backup.cards || backup.notes || []).length;
    toast(language === 'en' ? `Exported ${totalCount} cards (Markdown + JSON Canvas)` : `已导出 ${totalCount} 篇卡片（Markdown + JSON Canvas 数据包）`);
  } catch (err) { toast(text.failed + err.message); }
});
$('#notes-import-backup').addEventListener('click', () => $('#notes-backup-file').click());
$('#notes-backup-file').addEventListener('change', async event => {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    const rawText = await file.text();
    let count = 0;
    if (/\.md$/i.test(file.name)) {
      const title = file.name.replace(/\.md$/i, '') || uiText('未命名笔记');
      try {
        const created = await request('/api/notes', {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({ title, content: rawText, editorMode: 'hybrid' }),
        });
        if (localStore) await localStore.saveCard(created);
      } catch (_) {
        if (localStore) await localStore.saveCard({ title, content: rawText, editorMode: 'hybrid' });
      }
      count = 1;
    } else {
      const parsed = JSON.parse(rawText);
      const imported = localStore ? await localStore.importBundle(parsed) : null;
      const list = imported
        ? imported.cards
        : (Array.isArray(parsed) ? parsed : (parsed.cards || parsed.notes || []));
      for (const n of list) {
        if (!n || typeof n.title !== 'string') continue;
        const payload = {
          title: n.title,
          content: n.content || '',
          tags: Array.isArray(n.tags) ? n.tags : [],
          pinned: !!n.pinned,
          group: typeof n.group === 'string' ? n.group : null,
        };
        if (n.editorMode === 'hybrid' || n.editorMode === 'whiteboard') payload.editorMode = n.editorMode;
        if (n.hybridData && typeof n.hybridData === 'object') payload.hybridData = n.hybridData;
        if (n.whiteboardData && typeof n.whiteboardData === 'object') payload.whiteboardData = n.whiteboardData;
        try {
          await request('/api/notes', {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload),
          });
        } catch (_) { /* already saved to IndexedDB via importBundle */ }
        count += 1;
      }
    }
    await loadNotes(false);
    toast(language === 'en' ? `Imported ${count} notes` : `已导入 ${count} 篇笔记`);
  } catch (err) { toast(uiText('导入失败：') + err.message); }
});
$('#note-import').addEventListener('click', () => $('#note-import-file').click());
$('#note-import-file').addEventListener('change', async event => {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  showProgress(text.importing);
  try {
    const buffer = await file.arrayBuffer();
    const created = await request(`/api/notes/import?filename=${encodeURIComponent(file.name)}`, {
      method: 'POST', headers: {'Content-Type': file.type || 'application/octet-stream'}, body: buffer,
    });
    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    await loadNotes(false);
    await openNote(created.id);
    if (isPdf) { view = 'preview'; applyView(); }
    toast(text.imported);
  } catch (error) {
    toast(text.failed + error.message);
  } finally {
    hideProgress();
  }
});
$('#note-export-docx').addEventListener('click', async () => {
  if (currentId === null) { toast(text.exportNoNote); return; }
  if (dirty) await saveNote(true);
  window.location.href = `/api/notes/${currentId}/export.docx`;
});
$('#note-export-pdf').addEventListener('click', async () => {
  if (currentId === null) { toast(text.exportNoNote); return; }
  if (dirty) await saveNote(true);
  if (view !== 'preview') { view = 'preview'; applyView(); }
  mountInkOverlay();
  showProgress(text.exporting);
  try {
    const pages = buildAnnotatedPages();
    const payload = pages.length ? {pages, html: ''} : {html: buildExportHtml()};
    const response = await fetch(`/api/notes/${currentId}/export.pdf`, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.detail || String(response.status));
    }
    downloadBlob(await response.blob(), `${$('#note-title').value.trim() || 'note'}.pdf`);
    toast(text.exportDone);
  } catch (error) {
    toast(text.failed + error.message);
  } finally {
    hideProgress();
  }
});
$('#note-title').addEventListener('input', () => setDirty(true));
$('#note-content').addEventListener('input', () => { setDirty(true); if (view === 'preview') renderPreview(); });
$('#note-save').addEventListener('click', () => saveNote());
$('#notes-tab-edit').addEventListener('click', () => { if (inkMode) toggleInkMode(false); view = 'edit'; applyView(); });
$('#notes-tab-preview').addEventListener('click', () => { view = 'preview'; applyView(); });
$('#notes-tab-draw').addEventListener('click', () => { view = 'draw'; applyView(); });

/* ---------- collapsible side panels ---------- */
const notesShell = $('#notes-shell');
const collapseState = {left: false, right: false};
try {
  const saved = JSON.parse(localStorage.getItem('smart-notes-collapse') || '{}');
  collapseState.left = !!saved.left;
  collapseState.right = !!saved.right;
} catch (_) { /* ignore malformed state */ }
function applyCollapse(redraw = false) {
  notesShell.classList.toggle('left-collapsed', collapseState.left);
  notesShell.classList.toggle('right-collapsed', collapseState.right);
  $('#notes-toggle-left').setAttribute('aria-pressed', String(collapseState.left));
  $('#notes-toggle-right').setAttribute('aria-pressed', String(collapseState.right));
  localStorage.setItem('smart-notes-collapse', JSON.stringify(collapseState));
  if (redraw) setTimeout(() => drawResize(), 320);
}
$('#notes-toggle-left').addEventListener('click', () => { collapseState.left = !collapseState.left; applyCollapse(true); });
$('#notes-toggle-right').addEventListener('click', () => { collapseState.right = !collapseState.right; applyCollapse(true); });
applyCollapse(false);

/* ---------- collapsible group / tag filters ---------- */
const filterCollapseState = {groups: false, tags: false};
try {
  const savedFilters = JSON.parse(localStorage.getItem('smart-notes-filter-collapse') || '{}');
  if (typeof savedFilters.groups === 'boolean') filterCollapseState.groups = savedFilters.groups;
  if (typeof savedFilters.tags === 'boolean') filterCollapseState.tags = savedFilters.tags;
} catch (_) { /* ignore malformed state */ }
function applyFilterCollapse(kind) {
  const section = document.querySelector(`.notes-filter[data-filter-section="${kind}"]`);
  if (!section) return;
  const collapsed = !!filterCollapseState[kind];
  section.classList.toggle('collapsed', collapsed);
  const toggle = section.querySelector('[data-filter-toggle]');
  const body = section.querySelector('.notes-filter-body');
  if (toggle) toggle.setAttribute('aria-expanded', String(!collapsed));
  if (body) body.hidden = collapsed;
}
document.querySelectorAll('[data-filter-toggle]').forEach(button => {
  button.addEventListener('click', () => {
    const kind = button.dataset.filterToggle;
    if (!(kind in filterCollapseState)) return;
    filterCollapseState[kind] = !filterCollapseState[kind];
    applyFilterCollapse(kind);
    localStorage.setItem('smart-notes-filter-collapse', JSON.stringify(filterCollapseState));
  });
});
applyFilterCollapse('groups');
applyFilterCollapse('tags');

/* ---------- mobile: AI context panel as a bottom-sheet drawer ---------- */
const contextToggle = document.getElementById('notes-context-toggle');
const contextBackdrop = document.getElementById('notes-context-backdrop');
const contextClose = document.getElementById('notes-context-close');
function setMobileContext(open) {
  if (!notesShell) return;
  notesShell.classList.toggle('mobile-context-open', open);
  if (contextBackdrop) contextBackdrop.hidden = !open;
  if (contextToggle) contextToggle.setAttribute('aria-expanded', String(open));
}
if (contextToggle) contextToggle.addEventListener('click', () => setMobileContext(true));
if (contextClose) contextClose.addEventListener('click', () => setMobileContext(false));
if (contextBackdrop) contextBackdrop.addEventListener('click', () => setMobileContext(false));
document.addEventListener('keydown', event => { if (event.key === 'Escape') setMobileContext(false); });
window.addEventListener('resize', () => { if (window.innerWidth > 820) setMobileContext(false); });
$('#note-group').addEventListener('change', async () => {
  if (currentId === null) return;
  const value = $('#note-group').value.trim();
  const detail = await request(`/api/notes/${currentId}`, {
    method: 'PUT', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({group: value}),
  });
  notes = notes.map(item => item.id === currentId ? {...item, group: detail.group} : item);
  renderGroups(); renderList();
});
$('#note-pin').addEventListener('click', async () => {
  if (currentId === null) return;
  const note = notes.find(item => item.id === currentId);
  const detail = await request(`/api/notes/${currentId}`, {
    method: 'PUT', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({pinned: !(note && note.pinned)}),
  });
  notes = notes.map(item => item.id === currentId ? {...item, pinned: detail.pinned} : item);
  $('#note-pin').textContent = detail.pinned ? text.unpin : text.pin;
  $('#note-pin').classList.toggle('active', detail.pinned);
  renderList();
});
$('#note-delete').addEventListener('click', async () => {
  if (currentId === null) return;
  if (!window.confirm(text.confirmDelete)) return;
  await request(`/api/notes/${currentId}`, {method: 'DELETE'});
  currentId = null;
  clearEditor();
  await loadNotes(false);
  toast(text.saved);
});
document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); saveNote(); }
});
document.querySelectorAll('[data-ai]').forEach(button => button.addEventListener('click', () => {
  const action = button.dataset.ai;
  if (action === 'summary') runSummary(button.dataset.refresh === '1');
  else if (action === 'tags') runTags();
  else if (action === 'related') runRelated();
  else if (action === 'organize') runOrganize();
}));
$('#organize-run').addEventListener('click', runOrganize);
$('#organize-replace').addEventListener('click', () => applyOrganize('replace'));
$('#organize-append').addEventListener('click', () => applyOrganize('append'));
$('#organize-discard').addEventListener('click', clearOrganize);
$('#expand-run').addEventListener('click', runExpand);
$('#note-scan').addEventListener('click', () => $('#note-scan-file').click());
$('#note-scan-file').addEventListener('change', event => {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (file) scanFile(file);
});
$('#note-content').addEventListener('paste', event => {
  const items = (event.clipboardData && event.clipboardData.items) || [];
  for (const item of items) {
    if (item.type && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) { event.preventDefault(); scanFile(file); return; }
    }
  }
});
$('#notes-ask-open').addEventListener('click', () => { $('#notes-ask-dialog').showModal(); $('#notes-ask-input').focus(); });
$('#notes-ask-close').addEventListener('click', () => $('#notes-ask-dialog').close());
$('#notes-ask-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('#notes-ask-input');
  const question = input.value.trim();
  if (!question) return;
  input.value = '';
  ask(question);
});

/* ---------- 录音 / 实时转写 / 同声传译 ---------- */
const recPanel = $('#note-rec-panel');
const recToggle = $('#note-rec-toggle');
const recClose = $('#note-rec-close');
const recTime = $('#note-rec-time');
const recSrc = $('#note-rec-src');
const recDst = $('#note-rec-dst');
const recAudio = $('#note-rec-audio');
const recStatus = $('#note-rec-status');
const recLang = $('#note-rec-lang');
const recTarget = $('#note-rec-target');

const recState = {
  recording: false, media: null, chunks: [], stream: null, startedAt: 0, timer: 0,
  recognition: null, wantRecognition: false, src: '', dst: '', segs: [], live: null, lastAudioUrl: null, marks: [],
};
function recRenderMarks() {
  const wrap = document.querySelector('#note-rec-marks');
  if (!wrap) return;
  wrap.innerHTML = '';
  recState.marks.forEach(t => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'note-rec-mark-chip';
    chip.textContent = '⏱ ' + recFmt(t);
    chip.title = uiText('跳转到该时刻');
    chip.addEventListener('click', () => {
      const audio = document.querySelector('#note-rec-audio');
      if (audio && audio.src) {
        audio.currentTime = t / 1000;
        audio.play().catch(() => {});
      }
    });
    wrap.appendChild(chip);
  });
}
function recLog(msg) { if (recStatus) recStatus.textContent = msg || ''; }
function recFmt(ms) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function recRender() {
  const segs = recState.segs || [];
  const srcLines = segs.map(s => s.src);
  const dstLines = segs.map(s => s.dst).filter(Boolean);
  if (recState.live && recState.live.src) srcLines.push(recState.live.src);
  if (recState.live && recState.live.dst) dstLines.push(recState.live.dst);
  if (recSrc) { recSrc.textContent = srcLines.join('\n'); recSrc.scrollTop = recSrc.scrollHeight; }
  if (recDst) { recDst.textContent = dstLines.join('\n'); recDst.scrollTop = recDst.scrollHeight; }
}
const recSrcLang = () => (recLang && recLang.value ? recLang.value.split('-')[0] : 'zh');
const recTgtLang = () => (recTarget ? recTarget.value : 'zh');

let recTranslator = null;
let recTranslatorKey = '';
async function recGetTranslator(src, tgt) {
  const key = `${src}->${tgt}`;
  if (recTranslator && recTranslatorKey === key) return recTranslator;
  // 优先使用浏览器内置离线翻译（Chrome / Edge），本地毫秒级
  let creator = null;
  if (typeof self !== 'undefined') {
    if (self.Translator && self.Translator.create) creator = self.Translator;
    else if (self.ai && self.ai.translator && self.ai.translator.create) creator = self.ai.translator;
  }
  if (creator) {
    try {
      const translator = await creator.create({sourceLanguage: src, targetLanguage: tgt});
      recTranslator = translator;
      recTranslatorKey = key;
      return translator;
    } catch (_) { /* fall back to backend */ }
  }
  return null;
}
let recEngineNote = '';
const recCache = new Map();
function recCacheGet(tgt, text) { return recCache.get(`${tgt}|${text}`); }
function recCachePut(tgt, text, out) {
  if (!text || !out) return;
  recCache.set(`${tgt}|${text}`, out);
  if (recCache.size > 800) recCache.delete(recCache.keys().next().value);
}
async function recTranslateText(text, src, tgt) {
  const cached = recCacheGet(tgt, text);
  if (cached) return cached;
  const translator = await recGetTranslator(src, tgt);
  if (translator) {
    try {
      const fn = translator.translate || translator.translateText;
      if (fn) {
        const out = String(await fn.call(translator, text)).trim();
        if (recEngineNote !== 'local') { recEngineNote = 'local'; recLog(uiText('同传引擎：浏览器本地离线翻译（毫秒级）')); }
        recCachePut(tgt, text, out);
        return out;
      }
    } catch (_) { /* fall back */ }
  }
  if (recEngineNote !== 'backend') {
    recEngineNote = 'backend';
    recLog(uiText('同传引擎：后端模型（Edge 不支持本地翻译；用 Chrome 可本地即时翻译）'));
  }
  const modelSel = document.querySelector('#note-rec-model');
  const engineSel = document.querySelector('#note-rec-engine');
  const providerSel = document.querySelector('#note-rec-provider');
  const appIdEl = document.querySelector('#note-rec-appid');
  const appKeyEl = document.querySelector('#note-rec-appkey');
  const subjectSel = document.querySelector('#note-rec-subject');
  const res = await request('/api/notes/translate', {
    method: 'POST', headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      text, target: tgt,
      model: (modelSel && modelSel.value) || '',
      engine: (engineSel && engineSel.value) || '',
      provider: (providerSel && providerSel.value) || '',
      app_id: (appIdEl && appIdEl.value.trim()) || '',
      app_key: (appKeyEl && appKeyEl.value.trim()) || '',
      subject: (subjectSel && subjectSel.value) || '',
    }),
  });
  const out = (res && res.text) ? res.text.trim() : '';
  recCachePut(tgt, text, out);
  return out;
}
async function recCommitSegment(text) {
  const seg = {src: text, dst: ''};
  recState.segs.push(seg);
  recRender();
  try { seg.dst = await recTranslateText(text, recSrcLang(), recTgtLang()); }
  catch (err) { recLog(uiText('翻译失败：') + err.message); }
  recRender();
}
// 单飞行 + 最新优先：同一时刻最多一个翻译请求，永远翻最新的临时文本，避免堆积变慢
let recLivePending = null;
let recLiveBusy = false;
let recLiveTimer = 0;
function recTranslateLive(text) {
  recLivePending = text;
  clearTimeout(recLiveTimer);
  recLiveTimer = setTimeout(recPumpLive, 120);
}
async function recPumpLive() {
  if (recLiveBusy) return;
  recLiveBusy = true;
  try {
    while (recLivePending != null) {
      const text = recLivePending;
      recLivePending = null;
      if (!text || !text.trim()) continue;
      try {
        const dst = await recTranslateText(text, recSrcLang(), recTgtLang());
        if (recState.live && recState.live.src === text) {
          recState.live.dst = dst;
          recRender();
        }
      } catch (_) { /* ignore */ }
    }
  } finally {
    recLiveBusy = false;
  }
}
function recStartRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { recLog(uiText('当前浏览器不支持实时语音识别（请用 Chrome / Edge）')); return; }
  const rec = new SR();
  rec.continuous = true;
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.lang = recLang ? recLang.value : 'zh-CN';
  rec.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const t = result[0].transcript.trim();
      if (!t) continue;
      if (result.isFinal) {
        recState.src += (recState.src ? ' ' : '') + t;
        recState.live = null;
        recCommitSegment(t);
      } else { interim += t; }
    }
    if (interim) {
      recState.live = {src: interim, dst: (recState.live && recState.live.dst) || ''};
      recRender();
      recTranslateLive(interim);
    }
  };
  rec.onstart = () => recLog(uiText('聆听中…（说话即可，边说边译）'));
  rec.onerror = (event) => {
    if (event.error === 'no-speech') { recLog(uiText('没听到声音，继续聆听…')); return; }
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') { recLog(uiText('麦克风被拒绝，请允许权限')); return; }
    recLog(uiText('识别错误：') + event.error);
  };
  rec.onend = () => {
    if (recState.recording && recState.wantRecognition) {
      setTimeout(() => { if (recState.recording && recState.wantRecognition) { try { rec.start(); } catch (_) { /* ignore */ } } }, 120);
    }
  };
  recState.recognition = rec;
  try { rec.start(); } catch (_) { /* ignore */ }
}
async function recStart() {
  if (currentId === null) { toast(uiText('请先选择或新建一篇笔记')); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { recLog(uiText('当前浏览器不支持录音')); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: true});
    recState.stream = stream;
    recState.chunks = [];
    recState.src = '';
    recState.segs = [];
    recState.live = null;
    recState.marks = [];
    recRenderMarks();
    if (recSrc) recSrc.textContent = '';
    if (recDst) recDst.textContent = '';
    const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
    const recorder = mime ? new MediaRecorder(stream, {mimeType: mime}) : new MediaRecorder(stream);
    recorder.ondataavailable = (event) => { if (event.data && event.data.size) recState.chunks.push(event.data); };
    recorder.onstop = () => recFinish();
    recorder.start(5000);
    recState.media = recorder;
    recState.recording = true;
    recState.wantRecognition = true;
    recState.startedAt = Date.now();
    recState.timer = setInterval(() => { if (recTime) recTime.textContent = recFmt(Date.now() - recState.startedAt); }, 500);
    if (recToggle) { recToggle.textContent = uiText('停止录音'); recToggle.classList.add('danger'); }
    recLog(uiText('录音中…（可长时间录制）'));
    recStartRecognition();
  } catch (err) {
    recLog(uiText('无法访问麦克风：') + err.message);
  }
}
async function recStoreAudio(blob) {
  try {
    const db = await new Promise((res, rej) => {
      const req = indexedDB.open('smart-notes-recordings', 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('clips')) req.result.createObjectStore('clips'); };
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
    await new Promise((res, rej) => {
      const tx = db.transaction('clips', 'readwrite');
      tx.objectStore('clips').put({blob, at: Date.now(), note: currentId}, `note-${currentId}-${Date.now()}`);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  } catch (_) { /* ignore storage errors */ }
}
function recFinish() {
  const blob = new Blob(recState.chunks, {type: (recState.media && recState.media.mimeType) || 'audio/webm'});
  if (recState.lastAudioUrl) URL.revokeObjectURL(recState.lastAudioUrl);
  recState.lastAudioUrl = URL.createObjectURL(blob);
  if (recAudio) { recAudio.src = recState.lastAudioUrl; recAudio.hidden = false; }
  recStoreAudio(blob);
  recRenderMarks();
  recLog(language === 'en' ? `Recording finished: ${recFmt(Date.now() - recState.startedAt)}, about ${Math.round(blob.size / 1024)} KB` : `录音结束，时长 ${recFmt(Date.now() - recState.startedAt)}，约 ${Math.round(blob.size / 1024)} KB`);
}
function recStop() {
  if (recState.live && recState.live.src) {
    recState.src += (recState.src ? ' ' : '') + recState.live.src;
    recCommitSegment(recState.live.src);
    recState.live = null;
  }
  recState.recording = false;
  recState.wantRecognition = false;
  if (recState.timer) { clearInterval(recState.timer); recState.timer = 0; }
  try { recState.recognition && recState.recognition.stop(); } catch (_) { /* ignore */ }
  try { recState.stream && recState.stream.getTracks().forEach(t => t.stop()); } catch (_) { /* ignore */ }
  if (recState.media && recState.media.state !== 'inactive') recState.media.stop();
  if (recToggle) { recToggle.textContent = uiText('开始录音'); recToggle.classList.remove('danger'); }
  const auto = document.querySelector('#note-rec-autosave');
  if (auto && auto.checked && recState.src.trim() && currentId !== null) {
    recInsert(recState.src);
  }
}
function recInsert(text) {
  if (!text.trim()) { toast(uiText('还没有转写内容')); return; }
  const area = $('#note-content');
  const prefix = area.value && !/\n\s*$/.test(area.value) ? '\n\n' : '';
  area.value += prefix + text.trim();
  setDirty(true);
  saveNote(true).then(() => toast(uiText('已插入笔记')));
}
if (recPanel) {
  const recordBtn = $('#note-record');
  if (recordBtn) recordBtn.addEventListener('click', () => { recPanel.hidden = !recPanel.hidden; });
  const resetTranslator = () => { recTranslator = null; recTranslatorKey = ''; };
  if (recLang) recLang.addEventListener('change', () => {
    resetTranslator();
    if (recTarget) recTarget.value = recLang.value.startsWith('zh') ? 'en' : 'zh';
  });
  if (recTarget) recTarget.addEventListener('change', () => {
    resetTranslator();
    if (recLang) recLang.value = recTarget.value === 'en' ? 'zh-CN' : 'en-US';
  });

  const subjectSel = document.querySelector('#note-rec-subject');
  if (subjectSel) {
    const subjectKey = 'smart-notes-translate-subject';
    try {
      const saved = localStorage.getItem(subjectKey);
      if (saved) subjectSel.value = saved;
    } catch (_) { /* ignore */ }
    subjectSel.addEventListener('change', () => {
      try { localStorage.setItem(subjectKey, subjectSel.value); } catch (_) { /* ignore */ }
      resetTranslator();
    });
  }

  const engineSel = document.querySelector('#note-rec-engine');
  const customBox = document.querySelector('#note-rec-custom');
  const providerSel = document.querySelector('#note-rec-provider');
  const appIdEl = document.querySelector('#note-rec-appid');
  const appKeyEl = document.querySelector('#note-rec-appkey');
  if (engineSel && customBox) {
    const customKey = 'smart-notes-translate-custom';
    try {
      const saved = JSON.parse(localStorage.getItem(customKey) || '{}');
      if (saved.provider && providerSel) providerSel.value = saved.provider;
      if (saved.app_id && appIdEl) appIdEl.value = saved.app_id;
      if (saved.app_key && appKeyEl) appKeyEl.value = saved.app_key;
    } catch (_) { /* ignore */ }
    const syncCustom = () => {
      customBox.hidden = engineSel.value !== 'custom';
      localStorage.setItem(customKey, JSON.stringify({
        provider: providerSel && providerSel.value,
        app_id: appIdEl && appIdEl.value,
        app_key: appKeyEl && appKeyEl.value,
      }));
      resetTranslator();
    };
    engineSel.addEventListener('change', syncCustom);
    [providerSel, appIdEl, appKeyEl].forEach(el => el && el.addEventListener('change', syncCustom));
    syncCustom();
  }
  if (recClose) recClose.addEventListener('click', () => { recPanel.hidden = true; });
  if (recToggle) recToggle.addEventListener('click', () => { recState.recording ? recStop() : recStart(); });
  const insertBtn = $('#note-rec-insert');
  if (insertBtn) insertBtn.addEventListener('click', () => recInsert(recState.src));
  const organizeBtn = $('#note-rec-organize');
  if (organizeBtn) organizeBtn.addEventListener('click', async () => {
    if (!recState.src.trim()) { toast(uiText('还没有转写内容')); return; }
    if (currentId === null) { toast(uiText('请先选择笔记')); return; }
    recLog(uiText('正在整理…'));
    const area = $('#note-content');
    const prefix = area.value && !/\n\s*$/.test(area.value) ? '\n\n' : '';
    area.value += prefix + recState.src.trim();
    setDirty(true);
    try {
      await saveNote(true);
      const res = await request(`/api/notes/${currentId}/ai/organize`, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({instruction: ''}),
      });
      const organized = (res && res.text) ? res.text : '';
      if (organized) { area.value = organized; setDirty(true); await saveNote(true); }
      recLog(uiText('整理完成，已写入笔记'));
      toast(uiText('整理完成'));
    } catch (err) { recLog(uiText('整理失败：') + err.message); }
  });
  const markBtn = $('#note-rec-mark');
  if (markBtn) markBtn.addEventListener('click', () => {
    if (!recState.recording) { toast(uiText('录音中才能打点')); return; }
    recState.marks.push(Date.now() - recState.startedAt);
    recRenderMarks();
  });
  const copySrcBtn = $('#note-rec-copy-src');
  if (copySrcBtn) copySrcBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(recState.src || '').then(() => toast(uiText('已复制原文'))).catch(() => {});
  });
  const copyDstBtn = $('#note-rec-copy-dst');
  if (copyDstBtn) copyDstBtn.addEventListener('click', () => {
    const dst = (recState.segs || []).map(s => s.dst).filter(Boolean).join('\n');
    navigator.clipboard.writeText(dst).then(() => toast(uiText('已复制译文'))).catch(() => {});
  });
  const clearRecBtn = $('#note-rec-clear');
  if (clearRecBtn) clearRecBtn.addEventListener('click', () => {
    recState.src = '';
    recState.segs = [];
    recState.live = null;
    recRender();
    recLog(uiText('已清空转写'));
  });

  const downloadBtn = $('#note-rec-download');
  if (downloadBtn) downloadBtn.addEventListener('click', () => {
    if (!recState.lastAudioUrl) { toast(uiText('还没有录音')); return; }
    const a = document.createElement('a');
    a.href = recState.lastAudioUrl;
    a.download = `${language === 'en' ? 'recording' : '录音'}-${($('#note-title').value || 'note').trim()}-${Date.now()}.webm`;
    a.click();
  });

  const exportBtn = $('#note-rec-export');
  if (exportBtn) exportBtn.addEventListener('click', () => {
    const segs = recState.segs || [];
    const lines = segs.map(s => `- ${s.src}${s.dst ? `\n  - ${s.dst}` : ''}`);
    const marks = (recState.marks || []).map(t => `- ⏱ ${recFmt(t)}`).join('\n');
    const md = `# ${language === 'en' ? 'Transcript' : '转写'} · ${($('#note-title').value || 'note').trim()}\n\n`
      + (lines.join('\n') || recState.src || (language === 'en' ? '(empty)' : '（空）'))
      + (marks ? `\n\n## ${language === 'en' ? 'Markers' : '打点'}\n${marks}` : '');
    const blob = new Blob([md], {type: 'text/markdown;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${language === 'en' ? 'transcript' : '转写'}-${($('#note-title').value || 'note').trim()}-${Date.now()}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  });

  const autosaveEl = $('#note-rec-autosave');
  if (autosaveEl) {
    autosaveEl.checked = localStorage.getItem('smart-notes-rec-autosave') === '1';
    autosaveEl.addEventListener('change', () => {
      localStorage.setItem('smart-notes-rec-autosave', autosaveEl.checked ? '1' : '0');
    });
  }
}

/* ---------- 预览分页 ---------- */
function updatePageNav(total) {
  const label = document.querySelector('#page-label span');
  if (label) label.textContent = `${currentPage}/${total}`;
}
function renderPages(node) {
  node.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6').forEach(el => {
    if (el.childElementCount === 0 && el.textContent.trim() === '<<<PAGE>>>') {
      const marker = document.createElement('div');
      marker.className = 'note-pagebreak';
      el.replaceWith(marker);
    }
  });
  const breaks = node.querySelectorAll('.note-pagebreak');
  currentPage = Math.min(currentPage, breaks.length + 1);
  updatePageNav(breaks.length + 1);
}
function gotoPage(delta) {
  const preview = document.querySelector('#note-preview');
  if (!preview) return;
  const breaks = [...preview.querySelectorAll('.note-pagebreak')];
  const total = breaks.length + 1;
  currentPage = Math.min(total, Math.max(1, currentPage + delta));
  const target = currentPage === 1 ? preview.firstElementChild || preview : breaks[currentPage - 2];
  if (target && target.scrollIntoView) target.scrollIntoView({behavior: 'smooth', block: 'start'});
  updatePageNav(total);
}
const pagebreakBtn = document.querySelector('#note-pagebreak');
if (pagebreakBtn) pagebreakBtn.addEventListener('click', () => {
  const area = document.querySelector('#note-content');
  const pos = area.selectionEnd != null ? area.selectionEnd : area.value.length;
  const ins = (area.value && !/\n\s*$/.test(area.value.slice(0, pos)) ? '\n\n' : '') + '<<<PAGE>>>\n';
  area.value = area.value.slice(0, pos) + ins + area.value.slice(pos);
  area.selectionStart = area.selectionEnd = pos + ins.length;
  setDirty(true);
  saveNote(true);
});
const pagePrevBtn = document.querySelector('#page-prev');
if (pagePrevBtn) pagePrevBtn.addEventListener('click', () => gotoPage(-1));
const pageNextBtn = document.querySelector('#page-next');
if (pageNextBtn) pageNextBtn.addEventListener('click', () => gotoPage(1));
const pageLabelBtn = document.querySelector('#page-label');
if (pageLabelBtn) pageLabelBtn.addEventListener('click', () => { currentPage = 1; gotoPage(0); });

/* ---------- 标尺 ---------- */
let inkRulerEl = null;
function rulerProject(p) {
  const ux = Math.cos(inkRuler.angle), uy = Math.sin(inkRuler.angle);
  const t = (p.x - inkRuler.cx) * ux + (p.y - inkRuler.cy) * uy;
  return {x: inkRuler.cx + t * ux, y: inkRuler.cy + t * uy, p: p.p};
}
function rulerEnsure() {
  const preview = inkPreview();
  if (!preview) return null;
  let el = preview.querySelector('#ink-ruler');
  if (!el) {
    el = document.createElement('div');
    el.id = 'ink-ruler';
    el.className = 'ink-ruler';
    el.innerHTML = '<span class="ink-ruler-grip grip-l"></span><span class="ink-ruler-body"></span><span class="ink-ruler-grip grip-r"></span>';
    preview.appendChild(el);
    rulerBind(el);
  }
  inkRulerEl = el;
  return el;
}
function rulerRender() {
  const preview = inkPreview();
  if (!preview) return;
  let el = preview.querySelector('#ink-ruler');
  if (inkRulerOn && !el) el = rulerEnsure();
  if (!el) return;
  if (!inkRulerOn) { el.hidden = true; return; }
  if (!inkRuler.len) {
    inkRuler = {cx: Math.round(preview.clientWidth / 2), cy: Math.round(preview.clientHeight * 0.38), angle: 0, len: Math.min(760, preview.clientWidth * 0.82)};
  }
  el.hidden = false;
  el.style.width = `${inkRuler.len}px`;
  el.style.left = `${inkRuler.cx}px`;
  el.style.top = `${inkRuler.cy}px`;
  el.style.transform = `translate(-50%, -50%) rotate(${inkRuler.angle}rad)`;
}
function rulerBind(el) {
  let mode = null;
  let start = null;
  el.addEventListener('pointerdown', event => {
    const isGrip = event.target.classList.contains('grip-l') || event.target.classList.contains('grip-r');
    mode = isGrip ? 'rotate' : 'move';
    start = {x: event.clientX, y: event.clientY, cx: inkRuler.cx, cy: inkRuler.cy, angle: inkRuler.angle};
    if (mode === 'rotate') {
      const rect = el.getBoundingClientRect();
      start.px = rect.left + rect.width / 2;
      start.py = rect.top + rect.height / 2;
      start.a0 = Math.atan2(event.clientY - start.py, event.clientX - start.px);
    }
    try { el.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
    event.preventDefault();
    event.stopPropagation();
  });
  el.addEventListener('pointermove', event => {
    if (!mode) return;
    if (mode === 'move') {
      inkRuler.cx = start.cx + (event.clientX - start.x);
      inkRuler.cy = start.cy + (event.clientY - start.y);
    } else {
      const a = Math.atan2(event.clientY - start.py, event.clientX - start.px);
      inkRuler.angle = start.angle + (a - start.a0);
    }
    rulerRender();
  });
  const up = () => { mode = null; };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}
const inkRulerBtn = document.querySelector('#ink-ruler-toggle');
if (inkRulerBtn) inkRulerBtn.addEventListener('click', () => {
  inkRulerOn = !inkRulerOn;
  inkRulerBtn.classList.toggle('active', inkRulerOn);
  inkRulerBtn.setAttribute('aria-pressed', String(inkRulerOn));
  if (inkRulerOn) rulerEnsure();
  rulerRender();
});

/* ---------- 放大书写框 ---------- */
const zoomBox = $('#note-zoom');
const zoomCanvas = $('#note-zoom-canvas');
const zoomFactor = 2.6;
let zoomAnchor = {x: 150, y: 240};

function zoomMap(p) {
  const w = zoomCanvas ? zoomCanvas.clientWidth : 360;
  const h = zoomCanvas ? zoomCanvas.clientHeight : 150;
  return {x: (p.x - zoomAnchor.x) * zoomFactor + w / 2, y: (p.y - zoomAnchor.y) * zoomFactor + h / 2};
}
function zoomUnmap(bx, by) {
  const w = zoomCanvas ? zoomCanvas.clientWidth : 360;
  const h = zoomCanvas ? zoomCanvas.clientHeight : 150;
  return {x: zoomAnchor.x + (bx - w / 2) / zoomFactor, y: zoomAnchor.y + (by - h / 2) / zoomFactor};
}
function renderZoom() {
  if (!zoomOn || !zoomCanvas) return;
  const ctx = zoomCanvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const w = zoomCanvas.clientWidth;
  const h = zoomCanvas.clientHeight;
  if (zoomCanvas.width !== Math.round(w * dpr)) {
    zoomCanvas.width = Math.round(w * dpr);
    zoomCanvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(20,40,30,0.10)';
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();
  for (const stroke of noteInk) inkPaintStroke(ctx, stroke, zoomMap);
  ctx.restore();
}
function zoomToggle(on) {
  zoomOn = on;
  if (zoomBox) zoomBox.hidden = !on;
  const btn = document.querySelector('#ink-zoom');
  if (btn) {
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  }
  if (on) requestAnimationFrame(renderZoom);
}
if (zoomBox && zoomCanvas) {
  const zoomBtn = document.querySelector('#ink-zoom');
  if (zoomBtn) zoomBtn.addEventListener('click', () => zoomToggle(!zoomOn));
  const zoomClose = document.querySelector('#note-zoom-close');
  if (zoomClose) zoomClose.addEventListener('click', () => zoomToggle(false));
  const zoomNl = document.querySelector('#note-zoom-newline');
  if (zoomNl) zoomNl.addEventListener('click', () => { zoomAnchor = {x: 150, y: zoomAnchor.y + 46}; renderZoom(); });
  const zoomReset = document.querySelector('#note-zoom-reset');
  if (zoomReset) zoomReset.addEventListener('click', () => { zoomAnchor = {x: 150, y: 240}; renderZoom(); });

  let zoomStroke = null;
  let zoomErasing = false;
  zoomCanvas.addEventListener('pointerdown', event => {
    if (!zoomOn) return;
    event.preventDefault();
    const rect = zoomCanvas.getBoundingClientRect();
    const bx = event.clientX - rect.left;
    const by = event.clientY - rect.top;
    const page = zoomUnmap(bx, by);
    try { zoomCanvas.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
    inkPushUndo();
    if (inkTool === 'eraser') {
      zoomErasing = true;
      if (inkEraseAt(page)) inkRedrawOverlay();
      return;
    }
    const tool = inkTool === 'shape' ? 'pen' : inkTool;
    zoomStroke = {tool, color: inkColor, width: inkWidthFor(tool), opacity: inkOpacity(tool), page: null, points: [page]};
    noteInk.push(zoomStroke);
    inkRedrawOverlay();
  });
  zoomCanvas.addEventListener('pointermove', event => {
    if (!zoomOn) return;
    const rect = zoomCanvas.getBoundingClientRect();
    const bx = event.clientX - rect.left;
    const by = event.clientY - rect.top;
    const page = zoomUnmap(bx, by);
    if (zoomErasing) { if (inkEraseAt(page)) inkRedrawOverlay(); return; }
    if (zoomStroke) {
      const last = zoomStroke.points[zoomStroke.points.length - 1];
      if (Math.hypot(page.x - last.x, page.y - last.y) >= 0.35 / zoomFactor) {
        zoomStroke.points.push(page);
        inkRedrawOverlay();
      }
      const w = zoomCanvas.clientWidth;
      if (bx > w * 0.78) zoomAnchor.x += (bx - w * 0.78) / zoomFactor;
      else if (bx < w * 0.22) zoomAnchor.x -= (w * 0.22 - bx) / zoomFactor;
      renderZoom();
    }
  });
  const zoomFinish = () => {
    if (zoomErasing) { zoomErasing = false; inkMarkDirty(); }
    if (zoomStroke) { zoomStroke = null; inkMarkDirty(); }
  };
  zoomCanvas.addEventListener('pointerup', zoomFinish);
  zoomCanvas.addEventListener('pointercancel', zoomFinish);
}

/* ---------- init ---------- */
async function uploadNoteImageDataUrl(dataUrl) {
  if (!currentId || !dataUrl) return null;
  try {
    const res = await request(`/api/notes/${currentId}/images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: dataUrl }),
    });
    return res.image_url || res.url || null;
  } catch (err) {
    if (localStore) {
      await localStore.saveBlob(dataUrl);
      return dataUrl;
    }
    toast(text.failed + err.message);
    return null;
  }
}

window.SmartNotesApp = {
  getStorage: () => localStore,
  getNotes: () => notes,
  getCurrentId: () => currentId,
  getCurrentNote: () => notes.find(n => n.id === currentId) || null,
  getCurrentMode: () => currentEditorMode,
  getCategories: () => categoryTree,
  getActiveTag: () => activeTag,
  setActiveTag: tag => {
    activeTag = String(tag || '');
    renderTags();
    renderList();
    window.dispatchEvent(new CustomEvent('smartnotes:tag-filter-changed', { detail: { tag: activeTag } }));
  },
  addNoteTags,
  removeNoteTag,
  getContent: () => $('#note-content')?.value || '',
  setContent: (val, { markDirty = true, render = true } = {}) => {
    const area = $('#note-content');
    if (area) area.value = val;
    if (markDirty) setDirty(true);
    if (render && view === 'preview') renderPreview();
  },
  openNote,
  saveNote,
  loadNotes,
  createNoteWithMode,
  createCardQuiet: async ({ title, content = '', templateType = 'blank', metadata = {} }) => {
    const body = {
      title: (title || uiText('未命名笔记')).trim().slice(0, 200),
      content,
      editorMode: 'hybrid',
      hybridData: { markdown: content, floatingObjects: [] },
      categoryId: currentCategoryId || undefined,
    };
    let created;
    try {
      created = enrichNoteMeta(await request('/api/notes', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body),
      }));
      if (localStore) await localStore.saveCard({ ...created, templateType, metadata });
    } catch (err) {
      if (!localStore) throw err;
      created = enrichNoteMeta(await localStore.saveCard({ ...body, templateType, metadata }));
      setSyncPill('offline');
    }
    notes = [created, ...notes.filter(n => n.id !== created.id)];
    renderList();
    window.dispatchEvent(new CustomEvent('smartnotes:notes-loaded', { detail: { notes } }));
    return created;
  },
  createAndOpenWikiNote,
  renderMarkdown,
  setView: nextView => { view = nextView; applyView(); },
  toast,
  focusParagraph: async (cardId, paraIndex) => {
    if (String(currentId) !== String(cardId)) await openNote(cardId);
    if (currentEditorMode !== 'whiteboard') {
      view = 'preview';
      applyView();
      const target = document.querySelector(`#note-preview [data-para-idx="${paraIndex}"]`) || $('#note-preview');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('note-cite-highlight');
        void target.offsetWidth;
        target.classList.add('note-cite-highlight');
      }
    }
  },
};

window.SmartNotesCommandPalette?.init({
  getNotes: () => notes,
  openNote: id => openNote(id),
  createTemplate: async kind => {
    if (kind === 'whiteboard') return createNoteWithMode('whiteboard');
    return createNoteWithMode('hybrid', kind, {});
  },
  switchView: nextView => { view = nextView; applyView(); },
  exportBundle: () => $('#notes-export-all')?.click(),
  importBundle: () => $('#notes-import-backup')?.click(),
  openAiSettings: () => $('#api-settings-open')?.click(),
  openAskDialog: () => $('#notes-ask-open')?.click(),
  cycleTheme: () => {
    const sel = $('#theme-select');
    if (!sel) return;
    const vals = ['forest', 'ocean', 'violet', 'night'];
    const next = vals[(vals.indexOf(sel.value) + 1) % vals.length];
    sel.value = next;
    sel.dispatchEvent(new Event('change'));
  },
});

window.NotesHybridLayer?.init({
  getNotes: () => notes,
  getCurrentId: () => currentId,
  markDirty: () => setDirty(true),
  uploadImage: uploadNoteImageDataUrl,
});

window.NotesWhiteboard?.init({
  markDirty: () => setDirty(true),
  uploadImage: uploadNoteImageDataUrl,
  onWikiClick: title => createAndOpenWikiNote(title),
  titleIndex,
});

drawInit();
clearEditor();
loadNotes(false).then(() => {
  if (notes.length) openNote(notes[0].id);
}).catch(error => toast(text.failed + error.message));
