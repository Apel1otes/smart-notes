# Smart Notes 独立升级总规划与进度账本（UPGRADE_PLAN.md）

> **定位**：AI 原生的理工科研究与深度学习工作台（Local-First · 双模式文档/无限白板 · Canvas-Aware AI · 有向知识依赖雷达）  
> **独立仓库路径**：`C:\Users\CGWan\.gemini\antigravity\scratch\smart-notes`  
> **远程仓库**：`https://github.com/Apel1otes/smart-notes`（Public，`main` 分支，GPL-2.0 协议）  
> **当前阶段**：**全部阶段（Phase 0 → Phase 1A → Phase 1B → Phase 2）已完成并通过全量验收**  
> **最后更新**：2026-12-24

---

## 1. 执行协议与阶段进度总览

| 阶段 | 目标摘要 | 状态 | 测试结果 |
| :--- | :--- | :---: | :--- |
| **Phase 0** | 只读盘点、宿主机硬依赖排查、数据模型/接口契约设计、生成 `UPGRADE_PLAN.md` | ✅ 已完成（待审） | 基线 `pytest` 18/18 通过；JS 7/7 语法通过 |
| **Phase 1A** | 独立运行底座、统一 `theme.css`、修复 5 张图标、`IndexedDB` Local-First 存储、KaTeX 宏 + 代码高亮 + Callout、`Ctrl+K` 命令面板、4 套理工科模板与 Frontmatter | ✅ 已完成 | `pytest` 19/19；`node --test` 8/8；JS 10/10 OK |
| **Phase 1B** | 后端 SSE 流式 AI 代理 + `MOCK_AI=true`、写回前自动快照与一键撤回、右侧 AI 助手 4 大科研模式、BM25 + 显式范围可溯源 `[1][2]` 引用、浮动条 4 个学术 AI 微动作 | ✅ 已完成 | `pytest` 23/23；`node --test` 12/12；JS 12/12 OK |
| **Phase 2** | 原子卡片跨白板 Single Source of Truth、Frame 分组 + 智能对齐线 + 空间顺序导出 Markdown、4 类有向语义边、Canvas-Aware AI 双向读写白板、右侧 1~2 跳有向知识依赖雷达 + 掌握度染色 + 未链接提及 | ✅ 已完成 | `pytest` 24/24；`node --test` 17/17；JS 14/14；探活 23/23 OK |

---

## 2. Phase 0 只读盘点：文件迁出清单与现状审计

### 2.1 宿主机（`heyiweiheyi/ai-life-os`）→ 独立仓库（`Apel1otes/smart-notes`）文件清单

| 类别 | 原宿主仓库路径 | 独立仓库当前路径 | 现状 | 后续升级动作 |
| :--- | :--- | :--- | :---: | :--- |
| **后端入口** | `calendar_demo/backend/main.py` | `smart_notes/backend/main.py` | 已抽离 | Phase 1B 接入 `ai_copilot` 路由与 `MOCK_AI` |
| **笔记核心业务** | `calendar_demo/backend/note_tools.py` | `smart_notes/backend/note_tools.py` | 已迁出（1,229 行） | Phase 1A/1B/2 兼容元数据/同步/引用 |
| **文档导入导出** | `calendar_demo/backend/note_docs.py` | `smart_notes/backend/note_docs.py` | 已迁出（348 行） | 保持兼容，Phase 1A 补充标准包导出 |
| **笔记路由** | `calendar_demo/backend/routes/notes.py` | `smart_notes/backend/routes/notes.py` | 已迁出（397 行） | Phase 1A 修复图片响应字段一致性 |
| **AI 配置/客户端** | `ai_settings.py`, `agent_client.py`, `routes/ai_settings.py`, `windows_secrets.py` | `smart_notes/backend/{ai_settings,agent_client,secrets_store}.py`, `routes/ai_settings.py` | 已抽离 | Phase 1B 增加 `MOCK_AI=true` 与 SSE 科研代理 |
| **数据库层** | `calendar_demo/backend/database.py` | `smart_notes/backend/database.py` | 已精简为笔记表 | Phase 1A/2 扩展 `metadata_json`/`boards`/`edges` 可选同步表 |
| **基础模块** | `config.py`, `schemas.py`, `time_utils.py`, `web_security.py`, `build_info.py` | `smart_notes/backend/*.py` | 已抽离 | Phase 1A 支持 `.env` 中 `MOCK_AI` 配置 |
| **主页面** | `calendar_demo/frontend/notes.html` | `smart_notes/frontend/index.html` | 已去宿主导航 | Phase 1A/1B/2 保持骨架并增量挂载新面板/弹窗 |
| **主脚本** | `calendar_demo/frontend/notes.js` | `smart_notes/frontend/notes.js` | 已迁出（5,026 行） | **模块化瘦身策略**：新增功能按独立 JS 模块接入，避免继续膨胀 |
| **混合悬浮层** | `calendar_demo/frontend/notes-hybrid-layer.js` | `smart_notes/frontend/notes-hybrid-layer.js` | 已迁出（488 行） | Phase 1B 在 `#hf-selection-bar` 接入 4 个学术 AI 微动作 |
| **无限白板** | `calendar_demo/frontend/notes-whiteboard.js` | `smart_notes/frontend/notes-whiteboard.js` | 已迁出（672 行） | Phase 2 升级为 Card 引用 + Frame + 对齐线 + 4 类有向语义边 |
| **Notability 增强** | `notes-notability.js`, `notes-notability.css` | `smart_notes/frontend/notes-notability.{js,css}` | 已迁出 | Phase 1A 将公共主题变量与微点阵背景抽离到 `theme.css` |
| **全局样式** | `calendar_demo/frontend/style.css` | `smart_notes/frontend/style.css` | 已精简 | Phase 1A 抽离 `theme.css`，保留布局与组件样式 |
| **独立壳层/本地化** | `ui-localization.js`, `version-guard.js` + 新增 `standalone-shell.js` | `smart_notes/frontend/*.js` | 已独立 | Phase 1A/1B 同步新增中英词条与 AI Mock 状态展示 |
| **KaTeX 资源** | `frontend/assets/katex/*` | `smart_notes/frontend/assets/katex/*` | 已迁出（完整含 20 个 woff2） | Phase 1A 补充常用理工科数学宏 |
| **5 张笔记图标** | `frontend/assets/icons/notes/*.png` | `smart_notes/frontend/assets/icons/notes/*.png` | ⚠️ 存在损坏 | **见 2.2 缺陷 #1**：2 张为 0 字节空文件，Phase 1A 必须修复 |
| **测试文件** | `calendar_demo/tests/test_notes.py`, `conftest.py` | `tests/test_notes.py`, `tests/conftest.py` | 已迁出（18 通过） | Phase 1A 起补充 `tests/frontend/*.test.cjs`（Node v24 `node --test`）与新 `pytest` |
| **脚本与清单** | `start_app.ps1`, `stop_app.ps1`, `plugins/smart-notes/plugin.json` | 根目录 `start_app.ps1`, `stop_app.ps1`, `plugin.json` | 已独立 | 持续维护 |

