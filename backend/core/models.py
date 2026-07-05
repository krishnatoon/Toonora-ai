"""Pydantic input models."""
from typing import Optional, Dict, Any
from pydantic import BaseModel, EmailStr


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
    source_image_url: Optional[str] = None


class VideoGenIn(BaseModel):
    prompt: str
    negative_prompt: Optional[str] = ""
    style: str = "cinematic"
    camera: str = "static"
    duration: int = 8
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
    target: str = "image"


class BuyCreditsIn(BaseModel):
    pack: str


class SubscribeIn(BaseModel):
    plan: str


class CheckoutIn(BaseModel):
    kind: str
    identifier: str
    origin_url: str


class AdminCreditsIn(BaseModel):
    user_id: str
    delta: int
    reason: str = "admin adjustment"


class AdminBanIn(BaseModel):
    user_id: str
    banned: bool


class IntegrationUpdate(BaseModel):
    enabled: Optional[bool] = None
    api_key: Optional[str] = None
    from_email: Optional[str] = None
    site_key: Optional[str] = None
    publishable_key: Optional[str] = None
    webhook_secret: Optional[str] = None
    mode: Optional[str] = None
