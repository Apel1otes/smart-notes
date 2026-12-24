"""Academic AI Research Copilot service (4 modes + 4 micro-actions + MOCK_AI SSE)."""

from __future__ import annotations

import asyncio
import json
import re
from typing import Any, AsyncIterator
from uuid import uuid4

from .agent_client import AIProvider, AIProviderError, parse_agent_json
from .rag_engine import assemble_citations, serialize_topology


MODE_PROMPTS: dict[str, str] = {
    "verifier": """你是顶尖理工科期刊审稿人与推导校验助手（Verifier）。
请逐行检查给定笔记或白板拓扑中的数学、物理、化学或工程推导：
1. 明确指出【隐藏假设】、【符号歧义】、【量纲/单位错误】与【边界条件遗漏】；
2. 对每一处问题给出可落地的结构化修改建议和规范 LaTeX；
3. 凡引用上下文片段之处，必须在句末标注对应的来源编号 [1]、[2]；
4. 若上下文包含白板拓扑边（derives / depends_on / conflicts / evidences），请诊断推导跨度是否过大或缺少验证边。""",

    "tutor": """你是苏格拉底式理工科导师（Socratic Tutor）。
核心铁律：
1. 默认**绝不直接给出完整最终答案**；
2. 先肯定用户已有思路中正确的部分，再提出 2~3 个由浅入深的引导式反问，帮助用户自主发现推导卡点或概念盲区；
3. 必要时只给一个“最小提示（Hint）”而非整段解答；
4. 涉及笔记内容时，用 [1]、[2] 标注对应来源编号。""",

    "synthesizer": """你是多源科研综合分析助手（Synthesizer）。
请基于给定的多篇笔记或白板卡片，输出结构化对比矩阵与综合洞察：
1. 首先输出一张 Markdown 对比表，列为：`| 来源/卡片 | 核心问题 | 方法与思路 | 关键假设 | 核心结论 | 冲突/分歧点 |`；
2. 表格之后总结 2~3 条跨来源的互补关系、推导断层或值得验证的矛盾；
3. 所有论点必须用 [1]、[2] 明确标注出处编号。""",

    "rag": """你是严谨的可溯源科研知识库问答助手（Grounded RAG）。
请严格依据下方按 [1]、[2] 编号提供的笔记片段回答用户问题：
1. 每一个关键事实、公式或结论后必须附上对应的 [1]、[2] 引用角标；
2. 上下文中没有覆盖的内容必须诚实说明“当前勾选范围内未找到依据”，禁止编造；
3. 数学公式使用规范 LaTeX（行内 $...$，独立 $$...$$）。""",
}

MICRO_ACTION_PROMPTS: dict[str, str] = {
    "latex_normalize": """你是理工科公式规整助手。把给定草稿/错乱符号整理为规范的 LaTeX Markdown，并提取所有关键变量的符号表。
严格只返回 JSON 对象：
{"preview_markdown":"整理后的完整 Markdown（含 $$...$$ 与符号表格）","symbols":[{"symbol":"x","meaning":"变量含义"}]}""",

    "counterexample": """你是严谨的科学质疑助手。针对给定定理、命题或假设，给出 2~3 条失效边界条件、典型反例或竞争假说，并生成一张可直接保存为新卡片的 Markdown 草稿。
严格只返回 JSON 对象：
{"preview_markdown":"结构化质疑与反例 Markdown","suggested_card":{"title":"反例：...","content":"包含 Frontmatter 与反例分析的 Markdown","templateType":"concept"}}""",

    "feynman_quiz": """你是费曼学习法自测出题助手。基于给定段落提炼 2~3 道高质量概念辨析题或关键推导步骤挖空题。
严格只返回 JSON 对象：
{"preview_markdown":"包含题目、提示与折叠答案的 Markdown","quiz_items":[{"question":"题目","hint":"提示","answer":"参考解析"}]}""",

    "suggest_links": """你是个人知识图谱整理助手。给定当前段落与候选笔记标题列表，选出最相关的 2~3 个已有笔记作为 [[双链]] 推荐。
只能从候选标题中选择，禁止编造不存在的标题。
严格只返回 JSON 对象：
{"preview_markdown":"推荐双链说明","link_candidates":[{"title":"候选标题","reason":"一句话关联理由"}]}""",
}