---

### 2.2 宿主机硬依赖排查与 Phase 0 发现的既有隐患

#### 已彻底切断的宿主依赖
- 后端：已完全移除 `calendar_tools`, `task_tools`, `canvas_*`, `expense_tools`, `holiday_tools`, `running_tools`, `work_*`, `push_service`, `scheduler`、`OpenCodeProvider`、`calendar_demo.*` 导入路径。
- 前端：已移除 `/assignments`, `/canvas-messages`, `/`（返回日历）、`holiday-theme.js`, `naixi-subpages.js`、西湖大学外部 Logo URL 与校园吉祥物图片、`ai-life-os-*` 本地存储键。

#### 本次只读扫描新发现的 6 项遗留耦合与缺陷（需在 Phase 1A–2 逐项消除）

| # | 位置 | 问题描述 | 计划修复阶段 |
| :-: | :--- | :--- | :---: |
| **1** | `smart_notes/frontend/assets/icons/notes/bi-link.png`<br>`smart_notes/frontend/assets/icons/notes/mode-whiteboard.png` | **0 字节空文件**（`empty-notes.png` 7932B、`mode-hybrid.png` 3781B、`notebook.png` 3508B 均正常）。浏览器加载会显示破损图标；同时确认所有引用路径统一使用稳定相对/静态路径，杜绝 404 或解码失败。 | **Phase 1A** |
| **2** | `smart_notes/frontend/notes.js:5001` vs `note_tools.py:1026` | **图片上传响应字段不匹配**：后端 `POST /api/notes/{id}/images` 返回 `{ image_url, image_markdown }`，而前端 `uploadNoteImageDataUrl()` 读取 `res.url \|\| null`，导致混合悬浮层与白板贴图静默失败。 | **Phase 1A** |
| **3** | `smart_notes/frontend/notes-notability.css:89, 1139-1160`<br>`notes-whiteboard.js:58` | **主题与样式耦合残留**：`notes-notability.css` 残留 `:root[data-theme="westlake"]` 规则，且 `:root[data-theme="forest"] .notes-page` 覆写了主色为 `#0a84ff`；白板微点阵背景颜色硬编码在 `notes-whiteboard.js` 中，未抽离为独立 `theme.css` 变量（如 `--wb-dot-color`、`--wb-grid-step`）。 | **Phase 1A** |
| **4** | `smart_notes/frontend/notes.js`（全文件 20+ 处 `request('/api/notes...')`） | **强依赖在线后端，缺少 Local-First `IndexedDB` 存储层**：当前仅录音音频写入 `IndexedDB`，笔记正文、分类树与白板均直接依赖后端 REST，离线无法工作，也无统一导出标准 Markdown + JSON Canvas 数据包。 | **Phase 1A** |
| **5** | `smart_notes/frontend/notes.js:211-269`（`renderMarkdown`） | **理工科编辑能力缺口**：不支持 YAML Frontmatter 元数据解析与筛选；代码块无语法高亮（仅纯 `<pre><code>`）；不支持 Callout 高亮块（如 `> [!THEOREM]` / `> [!PROOF]` / `> [!WARNING]`）；KaTeX 未预置常用数学宏；无 `Ctrl+K` 全局命令面板；新建弹窗仍是通用 10 模板而非 4 套理工科结构化模板。 | **Phase 1A** |
| **6** | `smart_notes/frontend/notes-whiteboard.js` & `notes.js:1873-1910` | **数据模型未解耦 & AI 无快照/拓扑感知**：白板直接把文本内嵌在 `elements[]` 中，无法实现同一原子卡片跨白板同步；连线仅为无语义箭头；AI 助手为非流式单次请求、无 `MOCK_AI` 模式、无写回快照撤回机制、无 `[1][2]` 引用角标跳转、无 1~2 跳有向知识依赖图谱。 | **Phase 1B & 2** |

---

### 2.3 视觉底线与必须保留的核心 DOM ID 骨架

所有阶段重构均严格保留以下既有极简交互骨架与关键 DOM ID，不引入冗余工具栏：

