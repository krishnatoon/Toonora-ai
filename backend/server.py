"""Toonora AI - FastAPI backend"""
from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, Request, Header
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, logging, uuid, jwt, bcrypt, asyncio, random, hashlib, base64
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from cryptography.fernet import Fernet, InvalidToken

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

MONGO_URL = os.environ['MONGO_URL']
DB_NAME = os.environ['DB_NAME']
JWT_SECRET = os.environ['JWT_SECRET']
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')
FAL_KEY = os.environ.get('FAL_KEY', '').strip()
RESEND_API_KEY_ENV = os.environ.get('RESEND_API_KEY', '').strip()
RESEND_FROM_ENV = os.environ.get('RESEND_FROM_EMAIL', 'onboarding@resend.dev').strip()
SETTINGS_ENC_KEY = os.environ.get('SETTINGS_ENCRYPTION_KEY', 'toonora-settings-encryption-key-32b')

# Derive a valid Fernet key from the passphrase
_fernet = Fernet(base64.urlsafe_b64encode(hashlib.sha256(SETTINGS_ENC_KEY.encode()).digest()))

def encrypt_secret(plain: str) -> str:
    if not plain: return ""
    return _fernet.encrypt(plain.encode()).decode()

def decrypt_secret(cipher: str) -> str:
    if not cipher: return ""
    try:
        return _fernet.decrypt(cipher.encode()).decode()
    except InvalidToken:
        return ""

def mask_secret(plain: str) -> str:
    if not plain: return ""
    if len(plain) <= 8: return "•" * len(plain)
    return plain[:4] + "•" * (len(plain) - 8) + plain[-4:]

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Toonora AI")
api = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("toonora")

# ---------- Utils ----------
def now_utc(): return datetime.now(timezone.utc)
def iso(dt): return dt.isoformat() if isinstance(dt, datetime) else dt

def hash_pw(p: str) -> str:
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt()).decode()

def verify_pw(p: str, h: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode(), h.encode())
    except Exception:
        return False

def make_token(user_id: str, is_admin: bool = False) -> str:
    payload = {
        "sub": user_id,
        "is_admin": is_admin,
        "exp": now_utc() + timedelta(days=30),
        "iat": now_utc(),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def decode_token(token: str):
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
    except Exception:
        return None

async def get_current_user(creds: HTTPAuthorizationCredentials = Depends(security)):
    if not creds:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(creds.credentials)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    if user.get("banned"):
        raise HTTPException(status_code=403, detail="Account banned")
    return user

async def get_admin(user=Depends(get_current_user)):
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin only")
    return user

# ---------- Models ----------
class SignupIn(BaseModel):
    email: EmailStr
    password: str
    display_name: str
    captcha_token: Optional[str] = None

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class VerifyIn(BaseModel):
    email: EmailStr
    code: str

class ForgotIn(BaseModel):
    email: EmailStr

class ResetIn(BaseModel):
    email: EmailStr
    code: str
    new_password: str

class GoogleSessionIn(BaseModel):
    session_id: str

class ProjectIn(BaseModel):
    name: str
    description: Optional[str] = ""

class ImageGenIn(BaseModel):
    prompt: str
    negative_prompt: Optional[str] = ""
    style: str = "realistic cinematic"
    aspect_ratio: str = "1:1"
    count: int = 1
    quality: str = "standard"
    project_id: Optional[str] = None
    source_image_url: Optional[str] = None  # if image-to-image

class VideoGenIn(BaseModel):
    prompt: str
    negative_prompt: Optional[str] = ""
    style: str = "cinematic"
    camera: str = "static"
    duration: int = 8  # 8 or 10
    aspect_ratio: str = "16:9"
    project_id: Optional[str] = None
    source_image_url: Optional[str] = None
    motion_intensity: Optional[str] = "medium"

class CharacterIn(BaseModel):
    name: str
    age_range: str = ""
    appearance: str = ""
    clothing: str = ""
    personality: str = ""
    art_style: str = ""
    reference_image_url: Optional[str] = None

class StoryboardIn(BaseModel):
    idea: str
    num_scenes: int = 4
    style: str = "cinematic"

class EnhanceIn(BaseModel):
    prompt: str
    target: str = "image"  # image or video

class BuyCreditsIn(BaseModel):
    pack: str  # "100","500","1500"

class SubscribeIn(BaseModel):
    plan: str  # "starter","creator","studio"

class AdminCreditsIn(BaseModel):
    user_id: str
    delta: int
    reason: str = "admin adjustment"

class AdminBanIn(BaseModel):
    user_id: str
    banned: bool

# ---------- Constants ----------
CREDIT_COSTS = {
    "text-to-image": 0,
    "image-to-image": 2,
    "image-to-video-8": 10,
    "image-to-video-10": 15,
    "text-to-video-8": 10,
    "text-to-video-10": 15,
    "prompt-enhance": 0,
    "storyboard": 0,
    "character": 5,
}
PACK_PRICES = {"100": {"credits": 100, "price": 9.99}, "500": {"credits": 500, "price": 39.99}, "1500": {"credits": 1500, "price": 99.99}}
PLANS = {
    "starter": {"credits": 300, "price": 12},
    "creator": {"credits": 1000, "price": 29},
    "studio": {"credits": 3000, "price": 79},
}
DAILY_LIMITS = {"text-to-image": 10, "storyboard": 3, "prompt-enhance": 20}

# ---------- Credit helpers ----------
async def add_transaction(user_id: str, delta: int, ttype: str, feature: str, gen_id: Optional[str] = None, note: str = ""):
    user = await db.users.find_one({"id": user_id})
    new_balance = user.get("credits", 0) + delta
    await db.users.update_one({"id": user_id}, {"$set": {"credits": new_balance}})
    tx = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "delta": delta,
        "type": ttype,
        "feature": feature,
        "generation_id": gen_id,
        "balance_after": new_balance,
        "note": note,
        "created_at": iso(now_utc()),
    }
    await db.transactions.insert_one(tx)
    return new_balance

def trial_active(user) -> bool:
    if not user.get("email_verified"): return False
    end = user.get("trial_end")
    if not end: return False
    end_dt = datetime.fromisoformat(end) if isinstance(end, str) else end
    return end_dt > now_utc()

async def can_generate(user, cost: int, feature: str) -> Optional[str]:
    if not user.get("email_verified"):
        return "Please verify your email to start generating."
    if user.get("credits", 0) < cost:
        return f"Insufficient credits. This action needs {cost} credits."
    # Trial free-tier daily limits
    if trial_active(user) and feature in DAILY_LIMITS:
        today = now_utc().date().isoformat()
        count = await db.transactions.count_documents({
            "user_id": user["id"], "feature": feature, "created_at": {"$gte": today}
        })
        if count >= DAILY_LIMITS[feature]:
            return f"Daily free limit reached for {feature} ({DAILY_LIMITS[feature]}/day)."
    return None

