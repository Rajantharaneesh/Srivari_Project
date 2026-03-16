Share 1: 0801d696ed9f6a6331369244e9710e4252e278b23ee4da030769e0f235f4d82262d2bcb70741fd5542ff28e0a559415f9aab6decf76af921b0f896eb5fd68d2ba5d8cb91efdddf3d4ed4df34ac31003817f1
Share 2: 0802b131c723d4c6626c3988cfe21c84a4daf0657cfaa97c0e9bdd296a16adf2c43c65ea0e28e755842f508857d4828d294bdad9f3fbef387da4311bbe5207e057288ba6c30da3859c79a33d450400432eff
#!/bin/bash

if [ -z "$SHARE_1" ] || [ -z "$SHARE_2" ]; then
  echo "❌ Error: SHARE_1 and SHARE_2 env vars required for secure automation."
  echo "Usage: SHARE_1=... SHARE_2=... ./scripts/verify_all.sh"
  exit 1
fi

echo "Starting Backend Server in background with Secure Keys..."
SHARE_1="$SHARE_1" SHARE_2="$SHARE_2" npm run dev > server.log 2>&1 &
SERVER_PID=$!

echo "Waiting for server to launch..."
# Wait for port 3000 to be ready (up to 30 seconds)
timeout 30s bash -c 'until echo > /dev/tcp/localhost/3000; do sleep 1; done' 2>/dev/null

if [ $? -ne 0 ]; then
  echo "Server failed to start. Check server.log:"
  cat server.log
  kill $SERVER_PID 2>/dev/null
  exit 1
fi

echo "Server is UP. Running Automation Demo..."
echo "----------------------------------------"
./scripts/automation_demo.sh
EXIT_CODE=$?
echo "----------------------------------------"

echo "Stopping Backend Server (PID: $SERVER_PID)..."
kill $SERVER_PID

if [ $EXIT_CODE -eq 0 ]; then
  echo "✅ Verification Passed!"
else
  echo "❌ Verification Failed."
fi

exit $EXIT_CODE
