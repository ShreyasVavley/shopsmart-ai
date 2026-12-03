import sys
from pathlib import Path

# Add backend/ root to sys.path for Vercel Python serverless runtime
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from main import app  # noqa: E402, F401
