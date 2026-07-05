"""Runtime configuration and constants."""
import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent.parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
FAL_KEY = os.environ.get("FAL_KEY", "").strip()
RESEND_API_KEY_ENV = os.environ.get("RESEND_API_KEY", "").strip()
RESEND_FROM_ENV = os.environ.get("RESEND_FROM_EMAIL", "onboarding@resend.dev").strip()
STRIPE_API_KEY_ENV = os.environ.get("STRIPE_API_KEY", "").strip()
FFMPEG_PATH_ENV = os.environ.get("FFMPEG_PATH", "/usr/bin/ffmpeg")
SETTINGS_ENC_KEY = os.environ.get("SETTINGS_ENCRYPTION_KEY", "toonora-settings-encryption-key-32b")
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*").split(",")

# ---------- Pricing / limits ----------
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
PACK_PRICES = {
    "100": {"credits": 100, "price": 9.99},
    "500": {"credits": 500, "price": 39.99},
    "1500": {"credits": 1500, "price": 99.99},
}
PLANS = {
    "starter": {"credits": 300, "price": 12},
    "creator": {"credits": 1000, "price": 29},
    "studio": {"credits": 3000, "price": 79},
}
DAILY_LIMITS = {"text-to-image": 10, "storyboard": 3, "prompt-enhance": 20}

# ---------- Mock assets ----------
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
