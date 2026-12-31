from pathlib import Path
import os
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
PROJECT_ROOT = BACKEND_DIR.parent

# Load .env from project root first, then backend/.env as override if present
load_dotenv(PROJECT_ROOT / ".env")
load_dotenv(BACKEND_DIR / ".env", override=True)

DEFAULT_SQLITE_PATH = (BACKEND_DIR / "tms.db").as_posix()
DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_SQLITE_PATH}")

# Normalize relative sqlite:///./tms.db so it always points inside backend/ regardless of cwd
if DATABASE_URL == "sqlite:///./tms.db":
    DATABASE_URL = f"sqlite:///{DEFAULT_SQLITE_PATH}"

CORS_ORIGINS: list[str] = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]

STORAGE_DIR = BACKEND_DIR / "storage" / "documents"
STORAGE_DIR.mkdir(parents=True, exist_ok=True)
