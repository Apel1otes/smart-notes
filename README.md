# 智慧笔记 · Smart Notes

本地优先的 AI 知识库与双模式手写/白板笔记应用。后端基于 FastAPI + SQLite，前端采用原生 HTML/CSS/JS（零构建步骤），所有笔记、附件与加密 API Key 均只保存在本机。

## 核心特性

- **双编辑模式**
  - **模式 A · 文档混排模式**：Markdown 编辑与实时预览、KaTeX LaTeX 数学公式、自由悬浮对象层（文本/图形/图片拖拽与缩放）、10 种常用模板。
  - **模式 B · 无限画布白板模式**：无限缩放平移、自由画笔、几何流程图形状、箭头连接、图片粘贴与文字输入。
- **Notability 风格手写批注与函数绘图**
  - 钢笔 / 荧光笔 / 铅笔 / 橡皮 / 形状 / 自由套索 / 标尺 / 放大书写框 / 笔刷预设；
  - 内置几何与隐函数 / LaTeX 方程绘图画板，一键插入笔记。
- **结构化组织与双向链接**
  - OneNote 风格两级分类（笔记本 → 分区）、标签筛选与全文索引；
  - 支持 `[[笔记标题]]` 双向链接、自动补全与反向引用（Backlinks），文档模式与白板模式互通。
- **AI 能力（任意 OpenAI 兼容接口）**
  - AI 摘要、AI 自动标签、AI 智能整理、AI 扩写/续写、AI 相关笔记推荐、与整库笔记对话；
  - 手写图片与多页 PDF 视觉模型转写（OCR，自动输出 Markdown + LaTeX）；
  - 实时语音转写与同声传译（支持数学/物理/化学/生物学科术语模式）。
- **导入导出与备份**
  - 导入 Word (`.docx`) 与 PDF（每页渲染为可手写批注页面，并保留原 PDF）；
  - 导出 Word (`.docx`)、PDF（含批注合成）以及全量 JSON 备份导入导出。
- **外观与国际化**
  - 内置 4 套主题（森绿 / 海蓝 / 丁香紫 / 暗夜）与一键中英切换（`EN / 中文`）。

## 项目结构

```text
.
├── smart_notes/
│   ├── backend/
│   │   ├── main.py             # FastAPI 应用入口
│   │   ├── config.py           # 环境变量配置
│   │   ├── database.py         # SQLite 建表与旧版平滑迁移
│   │   ├── note_tools.py       # 笔记 CRUD、双向链接、AI、OCR、翻译服务
│   │   ├── note_docs.py        # Word / PDF 导入导出
│   │   ├── ai_settings.py      # 本机加密保存的 AI API 配置
│   │   ├── agent_client.py     # OpenAI 兼容客户端（支持流式与视觉）
│   │   └── routes/             # /api/notes 与 /api/ai-settings 路由
│   └── frontend/               # 原生 HTML / CSS / JS 与静态资源
├── tests/                      # pytest 测试套件
├── plugin.json                 # 可选：接入 AI Life OS 插件中心的清单
├── requirements.txt
├── requirements-dev.txt
├── start_app.ps1               # Windows 一键启动脚本（默认端口 8010）
└── stop_app.ps1                # Windows 一键停止脚本
```

## 快速开始

### 环境要求

- Python **3.11+**

### 安装依赖

Windows PowerShell：

```powershell
python -m venv work/.venv
work\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
```

macOS / Linux：

```bash
python3 -m venv work/.venv
source work/.venv/bin/activate
python -m pip install -r requirements-dev.txt
```

### 启动应用

方式一（命令行，跨平台）：

```bash
python -m uvicorn smart_notes.backend.main:app --host 127.0.0.1 --port 8010
```

然后浏览器打开 <http://127.0.0.1:8010> 。

方式二（Windows 一键脚本）：

```powershell
powershell -ExecutionPolicy Bypass -File .\start_app.ps1
```

会自动创建虚拟环境、安装依赖、选择空闲端口（`8010–8020`）、后台启动服务并打开浏览器。停止服务运行 `.\stop_app.ps1`。

## AI 模型设置

启动后点击右上角 **「AI API 设置」** 即可配置任意 OpenAI 兼容服务（OpenAI、DeepSeek、智谱 GLM、通义千问、本地 Ollama 等）：

- **API 地址**：例如 `https://api.openai.com/v1` 或 `http://127.0.0.1:11434/v1`
- **API Key**：本机加密保存在 `data/ai-settings.json`（Windows 使用 DPAPI 加密，其他平台使用本机派生密钥加密），不会进入 Git
- **模型 ID**：文本模型（如 `gpt-4o-mini` / `deepseek-chat`）
- **视觉模型 ID（可选）**：用于手写/PDF OCR 识别（如 `gpt-4o` / `qwen-vl-max`），留空则复用默认模型

也可以复制 `.env.example` 为 `.env` 通过环境变量预设默认值。

## 兼容接入 AI Life OS（可选）

本应用保留了与 AI Life OS 插件中心兼容的 HTTP JSON 接口（`/api/health`、`/api/notes`、`/api/notes/tags`）：

1. 启动本应用（默认监听 `http://127.0.0.1:8010`）；
2. 在 AI Life OS 插件中心粘贴根目录的 `plugin.json`（或访问 `http://127.0.0.1:8010/api/plugin/manifest` 获取动态端口清单）即可手动接入。

## 测试

```bash
python -m pytest tests -q
```
