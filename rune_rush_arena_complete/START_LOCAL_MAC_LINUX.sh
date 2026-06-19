#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
echo "Installing Rune Rush Arena dependencies..."
npm run install:all
echo "Starting server on http://localhost:3000 ..."
(cd server && npm run dev) &
SERVER_PID=$!
echo "Starting client on http://localhost:5173 ..."
(cd client && npm run dev -- --host 127.0.0.1) &
CLIENT_PID=$!
echo "Local Rush works even if the online server is stopped."
trap 'kill $SERVER_PID $CLIENT_PID 2>/dev/null || true' INT TERM EXIT
wait
