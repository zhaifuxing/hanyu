from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sqlalchemy import create_engine, text
import hashlib
import os
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DATABASE_URL = os.getenv("DATABASE_URL")
DEFAULT_INVITE_CODE = os.getenv("DEFAULT_INVITE_CODE", "KANATARA-2025")

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=3600,
    pool_size=5,
    max_overflow=10,
    echo=False
)

app = FastAPI()

class RegisterForm(BaseModel):
    email: str
    password: str
    invite_code: str | None = None
    inviteCode: str | None = None
    role: str | None = None

def hash_password(password: str) -> str:
    """对密码进行 SHA-256 哈希"""
    return hashlib.sha256(password.encode()).hexdigest()


def normalize_role(role: str | None) -> str:
    """将角色标准化为数据库支持的枚举值"""
    normalized = (role or "STUDENT").strip().upper()
    allowed_roles = {"STUDENT", "TEACHER", "CREATOR"}
    if normalized not in allowed_roles:
        raise HTTPException(status_code=400, detail="Invalid role")
    return normalized


def ensure_users_role_column(conn):
    """兼容旧库：若 users 表缺少 role 列则补齐"""
    role_column_exists = conn.execute(
        text(
            """
            SELECT COUNT(*) AS count
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE()
              AND TABLE_NAME = 'users'
              AND COLUMN_NAME = 'role'
            """
        )
    ).scalar()

    if role_column_exists:
        return

    conn.execute(
        text(
            """
            ALTER TABLE users
            ADD COLUMN role ENUM('STUDENT', 'TEACHER', 'CREATOR') NOT NULL DEFAULT 'STUDENT' AFTER password
            """
        )
    )


def ensure_schema(conn=None):
    """确保注册/登录所需的核心表存在"""
    statements = [
        """
        CREATE TABLE IF NOT EXISTS invite_codes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            code VARCHAR(255) NOT NULL UNIQUE,
            isActive TINYINT(1) NOT NULL DEFAULT 1,
            createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """,
        """
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            email VARCHAR(255) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            role ENUM('STUDENT', 'TEACHER', 'CREATOR') NOT NULL DEFAULT 'STUDENT',
            inviteCodeId INT NOT NULL,
            createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_users_inviteCodeId (inviteCodeId),
            CONSTRAINT fk_users_invite_code FOREIGN KEY (inviteCodeId)
                REFERENCES invite_codes(id)
                ON UPDATE CASCADE
                ON DELETE RESTRICT
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        """
    ]

    if conn is not None:
        for sql in statements:
            conn.execute(text(sql))
        ensure_users_role_column(conn)
        return

    with engine.begin() as local_conn:
        for sql in statements:
            local_conn.execute(text(sql))
        ensure_users_role_column(local_conn)

@app.on_event("startup")
def on_startup():
    """容器启动时先尝试建表，失败时由请求路径重试"""
    try:
        ensure_schema()
        logger.info("Database schema is ready")
    except Exception as e:
        logger.warning(f"Schema init skipped at startup, will retry later: {e}")

def get_or_create_default_invite_code(conn):
    """获取或创建默认邀请码"""
    # 先查找是否存在默认邀请码
    result = conn.execute(
        text("SELECT id FROM invite_codes WHERE code=:code LIMIT 1"),
        {"code": DEFAULT_INVITE_CODE}
    ).fetchone()
    
    if result:
        return result.id
    
    # 如果不存在，创建一个
    logger.info(f"Creating default invite code: {DEFAULT_INVITE_CODE}")
    conn.execute(
        text(
            "INSERT INTO invite_codes (code, isActive, createdAt) VALUES (:code, 1, NOW())"
        ),
        {"code": DEFAULT_INVITE_CODE}
    )
    
    # 获取刚创建的ID
    result = conn.execute(
        text("SELECT id FROM invite_codes WHERE code=:code LIMIT 1"),
        {"code": DEFAULT_INVITE_CODE}
    ).fetchone()
    
    return result.id if result else None

@app.get("/health")
def health():
    try:
        ensure_schema()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {"status": "ok"}
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=503, detail="Service unavailable")

@app.post("/register")
def register_user(data: RegisterForm):
    try:
        with engine.begin() as conn:
            ensure_schema(conn)
            role = normalize_role(data.role)

            invite_code = data.invite_code or data.inviteCode
            default_invite_code_id = get_or_create_default_invite_code(conn)
            if not default_invite_code_id:
                raise HTTPException(status_code=500, detail="Failed to get invite code")

            # 检查邮箱是否存在
            check = conn.execute(
                text("SELECT id FROM users WHERE email=:email"),
                {"email": data.email}
            ).fetchone()
            
            if check:
                raise HTTPException(status_code=400, detail="Email already exists")
            
            # 处理邀请码
            invite_code_id = None
            if invite_code:
                # 用户提供了邀请码，验证它
                invite_result = conn.execute(
                    text("SELECT id FROM invite_codes WHERE code=:code AND isActive=1"),
                    {"code": invite_code}
                ).fetchone()
                
                if not invite_result:
                    raise HTTPException(status_code=400, detail="Invalid invite code")
                
                invite_code_id = invite_result.id
            else:
                # 没有提供邀请码，使用或创建默认邀请码
                invite_code_id = default_invite_code_id
            
            # 哈希密码并插入用户
            password_hash = hash_password(data.password)
            
            conn.execute(
                text("""
                    INSERT INTO users (email, password, role, inviteCodeId, createdAt, updatedAt)
                    VALUES (:email, :password, :role, :inviteCodeId, NOW(), NOW())
                """),
                {
                    "email": data.email,
                    "password": password_hash,
                    "role": role,
                    "inviteCodeId": invite_code_id
                }
            )
            
            logger.info(f"User registered successfully: {data.email}")
        
        return {"message": "Register success"}
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Database error: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")