# ---------- FAL / Mock generation ----------
MOCK_IMAGES = [
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
    "https://images.unsplash.com/photo-1633907284646-7abf4a195875?w=800",
    "https://images.unsplash.com/photo-1614624532983-4ce03382d63d?w=800",
    "https://images.unsplash.com/photo-1618172193763-c511deb635ca?w=800",
    "https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=800",
    "https://images.unsplash.com/photo-1682687982501-1e58ab814714?w=800",
]
MOCK_VIDEOS = [
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
]

def is_mock_mode() -> bool:
    return not FAL_KEY

async def fal_active_key() -> str:
    """Preferred fal.ai key: DB integration first, else env FAL_KEY."""
    k = await integration_key("fal")
    return k or FAL_KEY

async def fal_generate_image(prompt: str, mode: str = "text-to-image", source_image_url: Optional[str] = None) -> Dict[str, Any]:
    """Provider abstraction. Uses fal.ai if FAL_KEY set, else mock."""
    if is_mock_mode():
        await asyncio.sleep(1.2)
        idx = abs(hash(prompt)) % len(MOCK_IMAGES)
        return {"url": MOCK_IMAGES[idx], "provider": "mock", "request_id": str(uuid.uuid4())}
    try:
        import fal_client
        os.environ["FAL_KEY"] = FAL_KEY
        model = "fal-ai/flux/dev/image-to-image" if mode == "image-to-image" else "fal-ai/flux/dev"
        args = {"prompt": prompt}
        if source_image_url:
            args["image_url"] = source_image_url
        result = await asyncio.to_thread(fal_client.run, model, arguments=args)
        return {"url": result["images"][0]["url"], "provider": "fal.ai", "request_id": result.get("request_id", str(uuid.uuid4()))}
    except Exception as e:
        logger.exception("fal.ai image error")
        return {"error": str(e)}

async def fal_generate_video(prompt: str, duration: int = 8, source_image_url: Optional[str] = None) -> Dict[str, Any]:
    if is_mock_mode():
        await asyncio.sleep(2.0)
        idx = abs(hash(prompt)) % len(MOCK_VIDEOS)
        return {"url": MOCK_VIDEOS[idx], "provider": "mock", "request_id": str(uuid.uuid4())}
    try:
        import fal_client
        os.environ["FAL_KEY"] = FAL_KEY
        model = "fal-ai/veo3/fast/image-to-video" if source_image_url else "fal-ai/veo3/fast"
        args = {"prompt": prompt, "duration": f"{duration}s"}
        if source_image_url:
            args["image_url"] = source_image_url
        result = await asyncio.to_thread(fal_client.run, model, arguments=args)
        return {"url": result["video"]["url"], "provider": "fal.ai", "request_id": result.get("request_id", str(uuid.uuid4()))}
    except Exception as e:
        logger.exception("fal.ai video error")
        return {"error": str(e)}

# ---------- LLM (Claude Sonnet 4.5) ----------
async def call_claude(system: str, user_msg: str, max_tokens: int = 800) -> str:
    if not EMERGENT_LLM_KEY:
        return user_msg
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"toonora-{uuid.uuid4()}",
            system_message=system,
        ).with_model("anthropic", "claude-sonnet-4-5")
        resp = await chat.send_message(UserMessage(text=user_msg))
        return str(resp)
    except Exception as e:
        logger.exception("Claude error")
        return user_msg

# ---------- Auth Routes ----------
@api.get("/")
async def root():
    return {"app": "Toonora AI", "tagline": "Turn ideas into animated worlds.", "mock_mode": is_mock_mode()}

@api.post("/auth/signup")
async def signup(body: SignupIn, request: Request):
    remote_ip = request.client.host if request.client else None
    if not await verify_captcha(body.captcha_token, remote_ip):
        raise HTTPException(status_code=400, detail="Captcha verification failed. Please retry.")
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    code = f"{random.randint(100000, 999999)}"
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": body.email.lower(),
        "display_name": body.display_name,
        "password_hash": hash_pw(body.password),
        "email_verified": False,
        "verification_code": code,
        "credits": 0,
        "trial_start": None,
        "trial_end": None,
        "trial_used": False,
        "is_admin": False,
        "banned": False,
        "subscription": None,
        "google_sub": None,
        "created_at": iso(now_utc()),
    }
    await db.users.insert_one(user)
    logger.info(f"[SIGNUP] verification code for {body.email}: {code}")
    return {"ok": True, "message": "Signup successful. Check your email.", "dev_code": code}

@api.post("/auth/verify")
async def verify(body: VerifyIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.get("email_verified"):
        return {"ok": True, "message": "Already verified"}
    if user.get("verification_code") != body.code:
        raise HTTPException(status_code=400, detail="Invalid code")
    trial_start = now_utc()
    trial_end = trial_start + timedelta(days=3)
    updates = {
        "email_verified": True,
        "verification_code": None,
    }
    if not user.get("trial_used"):
        updates.update({
            "trial_start": iso(trial_start),
            "trial_end": iso(trial_end),
            "trial_used": True,
            "credits": 100,
        })
    await db.users.update_one({"id": user["id"]}, {"$set": updates})
    if not user.get("trial_used"):
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()), "user_id": user["id"], "delta": 100,
            "type": "credit", "feature": "trial-grant", "generation_id": None,
            "balance_after": 100, "note": "Free trial", "created_at": iso(now_utc())
        })
    token = make_token(user["id"], user.get("is_admin", False))
    return {"ok": True, "token": token}

