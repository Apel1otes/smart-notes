# 智慧笔记 · Smart Notes (STEM Research Workbench)

[![License: GPL v2](https://img.shields.io/badge/License-GPL_v2-blue.svg)](./LICENSE)

**AI 原生的理工科研究与深度学习工作台** — Local-First（`IndexedDB` 实时持久化 + 可选后端 SQLite 同步），融合文档混排、无限白板推理、Canvas-Aware 科研 AI 副驾驶与有向知识依赖雷达，前端零构建步骤，数据完全掌握在本机。

## 核心特性

### 1. Local-First 数据主权与原子化模型
- **实时本地持久化**：内置 `IndexedDB`（`smart-notes-workbench`）存储层，断网即可完整使用；连接本地 FastAPI 后端时自动镜像同步至 SQLite。
- **Single Source of Truth**：解耦为「原子卡片（`Card`） + 白板画布视图（`Board`，仅保存 `cardId` 引用与几何坐标） + 有向语义边（`Edge`）」。同一张卡片可拖入多个白板，任意一处修改正文或元数据，所有白板实时同步。
- **标准导出导入**：支持一键导出/导入标准 Markdown + [JSON Canvas 1.0](https://jsoncanvas.org/) + `smart-notes-bundle` v3 数据包，并兼容导入 Word (`.docx`) / PDF 与旧版备份。

### 2. 理工科专属编辑体验
- **KaTeX 数学公式 + 常用理工科宏**：实时渲染行内 `$...$` 与块级 `$$...$$`，内置 `\R, \N, \Z, \C, \E, \Var, \Cov, \dd, \dv, \pdv, \bm, \abs, \norm, \ket, \bra, \braket` 等常用宏。
- **轻量代码高亮与 Callout 块**：原生零依赖语法高亮（Python / C++ / JavaScript / LaTeX），支持 `> [!THEOREM]` / `> [!PROOF]` / `> [!NOTE]` / `> [!TIP]` / `> [!WARNING]` / `> [!EXAMPLE]` 高亮块。
- **4 套理工科高频结构化模板（自动附带 YAML Frontmatter 元数据）**：
  1. **概念 / 定理卡**：精确定义、直观理解、核心公式、关键推导、适用边界、典型反例（`domain`、`mastery: unknown | learning | mastered`）
  2. **文献精读卡**：核心问题、创新方法、关键图表/数据、局限性、与已有笔记联系（`authors`、`year`、`sourceUrl`）
  3. **实验 / 项目记录**：假设与目标、参数/条件、原始图像/数据、异常现象、结论与下一步（`date`、`status`）
  4. **错题 / 推导卡壳复盘**：原题/问题、错误思路、卡点原因、正确突破口、同类迁移（`errorTags`）
- **全局命令面板（`Ctrl+K` / `Cmd+K`）**：秒搜笔记标题/领域/掌握度、切换视图、快速套用模板或执行导入导出。
- **手写批注与函数绘图**：Notability 风格钢笔/荧光笔/铅笔/套索/标尺/放大书写框，以及隐函数与 LaTeX 方程绘图画板。

### 3. AI 科研副驾驶（SSE 流式 + `MOCK_AI=true` + 快照撤回）
- **四大专属学术模式（右侧顶部胶囊切换）**：
  - **推导校验（Verifier）**：审稿人视角逐行查错（隐藏假设、符号歧义、量纲错误、边界遗漏）。
  - **苏格拉底导师（Tutor）**：默认不直接给最终答案，分步反问引导用户自主打通盲区。
  - **多源综合（Synthesizer）**：跨多篇笔记/白板卡片输出结构化对比矩阵（问题 / 方法 / 假设 / 结论 / 冲突点）。
  - **可溯源问答（Grounded RAG）**：支持显式勾选上下文范围（`当前笔记` / `白板选中卡片` / `所属笔记本` / `1-hop 关联笔记`）。
- **精准 `[1][2]` 溯源角标**：BM25 段落级检索编号注入；点击回答中的 `[1]`、`[2]`，文档模式自动滚动高亮原段落，白板模式平滑缩放聚焦对应卡片。
- **选中对象浮动条 4 个学术微动作**（原地预览后确认采纳）：
  - `公式规整`（规范 LaTeX + 变量符号表）
  - `反例 / 边界质疑`（支持一键转为新卡片）
  - `生成费曼自测卡`（2~3 道概念辨析或推导挖空题）
  - `建议双链`（扫描当前笔记本推荐已有 `[[双链]]` 候选并一键插入）
- **AI 安全与可回滚**：API Key 统一由后端 `.env` 或本机加密配置读取，前端绝不硬编码；每次 AI 写回前自动保存轻量 JSON 快照，支持悬浮条或 `Ctrl+Z` 一键撤回。

### 4. 白板科研推演与有向知识依赖雷达
- **Frame 分组与智能对齐线**：拖拽 Frame 带动内部卡片联动、磁吸对齐参考线，并可一键按空间阅读 + 拓扑顺序导出合并为结构化 Markdown 文档。
- **4 类有向语义连线**（双击线上标签编辑推导说明）：`derives`（实线推导）、`depends_on`（虚线前置依赖）、`conflicts`（红色反例/冲突）、`evidences`（绿色实验验证）。
- **Canvas-Aware AI 双向协同**：框选卡片或 Frame 发给 AI 时自动将拓扑序列化（如 `Card A --[derives: 泰勒展开]--> Card B`）；AI 输出底部可一键「转白板卡」、「连入子节点（选语义边）」或「生成 Frame 分组」。
- **1~2 跳有向知识依赖雷达**：右侧「关联图谱」展示上游前置与下游衍生节点，按掌握度染色（红/黄/绿），悬停预览正文，点击薄弱前置节点一键启动「苏格拉底导师」专项辅导；内置「未链接提及（Unlinked Mentions）」扫描与一键补全双链。

---

## 快速开始

### 环境要求
- Python **3.11+**（后端代理、OCR、Word/PDF 导入导出、pytest）
- Node.js **20+**（可选，仅用于运行前端 `.cjs` 单元测试）

### 安装与启动

```powershell
# 1. 创建虚拟环境并安装依赖
python -m venv work/.venv
work\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt

# 2. 可选：复制环境变量模板（可设 MOCK_AI=true 进行离线演示与联调）
Copy-Item .env.example .env

# 3. 启动服务（默认 8010 端口）
python -m uvicorn smart_notes.backend.main:app --host 127.0.0.1 --port 8010
```

浏览器打开 <http://127.0.0.1:8010> 即可使用（Windows 也可直接运行 `.\start_app.ps1` 一键启动，`.\stop_app.ps1` 停止）。

### 离线 Mock 模式联调
设置环境变量 `MOCK_AI=true` 启动服务，无需配置外部 API Key 即可完整体验 SSE 流式 4 大科研模式、`[1][2]` 引用角标跳转、4 个微动作与 Canvas-Aware AI 写回及撤回。

---

## 运行自动化测试

```powershell
# 全量后端 + Playwright 真实浏览器 E2E 测试（38 项；若未安装浏览器会自动跳过 E2E）
python -m pytest tests -v

# 仅运行后端 API 与服务测试（24 项）
python -m pytest tests -m "not e2e" -v

# 仅运行 Playwright 浏览器端到端测试（14 项，支持 SMART_NOTES_E2E_HEADED=1 可视化回放）
python -m pytest tests/e2e -v

# 前端存储、STEM 渲染、AI 溯源/快照与白板拓扑测试（17 项）
node --test tests/frontend/*.test.cjs
```

---

## 架构文档与开源协议

- 完整架构规划、JSON Schema、AI 接口契约与阶段验收记录见 [UPGRADE_PLAN.md](./UPGRADE_PLAN.md)。
- 本项目遵循 **GNU General Public License v2.0 (GPL-2.0)** 开源协议，详见 [LICENSE](./LICENSE)。
