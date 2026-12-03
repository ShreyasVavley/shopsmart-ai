#!/bin/bash
set -e

# Start FastAPI backend on internal loopback port 8000
uvicorn main:app --app-dir /app/backend --host 127.0.0.1 --port 8000 &
BACKEND_PID=$!

# Wait briefly until FastAPI is ready to accept connections
python3 -c "
import time, urllib.request
for _ in range(30):
    try:
        urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=1)
        break
    except Exception:
        time.sleep(0.5)
"

# Start Next.js standalone frontend on Railway's public PORT (default 3000)
export HOSTNAME="0.0.0.0"
export PORT="${PORT:-3000}"
node /app/frontend/server.js &
FRONTEND_PID=$!

# Exit if either process exits
wait -n "$BACKEND_PID" "$FRONTEND_PID"
exit $?