@api.post("/auth/login")
async def login(body: LoginIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_pw(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if user.get("banned"):
        raise HTTPException(status_code=403, detail="Account banned")
    token = make_token(user["id"], user.get("is_admin", False))
    return {"ok": True, "token": token, "email_verified": user.get("email_verified", False)}

@api.post("/auth/forgot")
async def forgot(body: ForgotIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user:
        return {"ok": True}
    code = f"{random.randint(100000, 999999)}"
    await db.users.update_one({"id": user["id"]}, {"$set": {"reset_code": code}})
    await send_email(body.email, "Reset your Toonora AI password", reset_email_html(code))
    logger.info(f"[RESET] code for {body.email}: {code}")
    return {"ok": True, "dev_code": code}

@api.post("/auth/reset")
async def reset(body: ResetIn):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or user.get("reset_code") != body.code:
        raise HTTPException(status_code=400, detail="Invalid code")
    await db.users.update_one({"id": user["id"]}, {"$set": {"password_hash": hash_pw(body.new_password), "reset_code": None}})
    return {"ok": True}

@api.post("/auth/google/session")
async def google_session(body: GoogleSessionIn):
    """Emergent-managed Google Auth. Frontend redirects to auth.emergentagent.com/, gets session_id, posts here."""
    import httpx
    async with httpx.AsyncClient() as hc:
        r = await hc.get("https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                         headers={"X-Session-ID": body.session_id})
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid Google session")
        data = r.json()
    email = data["email"].lower()
    google_sub = data.get("id") or data.get("sub") or email
    display = data.get("name", email.split("@")[0])
    user = await db.users.find_one({"email": email})
    if not user:
        user_id = str(uuid.uuid4())
        trial_start = now_utc(); trial_end = trial_start + timedelta(days=3)
        user = {
            "id": user_id, "email": email, "display_name": display,
            "password_hash": "", "email_verified": True,
            "credits": 100, "trial_start": iso(trial_start), "trial_end": iso(trial_end),
            "trial_used": True, "is_admin": False, "banned": False, "subscription": None,
            "google_sub": google_sub, "created_at": iso(now_utc()),
        }
        await db.users.insert_one(user)
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()), "user_id": user_id, "delta": 100,
            "type": "credit", "feature": "trial-grant", "generation_id": None,
            "balance_after": 100, "note": "Free trial (Google)", "created_at": iso(now_utc())
        })
    else:
        await db.users.update_one({"id": user["id"]}, {"$set": {"google_sub": google_sub, "email_verified": True}})
    token = make_token(user["id"], user.get("is_admin", False))
    return {"ok": True, "token": token}

@api.get("/auth/me")
async def me(user=Depends(get_current_user)):
    trial_end_dt = None
    if user.get("trial_end"):
        trial_end_dt = datetime.fromisoformat(user["trial_end"]) if isinstance(user["trial_end"], str) else user["trial_end"]
    trial_active_now = trial_end_dt is not None and trial_end_dt > now_utc()
    return {
        "id": user["id"], "email": user["email"], "display_name": user["display_name"],
        "email_verified": user.get("email_verified", False),
        "credits": user.get("credits", 0),
        "trial_start": user.get("trial_start"), "trial_end": user.get("trial_end"),
        "trial_active": trial_active_now,
        "subscription": user.get("subscription"),
        "is_admin": user.get("is_admin", False),
    }

# ---------- LLM Enhance / Moderation ----------
@api.post("/llm/enhance")
async def enhance_prompt(body: EnhanceIn, user=Depends(get_current_user)):
    err = await can_generate(user, 0, "prompt-enhance")
    if err: raise HTTPException(status_code=402, detail=err)
    system = f"You are an expert AI prompt engineer for {body.target} generation. Enhance the user prompt with vivid cinematic detail, style descriptors, lighting, and composition hints. Keep it under 80 words. Return only the enhanced prompt with no preamble."
    result = await call_claude(system, body.prompt, max_tokens=300)
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()), "user_id": user["id"], "delta": 0,
        "type": "usage", "feature": "prompt-enhance", "generation_id": None,
        "balance_after": user.get("credits", 0), "note": "", "created_at": iso(now_utc())
    })
    return {"enhanced": result.strip()}

# ---------- Image Generation ----------
@api.post("/generate/image")
async def generate_image(body: ImageGenIn, user=Depends(get_current_user)):
    mode = "image-to-image" if body.source_image_url else "text-to-image"
    per_image_cost = CREDIT_COSTS[mode]
    total_cost = per_image_cost * body.count
    feature_key = mode
    err = await can_generate(user, total_cost, feature_key)
    if err: raise HTTPException(status_code=402, detail=err)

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
        await add_transaction(user["id"], -total_cost, "debit", feature_key, gen_id, f"{body.count} images")

    outputs = []
    full_prompt = f"{body.prompt}, {body.style} style, aspect {body.aspect_ratio}"
    for _ in range(body.count):
        r = await fal_generate_image(full_prompt, mode=mode, source_image_url=body.source_image_url)
        if "error" in r:
            await db.generations.update_one({"id": gen_id}, {"$set": {"status": "failed", "error": r["error"]}})
            if total_cost > 0:
                await add_transaction(user["id"], total_cost, "refund", feature_key, gen_id, "refund on failure")
            raise HTTPException(status_code=500, detail=r["error"])
        outputs.append({"id": str(uuid.uuid4()), "url": r["url"], "provider": r["provider"]})
    await db.generations.update_one({"id": gen_id}, {"$set": {"status": "completed", "outputs": outputs, "completed_at": iso(now_utc())}})
    return {"id": gen_id, "status": "completed", "outputs": outputs, "credits_used": total_cost}

