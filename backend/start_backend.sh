#!/bin/bash

# Ensure Redis is running
if ! pgrep redis-server > /dev/null; then
    echo "Starting Redis server..."
    redis-server --daemonize yes
else
    echo "Redis server is already running."
fi

# Navigate to backend directory
cd "$(dirname "$0")"

# Start Backend with Shares
echo "Starting Backend..."
SHARE_1="0801d696ed9f6a6331369244e9710e4252e278b23ee4da030769e0f235f4d82262d2bcb70741fd5542ff28e0a559415f9aab6decf76af921b0f896eb5fd68d2ba5d8cb91efdddf3d4ed4df34ac31003817f1" \
SHARE_2="0802b131c723d4c6626c3988cfe21c84a4daf0657cfaa97c0e9bdd296a16adf2c43c65ea0e28e755842f508857d4828d294bdad9f3fbef387da4311bbe5207e057288ba6c30da3859c79a33d450400432eff" \
npm run dev