- **三栏布局与折叠**：`#notes-shell`, `#notes-toggle-left`, `#notes-toggle-right`, `#notes-context-toggle`, `#notes-context-backdrop`, `#notes-context`, `#notes-context-close`
- **左侧两级侧边栏**：`#notes-search`, `#note-new`, `#nb-sidebar-more-btn`, `#nb-sidebar-more-menu`, `#notes-groups`（两级笔记本/分区树）, `#notes-tags`, `#notes-list`, `#notes-empty-state`
- **编辑区顶栏与模式切换**：`#note-mode-badge`, `#note-title`, `#notes-tab-edit`, `#notes-tab-preview`, `#notes-tab-draw`, `#note-category-select`, `#note-annotate`, `#note-add-box`, `#note-save`, `#nb-more-btn`, `#nb-more-menu`
- **混合模式与悬浮选中条**：`#notes-editor-body`, `#note-content`, `#wiki-autocomplete`, `#hybrid-float-toolbar`, `#hybrid-floating-layer`, `#hf-selection-bar`, `#note-preview`
- **白板模式（微点阵 + 悬浮胶囊工具栏）**：`#notes-whiteboard`, `.wb-toolbar`, `.wb-capsule`, `#wb-stage`, `#wb-canvas`, `#wb-text-editor`, `#wb-links-bar`
- **新建笔记模板弹窗**：`#note-new-modal`, `#note-new-title-input`, `#note-new-category-select`, `#note-new-templates`, `#note-template`, `#note-create-hybrid`, `#note-create-whiteboard`
- **右侧「关联图谱 / AI 助手」标签页**：`.notes-context-tabs`, `[data-ctx-tab="graph"]`, `[data-ctx-tab="ai"]`, `[data-ctx-pane="graph"]`, `[data-ctx-pane="ai"]`, `#note-links`, `#note-backlinks`, `#link-count`, `#backlink-count`
- **5 张核心图标资源**：`assets/icons/notes/{mode-hybrid,mode-whiteboard,notebook,bi-link,empty-notes}.png`

---

## 3. 目标独立仓库目录结构规划

```text
smart-notes/
├── UPGRADE_PLAN.md                        # [Phase 0] 持久化架构规格与进度账本
├── README.md                              # 启动说明、环境变量、测试与数据导出指南
├── .env.example                           # AI Key、模型、MOCK_AI=false 等配置模板
├── .gitignore
├── requirements.txt                       # Python 后端运行依赖
├── requirements-dev.txt                   # pytest 测试依赖
├── plugin.json                            # AI Life OS 兼容插件清单
├── start_app.ps1 / stop_app.ps1           # Windows 本地启停脚本
├── smart_notes/
│   ├── __init__.py
│   ├── backend/
│   │   ├── main.py                        # FastAPI 入口、静态资源挂载、安全中间件
│   │   ├── config.py                      # 环境变量读取（含 MOCK_AI / AI_MODEL / AI_API_KEY）
│   │   ├── database.py                    # SQLite 存储与迁移（后端可选同步/持久化）
│   │   ├── schemas.py                     # Note/Category/AI Settings/Copilot/MicroAction 模型
│   │   ├── note_tools.py                  # 笔记 CRUD、附件、OCR、翻译服务
│   │   ├── note_docs.py                   # Word / PDF 导入导出
│   │   ├── ai_settings.py                 # 本机加密 AI 配置存储
│   │   ├── agent_client.py                # OpenAI 兼容客户端（流式 SSE + 视觉）
│   │   ├── rag_engine.py                  # [Phase 1B] BM25 + 显式范围检索与 [1][2] 编号组装器
│   │   ├── ai_copilot.py                  # [Phase 1B/2] 4大科研模式 + 4个微动作 + Mock 离线引擎 + 拓扑 Prompt
│   │   ├── secrets_store.py
│   │   ├── time_utils.py
│   │   ├── web_security.py
│   │   ├── build_info.py
│   │   └── routes/
│   │       ├── notes.py                   # /api/notes/*（含可选批量同步端点）
│   │       ├── ai_settings.py             # /api/ai-settings/*
│   │       └── ai_copilot.py              # [Phase 1B] /api/ai/copilot/stream, /api/ai/micro-action, /api/ai/status
│   └── frontend/
│       ├── index.html                     # 保持核心 DOM 骨架，按阶段增量挂载新容器
│       ├── theme.css                      # [Phase 1A] 独立主题变量、微点阵背景、语法高亮与 Callout 样式
│       ├── style.css                      # 核心布局与通用组件样式
│       ├── notes-notability.css           # Notability 极简视觉与白板胶囊样式
│       ├── storage.js                     # [Phase 1A] Local-First IndexedDB 存储层 + Markdown/JSON Canvas 导入导出 + 后端可选同步适配器
│       ├── stem-editor.js                 # [Phase 1A] Frontmatter 解析、4套理工科模板、KaTeX 宏、轻量代码高亮、Callout 块
│       ├── command-palette.js             # [Phase 1A] Ctrl+K / Cmd+K 全局命令面板
│       ├── snapshot-undo.js               # [Phase 1B] AI 写回前轻量 JSON 快照管理与 Ctrl+Z/一键撤回
│       ├── ai-copilot.js                  # [Phase 1B/2] 4大科研模式 SSE 流式交互、[1][2] 溯源角标跳转、浮动条 4 个微动作、Canvas-Aware 写回
│       ├── graph-radar.js                 # [Phase 2] 1~2 跳有向知识依赖图谱、掌握度染色、薄弱节点一键导师辅导、未链接提及扫描
│       ├── notes-hybrid-layer.js          # 文档悬浮层（Phase 1B 选中条接入 4 个学术微动作）
│       ├── notes-whiteboard.js            # 无限白板（Phase 2 升级为 CardId 引用 + Frame + 对齐线 + 4 类有向语义边 + 拓扑序列化）
│       ├── notes.js                       # 主控制器（通过 storage.js 驱动，接入上述模块）
│       ├── notes-notability.js
│       ├── standalone-shell.js
│       ├── ui-localization.js
│       ├── version-guard.js
│       └── assets/
│           ├── icons/notes/{mode-hybrid,mode-whiteboard,notebook,bi-link,empty-notes}.png
│           └── katex/*
└── tests/
    ├── conftest.py
    ├── test_notes.py                      # 既有 18 项 + 持续回归
    ├── test_ai_copilot.py                 # [Phase 1B/2] MOCK_AI SSE 流、4 模式、4 微动作、BM25 引用编号、拓扑 Prompt 测试
    └── frontend/                          # Node.js 24 原生 `node --test` 前端逻辑自动化测试
        ├── storage.test.cjs               # [Phase 1A] IndexedDB/导出包/同步契约测试
        ├── stem-editor.test.cjs           # [Phase 1A] KaTeX 宏/代码高亮/Callout/4套理工科模板/Frontmatter 测试
        ├── copilot-citations.test.cjs     # [Phase 1B] [1][2] 角标解析、快照回滚、微动作预览测试
        └── board-topology.test.cjs        # [Phase 2] 跨白板 Card 同步、Frame 排序导出、4 类边拓扑序列化、局部图谱与未链接提及测试
```