# ---------- Video Generation ----------
@api.post("/generate/video")
async def generate_video(body: VideoGenIn, user=Depends(get_current_user)):
    if body.duration not in (8, 10):
        raise HTTPException(status_code=400, detail="Duration must be 8 or 10")
    mode = "image-to-video" if body.source_image_url else "text-to-video"
    feature_key = f"{mode}-{body.duration}"
    cost = CREDIT_COSTS[feature_key]
    err = await can_generate(user, cost, feature_key)
    if err: raise HTTPException(status_code=402, detail=err)

    gen_id = str(uuid.uuid4())
    generation = {
        "id": gen_id, "user_id": user["id"], "type": "video", "mode": mode,
        "prompt": body.prompt, "negative_prompt": body.negative_prompt,
        "style": body.style, "camera": body.camera, "duration": body.duration,
        "aspect_ratio": body.aspect_ratio, "motion_intensity": body.motion_intensity,
        "status": "processing", "project_id": body.project_id, "source_image_url": body.source_image_url,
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
    await db.generations.update_one({"id": gen_id}, {"$set": {"status": "completed", "outputs": outputs, "completed_at": iso(now_utc())}})
    return {"id": gen_id, "status": "completed", "outputs": outputs, "credits_used": cost}

@api.get("/generations")
async def list_generations(user=Depends(get_current_user), limit: int = 50):
    docs = await db.generations.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return docs

# ---------- Storyboard ----------
@api.post("/storyboard")
async def create_storyboard(body: StoryboardIn, user=Depends(get_current_user)):
    err = await can_generate(user, 0, "storyboard")
    if err: raise HTTPException(status_code=402, detail=err)
    system = ("You are a film director. Given a story idea and number of scenes, output a JSON array named 'scenes'. "
              "Each scene has: title (short), description (2 sentences), image_prompt (vivid visual description), video_prompt (motion + camera), duration (8 or 10). "
              "Return ONLY valid JSON: {\"scenes\": [ ... ]}. No markdown, no commentary.")
    user_msg = f"Story idea: {body.idea}\nNumber of scenes: {body.num_scenes}\nStyle: {body.style}"
    result = await call_claude(system, user_msg, max_tokens=1500)
    import json, re
    scenes = []
    try:
        # Strip markdown fences
        cleaned = re.sub(r"^```(json)?|```$", "", result.strip(), flags=re.MULTILINE).strip()
        parsed = json.loads(cleaned)
        scenes = parsed.get("scenes", [])
    except Exception:
        # Fallback deterministic scenes
        scenes = [{
            "title": f"Scene {i+1}",
            "description": f"Scene {i+1} of: {body.idea}",
            "image_prompt": f"{body.idea}, scene {i+1}, {body.style}",
            "video_prompt": f"Cinematic camera movement, {body.style}",
            "duration": 8,
        } for i in range(body.num_scenes)]

    sb_id = str(uuid.uuid4())
    sb = {"id": sb_id, "user_id": user["id"], "idea": body.idea, "style": body.style,
          "scenes": [{"id": str(uuid.uuid4()), **s, "image_url": None, "video_url": None, "order": i} for i, s in enumerate(scenes)],
          "created_at": iso(now_utc())}
    await db.storyboards.insert_one(sb)
    await db.transactions.insert_one({
        "id": str(uuid.uuid4()), "user_id": user["id"], "delta": 0,
        "type": "usage", "feature": "storyboard", "generation_id": sb_id,
        "balance_after": user.get("credits", 0), "note": "", "created_at": iso(now_utc())
    })
    doc = await db.storyboards.find_one({"id": sb_id}, {"_id": 0})
    return doc

@api.get("/storyboards")
async def list_storyboards(user=Depends(get_current_user)):
    return await db.storyboards.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(50)

@api.patch("/storyboards/{sb_id}")
async def update_storyboard(sb_id: str, body: Dict[str, Any], user=Depends(get_current_user)):
    sb = await db.storyboards.find_one({"id": sb_id, "user_id": user["id"]})
    if not sb: raise HTTPException(404)
    await db.storyboards.update_one({"id": sb_id}, {"$set": body})
    return await db.storyboards.find_one({"id": sb_id}, {"_id": 0})

# ---------- Characters ----------
@api.post("/characters")
async def create_character(body: CharacterIn, user=Depends(get_current_user)):
    cost = CREDIT_COSTS["character"]
    err = await can_generate(user, cost, "character")
    if err: raise HTTPException(status_code=402, detail=err)
    ch_id = str(uuid.uuid4())
    ref_url = body.reference_image_url
    if not ref_url:
        prompt = f"Character portrait: {body.appearance}, wearing {body.clothing}, {body.art_style} style"
        r = await fal_generate_image(prompt, mode="text-to-image")
        ref_url = r.get("url") or MOCK_IMAGES[abs(hash(body.name)) % len(MOCK_IMAGES)]
    ch = {"id": ch_id, "user_id": user["id"], **body.model_dump(),
          "reference_image_url": ref_url, "created_at": iso(now_utc())}
    await db.characters.insert_one(ch)
    await add_transaction(user["id"], -cost, "debit", "character", ch_id, body.name)
    doc = await db.characters.find_one({"id": ch_id}, {"_id": 0})
    return doc

@api.get("/characters")
async def list_characters(user=Depends(get_current_user)):
    return await db.characters.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)

@api.delete("/characters/{ch_id}")
async def delete_character(ch_id: str, user=Depends(get_current_user)):
    await db.characters.delete_one({"id": ch_id, "user_id": user["id"]})
    return {"ok": True}

# ---------- Projects ----------
@api.post("/projects")
async def create_project(body: ProjectIn, user=Depends(get_current_user)):
    p = {"id": str(uuid.uuid4()), "user_id": user["id"], "name": body.name,
         "description": body.description, "thumbnail": None,
         "created_at": iso(now_utc()), "updated_at": iso(now_utc())}
    await db.projects.insert_one(p)
    return {k: v for k, v in p.items() if k != "_id"}

@api.get("/projects")
async def list_projects(user=Depends(get_current_user)):
    projects = await db.projects.find({"user_id": user["id"]}, {"_id": 0}).sort("updated_at", -1).to_list(100)
    for p in projects:
        p["asset_count"] = await db.generations.count_documents({"user_id": user["id"], "project_id": p["id"], "status": "completed"})
    return projects

