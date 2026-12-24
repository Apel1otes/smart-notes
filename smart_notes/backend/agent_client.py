from __future__ import annotations

import asyncio
import json
import re
from abc import ABC, abstractmethod
from typing import Any

import httpx

from .ai_settings import AISettingsStore
from .config import Settings


class AIProviderError(RuntimeError):
    pass


class IncompleteCompletionError(AIProviderError):
    """A response that cannot be displayed; safe to retry once."""


class AIProvider(ABC):
    @abstractmethod
    async def send_message(
        self,
        conversation_id: str,
        prompt: str,
        *,
        system: str | None = None,
        images: list[str] | None = None,
        model: str | None = None,
    ) -> str:
        raise NotImplementedError

    async def health(self) -> dict[str, Any]:
        return {"healthy": True, "provider": type(self).__name__}


class OpenAICompatibleProvider(AIProvider):
    """Configurable adapter for any OpenAI-compatible chat-completions API."""

    def __init__(
        self,
        settings: Settings,
        settings_store: AISettingsStore,
        transport: httpx.AsyncBaseTransport | None = None,
    ):
        self.settings = settings
        self.settings_store = settings_store
        self.transport = transport
        self._histories: dict[str, list[dict[str, str]]] = {}

    @staticmethod
    def _headers(connection: dict[str, Any]) -> dict[str, str]:
        api_key = connection["api_key"]
        auth_type = connection.get("auth_type", "bearer")
        if auth_type == "none":
            return {}
        if not api_key:
            raise AIProviderError("尚未配置 API Key，请在右上角「AI API 设置」中填写")
        if auth_type == "x-api-key":
            return {"x-api-key": api_key}
        return {"Authorization": f"Bearer {api_key}"}

    @staticmethod
    def _completion_options(model: str) -> dict[str, Any]:
        if model.lower().startswith("deepseek") and "reasoner" not in model.lower():
            return {"thinking": {"type": "disabled"}}
        return {}

    @staticmethod
    def _extract_completion(payload: dict[str, Any]) -> str:
        choices = payload.get("choices") if isinstance(payload, dict) else None
        if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
            raise AIProviderError("AI API 返回内容中没有 choices")
        choice = choices[0]
        message = choice.get("message")
        if not isinstance(message, dict):
            raise AIProviderError("AI API 返回了无效的 message 格式")
        if choice.get("finish_reason") in {"length", "max_tokens"}:
            raise IncompleteCompletionError("AI 回复达到输出长度上限，请拆成几步后重试")
        content = message.get("content")
        if isinstance(content, list):
            content = "".join(
                part["text"]
                for part in content
                if isinstance(part, dict)
                and part.get("type") in {"text", "output_text"}
                and isinstance(part.get("text"), str)
            )
        if isinstance(content, str) and content.strip():
            return content.strip()
        if message.get("refusal") or choice.get("finish_reason") == "content_filter":
            raise AIProviderError("AI 服务未接受本次请求，请调整描述后重试")
        if message.get("reasoning_content") or message.get("reasoning"):
            raise IncompleteCompletionError("AI 服务只返回了推理内容，没有最终回答，请稍后重试或更换模型")
        raise AIProviderError("AI 服务返回了空回复，请稍后重试；若持续出现，请检查模型或服务状态")

    async def send_message(
        self,
        conversation_id: str,
        prompt: str,
        *,
        system: str | None = None,
        images: list[str] | None = None,
        model: str | None = None,
    ) -> str:
        connection = self.settings_store.connection()
        history = self._histories.setdefault(conversation_id, [])
        messages: list[dict[str, Any]] = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.extend(history[-40:])
        if images:
            content: list[dict[str, Any]] = [{"type": "text", "text": prompt}]
            content.extend(
                {"type": "image_url", "image_url": {"url": image}} for image in images if image
            )
            messages.append({"role": "user", "content": content})
        else:
            messages.append({"role": "user", "content": prompt})
        body = {"model": model or connection["model_id"], "messages": messages}
        body.update(self._completion_options(body["model"]))
        recovered = False
        for attempt in range(3):
            try:
                async with httpx.AsyncClient(
                    base_url=connection["base_url"],
                    headers=self._headers(connection),
                    timeout=connection.get("timeout_seconds", self.settings.ai_timeout_seconds),
                    transport=self.transport,
                ) as client:
                    response = await client.post(connection.get("chat_path", "/chat/completions"), json=body)
                    response.raise_for_status()
                    text = self._extract_completion(response.json())
                break
            except IncompleteCompletionError:
                if recovered or attempt == 2:
                    raise
                recovered = True
                retry_messages = [dict(item) for item in messages]
                instruction = (
                    "The previous generation had no complete final response. "
                    "Return a complete, concise answer now without internal reasoning."
                )
                if retry_messages and retry_messages[0]["role"] == "system":
                    retry_messages[0]["content"] += "\n" + instruction
                else:
                    retry_messages.insert(0, {"role": "system", "content": instruction})
                body = {**body, "messages": retry_messages, "max_tokens": 8192}
                continue
            except AIProviderError:
                raise
            except (
                httpx.ReadTimeout,
                httpx.ConnectTimeout,
                httpx.ConnectError,
                httpx.RemoteProtocolError,
            ) as exc:
                if attempt < 2:
                    await asyncio.sleep(0.5 * (attempt + 1))
                    continue
                raise AIProviderError("AI API 连接或响应超时，请检查服务地址和超时设置。") from exc
            except httpx.HTTPStatusError as exc:
                if attempt < 2 and exc.response.status_code >= 500:
                    await asyncio.sleep(0.5 * (attempt + 1))
                    continue
                detail = ""
                try:
                    detail = str(exc.response.json().get("error", ""))[:300]
                except (ValueError, AttributeError):
                    pass
                suffix = f"：{detail}" if detail else ""
                raise AIProviderError(f"AI API 返回 HTTP {exc.response.status_code}{suffix}") from exc
            except (httpx.HTTPError, ValueError, KeyError) as exc:
                detail = str(exc).strip() or type(exc).__name__
                raise AIProviderError(f"AI API 请求失败：{detail}") from exc
        history.extend(
            [
                {"role": "user", "content": prompt},
                {"role": "assistant", "content": text},
            ]
        )
        if len(history) > 40:
            del history[:-40]
        return text

    async def send_message_stream(
        self,
        conversation_id: str,
        prompt: str,
        *,
        system: str | None = None,
        model: str | None = None,
    ):
        """Stream assistant text deltas (OpenAI-compatible SSE). Stateless."""
        connection = self.settings_store.connection()
        messages: list[dict[str, Any]] = []
        if system:
            messages.append({"role": "system", "content": system})
        messages.append({"role": "user", "content": prompt})
        body = {"model": model or connection["model_id"], "messages": messages, "stream": True}
        body.update(self._completion_options(body["model"]))
        try:
            async with httpx.AsyncClient(
                base_url=connection["base_url"],
                headers=self._headers(connection),
                timeout=connection.get("timeout_seconds", self.settings.ai_timeout_seconds),
                transport=self.transport,
            ) as client:
                async with client.stream(
                    "POST", connection.get("chat_path", "/chat/completions"), json=body
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line or not line.startswith("data:"):
                            continue
                        data = line[5:].strip()
                        if data == "[DONE]":
                            break
                        try:
                            payload = json.loads(data)
                        except ValueError:
                            continue
                        choices = payload.get("choices") or []
                        if not choices:
                            continue
                        delta = choices[0].get("delta") or {}
                        piece = delta.get("content")
                        if piece:
                            yield piece
        except httpx.HTTPStatusError as exc:
            raise AIProviderError(f"AI API 返回 HTTP {exc.response.status_code}") from exc
        except (httpx.HTTPError, ValueError) as exc:
            raise AIProviderError(f"AI API 请求失败：{str(exc)[:160]}") from exc

    async def test_completion(self, connection: dict[str, Any]) -> dict[str, Any]:
        result = {"provider": "OpenAI-compatible", "model": connection["model_id"]}
        body = {
            "model": connection["model_id"],
            "messages": [{"role": "user", "content": "Reply with only OK."}],
            **self._completion_options(connection["model_id"]),
        }
        try:
            async with httpx.AsyncClient(
                base_url=connection["base_url"],
                headers=self._headers(connection),
                timeout=connection.get("timeout_seconds", self.settings.ai_timeout_seconds),
                transport=self.transport,
            ) as client:
                response = await client.post(connection.get("chat_path", "/chat/completions"), json=body)
                response.raise_for_status()
                self._extract_completion(response.json())
            return {**result, "healthy": True, "reply_received": True}
        except httpx.HTTPStatusError as exc:
            return {**result, "healthy": False, "error": f"AI 回复测试返回 HTTP {exc.response.status_code}"}
        except AIProviderError as exc:
            return {**result, "healthy": False, "error": str(exc)}
        except (httpx.HTTPError, ValueError):
            return {**result, "healthy": False, "error": "AI 回复测试连接失败或超时，请检查服务状态"}

    async def health(self, connection: dict[str, Any] | None = None) -> dict[str, Any]:
        connection = connection or self.settings_store.connection()
        try:
            async with httpx.AsyncClient(
                base_url=connection["base_url"],
                headers=self._headers(connection),
                timeout=min(float(connection.get("timeout_seconds", 5)), 15.0),
                transport=self.transport,
            ) as client:
                response = await client.get(connection.get("models_path", "/models"))
                response.raise_for_status()
                payload = response.json()
                model_ids = (
                    [item.get("id") for item in payload.get("data", []) if isinstance(item, dict)]
                    if isinstance(payload, dict)
                    else []
                )
            return {
                "healthy": True,
                "provider": "OpenAI-compatible",
                "model": connection["model_id"],
                "model_found": not model_ids or connection["model_id"] in model_ids,
                "models": model_ids[:80],
            }
        except httpx.HTTPStatusError as exc:
            status = exc.response.status_code
            hints = {
                401: "API Key 无效或鉴权方式错误",
                403: "API Key 没有访问权限",
                404: "模型列表路径不存在",
            }
            return {
                "healthy": False,
                "provider": "OpenAI-compatible",
                "error": f"HTTP {status}：{hints.get(status, '服务返回错误')}",
            }
        except (httpx.ConnectError, httpx.ConnectTimeout):
            return {
                "healthy": False,
                "provider": "OpenAI-compatible",
                "error": "无法连接 API 地址，请检查地址、网络或 VPN",
            }
        except httpx.ReadTimeout:
            return {
                "healthy": False,
                "provider": "OpenAI-compatible",
                "error": "API 测试超时，请增大超时秒数或检查服务状态",
            }
        except (AIProviderError, httpx.HTTPError, ValueError) as exc:
            return {"healthy": False, "provider": "OpenAI-compatible", "error": str(exc)}


def parse_agent_json(text: str) -> dict[str, Any]:
    cleaned = text.strip()
    fenced = re.fullmatch(r"```(?:json)?\s*(.*?)\s*```", cleaned, flags=re.DOTALL | re.IGNORECASE)
    if fenced:
        cleaned = fenced.group(1)
    try:
        value = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise AIProviderError("AI did not return valid JSON") from exc
    if not isinstance(value, dict):
        raise AIProviderError("AI response must be a JSON object")
    return value
