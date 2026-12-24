import json
from dataclasses import replace

from fastapi.testclient import TestClient

from smart_notes.backend.main import create_app


def _parse_sse(raw_text: str) -> list[tuple[str, dict]]:
    events = []
    for block in raw_text.replace("\r\n", "\n").split("\n\n"):
        if not block.strip():
            continue
        event_name = "message"
        data_lines = []
        for line in block.split("\n"):
            if line.startswith("event:"):
                event_name = line[6:].strip()
            elif line.startswith("data:"):
                data_lines.append(line[5:].strip())
        events.append((event_name, json.loads("\n".join(data_lines))))
    return events


def test_mock_ai_status_and_bm25_rag_retrieve(settings, provider):
    mock_settings = replace(settings, mock_ai=True)
    app = create_app(mock_settings, provider)
    with TestClient(app) as client:
        status = client.get("/api/ai/status").json()
        assert status["mock_ai"] is True
        assert status["streaming"] is True
        assert set(status["modes"]) == {"verifier", "tutor", "synthesizer", "rag"}

        rag = client.post(
            "/api/ai/rag/retrieve",
            json={
                "query": "格林函数 边界条件",
                "context_cards": [
                    {
                        "card_id": "10",
                        "title": "傅里叶变换",
                        "content": "频域与时域对偶关系。\n\n卷积定理非常有用。",
                    },
                    {
                        "card_id": "11",
                        "title": "格林函数方法",
                        "content": "---\ndomain: 数学物理方法\nmastery: learning\n---\n## 齐次边界条件\n\n在格林函数求解泊松方程时，必须满足齐次边界条件 G(r,r')=0。",
                    },
                ],
            },
        )
        assert rag.status_code == 200
        citations = rag.json()["citations"]
        assert len(citations) >= 2
        # Highest BM25 score should rank Green's function paragraph #1
        assert citations[0]["index"] == 1
        assert citations[0]["card_id"] == "11"
        assert "边界条件" in citations[0]["excerpt"]


def test_mock_ai_copilot_sse_all_four_modes_and_topology(settings, provider):
    mock_settings = replace(settings, mock_ai=True)
    app = create_app(mock_settings, provider)
    sample_cards = [
        {
            "card_id": "1",
            "node_id": "n1",
            "title": "拉格朗日方程",
            "content": "从最小作用量原理变分可得欧拉-拉格朗日方程。\n\n假设约束为完整保守约束。",
        },
        {
            "card_id": "2",
            "node_id": "n2",
            "title": "哈密顿正则方程",
            "content": "通过勒让德变换构造哈密顿量 H(q,p)。",
        },
    ]
    topology = {
        "frame_title": "分析力学推导链",
        "nodes": [
            {"node_id": "n1", "card_id": "1", "title": "拉格朗日方程", "mastery": "mastered"},
            {"node_id": "n2", "card_id": "2", "title": "哈密顿正则方程", "mastery": "learning"},
        ],
        "edges": [
            {"source": "拉格朗日方程", "target": "哈密顿正则方程", "type": "derives", "label": "勒让德变换"}
        ],
    }

    with TestClient(app) as client:
        for mode in ("verifier", "tutor", "synthesizer", "rag"):
            resp = client.post(
                "/api/ai/copilot/stream",
                json={
                    "mode": mode,
                    "prompt": "检查推导并指出关键假设",
                    "context_cards": sample_cards,
                    "topology": topology,
                },
            )
            assert resp.status_code == 200
            assert resp.headers["content-type"].startswith("text/event-stream")
            events = _parse_sse(resp.text)
            names = [e[0] for e in events]
            assert names[0] == "citations"
            assert "delta" in names
            assert names[-1] == "done"

            done_payload = events[-1][1]
            assert done_payload["mock"] is True
            assert "[1]" in done_payload["reply"]
            assert "分析力学推导链" in done_payload["reply"]
            if mode == "synthesizer":
                assert "| 来源/卡片 |" in done_payload["reply"]
            if mode == "tutor":
                assert "苏格拉底" in done_payload["reply"]


def test_mock_ai_micro_actions_all_four_types(settings, provider):
    mock_settings = replace(settings, mock_ai=True)
    app = create_app(mock_settings, provider)
    with TestClient(app) as client:
        latex = client.post(
            "/api/ai/micro-action",
            json={"action": "latex_normalize", "text": "d/dt (m v) = F", "title": "牛顿第二定律"},
        )
        assert latex.status_code == 200
        assert "$$" in latex.json()["preview_markdown"]
        assert len(latex.json()["symbols"]) >= 1

        counter = client.post(
            "/api/ai/micro-action",
            json={"action": "counterexample", "text": "所有连续函数都可微", "title": "连续与可微"},
        )
        assert counter.status_code == 200
        assert counter.json()["suggested_card"]["title"].startswith("反例")

        quiz = client.post(
            "/api/ai/micro-action",
            json={"action": "feynman_quiz", "text": "高斯散度定理把体积分转化为面积分", "title": "散度定理"},
        )
        assert quiz.status_code == 200
        assert len(quiz.json()["quiz_items"]) >= 2

        links = client.post(
            "/api/ai/micro-action",
            json={
                "action": "suggest_links",
                "text": "利用格林公式和散度定理可以推导泊松方程解",
                "title": "当前笔记",
                "candidate_titles": ["格林公式", "散度定理", "无关菜谱"],
            },
        )
        assert links.status_code == 200
        titles = [c["title"] for c in links.json()["link_candidates"]]
        assert "格林公式" in titles
        assert "散度定理" in titles


def test_live_provider_suggest_links_filters_hallucinated_titles(settings, provider):
    provider.add('{"preview_markdown":"ok","link_candidates":[{"title":"线性代数","reason":"相关"},{"title":"编造的标题","reason":"不存在"}]}')
    app = create_app(settings, provider)
    with TestClient(app) as client:
        res = client.post(
            "/api/ai/micro-action",
            json={
                "action": "suggest_links",
                "text": "特征值分解",
                "title": "PCA",
                "candidate_titles": ["线性代数", "概率论"],
            },
        )
        assert res.status_code == 200
        titles = [c["title"] for c in res.json()["link_candidates"]]
        assert titles == ["线性代数"]
