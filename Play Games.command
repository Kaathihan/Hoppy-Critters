#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")" || exit 1

echo "=========================================="
echo "  Sunny Sprout Arcade - Local Launcher"
echo "=========================================="

if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 was not found. Opening index.html directly in your browser..."
  open "index.html"
  exit 0
fi

PORT="$(python3 - <<'PY'
import socket
for port in range(8123, 8141):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind(("127.0.0.1", port))
            print(port)
            break
        except OSError:
            continue
PY
)"

if [ -z "$PORT" ]; then
  echo "No free local port in 8123..8140. Opening index.html directly..."
  open "index.html"
  exit 0
fi

SERVER_PID=""
cleanup() {
  if [ -n "${SERVER_PID}" ] && kill -0 "${SERVER_PID}" >/dev/null 2>&1; then
    kill "${SERVER_PID}" >/dev/null 2>&1 || true
    wait "${SERVER_PID}" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

python3 -m http.server "${PORT}" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER_PID=$!

# Wait briefly until the local server accepts connections
python3 - "${PORT}" <<'PY'
import sys, time, urllib.request
port = int(sys.argv[1])
url = f"http://127.0.0.1:{port}/index.html"
deadline = time.time() + 5.0
while time.time() < deadline:
    try:
        with urllib.request.urlopen(url, timeout=0.5) as resp:
            if resp.status == 200:
                break
    except Exception:
        time.sleep(0.1)
PY

URL="http://127.0.0.1:${PORT}/index.html"
echo "Opening ${URL} ..."
echo "Keep this window open while playing. Press Ctrl+C or close this window when done."
open "${URL}"

wait "${SERVER_PID}"
