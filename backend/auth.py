import os
import secrets
import jwt

from datetime import datetime, timedelta, timezone
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pwdlib import PasswordHash


# ==========================================
# 1. AUTHENTICATION CONFIGURATION
# ==========================================

SECRET_KEY = os.environ["ECOTRACK_SECRET_KEY"]

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 60

ADMIN_USERNAME = os.getenv("ECOTRACK_ADMIN_USERNAME", "admin")

ADMIN_PASSWORD = os.environ["ECOTRACK_ADMIN_PASSWORD"]


# ==========================================
# 2. PASSWORD HASHING
# ==========================================

password_hash = PasswordHash.recommended()

ADMIN_PASSWORD_HASH = password_hash.hash(ADMIN_PASSWORD)

security = HTTPBearer(auto_error=False)


# ==========================================
# 3. VERIFY ADMIN CREDENTIALS
# ==========================================

def authenticate_admin(username, password):

    username_valid = secrets.compare_digest(
        username.encode("utf-8"),
        ADMIN_USERNAME.encode("utf-8")
    )

    password_valid = password_hash.verify(
        password,
        ADMIN_PASSWORD_HASH
    )

    return username_valid and password_valid


# ==========================================
# 4. CREATE JWT ACCESS TOKEN
# ==========================================

def create_access_token(username):

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": username,
        "role": "admin",
        "exp": expire
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token


# ==========================================
# 5. VERIFY ADMIN TOKEN
# ==========================================

def verify_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):

    if credentials is None:

        raise HTTPException(
            status_code=401,
            detail="Administrator login required",
            headers={"WWW-Authenticate": "Bearer"}
        )

    try:

        payload = jwt.decode(
            credentials.credentials,
            SECRET_KEY,
            algorithms=[ALGORITHM],
            options={"require": ["exp", "sub", "role"]}
        )

        if (
            payload.get("role") != "admin"
            or payload.get("sub") != ADMIN_USERNAME
        ):

            raise HTTPException(
                status_code=403,
                detail="Administrator access required"
            )

        return payload

    except jwt.ExpiredSignatureError:

        raise HTTPException(
            status_code=401,
            detail="Session expired. Please login again."
        )

    except jwt.InvalidTokenError:

        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token"
        )