def _sse_event(event_name: str, payload: dict[str, Any]) -> str:
    return f"event: {event_name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


class AICopilotService:
    def __init__(self, provider: AIProvider, *, mock_ai: bool = False):
        self.provider = provider
        self.mock_ai = mock_ai

    def _build_mock_copilot_reply(
        self,
        mode: str,
        prompt: str,
        citations: list[dict[str, Any]],
        topology_text: str,
    ) -> str:
        c1 = f"[1]" if len(citations) >= 1 else ""
        c2 = f"[2]" if len(citations) >= 2 else c1
        t1 = citations[0]["title"] if citations else "当前笔记"
        t2 = citations[1]["title"] if len(citations) >= 2 else t1
        topo_note = (
            f"\n\n> [!NOTE] 拓扑诊断（Canvas-Aware）\n> 已解析白板拓扑结构：\n> {topology_text.splitlines()[0]}"
            if topology_text
            else ""
        )

        if mode == "verifier":
            return (
                f"### 推导校验报告（审稿人视角）\n\n"
                f"针对「{t1}」{c1} 及提问「{prompt[:60]}」的逐行核查结果：\n\n"
                f"1. **隐藏假设检查**：推导中默认系统满足光滑性/线性近似，但未显式写出适用区间 {c1}。\n"
                f"2. **符号与量纲核验**：建议统一向量粗体 $\\bm{{v}}$ 与微分算子 $\\dd t$，并核对等式两侧量纲一致性 {c2}。\n"
                f"3. **边界条件建议**：补充极限或端点条件（如 $x \\to \\partial\\Omega$），可写成：\n"
                f"$$\\left. u(x) \\right|_{{\\partial\\Omega}} = 0$$\n"
                f"{topo_note}"
            )

        if mode == "tutor":
            return (
                f"### 苏格拉底引导思考\n\n"
                f"我们先不直接跳到结论，结合你在「{t1}」{c1} 中的记录，请按顺序思考这 3 个问题：\n\n"
                f"1. 在当前推导的第一步里，哪个物理/数学守恒量或前置定理是不可或缺的？{c1}\n"
                f"2. 如果把核心参数取到极端边界（例如趋于 $0$ 或 $\\infty$），你原来的式子还会保持自洽吗？{c2}\n"
                f"3. 试着用一句话向非专业同学复述这一步变形的**几何或物理直觉**——卡在哪个词上？\n"
                f"{topo_note}"
            )

        if mode == "synthesizer":
            rows = []
            seen_titles: list[str] = []
            for c in citations[:4]:
                if c["title"] in seen_titles:
                    continue
                seen_titles.append(c["title"])
                rows.append(
                    f"| {c['title']} [{c['index']}] | 对应核心建模问题 | 分析/推演方法 | 隐含线性或局部假设 | 阶段性结论 [{c['index']}] | 边界适用范围待对齐 |"
                )
            if not rows:
                rows.append("| 当前上下文 | 核心问题 | 方法 | 假设 | 结论 | 暂无冲突 |")
            table = (
                "| 来源/卡片 | 核心问题 | 方法与思路 | 关键假设 | 核心结论 | 冲突/分歧点 |\n"
                "| :--- | :--- | :--- | :--- | :--- | :--- |\n"
                + "\n".join(rows)
            )
            return (
                f"### 多源科研综合对比矩阵\n\n{table}\n\n"
                f"**综合洞察**：\n"
                f"- 「{t1}」{c1} 与 「{t2}」{c2} 在前置假设上存在衔接点，建议用 `depends_on` 或 `derives` 有向边明确推导链。\n"
                f"- 若存在实验数据，建议补充 `evidences` 验证边以消除边界分歧。{topo_note}"
            )

        # Grounded RAG default
        return (
            f"### 可溯源回答（Grounded RAG）\n\n"
            f"根据当前勾选上下文中的记录：\n\n"
            f"- 在「{t1}」中明确涉及与「{prompt[:40]}」相关的核心表述 {c1}。\n"
            f"- 结合补充段落 {c2}，建议进一步对照适用边界与公式定义完成验证。\n"
            f"{topo_note}"
        )

    async def stream_copilot(
        self,
        *,
        mode: str,
        prompt: str,
        context_cards: list[dict[str, Any]],
        topology: dict[str, Any] | None = None,
        history: list[dict[str, str]] | None = None,
        conversation_id: str | None = None,
        force_mock: bool = False,
    ) -> AsyncIterator[str]:
        safe_mode = mode if mode in MODE_PROMPTS else "rag"
        citations, context_text = assemble_citations(prompt, context_cards)
        topology_text = serialize_topology(topology)

        # Step 1: emit indexed citations immediately so frontend can bind [1][2] badges live
        yield _sse_event("citations", {"citations": citations, "mode": safe_mode})

        use_mock = self.mock_ai or force_mock
        if use_mock:
            full_reply = self._build_mock_copilot_reply(safe_mode, prompt, citations, topology_text)
            step = 28
            for offset in range(0, len(full_reply), step):
                yield _sse_event("delta", {"text": full_reply[offset : offset + step]})
                await asyncio.sleep(0.005)
            yield _sse_event("done", {"reply": full_reply, "citations": citations, "mock": True})
            return

        system_parts = [MODE_PROMPTS[safe_mode], f"\n可引用的上下文片段（按编号引用）：\n{context_text}"]
        if topology_text:
            system_parts.append(f"\n当前白板空间拓扑结构：\n{topology_text}")
        system = "\n".join(system_parts)

        history_prefix = ""
        if history:
            recent = history[-6:]
            history_prefix = "对话前情：\n" + "\n".join(
                f"- {m.get('role', 'user')}: {str(m.get('content', ''))[:400]}" for m in recent
            ) + "\n\n"
        full_prompt = f"{history_prefix}用户问题：\n{prompt}"

        conv_id = conversation_id or f"copilot-{safe_mode}-{uuid4().hex[:8]}"
        collected: list[str] = []
        streamer = getattr(self.provider, "send_message_stream", None)
        try:
            if callable(streamer):
                async for piece in streamer(conv_id, full_prompt, system=system):
                    if piece:
                        collected.append(piece)
                        yield _sse_event("delta", {"text": piece})
            else:
                text = await self.provider.send_message(conv_id, full_prompt, system=system)
                collected.append(text)
                yield _sse_event("delta", {"text": text})
        except AIProviderError as exc:
            yield _sse_event("error", {"detail": str(exc)})
            return
        except Exception as exc:  # noqa: BLE001
            yield _sse_event("error", {"detail": f"AI 流式请求失败：{str(exc)[:180]}"})
            return

        yield _sse_event(
            "done",
            {"reply": "".join(collected).strip(), "citations": citations, "mock": False},
        )

    def _mock_micro_action(
        self,
        action: str,
        text: str,
        title: str,
        candidate_titles: list[str],
    ) -> dict[str, Any]:
        snippet = (text or "").strip() or title or "选定表达式"
        if action == "latex_normalize":
            # Extract candidate single-letter / Greek symbols from text
            found = sorted(set(re.findall(r"\b([a-zA-Z])\b", snippet)))[:6] or ["x", "t"]
            symbols = [{"symbol": s, "meaning": f"变量 {s}（请按上下文核对量纲）"} for s in found]
            rows = "\n".join(f"| `${s['symbol']}$` | {s['meaning']} |" for s in symbols)
            normalized_tex = snippet if "$$" in snippet else f"$$\n{snippet}\n$$"
            preview = (
                f"{normalized_tex}\n\n"
                f"| 符号 | 物理 / 数学含义 |\n"
                f"| :--- | :--- |\n"
                f"{rows}"
            )
            return {
                "action": action,
                "preview_markdown": preview,
                "symbols": symbols,
                "mock": True,
            }

        if action == "counterexample":
            card_title = f"反例与边界：{title or '当前命题'}"
            card_content = (
                f"---\ntemplate: concept\ndomain: 边界质疑\nmastery: unknown\n---\n"
                f"## 针对命题\n> {snippet[:200]}\n\n"
                f"## 失效边界条件\n- 非连续/奇点处（如分母为零或导数不存在）\n- 强非线性/大扰动区（线性近似失效）\n\n"
                f"## 典型反例 / 竞争假说\n> [!WARNING] 反例构造\n> 考虑边界退化情形，验证原前提是否仍充分。\n"
            )
            return {
                "action": action,
                "preview_markdown": (
                    f"> [!WARNING] 反例与失效边界质疑\n"
                    f"> - **边界 1**：前提中的连续性/可微性或孤立系统假设被打破时，结论可能失效。\n"
                    f"> - **边界 2**：极端尺度（$N \\to \\infty$ 或 $t \\to 0^+$）下需重新检验收敛性。\n"
                    f"> - **竞争假说**：是否存在更弱的前提也能推出相同结论？"
                ),
                "suggested_card": {
                    "title": card_title,
                    "content": card_content,
                    "templateType": "concept",
                    "metadata": {"template": "concept", "domain": "边界质疑", "mastery": "unknown"},
                },
                "mock": True,
            }

        if action == "feynman_quiz":
            quiz_items = [
                {
                    "question": f"概念辨析：在「{snippet[:40]}」中，去掉哪个核心条件会导致结论立即失效？",
                    "hint": "检查前提中的线性性、守恒性或边界条件。",
                    "answer": "需要回到精确定义逐一验证充分必要条件。",
                },
                {
                    "question": f"推导关键步挖空：从初始条件到最终公式之间，最关键的一次等价变形是 ______。",
                    "hint": "思考引入了哪条已知定理或变量代换。",
                    "answer": "明确写出所调用的前置定理，并验证每一步可逆性。",
                },
            ]
            preview = (
                "### 费曼自测卡\n\n"
                + "\n\n".join(
                    f"**Q{i}.** {q['question']}\n- 提示：{q['hint']}\n- 参考要点：{q['answer']}"
                    for i, q in enumerate(quiz_items, start=1)
                )
            )
            return {
                "action": action,
                "preview_markdown": preview,
                "quiz_items": quiz_items,
                "mock": True,
            }

        # suggest_links
        scored: list[tuple[int, str]] = []
        lowered = snippet.casefold()
        for cand in candidate_titles or []:
            c_clean = str(cand).strip()
            if not c_clean or c_clean == title:
                continue
            overlap = sum(1 for ch in set(c_clean.casefold()) if ch.strip() and ch in lowered)
            scored.append((overlap, c_clean))
        scored.sort(key=lambda p: (-p[0], p[1]))
        picked = [name for _s, name in scored[:3]]
        link_candidates = [
            {"title": name, "reason": f"与当前段落主题相关，建议建立 [[{name}]] 双向链接"}
            for name in picked
        ]
        preview = (
            "推荐插入以下双链：\n" + "\n".join(f"- [[{c['title']}]]：{c['reason']}" for c in link_candidates)
            if link_candidates
            else "当前笔记本暂无匹配的候选双链笔记。"
        )
        return {
            "action": "suggest_links",
            "preview_markdown": preview,
            "link_candidates": link_candidates,
            "mock": True,
        }

    async def run_micro_action(
        self,
        *,
        action: str,
        text: str,
        title: str = "",
        candidate_titles: list[str] | None = None,
        force_mock: bool = False,
    ) -> dict[str, Any]:
        if action not in MICRO_ACTION_PROMPTS:
            raise ValueError(f"Unsupported micro-action: {action}")
        candidates = [str(c).strip() for c in (candidate_titles or []) if str(c).strip()][:60]
        if self.mock_ai or force_mock:
            return self._mock_micro_action(action, text, title, candidates)

        payload = {"title": title, "text": text[:6000]}
        if action == "suggest_links":
            payload["candidate_titles"] = candidates
        raw = await self.provider.send_message(
            f"micro-{action}-{uuid4().hex[:8]}",
            json.dumps(payload, ensure_ascii=False),
            system=MICRO_ACTION_PROMPTS[action],
        )
        parsed = parse_agent_json(raw)
        parsed["action"] = action
        parsed["mock"] = False
        if action == "suggest_links":
            valid = set(candidates)
            parsed["link_candidates"] = [
                item
                for item in (parsed.get("link_candidates") or [])
                if isinstance(item, dict) and item.get("title") in valid
            ][:3]
        return parsed
