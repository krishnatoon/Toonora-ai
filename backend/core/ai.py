"""Provider abstraction for image/video generation (fal.ai) and Claude LLM."""
import asyncio
import os
import uuid
from typing import Any, Dict, Optional

from .config import EMERGENT_LLM_KEY, FAL_KEY, MOCK_IMAGES, MOCK_VIDEOS
from .db import logger
from .integrations import integration_key


def is_mock_mode() -> bool:
    return not FAL_KEY


async def fal_active_key() -> str:
    k = await integration_key("fal")
    return k or FAL_KEY


async def fal_generate_image(
    prompt: str, mode: str = "text-to-image", source_image_url: Optional[str] = None
) -> Dict[str, Any]:
    if is_mock_mode():
        await asyncio.sleep(1.2)
        idx = abs(hash(prompt)) % len(MOCK_IMAGES)
        return {"url": MOCK_IMAGES[idx], "provider": "mock", "request_id": str(uuid.uuid4())}
    try:
        import fal_client  # type: ignore
        os.environ["FAL_KEY"] = FAL_KEY
        model = "fal-ai/flux/dev/image-to-image" if mode == "image-to-image" else "fal-ai/flux/dev"
        args: Dict[str, Any] = {"prompt": prompt}
        if source_image_url:
            args["image_url"] = source_image_url
        result = await asyncio.to_thread(fal_client.run, model, arguments=args)
        return {"url": result["images"][0]["url"], "provider": "fal.ai",
                "request_id": result.get("request_id", str(uuid.uuid4()))}
    except Exception as e:
        logger.exception("fal.ai image error")
        return {"error": str(e)}


async def fal_generate_video(
    prompt: str, duration: int = 8, source_image_url: Optional[str] = None
) -> Dict[str, Any]:
    if is_mock_mode():
        await asyncio.sleep(2.0)
        idx = abs(hash(prompt)) % len(MOCK_VIDEOS)
        return {"url": MOCK_VIDEOS[idx], "provider": "mock", "request_id": str(uuid.uuid4())}
    try:
        import fal_client  # type: ignore
        os.environ["FAL_KEY"] = FAL_KEY
        model = "fal-ai/veo3/fast/image-to-video" if source_image_url else "fal-ai/veo3/fast"
        args: Dict[str, Any] = {"prompt": prompt, "duration": f"{duration}s"}
        if source_image_url:
            args["image_url"] = source_image_url
        result = await asyncio.to_thread(fal_client.run, model, arguments=args)
        return {"url": result["video"]["url"], "provider": "fal.ai",
                "request_id": result.get("request_id", str(uuid.uuid4()))}
    except Exception as e:
        logger.exception("fal.ai video error")
        return {"error": str(e)}


async def call_claude(system: str, user_msg: str, max_tokens: int = 800) -> str:
    if not EMERGENT_LLM_KEY:
        return user_msg
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = (
            LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"toonora-{uuid.uuid4()}",
                system_message=system,
            )
            .with_model("anthropic", "claude-sonnet-4-5")
        )
        resp = await chat.send_message(UserMessage(text=user_msg))
        return str(resp)
    except Exception:
        logger.exception("Claude error")
        return user_msg
