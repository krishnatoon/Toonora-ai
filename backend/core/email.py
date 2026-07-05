"""Transactional email delivery via Resend with dev-log fallback."""
import asyncio

from .config import RESEND_FROM_ENV
from .db import logger
from .integrations import get_integration, integration_key


async def send_email(to: str, subject: str, html: str) -> bool:
    integ = await get_integration("resend")
    api_key = await integration_key("resend")
    from_email = integ.get("from_email") or RESEND_FROM_ENV
    if not integ.get("enabled") or not api_key:
        logger.info(f"[EMAIL DEV FALLBACK] To={to} Subject={subject}\n{html}")
        return False
    try:
        import resend  # type: ignore
        resend.api_key = api_key
        await asyncio.to_thread(
            resend.Emails.send,
            {"from": from_email, "to": [to], "subject": subject, "html": html},
        )
        logger.info(f"[EMAIL SENT] To={to} Subject={subject}")
        return True
    except Exception as e:
        logger.exception(f"Resend send failed: {e}")
        return False


def verify_email_html(code: str, name: str) -> str:
    return (
        f"""<div style="font-family:Manrope,sans-serif;background:#0A0A0B;color:#EDEDED;padding:40px;border-radius:12px;max-width:520px;margin:auto">
    <h1 style="font-family:'Cabinet Grotesk',sans-serif;color:#FA5252">Welcome to Toonora AI</h1>
    <p>Hi {name},</p><p>Your verification code is:</p>
    <div style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#FBBF24;padding:16px;background:#121214;border-radius:8px;text-align:center;font-family:monospace">{code}</div>
    <p style="color:#A1A1AA;font-size:14px;margin-top:24px">This code expires in 30 minutes. Your 3-day free trial with 100 credits starts once verified.</p>
    </div>"""
    )


def reset_email_html(code: str) -> str:
    return (
        f"""<div style="font-family:Manrope,sans-serif;background:#0A0A0B;color:#EDEDED;padding:40px;border-radius:12px;max-width:520px;margin:auto">
    <h1 style="font-family:'Cabinet Grotesk',sans-serif;color:#FA5252">Reset your password</h1>
    <p>Use this code to reset your Toonora AI password:</p>
    <div style="font-size:32px;letter-spacing:8px;font-weight:bold;color:#FBBF24;padding:16px;background:#121214;border-radius:8px;text-align:center;font-family:monospace">{code}</div>
    <p style="color:#A1A1AA;font-size:14px;margin-top:24px">Ignore this email if you didn't request a reset.</p>
    </div>"""
    )