---

## 4. 核心数据模型 JSON Schema（解耦架构 · Single Source of Truth）

> **核心原则**：正文与元数据仅存于原子卡片 `Card`；白板视图 `Board` 的卡片节点只存 `cardId` 引用和空间几何属性（`x, y, width, height, frameId`），绝不复制正文。

### 4.1 原子卡片（`Card`）

```json
{
  "$id": "smart-notes/card.schema.json",
  "type": "object",
  "required": ["id", "title", "content", "editorMode", "createdAt", "updatedAt"],
  "properties": {
    "id": { "type": "string", "description": "稳定主键（兼容数字ID字符串化或 uuid，如 'card_01...' 或 '12'）" },
    "title": { "type": "string", "minLength": 1, "maxLength": 200 },
    "content": { "type": "string", "description": "Markdown 正文（含可选 YAML Frontmatter、LaTeX、[[双链]]、Callout）" },
    "editorMode": { "enum": ["hybrid", "whiteboard"] },
    "templateType": { "enum": ["blank", "concept", "paper", "experiment", "error_review", "legacy"] },
    "metadata": {
      "type": "object",
      "description": "结构化轻量元数据（与 YAML Frontmatter 双向同步，支持侧边栏与命令面板筛选）",
      "properties": {
        "domain": { "type": "string", "description": "学科/领域，如 量子力学 / 数值分析" },
        "mastery": { "enum": ["unknown", "learning", "mastered"], "default": "learning" },
        "authors": { "type": "string" },
        "year": { "type": "string" },
        "sourceUrl": { "type": "string" },
        "date": { "type": "string" },
        "status": { "enum": ["planned", "running", "completed", "blocked"] },
        "errorTags": { "type": "array", "items": { "type": "string" } }
      }
    },
    "summary": { "type": ["string", "null"] },
    "tags": { "type": "array", "items": { "type": "string" } },
    "pinned": { "type": "boolean", "default": false },
    "categoryId": { "type": ["string", "number", "null"] },
    "group": { "type": ["string", "null"] },
    "hybridData": {
      "type": "object",
      "properties": {
        "markdown": { "type": "string" },
        "floatingObjects": { "type": "array", "items": { "type": "object" } }
      }
    },
    "boardId": { "type": ["string", "null"], "description": "若 editorMode==='whiteboard'，指向其主白板 Board.id" },
    "biLinks": { "type": "array", "items": { "type": "string" }, "description": "提取出的 [[双链]] 标题列表" },
    "plainTextIndex": { "type": "string" },
    "createdAt": { "type": "string", "format": "date-time" },
    "updatedAt": { "type": "string", "format": "date-time" },
    "version": { "type": "integer", "minimum": 1 }
  }
}
```

### 4.2 白板视图（`Board`）与分组容器（`Frame`）

```json
{
  "$id": "smart-notes/board.schema.json",
  "type": "object",
  "required": ["id", "title", "viewport", "nodes", "frames", "edges"],
  "properties": {
    "id": { "type": "string" },
    "ownerCardId": { "type": ["string", "null"], "description": "对应侧边栏中白板笔记的 Card.id（兼容现有笔记列表）" },
    "title": { "type": "string" },
    "viewport": {
      "type": "object",
      "properties": {
        "panX": { "type": "number", "default": 0 },
        "panY": { "type": "number", "default": 0 },
        "zoom": { "type": "number", "minimum": 0.2, "maximum": 4, "default": 1 }
      }
    },
    "nodes": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "kind", "x", "y", "width", "height"],
        "properties": {
          "id": { "type": "string" },
          "kind": { "enum": ["card", "text", "rect", "ellipse", "diamond", "pen", "image"] },
          "cardId": { "type": ["string", "null"], "description": "kind==='card' 时必填；正文始终从 Card 表实时读取，绝不冗余存储" },
          "frameId": { "type": ["string", "null"], "description": "所属 Frame.id" },
          "x": { "type": "number" },
          "y": { "type": "number" },
          "width": { "type": "number" },
          "height": { "type": "number" },
          "zIndex": { "type": "integer", "default": 1 },
          "color": { "type": "string" },
          "fill": { "type": "boolean" },
          "strokeWidth": { "type": "number" },
          "points": { "type": "array", "description": "仅 kind==='pen' 使用" },
          "text": { "type": "string", "description": "仅纯标注文本元素使用（非 Card 引用）" },
          "src": { "type": "string", "description": "仅 kind==='image' 使用" }
        }
      }
    },
    "frames": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["id", "title", "x", "y", "width", "height"],
        "properties": {
          "id": { "type": "string" },
          "title": { "type": "string" },
          "x": { "type": "number" },
          "y": { "type": "number" },
          "width": { "type": "number" },
          "height": { "type": "number" },
          "color": { "type": "string", "default": "#2563eb" },
          "collapsed": { "type": "boolean", "default": false }
        }
      }
    },
    "edges": {
      "type": "array",
      "items": { "$ref": "#/$defs/Edge" }
    },
    "updatedAt": { "type": "string", "format": "date-time" }
  }
}
```

