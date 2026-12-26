from datetime import datetime, timedelta, timezone
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, VerificationError

from .config import settings

_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except (VerifyMismatchError, VerificationError):
        return False


def create_access_token(subject: str) -> tuple[str, int]:
    minutes = max(5, min(settings.access_token_minutes, 30))
    now = datetime.now(timezone.utc)
    expires = now + timedelta(minutes=minutes)
    token = jwt.encode(
        {"sub": subject, "iss": settings.jwt_issuer, "iat": now,
         "exp": expires, "type": "access"},
        settings.jwt_secret, algorithm="HS256"
    )
    return token, minutes * 60


def decode_access_token(token: str) -> str:
    payload = jwt.decode(
        token, settings.jwt_secret, algorithms=["HS256"],
        issuer=settings.jwt_issuer, options={"require": ["sub", "exp", "iat", "iss"]}
    )
    if payload.get("type") != "access":
        raise jwt.InvalidTokenError("Wrong token type")
    return str(payload["sub"])
