/* =====================================================================
   Smart Notes · STEM Research Editor Helpers (stem-editor.js)
   - YAML Frontmatter parsing & serialization (metadata filterable)
   - 4 Structured STEM Templates: concept / paper / experiment / error_review
   - KaTeX custom STEM macro dictionary
   - Lightweight syntax highlighter (Python, C++, JS/TS, LaTeX)
   - Callout block rendering (> [!NOTE|THEOREM|PROOF|TIP|WARNING|EXAMPLE])
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SmartNotesStem = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const KATEX_MACROS = {
    '\\R': '\\mathbb{R}',
    '\\N': '\\mathbb{N}',
    '\\Z': '\\mathbb{Z}',
    '\\Q': '\\mathbb{Q}',
    '\\C': '\\mathbb{C}',
    '\\E': '\\mathbb{E}',
    '\\Var': '\\operatorname{Var}',
    '\\Cov': '\\operatorname{Cov}',
    '\\argmax': '\\operatorname*{arg\\,max}',
    '\\argmin': '\\operatorname*{arg\\,min}',
    '\\dd': '\\mathrm{d}',
    '\\dv': '\\frac{\\mathrm{d}#1}{\\mathrm{d}#2}',
    '\\pdv': '\\frac{\\partial #1}{\\partial #2}',
    '\\bm': '\\boldsymbol{#1}',
    '\\abs': '\\left|#1\\right|',
    '\\norm': '\\left\\|#1\\right\\|',
    '\\ket': '\\left|#1\\right\\rangle',
    '\\bra': '\\left\\langle#1\\right|',
    '\\braket': '\\left\\langle#1\\middle|#2\\right\\rangle',
    '\\eps': '\\varepsilon',
    '\\grad': '\\nabla',
  };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;',
    }[c]));
  }

  /* ---------- YAML Frontmatter ---------- */
  function parseScalar(raw) {
    const val = raw.trim();
    if (!val) return '';
    if (val.startsWith('[') && val.endsWith(']')) {
      const inner = val.slice(1, -1).trim();
      if (!inner) return [];
      return inner.split(',').map(item => item.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    }
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      return val.slice(1, -1);
    }
    if (val === 'true') return true;
    if (val === 'false') return false;
    return val;
  }

  function parseFrontmatter(markdown) {
    const src = String(markdown || '').replace(/\r\n/g, '\n');
    const match = src.match(/^---\n([\s\S]*?)\n---(?:\n|$)/);
    if (!match) {
      return { metadata: {}, body: src, rawFrontmatter: '' };
    }
    const metadata = {};
    const lines = match[1].split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf(':');
      if (idx < 1) continue;
      const key = trimmed.slice(0, idx).trim();
      const value = parseScalar(trimmed.slice(idx + 1));
      metadata[key] = value;
    }
    return {
      metadata,
      body: src.slice(match[0].length),
      rawFrontmatter: match[1],
    };
  }

  function serializeFrontmatter(metadata) {
    const entries = Object.entries(metadata || {}).filter(([, v]) => v !== undefined && v !== null);
    if (!entries.length) return '';
    const lines = ['---'];
    for (const [key, val] of entries) {
      if (Array.isArray(val)) {
        lines.push(`${key}: [${val.map(v => String(v).trim()).filter(Boolean).join(', ')}]`);
      } else {
        lines.push(`${key}: ${String(val)}`);
      }
    }
    lines.push('---', '');
    return lines.join('\n');
  }

  function updateFrontmatter(markdown, patch) {
    const parsed = parseFrontmatter(markdown);
    const merged = { ...parsed.metadata, ...patch };
    return serializeFrontmatter(merged) + parsed.body;
  }

  /* ---------- 4 STEM Templates ---------- */
  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function buildStemTemplate(kind, metaOverrides = {}, lang = 'zh-CN') {
    const isEn = lang === 'en';
    const meta = metaOverrides || {};
    switch (kind) {
      case 'concept': {
        const domain = meta.domain || (isEn ? 'Mathematics' : '数学 / 物理');
        const mastery = ['unknown', 'learning', 'mastered'].includes(meta.mastery) ? meta.mastery : 'learning';
        const fm = serializeFrontmatter({ template: 'concept', domain, mastery });
        return {
          title: isEn ? 'Concept / Theorem Card' : '概念 / 定理卡',
          templateType: 'concept',
          metadata: { template: 'concept', domain, mastery },
          content: isEn
            ? fm + [
                '## Exact Definition',
                '> [!THEOREM] Core Statement',
                '> Write the formal statement and notation here.',
                '',
                '## Intuitive Understanding',
                '',
                '## Core Formula',
                '$$',
                '\\E[X] = \\int_{\\R} x\\,p(x)\\,\\dd x',
                '$$',
                '',
                '## Key Derivation',
                '> [!PROOF] Derivation Steps',
                '> 1. ',
                '',
                '## Domain of Validity & Assumptions',
                '- ',
                '',
                '## Counterexamples & Edge Cases',
                '- ',
              ].join('\n')
            : fm + [
                '## 精确定义',
                '> [!THEOREM] 定理 / 概念表述',
                '> 在此写下严格定义与记号约定。',
                '',
                '## 直观理解',
                '',
                '## 核心公式',
                '$$',
                '\\E[X] = \\int_{\\R} x\\,p(x)\\,\\dd x',
                '$$',
                '',
                '## 关键推导',
                '> [!PROOF] 推导主线',
                '> 1. ',
                '',
                '## 适用边界',
                '- 隐含假设：',
                '- 成立条件：',
                '',
                '## 典型反例',
                '- ',
              ].join('\n'),
        };
      }
      case 'paper': {
        const authors = meta.authors || '';
        const year = meta.year || String(new Date().getFullYear());
        const sourceUrl = meta.sourceUrl || '';
        const fm = serializeFrontmatter({ template: 'paper', authors, year, sourceUrl });
        return {
          title: isEn ? 'Literature Reading Card' : '文献精读卡',
          templateType: 'paper',
          metadata: { template: 'paper', authors, year, sourceUrl },
          content: isEn
            ? fm + [
                '## Core Research Problem',
                '',
                '## Novel Method',
                '',
                '## Key Figures & Data',
                '',
                '## Limitations',
                '> [!WARNING] Threats to Validity',
                '> ',
                '',
                '## Links to Existing Notes',
                '- Related: [[]]',
              ].join('\n')
            : fm + [
                '## 核心问题',
                '',
                '## 创新方法',
                '',
                '## 关键图表 / 数据',
                '',
                '## 局限性',
                '> [!WARNING] 边界与局限',
                '> ',
                '',
                '## 与已有笔记联系',
                '- 关联前置/对比笔记：[[]]',
              ].join('\n'),
        };
      }
      case 'experiment': {
        const date = meta.date || todayIso();
        const status = ['planned', 'running', 'completed', 'blocked'].includes(meta.status) ? meta.status : 'running';
        const fm = serializeFrontmatter({ template: 'experiment', date, status });
        return {
          title: isEn ? 'Experiment / Project Log' : '实验 / 项目记录',
          templateType: 'experiment',
          metadata: { template: 'experiment', date, status },
          content: isEn
            ? fm + [
                '## Hypothesis & Objective',
                '',
                '## Parameters & Conditions',
                '- ',
                '',
                '## Raw Plots / Data',
                '',
                '## Anomalies',
                '> [!WARNING] Unexpected Observation',
                '> ',
                '',
                '## Conclusion & Next Steps',
                '- [ ] ',
              ].join('\n')
            : fm + [
                '## 假设与目标',
                '',
                '## 参数 / 条件',
                '- ',
                '',
                '## 原始图像 / 数据',
                '',
                '## 异常现象',
                '> [!WARNING] 异常记录',
                '> ',
                '',
                '## 结论与下一步',
                '- [ ] ',
              ].join('\n'),
        };
      }
      case 'error_review': {
        const errorTags = Array.isArray(meta.errorTags)
          ? meta.errorTags
          : String(meta.errorTags || '').split(/[,，\s]+/).map(s => s.trim()).filter(Boolean);
        const mastery = ['unknown', 'learning', 'mastered'].includes(meta.mastery) ? meta.mastery : 'unknown';
        const fm = serializeFrontmatter({ template: 'error_review', errorTags, mastery });
        return {
          title: isEn ? 'Error & Derivation Review' : '错题 / 推导卡壳复盘',
          templateType: 'error_review',
          metadata: { template: 'error_review', errorTags, mastery },
          content: isEn
            ? fm + [
                '## Original Problem',
                '',
                '## Wrong Attempt',
                '',
                '## Root Cause of Stuck Point',
                '> [!WARNING] Misconception / Missing Assumption',
                '> ',
                '',
                '## Correct Breakthrough',
                '> [!TIP] Key Insight',
                '> ',
                '',
                '## Similar Problem Transfer',
                '- ',
              ].join('\n')
            : fm + [
                '## 原题 / 问题',
                '',
                '## 错误思路',
                '',
                '## 卡点原因',
                '> [!WARNING] 错因剖析',
                '> ',
                '',
                '## 正确突破口',
                '> [!TIP] 关键转折',
                '> ',
                '',
                '## 同类迁移',
                '- ',
              ].join('\n'),
        };
      }
      default:
        return {
          title: isEn ? 'Untitled Note' : '未命名笔记',
          templateType: 'blank',
          metadata: {},
          content: '',
        };
    }
  }

  /* ---------- Code Syntax Highlighter (Python / C++ / JS / LaTeX) ---------- */
  const LANG_RULES = {
    python: {
      aliases: ['py', 'python', 'python3'],
      keywords: /\b(?:def|class|return|if|elif|else|for|while|break|continue|pass|import|from|as|with|try|except|finally|raise|yield|lambda|async|await|and|or|not|in|is|None|True|False|assert|global|nonlocal)\b/g,
      types: /\b(?:int|float|str|bool|list|dict|set|tuple|bytes|np|torch|ndarray|Tensor|Optional|Union|Any)\b/g,
      comment: /#[^\n]*/g,
      string: /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
      number: /\b(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g,
      func: /\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*\()/g,
    },
    cpp: {
      aliases: ['cpp', 'c++', 'cc', 'cxx', 'c', 'hpp', 'h'],
      keywords: /\b(?:auto|break|case|catch|class|const|constexpr|continue|default|delete|do|else|enum|explicit|extern|false|for|friend|if|inline|namespace|new|noexcept|nullptr|operator|private|protected|public|return|sizeof|static|struct|switch|template|this|throw|true|try|typedef|typename|using|virtual|while|include|define)\b/g,
      types: /\b(?:void|bool|char|short|int|long|float|double|unsigned|signed|size_t|std|vector|string|map|unordered_map|pair|shared_ptr|unique_ptr)\b/g,
      comment: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
      string: /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
      number: /\b(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[fFlLuU]*)\b/g,
      func: /\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*\()/g,
    },
    javascript: {
      aliases: ['js', 'javascript', 'ts', 'typescript', 'mjs', 'cjs'],
      keywords: /\b(?:const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|class|extends|new|this|super|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|true|false|null|undefined)\b/g,
      types: /\b(?:Array|Object|Map|Set|Promise|Math|Date|Number|String|Boolean|JSON|Float64Array|Uint8Array)\b/g,
      comment: /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
      string: /(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g,
      number: /\b(?:0x[0-9a-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b/g,
      func: /\b([a-zA-Z_$][a-zA-Z0-9_$]*)(?=\s*\()/g,
    },
    latex: {
      aliases: ['tex', 'latex'],
      comment: /%[^\n]*/g,
      command: /\\[a-zA-Z@]+/g,
      number: /\b\d+(?:\.\d+)?\b/g,
      op: /[{}^_&]/g,
    },
  };

  function resolveLang(lang) {
    const key = String(lang || '').trim().toLowerCase();
    for (const [name, rule] of Object.entries(LANG_RULES)) {
      if (name === key || rule.aliases.includes(key)) return { name, rule };
    }
    return null;
  }

  function highlightCode(rawCode, lang = '') {
    const code = String(rawCode || '').replace(/\n$/, '');
    const resolved = resolveLang(lang);
    if (!resolved) {
      return { html: escapeHtml(code), language: lang || '' };
    }
    const { name, rule } = resolved;
    // Tokenize safely by protecting strings & comments with non-alphanumeric placeholders
    const slots = [];
    const encodeIdx = n => String(n).split('').map(d => String.fromCharCode(0xe000 + Number(d))).join('');
    const decodeIdx = s => Number([...s].map(ch => ch.charCodeAt(0) - 0xe000).join(''));
    const stash = (cls, text) => {
      const idx = slots.length;
      slots.push(`<span class="${cls}">${escapeHtml(text)}</span>`);
      return `\u0001${encodeIdx(idx)}\u0002`;
    };

    let work = code;
    if (name === 'latex') {
      work = work.replace(rule.comment, m => stash('tok-com', m));
      work = escapeHtml(work);
      work = work.replace(rule.command, m => `<span class="tok-cmd">${m}</span>`);
      work = work.replace(rule.op, m => `<span class="tok-op">${m}</span>`);
      work = work.replace(rule.number, m => `<span class="tok-num">${m}</span>`);
    } else {
      const combined = name === 'python'
        ? /("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[^\n]*)/g
        : /(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g;
      work = work.replace(combined, m => {
        const isComment = m.startsWith('#') || m.startsWith('//') || m.startsWith('/*');
        return stash(isComment ? 'tok-com' : 'tok-str', m);
      });
      work = escapeHtml(work);
      work = work.replace(rule.keywords, m => `<span class="tok-kw">${m}</span>`);
      if (rule.types) work = work.replace(rule.types, m => `<span class="tok-type">${m}</span>`);
      work = work.replace(rule.number, m => `<span class="tok-num">${m}</span>`);
      if (rule.func) {
        work = work.replace(/\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\s*\()/g, (full, fnName) => {
          if (['class', 'span'].includes(fnName)) return full;
          return `<span class="tok-fn">${fnName}</span>`;
        });
      }
    }

    const html = work.replace(/\u0001([\ue000-\ue009]+)\u0002/g, (_m, tok) => slots[decodeIdx(tok)]);
    return { html, language: name };
  }

  /* ---------- Callout Block Helper ---------- */
  const CALLOUT_LABELS = {
    note: { zh: '笔记', en: 'Note', icon: 'ℹ' },
    theorem: { zh: '定理 / 概念', en: 'Theorem', icon: '❖' },
    proof: { zh: '推导 / 证明', en: 'Proof', icon: '∎' },
    tip: { zh: '要点 / 提示', en: 'Tip', icon: '✦' },
    warning: { zh: '注意 / 局限', en: 'Warning', icon: '⚠' },
    example: { zh: '示例 / 反例', en: 'Example', icon: '▸' },
  };

  function parseCalloutHeader(line) {
    const m = String(line || '').match(/^\[!(NOTE|THEOREM|PROOF|TIP|WARNING|EXAMPLE)\]\s*(.*)$/i);
    if (!m) return null;
    const type = m[1].toLowerCase();
    const customTitle = m[2].trim();
    const meta = CALLOUT_LABELS[type] || CALLOUT_LABELS.note;
    return { type, title: customTitle || meta.zh, icon: meta.icon };
  }

  function renderMathWithMacros(latex, displayMode, katexObj = null) {
    const k = katexObj || (typeof window !== 'undefined' ? window.katex : null);
    if (k && typeof k.renderToString === 'function') {
      try {
        return k.renderToString(latex, {
          displayMode: !!displayMode,
          throwOnError: false,
          output: 'html',
          macros: { ...KATEX_MACROS },
        });
      } catch (_) { /* fall back */ }
    }
    const kind = displayMode ? 'math-fallback math-display' : 'math-fallback';
    return `<span class="${kind}">${escapeHtml(latex)}</span>`;
  }

  function renderMetadataBarHtml(metadata, lang = 'zh-CN') {
    if (!metadata || typeof metadata !== 'object') return '';
    const isEn = lang === 'en';
    const chips = [];
    const tplNames = {
      concept: isEn ? 'Concept / Theorem' : '概念/定理卡',
      paper: isEn ? 'Literature' : '文献精读卡',
      experiment: isEn ? 'Experiment' : '实验/项目记录',
      error_review: isEn ? 'Error Review' : '错题/推导复盘',
    };
    const masteryNames = {
      unknown: isEn ? 'Unknown' : '未掌握',
      learning: isEn ? 'Learning' : '学习中',
      mastered: isEn ? 'Mastered' : '已掌握',
    };
    if (metadata.template && tplNames[metadata.template]) {
      chips.push(`<span class="note-meta-chip">${escapeHtml(tplNames[metadata.template])}</span>`);
    }
    if (metadata.domain) {
      chips.push(`<span class="note-meta-chip">${escapeHtml(isEn ? 'Domain: ' : '领域：')}${escapeHtml(metadata.domain)}</span>`);
    }
    if (metadata.mastery && masteryNames[metadata.mastery]) {
      chips.push(`<span class="note-meta-chip mastery-${escapeHtml(metadata.mastery)}">${escapeHtml(masteryNames[metadata.mastery])}</span>`);
    }
    if (metadata.authors) {
      chips.push(`<span class="note-meta-chip">${escapeHtml(metadata.authors)}${metadata.year ? ` (${escapeHtml(metadata.year)})` : ''}</span>`);
    } else if (metadata.year) {
      chips.push(`<span class="note-meta-chip">${escapeHtml(metadata.year)}</span>`);
    }
    if (metadata.sourceUrl && /^https?:\/\//i.test(String(metadata.sourceUrl))) {
      chips.push(`<a class="note-meta-chip" href="${escapeHtml(metadata.sourceUrl)}" target="_blank" rel="noopener">${isEn ? 'Source ↗' : '来源链接 ↗'}</a>`);
    }
    if (metadata.date) {
      chips.push(`<span class="note-meta-chip">${escapeHtml(metadata.date)}</span>`);
    }
    if (metadata.status) {
      chips.push(`<span class="note-meta-chip">${escapeHtml(isEn ? 'Status: ' : '状态：')}${escapeHtml(metadata.status)}</span>`);
    }
    if (Array.isArray(metadata.errorTags) && metadata.errorTags.length) {
      for (const tag of metadata.errorTags) {
        chips.push(`<span class="note-meta-chip mastery-unknown">#${escapeHtml(tag)}</span>`);
      }
    }
    if (!chips.length) return '';
    return `<div class="note-meta-bar" data-meta-bar="1">${chips.join('')}</div>`;
  }

  return {
    KATEX_MACROS,
    CALLOUT_LABELS,
    parseFrontmatter,
    serializeFrontmatter,
    updateFrontmatter,
    buildStemTemplate,
    highlightCode,
    parseCalloutHeader,
    renderMathWithMacros,
    renderMetadataBarHtml,
  };
});