### 4.3 有向语义边（`Edge`）

```json
{
  "$id": "smart-notes/edge.schema.json",
  "type": "object",
  "required": ["id", "sourceNodeId", "targetNodeId", "type"],
  "properties": {
    "id": { "type": "string" },
    "boardId": { "type": ["string", "null"], "description": "白板内连线所属 Board.id；文档级显式语义边可为 null" },
    "sourceNodeId": { "type": "string" },
    "targetNodeId": { "type": "string" },
    "sourceCardId": { "type": ["string", "null"], "description": "两端为卡片节点时自动冗余 cardId，供全局有向知识依赖雷达直接聚合" },
    "targetCardId": { "type": ["string", "null"] },
    "type": {
      "enum": ["derives", "depends_on", "conflicts", "evidences"],
      "description": "derives(实线推导) | depends_on(虚线前置依赖) | conflicts(红色反例/冲突) | evidences(绿色实验/数据验证)"
    },
    "label": { "type": "string", "maxLength": 120, "description": "线上可编辑的简短推导/关系标注，如 '泰勒展开'" },
    "createdAt": { "type": "string", "format": "date-time" }
  }
}
```

### 4.4 本地快照（`Snapshot`）与标准导出包（`ExportBundle`）

- **Snapshot**（用于 AI 写回前自动保护，保留最近 30 条于 IndexedDB `snapshots` store）：
  ```json
  {
    "id": "snap_1735012800_a1b2",
    "timestamp": "2026-12-24T13:10:00+08:00",
    "actor": "ai",
    "actionLabel": "公式规整 / AI 写回白板",
    "targetType": "card | board | workspace",
    "targetId": "card_12",
    "beforeState": { "...": "完整轻量 JSON 状态" }
  }
  ```