@api.get("/projects/{pid}")
async def get_project(pid: str, user=Depends(get_current_user)):
    p = await db.projects.find_one({"id": pid, "user_id": user["id"]}, {"_id": 0})
    if not p: raise HTTPException(404)
    p["generations"] = await db.generations.find({"user_id": user["id"], "project_id": pid}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return p

@api.patch("/projects/{pid}")
async def update_project(pid: str, body: Dict[str, Any], user=Depends(get_current_user)):
    body["updated_at"] = iso(now_utc())
    await db.projects.update_one({"id": pid, "user_id": user["id"]}, {"$set": body})
    return await db.projects.find_one({"id": pid, "user_id": user["id"]}, {"_id": 0})

@api.delete("/projects/{pid}")
async def delete_project(pid: str, user=Depends(get_current_user)):
    await db.projects.delete_one({"id": pid, "user_id": user["id"]})
    return {"ok": True}

@api.post("/projects/{pid}/duplicate")
async def duplicate_project(pid: str, user=Depends(get_current_user)):
    orig = await db.projects.find_one({"id": pid, "user_id": user["id"]})
    if not orig: raise HTTPException(404)
    new_p = {"id": str(uuid.uuid4()), "user_id": user["id"],
             "name": orig["name"] + " (copy)", "description": orig.get("description", ""),
             "thumbnail": orig.get("thumbnail"),
             "created_at": iso(now_utc()), "updated_at": iso(now_utc())}
    await db.projects.insert_one(new_p)
    return {k: v for k, v in new_p.items() if k != "_id"}

# ---------- Transactions ----------
@api.get("/transactions")
async def list_transactions(user=Depends(get_current_user), limit: int = 100):
    return await db.transactions.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(limit)

# ---------- Payments (Stripe test mock) ----------
@api.post("/billing/buy-credits")
async def buy_credits(body: BuyCreditsIn, user=Depends(get_current_user)):
    pack = PACK_PRICES.get(body.pack)
    if not pack: raise HTTPException(status_code=400, detail="Unknown pack")
    # In real flow, create Stripe checkout session. For MVP mock: instant credit.
    pay_id = str(uuid.uuid4())
    await db.payments.insert_one({
        "id": pay_id, "user_id": user["id"], "type": "credit_pack", "pack": body.pack,
        "amount": pack["price"], "credits": pack["credits"], "status": "completed",
        "created_at": iso(now_utc()),
    })
    await add_transaction(user["id"], pack["credits"], "purchase", f"pack-{body.pack}", pay_id, f"Bought {pack['credits']} credits")
    return {"ok": True, "payment_id": pay_id, "credits_added": pack["credits"]}

@api.post("/billing/subscribe")
async def subscribe(body: SubscribeIn, user=Depends(get_current_user)):
    plan = PLANS.get(body.plan)
    if not plan: raise HTTPException(status_code=400, detail="Unknown plan")
    pay_id = str(uuid.uuid4())
    end = now_utc() + timedelta(days=30)
    await db.payments.insert_one({
        "id": pay_id, "user_id": user["id"], "type": "subscription", "plan": body.plan,
        "amount": plan["price"], "credits": plan["credits"], "status": "completed",
        "created_at": iso(now_utc()),
    })
    await db.users.update_one({"id": user["id"]}, {"$set": {"subscription": {"plan": body.plan, "renews_at": iso(end)}}})
    await add_transaction(user["id"], plan["credits"], "purchase", f"sub-{body.plan}", pay_id, f"Subscribed to {body.plan}")
    return {"ok": True, "payment_id": pay_id, "credits_added": plan["credits"]}

@api.get("/billing/config")
async def billing_config():
    stripe_integ = await get_integration("stripe")
    return {"packs": PACK_PRICES, "plans": PLANS, "costs": CREDIT_COSTS, "daily_limits": DAILY_LIMITS,
            "stripe_enabled": bool(stripe_integ.get("enabled") and await integration_key("stripe")),
            "stripe_publishable_key": stripe_integ.get("publishable_key") or "",
            "stripe_mode": stripe_integ.get("mode", "test")}

@api.get("/config/public")
async def public_config():
    recap = await get_integration("recaptcha")
    stripe_i = await get_integration("stripe")
    return {
        "recaptcha_enabled": bool(recap.get("enabled") and await integration_key("recaptcha")),
        "recaptcha_site_key": recap.get("site_key") or "",
        "stripe_enabled": bool(stripe_i.get("enabled") and await integration_key("stripe")),
        "stripe_publishable_key": stripe_i.get("publishable_key") or "",
        "stripe_mode": stripe_i.get("mode", "test"),
        "mock_generation": is_mock_mode(),
    }

class CheckoutIn(BaseModel):
    kind: str
    identifier: str
    origin_url: str

@api.post("/billing/checkout")
async def stripe_checkout(body: CheckoutIn, request: Request, user=Depends(get_current_user)):
    """Create a Stripe Checkout Session (test-mode safe). Amount is server-side only."""
    integ = await get_integration("stripe")
    api_key = await integration_key("stripe")
    # If Stripe integration not enabled OR no key at all, fall back to instant-grant mock
    if not (integ.get("enabled") and api_key):
        if body.kind == "pack":
            r = await buy_credits(BuyCreditsIn(pack=body.identifier), user)
            return {"ok": True, "mock": True, **r}
        r = await subscribe(SubscribeIn(plan=body.identifier), user)
        return {"ok": True, "mock": True, **r}

    # Real Stripe (test-mode) via emergentintegrations
    from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest

    # Server-side pricing lookup (never trust frontend)
    if body.kind == "pack":
        pack = PACK_PRICES.get(body.identifier)
        if not pack: raise HTTPException(400, "Unknown pack")
        amount = float(pack["price"]); credits = pack["credits"]
        product_label = f"Toonora AI · {credits} credits"
    else:
        plan = PLANS.get(body.identifier)
        if not plan: raise HTTPException(400, "Unknown plan")
        amount = float(plan["price"]); credits = plan["credits"]
        product_label = f"Toonora AI · {body.identifier.title()} Plan"

    origin = body.origin_url.rstrip("/")
    success_url = f"{origin}/credits?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/credits?canceled=1"
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"

    try:
        sc = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
        req = CheckoutSessionRequest(
            amount=amount, currency="usd",
            success_url=success_url, cancel_url=cancel_url,
            metadata={
                "user_id": user["id"], "kind": body.kind,
                "identifier": body.identifier, "credits": str(credits),
                "product": product_label,
            },
        )
        session = await sc.create_checkout_session(req)
    except Exception as e:
        logger.exception("Stripe checkout error")
        raise HTTPException(500, f"Stripe error: {e}")

    # Create pending payment_transaction BEFORE returning URL
    await db.payment_transactions.insert_one({
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "user_id": user["id"],
        "email": user["email"],
        "kind": body.kind,
        "identifier": body.identifier,
        "amount": amount,
        "currency": "usd",
        "credits": credits,
        "status": "initiated",
        "payment_status": "unpaid",
        "granted": False,
        "metadata": {"product": product_label},
        "created_at": iso(now_utc()),
        "updated_at": iso(now_utc()),
    })
    return {"ok": True, "checkout_url": session.url, "session_id": session.session_id}

@api.get("/billing/checkout/status/{session_id}")
async def stripe_checkout_status(session_id: str, user=Depends(get_current_user)):
    """Poll Stripe for the checkout status. Grants credits at most once per session_id."""
    api_key = await integration_key("stripe")
    if not api_key:
        raise HTTPException(400, "Stripe not configured")
    tx = await db.payment_transactions.find_one({"session_id": session_id, "user_id": user["id"]}, {"_id": 0})
    if not tx:
        raise HTTPException(404, "Session not found for user")
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    sc = StripeCheckout(api_key=api_key, webhook_url="")
    try:
        st = await sc.get_checkout_status(session_id)
    except Exception as e:
        logger.exception("Stripe status error")
        raise HTTPException(500, f"Stripe status error: {e}")

    await db.payment_transactions.update_one(
        {"session_id": session_id},
        {"$set": {"status": st.status, "payment_status": st.payment_status, "updated_at": iso(now_utc())}}
    )
    # Idempotent credit grant
    if st.payment_status == "paid" and not tx.get("granted"):
        credits = int(tx.get("credits") or 0); kind = tx.get("kind"); identifier = tx.get("identifier")
        pay_id = str(uuid.uuid4())
        await db.payments.insert_one({
            "id": pay_id, "user_id": user["id"], "type": kind,
            "amount": tx.get("amount", 0), "credits": credits,
            "status": "completed", "stripe_session_id": session_id,
            ("plan" if kind == "subscription" else "pack"): identifier,
            "created_at": iso(now_utc()),
        })
        await add_transaction(user["id"], credits, "purchase", f"stripe-{kind}-{identifier}", pay_id, f"Stripe {kind}")
        if kind == "subscription":
            end = now_utc() + timedelta(days=30)
            await db.users.update_one({"id": user["id"]}, {"$set": {"subscription": {"plan": identifier, "renews_at": iso(end)}}})
        await db.payment_transactions.update_one(
            {"session_id": session_id}, {"$set": {"granted": True, "granted_at": iso(now_utc())}}
        )
    return {
        "session_id": session_id,
        "status": st.status,
        "payment_status": st.payment_status,
        "amount_total": st.amount_total,
        "currency": st.currency,
        "credits": tx.get("credits"),
        "granted": tx.get("granted") or st.payment_status == "paid",
    }

@api.post("/webhook/stripe")
@api.post("/billing/webhook")
async def stripe_webhook(request: Request, stripe_signature: str = Header(None, alias="Stripe-Signature")):
    """Stripe webhook — verifies signature and grants credits idempotently."""
    api_key = await integration_key("stripe")
    payload = await request.body()
    if not api_key:
        # Nothing configured; accept but ignore
        return {"received": True, "ignored": "stripe not configured"}
    from emergentintegrations.payments.stripe.checkout import StripeCheckout
    sc = StripeCheckout(api_key=api_key, webhook_url="")
    try:
        evt = await sc.handle_webhook(payload, stripe_signature)
    except Exception as e:
        logger.exception("Webhook verify failed")
        raise HTTPException(400, f"Invalid webhook: {e}")

    if evt.event_type == "checkout.session.completed" and evt.payment_status == "paid":
        meta = evt.metadata or {}
        user_id = meta.get("user_id"); credits = int(meta.get("credits") or 0)
        kind = meta.get("kind"); identifier = meta.get("identifier")
        if user_id and credits:
            tx = await db.payment_transactions.find_one({"session_id": evt.session_id})
            if tx and tx.get("granted"):
                return {"received": True, "duplicate": True}
            pay_id = str(uuid.uuid4())
            doc = {"id": pay_id, "user_id": user_id, "type": kind,
                   "amount": (tx or {}).get("amount", 0), "credits": credits,
                   "status": "completed", "stripe_session_id": evt.session_id,
                   "created_at": iso(now_utc())}
            doc["plan" if kind == "subscription" else "pack"] = identifier
            await db.payments.insert_one(doc)
            await add_transaction(user_id, credits, "purchase", f"stripe-{kind}-{identifier}", pay_id, f"Stripe {kind}")
            if kind == "subscription":
                end = now_utc() + timedelta(days=30)
                await db.users.update_one({"id": user_id}, {"$set": {"subscription": {"plan": identifier, "renews_at": iso(end)}}})
            if tx:
                await db.payment_transactions.update_one(
                    {"session_id": evt.session_id},
                    {"$set": {"granted": True, "granted_at": iso(now_utc()), "status": "complete", "payment_status": "paid"}}
                )
    return {"received": True}

# ---------- Storyboard MP4 Export ----------
@api.post("/storyboards/{sb_id}/export")
async def export_storyboard(sb_id: str, user=Depends(get_current_user)):
    integ = await get_integration("ffmpeg_export")
    if not integ.get("enabled"):
        raise HTTPException(status_code=400, detail="MP4 export is disabled. Enable it in Admin → Integrations once your scene clips are ready.")
    sb = await db.storyboards.find_one({"id": sb_id, "user_id": user["id"]})
    if not sb: raise HTTPException(404, "Storyboard not found")
    scenes = sorted(sb.get("scenes", []), key=lambda s: s.get("order", 0))
    missing = [s.get("title","?") for s in scenes if not s.get("video_url")]
    if missing:
        raise HTTPException(400, f"Cannot export: {len(missing)} scene(s) missing video clips. Animate all scenes first.")
    ffmpeg_path = integ.get("ffmpeg_path", "/usr/bin/ffmpeg")
    import shutil, tempfile, subprocess
    if not (shutil.which(ffmpeg_path) or os.path.exists(ffmpeg_path)):
        raise HTTPException(500, f"ffmpeg not found at {ffmpeg_path}.")
    export_dir = Path("/tmp/toonora_exports"); export_dir.mkdir(exist_ok=True)
    out_path = export_dir / f"{sb_id}.mp4"
    try:
        import httpx
        with tempfile.TemporaryDirectory() as td:
            local = []
            async with httpx.AsyncClient(timeout=60) as hc:
                for i, s in enumerate(scenes):
                    r = await hc.get(s["video_url"]); r.raise_for_status()
                    clip = Path(td) / f"clip_{i}.mp4"; clip.write_bytes(r.content); local.append(clip)
            list_file = Path(td) / "list.txt"
            list_file.write_text("\n".join(f"file '{c}'" for c in local))
            proc = await asyncio.to_thread(subprocess.run,
                [ffmpeg_path, "-y", "-f", "concat", "-safe", "0", "-i", str(list_file),
                 "-c", "copy", str(out_path)], capture_output=True, timeout=180)
            if proc.returncode != 0:
                raise HTTPException(500, f"ffmpeg failed: {proc.stderr.decode()[:300]}")
        return {"ok": True, "download_url": f"/api/storyboards/{sb_id}/download", "scene_count": len(scenes)}
    except HTTPException: raise
    except Exception as e:
        logger.exception("Export error")
        raise HTTPException(500, f"Export failed: {e}")

@api.get("/storyboards/{sb_id}/download")
async def download_storyboard(sb_id: str, user=Depends(get_current_user)):
    from fastapi.responses import FileResponse
    p = Path(f"/tmp/toonora_exports/{sb_id}.mp4")
    if not p.exists(): raise HTTPException(404, "Not exported yet")
    return FileResponse(p, media_type="video/mp4", filename=f"toonora-{sb_id}.mp4")

# ---------- Integration Settings ----------
INTEGRATIONS_DEFAULT = {
    "resend": {"enabled": False, "api_key_enc": "", "from_email": RESEND_FROM_ENV, "label": "Resend (Email Delivery)"},
    "fal": {"enabled": bool(FAL_KEY), "api_key_enc": encrypt_secret(FAL_KEY) if FAL_KEY else "", "label": "fal.ai (Image/Video Generation)"},
    "stripe": {"enabled": False, "api_key_enc": "", "publishable_key": "", "webhook_secret_enc": "", "label": "Stripe (Payments — Test Mode)", "mode": "test"},
    "recaptcha": {"enabled": False, "api_key_enc": "", "site_key": "", "label": "Google reCAPTCHA v2"},
    "ffmpeg_export": {"enabled": False, "api_key_enc": "", "label": "MP4 Export (ffmpeg)", "ffmpeg_path": os.environ.get('FFMPEG_PATH', '/usr/bin/ffmpeg')},
}

async def get_integration(name: str) -> Dict[str, Any]:
    doc = await db.integrations.find_one({"name": name}, {"_id": 0})
    if doc: return doc
    default = INTEGRATIONS_DEFAULT.get(name, {}).copy()
    default["name"] = name
    await db.integrations.insert_one(default.copy())
    return default

async def integration_key(name: str) -> str:
    """Return decrypted API key: DB first, env fallback."""
    integ = await get_integration(name)
    if integ.get("api_key_enc"):
        k = decrypt_secret(integ["api_key_enc"])
        if k: return k
    env_map = {
        "resend": RESEND_API_KEY_ENV,
        "fal": FAL_KEY,
        "stripe": os.environ.get('STRIPE_API_KEY', '').strip(),
    }
    return env_map.get(name, "")

async def is_integration_enabled(name: str) -> bool:
    integ = await get_integration(name)
    return bool(integ.get("enabled")) and bool(await integration_key(name) or name in ("stripe", "ffmpeg_export"))

# ---------- Email delivery (Resend) ----------
async def send_email(to: str, subject: str, html: str) -> bool:
    """Send email via Resend if enabled + key configured. Otherwise log to console (dev fallback)."""
    integ = await get_integration("resend")
    api_key = await integration_key("resend")
    from_email = integ.get("from_email") or RESEND_FROM_ENV
    if not integ.get("enabled") or not api_key:
        logger.info(f"[EMAIL DEV FALLBACK] To={to} Subject={subject}\n{html}")
        return False
    try:
        import resend
        resend.api_key = api_key
        await asyncio.to_thread(resend.Emails.send, {"from": from_email, "to": [to], "subject": subject, "html": html})
        logger.info(f"[EMAIL SENT] To={to} Subject={subject}")
        return True
    except Exception as e:
        logger.exception(f"Resend send failed: {e}")
        return False

def verify_email_html(code: str, name: str) -> str:
    return f"""<div style="font-family:Manrope,sans-serif;background:#0A0A0B;color:#EDEDED;padding:40px;border-radius:12px;max-width:520px;margin:auto">
    <h1 style="font-family:'Cabinet Grotesk',sans-serif;color:#FA5252">Welcome to Toonora AI</h1>
    <p>Hi {name},</p><p>Your verification code is:</p>
    <div style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#FBBF24;padding:16px;background:#121214;border-radius:8px;text-align:center;font-family:monospace">{code}</div>
    <p style="color:#A1A1AA;font-size:14px;margin-top:24px">This code expires in 30 minutes. Your 3-day free trial with 100 credits starts once verified.</p>
    </div>"""

def reset_email_html(code: str) -> str:
    return f"""<div style="font-family:Manrope,sans-serif;background:#0A0A0B;color:#EDEDED;padding:40px;border-radius:12px;max-width:520px;margin:auto">
    <h1 style="font-family:'Cabinet Grotesk',sans-serif;color:#FA5252">Reset your password</h1>
    <p>Use this code to reset your Toonora AI password:</p>
    <div style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#FBBF24;padding:16px;background:#121214;border-radius:8px;text-align:center;font-family:monospace">{code}</div>
    <p style="color:#A1A1AA;font-size:14px;margin-top:24px">Ignore this email if you didn't request a reset.</p>
    </div>"""

class IntegrationUpdate(BaseModel):
    enabled: Optional[bool] = None
    api_key: Optional[str] = None  # plain text; will be encrypted server-side
    from_email: Optional[str] = None
    site_key: Optional[str] = None       # public reCAPTCHA site key
    publishable_key: Optional[str] = None  # public Stripe pk
    webhook_secret: Optional[str] = None   # Stripe webhook secret (encrypted)
    mode: Optional[str] = None             # stripe test/live

# ---------- reCAPTCHA verification ----------
async def verify_captcha(token: Optional[str], remote_ip: Optional[str] = None) -> bool:
    integ = await get_integration("recaptcha")
    if not integ.get("enabled"):
        return True  # safe fallback: not required
    secret = await integration_key("recaptcha")
    if not secret:
        logger.warning("reCAPTCHA enabled but no secret configured; allowing")
        return True
    if not token:
        return False
    try:
        import httpx
        async with httpx.AsyncClient(timeout=10) as hc:
            r = await hc.post("https://www.google.com/recaptcha/api/siteverify",
                              data={"secret": secret, "response": token, "remoteip": remote_ip or ""})
            data = r.json()
            return bool(data.get("success"))
    except Exception:
        logger.exception("captcha verify error")
        return False

# ---------- Admin ----------
@api.get("/admin/stats")
async def admin_stats(admin=Depends(get_admin)):
    total_users = await db.users.count_documents({})
    verified = await db.users.count_documents({"email_verified": True})
    active_trials = 0
    expired_trials = 0
    async for u in db.users.find({"trial_end": {"$ne": None}}, {"trial_end": 1}):
        try:
            end = datetime.fromisoformat(u["trial_end"])
            if end > now_utc(): active_trials += 1
            else: expired_trials += 1
        except: pass
    total_gens = await db.generations.count_documents({})
    total_payments = await db.payments.count_documents({})
    txs = await db.transactions.find({"delta": {"$lt": 0}}).to_list(10000)
    credits_used = -sum(t["delta"] for t in txs)
    return {"total_users": total_users, "verified_users": verified,
            "active_trials": active_trials, "expired_trials": expired_trials,
            "total_generations": total_gens, "total_payments": total_payments,
            "total_credits_used": credits_used}

@api.get("/admin/users")
async def admin_users(admin=Depends(get_admin), q: str = ""):
    filt = {}
    if q: filt = {"email": {"$regex": q, "$options": "i"}}
    users = await db.users.find(filt, {"_id": 0, "password_hash": 0, "verification_code": 0, "reset_code": 0}).to_list(500)
    return users

@api.post("/admin/users/credits")
async def admin_adjust_credits(body: AdminCreditsIn, admin=Depends(get_admin)):
    user = await db.users.find_one({"id": body.user_id})
    if not user: raise HTTPException(404)
    await add_transaction(body.user_id, body.delta, "admin", "admin-adjust", None, body.reason)
    return {"ok": True}

@api.post("/admin/users/ban")
async def admin_ban(body: AdminBanIn, admin=Depends(get_admin)):
    await db.users.update_one({"id": body.user_id}, {"$set": {"banned": body.banned}})
    return {"ok": True}

@api.get("/admin/logs")
async def admin_logs(admin=Depends(get_admin)):
    gens = await db.generations.find({}, {"_id": 0}).sort("created_at", -1).limit(100).to_list(100)
    pays = await db.payments.find({}, {"_id": 0}).sort("created_at", -1).limit(100).to_list(100)
    return {"generations": gens, "payments": pays}

# ---------- Admin: Integration Settings ----------
@api.get("/admin/settings")
async def admin_get_settings(admin=Depends(get_admin)):
    """List all integrations with masked keys and connection status."""
    result = []
    for name in INTEGRATIONS_DEFAULT.keys():
        integ = await get_integration(name)
        key = await integration_key(name)
        env_map = {"resend": bool(RESEND_API_KEY_ENV), "fal": bool(FAL_KEY), "stripe": bool(os.environ.get('STRIPE_API_KEY'))}
        result.append({
            "name": name,
            "label": integ.get("label", name),
            "enabled": bool(integ.get("enabled")),
            "has_key": bool(key),
            "masked_key": mask_secret(key),
            "from_key_source": "database" if integ.get("api_key_enc") else ("environment" if env_map.get(name) else "none"),
            "from_email": integ.get("from_email"),
            "site_key": integ.get("site_key"),
            "publishable_key": integ.get("publishable_key"),
            "has_webhook_secret": bool(integ.get("webhook_secret_enc")),
            "mode": integ.get("mode"),
            "ffmpeg_path": integ.get("ffmpeg_path"),
            "env_fallback_available": env_map.get(name, False),
        })
    return result

@api.put("/admin/settings/{name}")
async def admin_update_setting(name: str, body: IntegrationUpdate, admin=Depends(get_admin)):
    if name not in INTEGRATIONS_DEFAULT:
        raise HTTPException(status_code=404, detail="Unknown integration")
    integ = await get_integration(name)
    updates = {}
    if body.enabled is not None:
        updates["enabled"] = body.enabled
    if body.api_key is not None and body.api_key.strip():
        updates["api_key_enc"] = encrypt_secret(body.api_key.strip())
    if body.from_email is not None:
        updates["from_email"] = body.from_email.strip()
    if updates:
        await db.integrations.update_one({"name": name}, {"$set": updates}, upsert=True)
    return {"ok": True}

@api.post("/admin/settings/{name}/test")
async def admin_test_integration(name: str, admin=Depends(get_admin)):
    """Send a test email or ping the integration to verify credentials."""
    if name == "resend":
        integ = await get_integration("resend")
        api_key = await integration_key("resend")
        if not api_key:
            return {"ok": False, "message": "No API key configured"}
        try:
            import resend
            resend.api_key = api_key
            from_email = integ.get("from_email") or RESEND_FROM_ENV
            await asyncio.to_thread(resend.Emails.send, {
                "from": from_email, "to": [admin["email"]],
                "subject": "Toonora AI · Resend test",
                "html": "<p>This is a test email from your Toonora AI admin settings. If you see this, Resend is configured correctly.</p>"
            })
            return {"ok": True, "message": f"Test email sent to {admin['email']}"}
        except Exception as e:
            return {"ok": False, "message": str(e)}
    if name == "fal":
        key = await integration_key("fal")
        return {"ok": bool(key), "message": "Key present" if key else "No key configured"}
    return {"ok": True, "message": "No test available for this integration"}

@api.delete("/admin/settings/{name}/key")
async def admin_clear_key(name: str, admin=Depends(get_admin)):
    await db.integrations.update_one({"name": name}, {"$set": {"api_key_enc": ""}})
    return {"ok": True}

# ---------- Seed ----------
@api.post("/seed")
async def seed_data():
    if await db.users.find_one({"email": "demo@toonora.ai"}):
        return {"ok": True, "message": "Already seeded"}
    # Demo user
    demo_id = str(uuid.uuid4())
    trial_start = now_utc(); trial_end = trial_start + timedelta(days=3)
    demo = {
        "id": demo_id, "email": "demo@toonora.ai", "display_name": "Demo Creator",
        "password_hash": hash_pw("demo1234"), "email_verified": True,
        "credits": 250, "trial_start": iso(trial_start), "trial_end": iso(trial_end),
        "trial_used": True, "is_admin": False, "banned": False,
        "subscription": None, "google_sub": None, "created_at": iso(now_utc()),
    }
    admin_id = str(uuid.uuid4())
    admin = {**demo, "id": admin_id, "email": "admin@toonora.ai",
             "display_name": "Admin", "password_hash": hash_pw("admin1234"),
             "is_admin": True, "credits": 9999}
    await db.users.insert_many([demo, admin])

    # Sample projects
    proj_names = ["Jungle Adventure", "Moonlight Village", "Magic School Story"]
    thumbs = [MOCK_IMAGES[0], MOCK_IMAGES[1], MOCK_IMAGES[2]]
    for name, thumb in zip(proj_names, thumbs):
        pid = str(uuid.uuid4())
        await db.projects.insert_one({
            "id": pid, "user_id": demo_id, "name": name,
            "description": f"A sample {name.lower()} project",
            "thumbnail": thumb,
            "created_at": iso(now_utc()), "updated_at": iso(now_utc())
        })
        # sample generations
        await db.generations.insert_one({
            "id": str(uuid.uuid4()), "user_id": demo_id, "project_id": pid,
            "type": "image", "mode": "text-to-image", "prompt": f"{name} magical scene",
            "style": "cinematic", "aspect_ratio": "16:9", "count": 1, "quality": "high",
            "status": "completed", "outputs": [{"id": str(uuid.uuid4()), "url": thumb, "provider": "mock"}],
            "credits_used": 0, "created_at": iso(now_utc()), "provider": "mock"
        })

    # Transactions
    for delta, feat in [(100, "trial-grant"), (-2, "image-to-image"), (-10, "text-to-video-8")]:
        await db.transactions.insert_one({
            "id": str(uuid.uuid4()), "user_id": demo_id, "delta": delta,
            "type": "credit" if delta > 0 else "debit", "feature": feat,
            "generation_id": None, "balance_after": demo["credits"], "note": "",
            "created_at": iso(now_utc())
        })
    return {"ok": True, "message": "Seeded demo@toonora.ai / demo1234 and admin@toonora.ai / admin1234"}

# ---------- Mount ----------
app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"], allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    # Auto-seed on startup
    try:
        exists = await db.users.find_one({"email": "demo@toonora.ai"})
        if not exists:
            await seed_data()
            logger.info("Auto-seeded demo data")
    except Exception as e:
        logger.exception(f"Startup seed failed: {e}")

@app.on_event("shutdown")
async def shutdown():
    client.close()
