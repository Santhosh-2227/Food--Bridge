import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-fallback-secret-change-in-env")
    FLASK_PORT = int(os.getenv("FLASK_PORT", "5000"))

    MYSQL_HOST = os.getenv("MYSQL_HOST") or os.getenv("DB_HOST", "127.0.0.1")
    MYSQL_PORT = int(os.getenv("MYSQL_PORT") or os.getenv("DB_PORT", "3306"))
    MYSQL_USER = os.getenv("MYSQL_USER") or os.getenv("DB_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD") or os.getenv("DB_PASSWORD", "")
    MYSQL_DB = os.getenv("MYSQL_DB") or os.getenv("DB_NAME", "foodbridge_db")

    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
