"""LLM prompt enhance, image gen, video gen, generations list."""
import uuid

from fastapi import APIRouter, Depends, HTTPException

from core.ai import call_claude, fal_generate_image, fal_generate_video, is_mock_mode
from core.config import CREDIT_COSTS
from core.db import db
from core.deps import get_current_user
from core.models import EnhanceIn, ImageGenIn, VideoGenIn
from core.utils import add_transaction, can_generate, iso, now_utc

router = APIRouter()


@router.post("/llm/enhance")
async def enhance_prompt(body: EnhanceIn, user=Depends(get_current_user)):
    err = await can_generate(user, 0, "prompt-enhance")
    if err:
        raise HTTPException(status_code=402, detail=err)
    system = (
        f"You are an expert AI prompt engineer for {body.target} generation. Enhance the user prompt "
        "with vivid cinematic detail, style descriptors, lighting, and composition hints. "
        "Keep it under 80 words. Return only the enhanced prompt with no preamble."
    )
    result = await call_claude(system, body.prompt, max_tokens=300)
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()), "user_id": user["id"], "delta": 0,
        "type": "usage", "feature": "prompt-enhance", "generation_id": None,
        "balance_after": user.get("credits", 0), "note": "", "created_at": iso(now_utc()),
    })
    return {"enhanced": result.strip()}


@router.post("/generate/image")
async def generate_image(body: ImageGenIn, user=Depends(get_current_user)):
    mode = "image-to-image" if body.source_image_url else "text-to-image"
    per_image_cost = CREDIT_COSTS[mode]
    total_cost = per_image_cost * body.count
    err = await can_generate(user, total_cost, mode)
    if err:
        raise HTTPException(status_code=402, detail=err)

    gen_id = str(uuid.uuid4())
    generation = {
        "id": gen_id, "user_id": user["id"], "type": "image", "mode": mode,
        "prompt": body.prompt, "negative_prompt": body.negative_prompt,
        "style": body.style, "aspect_ratio": body.aspect_ratio, "count": body.count,
        "quality": body.quality, "status": "processing", "project_id": body.project_id,
        "source_image_url": body.source_image_url,
        "credits_used": total_cost, "outputs": [], "created_at": iso(now_utc()),
        "provider": "mock" if is_mock_mode() else "fal.ai",
    }
    await db.generations.insert_one(generation)
    if total_cost > 0:
        await add_transaction(user["id"], -total_cost, "debit", mode, gen_id, f"{body.count} images")

    outputs = []
    full_prompt = f"{body.prompt}, {body.style} style, aspect {body.aspect_ratio}"
    for _ in range(body.count):
        r = await fal_generate_image(full_prompt, mode=mode, source_image_url=body.source_image_url)
        if "error" in r:
            await db.generations.update_one({"id": gen_id}, {"$set": {"status": "failed", "error": r["error"]}})
            if total_cost > 0:
                await add_transaction(user["id"], total_cost, "refund", mode, gen_id, "refund on failure")
            raise HTTPException(status_code=500, detail=r["error"])
        outputs.append({"id": str(uuid.uuid4()), "url": r["url"], "provider": r["provider"]})
    await db.generations.update_one(
        {"id": gen_id},
        {"$set": {"status": "completed", "outputs": outputs, "completed_at": iso(now_utc())}},
    )
    return {"id": gen_id, "status": "completed", "outputs": outputs, "credits_used": total_cost}


@router.post("/generate/video")
async def generate_video(body: VideoGenIn, user=Depends(get_current_user)):
    if body.duration not in (8, 10):
        raise HTTPException(status_code=400, detail="Duration must be 8 or 10")
    mode = "image-to-video" if body.source_image_url else "text-to-video"
    feature_key = f"{mode}-{body.duration}"
    cost = CREDIT_COSTS[feature_key]
    err = await can_generate(user, cost, feature_key)
    if err:
        raise HTTPException(status_code=402, detail=err)

    gen_id = str(uuid.uuid4())
    generation = {
        "id": gen_id, "user_id": user["id"], "type": "video", "mode": mode,
        "prompt": body.prompt, "negative_prompt": body.negative_prompt,
        "style": body.style, "camera": body.camera, "duration": body.duration,
        "aspect_ratio": body.aspect_ratio, "motion_intensity": body.motion_intensity,
        "status": "processing", "project_id": body.project_id,
        "source_image_url": body.source_image_url,
        "credits_used": cost, "outputs": [], "created_at": iso(now_utc()),
        "provider": "mock" if is_mock_mode() else "fal.ai",
    }
    await db.generations.insert_one(generation)
    await add_transaction(user["id"], -cost, "debit", feature_key, gen_id, f"{body.duration}s video")

    full_prompt = f"{body.prompt}, {body.style} style, camera: {body.camera}"
    r = await fal_generate_video(full_prompt, duration=body.duration, source_image_url=body.source_image_url)
    if "error" in r:
        await db.generations.update_one({"id": gen_id}, {"$set": {"status": "failed", "error": r["error"]}})
        await add_transaction(user["id"], cost, "refund", feature_key, gen_id, "refund on failure")
        raise HTTPException(status_code=500, detail=r["error"])
    outputs = [{"id": str(uuid.uuid4()), "url": r["url"], "provider": r["provider"]}]
    await db.generations.update_one(
        {"id": gen_id},
        {"$set": {"status": "completed", "outputs": outputs, "completed_at": iso(now_utc())}},
    )
    return {"id": gen_id, "status": "completed", "outputs": outputs, "credits_used": cost}


@router.get("/generations")
async def list_generations(user=Depends(get_current_user), limit: int = 50):
    return await db.generations.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(limit)