- **ExportBundle**（一键导出标准包）：
  - `format`: `"smart-notes-bundle"` + `version: 3`
  - 同时包含：`categories[]`, `cards[]`（每张卡携带完整 Markdown + Frontmatter）, `boards[]`（同时提供标准 [JSON Canvas 1.0](https://jsoncanvas.org/) 兼容字段 `nodes`/`edges` 视图导出）, `edges[]`
  - 兼容导入：同时兼容旧版 `ai-life-os-notes`（v1）、`smart-notes`（v2）及新 `smart-notes-bundle`（v3）与单篇 `.md` / `.canvas` 文件。

### 4.5 Local-First 存储与后端同步策略

- **IndexedDB 数据库名**：`smart-notes-workbench`（version 1）
  - Object Stores：`cards`, `boards`, `edges`, `categories`, `snapshots`, `blobs`, `meta`
- **默认读写路径**：全部编辑操作 100% 优先实时持久化到 `IndexedDB`（零延迟、离线可用）。
- **后端同步预留接口**：`StorageSyncAdapter` 检测后端 `/api/health` 在线时，支持按需/后台双向同步至 FastAPI SQLite（`/api/notes/*` 保持完全向后兼容，并在 Phase 1A 预留 `syncStatus` 钩子与配置开关）。

---

## 5. 前后端 AI 接口契约（Phase 1B & Phase 2）

### 5.1 安全与环境配置（`.env`）
- 严禁前端硬编码或持久化明文 Key；所有模型调用统一经 FastAPI 后端代理转发。
- 环境变量扩展：
  - `MOCK_AI=true|false`（默认 `false`；设为 `true` 时后端不发起外网请求，返回确定性、符合结构化契约与 `[1][2]` 引用的高仿真流式响应，支持全链路离线开发与自动化测试）
  - `SMART_NOTES_AI_BASE_URL` / `SMART_NOTES_AI_API_KEY` / `SMART_NOTES_AI_MODEL_ID` / `SMART_NOTES_VISION_MODEL_ID`

### 5.2 `GET /api/ai/status`
返回当前 AI 代理能力与运行模式：
```json
{
  "mock_ai": false,
  "configured": true,
  "model_id": "gpt-4o-mini",
  "streaming": true,
  "modes": ["verifier", "tutor", "synthesizer", "rag"]
}
```

### 5.3 `POST /api/ai/copilot/stream`（SSE `text/event-stream`）

**Request Body**：
```json
{
  "mode": "verifier | tutor | synthesizer | rag",
  "prompt": "请检查这段格林函数推导是否存在边界条件遗漏",
  "conversation_id": "copilot-card-12",
  "scope": {
    "kind": "current_note | board_selection | notebook | one_hop",
    "active_card_id": "12",
    "selected_card_ids": ["12", "15"],
    "notebook_id": "3"
  },
  "context_cards": [
    {
      "card_id": "12",
      "node_id": "node_a",
      "title": "格林函数定义",
      "content": "...",
      "metadata": { "domain": "数学物理方法", "mastery": "learning" }
    }
  ],
  "topology": {
    "frame_title": "边界条件推导区",
    "nodes": [{ "node_id": "node_a", "card_id": "12", "title": "格林函数定义" }],
    "edges": [{ "source": "格林函数定义", "target": "泊松方程解", "type": "derives", "label": "散度定理" }]
  },
  "history": [
    { "role": "user", "content": "..." },
    { "role": "assistant", "content": "..." }
  ]
}
```

**SSE 事件流契约**：
1. `event: citations`
   ```json
   {
     "citations": [
       {
         "index": 1,
         "card_id": "12",
         "node_id": "node_a",
         "title": "格林函数定义",
         "paragraph_index": 2,
         "excerpt": "对于齐次边界条件 G(r, r')|_∂Ω = 0..."
       }
     ]
   }
   ```
2. `event: delta`（逐 token 推送）：`{"text": "在第 2 步推导中 [1]，你隐含假设了..."}`
3. `event: done`：`{"reply": "完整文本", "citations": [...], "mock": false}`
4. `event: error`：`{"detail": "错误原因"}`

### 5.4 `POST /api/ai/micro-action`（选中对象浮动条 4 个学术微动作）

**Request Body**：
```json
{
  "action": "latex_normalize | counterexample | feynman_quiz | suggest_links",
  "text": "x^2 + y^2 = r^2, d/dt (mv) = F",
  "card_id": "12",
  "title": "牛顿第二定律",
  "candidate_titles": ["动量守恒", "变质量系统", "拉格朗日方程"]
}
```

**Response Body**（只返回预览，绝不直接改写笔记）：
```json
{
  "action": "latex_normalize",
  "preview_markdown": "$$\\frac{\\mathrm{d}(m\\mathbf{v})}{\\mathrm{d}t} = \\mathbf{F}$$\n\n| 符号 | 含义 |\n| --- | --- |\n| $m$ | 质量 |",
  "symbols": [{ "symbol": "m", "meaning": "质量" }],
  "suggested_card": { "title": "反例：变质量系统的动量方程", "content": "...", "templateType": "concept" },
  "quiz_items": [{ "question": "...", "hint": "...", "answer": "..." }],
  "link_candidates": [{ "title": "变质量系统", "reason": "当质量随时间变化时需修正 F=ma" }],
  "mock": false
}
```

---

## 6. 分阶段实施任务清单与验收标准

### Phase 0：只读盘点与架构落盘（已完成）
- [x] 全量扫描前端、后端、CSS、图标资源、KaTeX 资源与测试文件
- [x] 排查宿主机硬依赖与 6 项遗留耦合/隐藏缺陷（发现 2 张 0 字节图标、图片上传字段不匹配等）
- [x] 设计独立目录结构、`Card`/`Board`/`Frame`/`Edge`/`Snapshot` JSON Schema 与 AI 接口契约
- [x] 落盘 `UPGRADE_PLAN.md` 并暂停等待审核确认

---

### Phase 1A：独立运行底座与理工科基础编辑件（已完成）
- [x] **主题与图标修复**
  - [x] 抽离独立 `smart_notes/frontend/theme.css`（统一森绿/海蓝/丁香紫/暗夜变量、白板微点阵 CSS 变量、代码高亮配色与 Callout 样式），清理 `notes-notability.css` 中残留 `westlake` 规则
  - [x] 修复 `bi-link.png` 与 `mode-whiteboard.png`（生成风格统一的 crisp PNG，确保 5 张图标全部非空且无 404），核验所有引用路径
  - [x] 修复 `notes.js` 中 `uploadNoteImageDataUrl` 字段不匹配（兼容 `image_url` / `url` 及本地离线 Blob DataURL）
- [x] **Local-First 存储层（`storage.js`）**
  - [x] 实现基于 `IndexedDB`（`smart-notes-workbench`）的实时持久化 CRUD（`cards`, `boards`, `edges`, `categories`, `snapshots`, `blobs`）
  - [x] 首次启动自动从既有后端数据（如存在）引导/同步到本地，支持离线无缝编辑与自动保存
  - [x] 支持标准 Markdown + JSON Canvas 1.0 / `smart-notes-bundle` v3 一键导出与导入（兼容旧备份）
  - [x] 预留 `SyncAdapter` 后端同步接口与状态显示
- [x] **理工科核心编辑能力（`stem-editor.js` + `command-palette.js`）**
  - [x] 升级 KaTeX 渲染器：支持行内 `$...$`、块级 `$$...$$` 及理工科常用自定义宏（`\R`, `\N`, `\Z`, `\C`, `\E`, `\Var`, `\Cov`, `\dd`, `\pdv`, `\dv`, `\bm`, `\norm`, `\abs`, `\ket`, `\bra` 等）
  - [x] 集成轻量零外部依赖的代码语法高亮器（覆盖 Python / C++ / JavaScript / LaTeX）
  - [x] 支持 Callout 高亮块语法（`> [!NOTE]` / `> [!THEOREM]` / `> [!PROOF]` / `> [!TIP]` / `> [!WARNING]` / `> [!EXAMPLE]`）
  - [x] 新增 `Ctrl+K` / `Cmd+K` 全局命令面板（秒搜笔记标题/正文/元数据、切换模式、从 4 套模板新建、触发导入导出与主题切换）
- [x] **重构「新建笔记模板弹窗」**
  - [x] 内置 4 套理工科高频模板并自动生成 YAML Frontmatter 元数据（侧边栏支持按领域/掌握度/状态/错因快速筛选）：
    1. 概念 / 定理卡（`domain`, `mastery: unknown | learning | mastered`）
    2. 文献精读卡（`authors`, `year`, `sourceUrl`）
    3. 实验 / 项目记录（`date`, `status`）
    4. 错题 / 推导卡壳复盘（`errorTags`）
  - [x] 保留极简弹窗布局与模式 A（文档混排）/ 模式 B（无限白板）切换骨架
- [x] **Phase 1A 工程与验收**
  - [x] 更新 `.env.example`（补充 `MOCK_AI`）、`.gitignore`、`README.md`
  - [x] 跑通既有全部 `pytest`（19 项通过）
  - [x] 新增并跑通 `tests/frontend/storage.test.cjs` 与 `tests/frontend/stem-editor.test.cjs`（`node --test` 8/8 通过）
  - [x] 校验 5 张图标全部 `200` 且为合法非空 PNG
  - [x] 更新 `UPGRADE_PLAN.md` 勾选状态与测试记录

---

### Phase 1B：突出核心壁垒 — AI 科研副驾驶全面升级（已完成）
- [x] **后端 AI 代理与快照保护**
  - [x] 实现 `smart_notes/backend/rag_engine.py`（BM25 关键词打分 + 4 种显式上下文范围组装 + 段落切分与 `[1][2]` 引用编号）
  - [x] 实现 `smart_notes/backend/ai_copilot.py` 与 `routes/ai_copilot.py`：支持 SSE 流式输出、`MOCK_AI=true` 离线联调模式、`.env` 读取 Key/模型
  - [x] 实现 `smart_notes/frontend/snapshot-undo.js`：任何 AI 写回笔记/白板前自动写入 IndexedDB 快照，提供悬浮「撤回 AI 修改」按钮与 `Ctrl+Z` 恢复
- [x] **右侧「AI 助手」四大专属学术模式（顶部极简胶囊切换）**
  - [x] **推导校验（Verifier）**：审稿人视角逐行查错（隐藏假设、符号歧义、量纲错误、边界遗漏）
  - [x] **苏格拉底导师（Tutor）**：默认不直接给答案，分步反问引导用户定位盲区
  - [x] **多源综合（Synthesizer）**：汇总多篇笔记/选中卡片输出结构化对比矩阵（问题 / 方法 / 假设 / 结论 / 冲突点）
  - [x] **可溯源问答（Grounded RAG）**：显式勾选上下文范围（`仅当前笔记` / `当前白板选中卡片` / `当前二级笔记本` / `当前节点 1-hop 关联笔记`）
- [x] **精准溯源引用 `[1][2]`**
  - [x] 将流式回答中的 `[1]`、`[2]` 渲染为可点击角标（悬停展示摘录预览）
  - [x] 点击角标：文档模式自动切换/滚动并高亮原段落；白板模式平滑缩放平移聚焦对应卡片
- [x] **选中对象浮动条 4 个「学术 AI 微动作」（支持原地预览后确认采纳）**
  - [x] 在 `#hf-selection-bar` 与编辑器文本选中浮动条接入：
    1. **公式规整**（转规范 LaTeX + 提取变量符号表）
    2. **反例 / 边界质疑**（生成失效边界或竞争假说，支持一键转为新卡片）
    3. **生成费曼自测卡**（2~3 道概念辨析或推导关键步挖空题）
    4. **建议双链**（扫描当前笔记本推荐 2~3 个 `[[双链]]` 候选并一键插入）
- [x] **Phase 1B 验收**
  - [x] 在 `MOCK_AI=true` 下跑通 `tests/test_ai_copilot.py`（SSE 流、4 模式、4 微动作、BM25 溯源）
  - [x] 跑通 `tests/frontend/copilot-citations.test.cjs`（引用解析、角标映射、快照与撤回、微动作采纳）
  - [x] 全量回归既有测试全部通过，更新 `UPGRADE_PLAN.md`

---

### Phase 2：白板拓扑、Canvas-Aware AI 双向协同与知识依赖雷达（已完成）
- [x] **原子卡片跨白板复用（Single Source of Truth）**
  - [x] 支持将侧边栏任意已有 `Card` 拖入/添加到一个或多个白板（仅存 `cardId` 引用与坐标）
  - [x] 在文档模式或任一白板内编辑卡片正文/元数据，所有引用该 `cardId` 的白板视图实时同步重绘
- [x] **白板科研推演增强**
  - [x] 新增 **Frame（区域分组容器）**：拖拽移动容器带动内部卡片联动、标题编辑、折叠与智能磁吸对齐线
  - [x] 框选 Frame 或多张卡片一键按空间阅读顺序（从上到下、从左到右 + 拓扑优先）导出合并为结构化 Markdown 文档
  - [x] 升级连线为 **4 类有向语义连线**（线上双击可编辑简短推导标注）：
    - `derives`（实线：推导）
    - `depends_on`（虚线：前置依赖）
    - `conflicts`（红色：反例/冲突）
    - `evidences`（绿色：实验/数据验证）
- [x] **Canvas-Aware AI（AI 双向读写白板）**
  - [x] **读懂空间拓扑**：框选卡片或 Frame 发给 AI 时，将分组与语义边序列化为结构化图文本（如 `Card A --[derives: 泰勒展开]--> Card B`）注入 Prompt
  - [x] **写回白板动作**：右侧 AI 每条输出底部提供 3 个动作——「转为独立白板卡片」、「作为子节点连入当前选中卡片（可选 4 种语义边类型）」、「将拆解步骤/对比矩阵生成新 Frame 分组」；写入前自动触发快照并支持撤回
- [x] **右侧「关联图谱」升级为有向知识依赖雷达（`graph-radar.js`）**
  - [x] SVG/Canvas 渲染当前笔记的 **1~2 跳有向局部图谱**（清晰区分上游前置依赖与下游衍生节点），悬停预览正文与元数据
  - [x] 按卡片掌握度染色（`unknown` 红 / `learning` 黄 / `mastered` 绿）；点击薄弱前置节点一键在右侧 AI 助手以「苏格拉底导师模式」启动专项辅导
  - [x] 新增「未链接提及（Unlinked Mentions）」扫描提示区，一键将纯文本提及替换为 `[[双链]]`
- [x] **Phase 2 验收**
  - [x] 跑通 `tests/frontend/board-topology.test.cjs`（跨白板同步、Frame 空间排序导出、拓扑序列化、Canvas-Aware 写回与快照回滚、1~2 跳局部图谱与未链接提及）
  - [x] 跑通全量 `pytest` + 全量 `node --test`
  - [x] 更新 `UPGRADE_PLAN.md` 为全部完成状态并输出最终总结报告

---

## 7. 变更与测试日志

| 日期 | 阶段 | 摘要 | 验证命令与结果 |
| :--- | :--- | :--- | :--- |
| 2026-12-24 | Phase 0 | 完成全仓只读扫描、宿主机硬依赖审计、6 项既有隐患定位、核心 Schema 与 AI 接口契约设计，生成 `UPGRADE_PLAN.md`（未修改任何业务代码） | 基线验证：`pytest tests -v` 18 passed；`node --check` 7/7 OK |
| 2026-12-24 | Phase 1A | 抽离 `theme.css`、修复 `bi-link.png` / `mode-whiteboard.png` 0 字节损坏、修复贴图响应字段、实现 `storage.js`（IndexedDB + JSON Canvas v3 导出导入）、`stem-editor.js`（KaTeX 宏 + 语法高亮 + Callout + 4 套理工科模板/Frontmatter）、`command-palette.js`（`Ctrl+K`） | `pytest tests -v` 19 passed；`node --test tests/frontend/*.test.cjs` 8/8 passed；JS 10/10 OK |
| 2026-12-24 | Phase 1B | 实现 `rag_engine.py`（BM25 + 段落溯源）、`ai_copilot.py` & `routes/ai_copilot.py`（SSE 4 大科研模式 + 4 个学术微动作 + `MOCK_AI=true`）、`snapshot-undo.js`（AI 写回快照一键撤回）、`ai-copilot.js`（胶囊模式切换 + `[1][2]` 可点击引用跳转 + 浮动条预览采纳） | `pytest tests -v` 23 passed；`node --test tests/frontend/*.test.cjs` 12/12 passed；JS 12/12 OK |
| 2026-12-24 | Phase 2 & Release | 实现 `board-topology.js`（跨白板 Single Source of Truth、Frame 分组与空间/拓扑排序 Markdown 导出、智能对齐线、4 类有向语义边拓扑序列化、Canvas-Aware AI 写回计划）、升级 `notes-whiteboard.js` 与 `note_tools.py`、实现 `graph-radar.js`（1~2 跳有向知识依赖雷达 + 掌握度染色 + 苏格拉底薄弱点辅导 + 未链接提及一键双链）、补充 GPL-2.0 `LICENSE` 与完整 `README.md` 并发布 GitHub 公开仓库 | `pytest tests -v` 24 passed；`node --test tests/frontend/*.test.cjs` 17/17 passed；JS 14/14 OK；Uvicorn 实时探活 23/23 HTTP 200 |
| 2026-12-24 | v2.1.0 E2E 实测与修复 | 新增 14 项 Playwright 真实浏览器端到端测试（`tests/e2e/test_workbench_e2e.py`），覆盖 Phase 1A/1B/2 全链路并零报错断言；同步修复实测暴露的 5 类问题：① 离线模式下 `version-guard.js` 误弹出遮罩阻塞 Local-First UI；② AI 副驾驶未读取编辑器实时未保存正文；③ `renderMarkdown` 补齐 GFM 表格渲染（修复多源综合对比矩阵与公式符号表渲染）并修正 Mock 公式符号表反引号；④ `openNote`/`clearEditor` 派发事件自动刷新知识依赖雷达与未链接提及；⑤ `storage.js` 增加 `syncBoardEdges` 保持白板语义边在后端加载、删除、清空与撤回后的 IndexedDB 一致性 | `pytest tests -v` 38 passed（24 后端 + 14 浏览器 E2E）；`node --test tests/frontend/*.test.cjs` 17/17 passed；JS 14/14 OK |
| 2026-12-24 | 标签增强与按标签驱动知识依赖雷达 | 恢复并升级标签一等公民体验：笔记顶部新增极简 `#note-tag-bar`（手动增删标签、自动补全、`✨ AI 标签`、`MOCK_AI` 离线支持）、新建弹窗支持预设标签、左侧 `#notes-tags` 默认展开且与 Frontmatter 双向统一；`board-topology.js` 与 `graph-radar.js` 升级为「按标签 + 有向语义边 + 双链」联动知识依赖雷达（自动聚合共享标签节点、雷达顶部 `#标签` 切换胶囊、标签掌握度进度条、同标签薄弱节点一键苏格拉底辅导） | `pytest tests -v` 39 passed（24 后端 + 15 浏览器 E2E）；`node --test tests/frontend/*.test.cjs` 18/18 passed；JS 14/14 OK |
