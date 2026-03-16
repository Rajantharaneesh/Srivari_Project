#!/bin/bash

BASE_URL="http://localhost:3000/api"
echo "========================================"
echo "    Testing API Security Features"
echo "========================================"

# Prerequisite: Ensure server is running
if ! curl -s "http://localhost:3000" > /dev/null; then
    echo "❌ Server is not running. Please start it first (npm run dev)."
    exit 1
fi

echo "[1] Testing Request Validation (Joi)..."
# Sending Invalid Signup (Missing role)
RESPONSE=$(curl -s -X POST "$BASE_URL/auth/signup" \
    -H "Content-Type: application/json" \
    -d '{ "username": "baduser", "password": "password123" }')

if echo "$RESPONSE" | grep -q "is required"; then
   echo "   ✅ Caught Invalid Request: $RESPONSE"
else
   echo "   ❌ Failed validation check: $RESPONSE"
fi

echo "[2] Testing Rate Limiting (Verify Endpoint)..."
# We need a token first - Assuming 'admin' exists from setup or previous runs
# Actually, let's create a temp user first to be sure
curl -s -X POST "$BASE_URL/auth/signup" \
    -H "Content-Type: application/json" \
    -d '{ "username": "testlimit", "password": "Password123!", "role": "Automation" }' > /dev/null

TOKEN_RESP=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{ "username": "testlimit", "password": "Password123!" }')
TOKEN=$(echo "$TOKEN_RESP" | jq -r '.token')

if [ "$TOKEN" == "null" ]; then
    echo "   ⚠️ Could not login for rate limit test. Check logs."
else
    # Spam verify endpoint 12 times (Limit is 10/min)
    echo "   Sending 12 bursts..."
    for i in {1..12}; do
        CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE_URL/credentials/verify" \
            -H "Authorization: Bearer $TOKEN" \
            -H "Content-Type: application/json" \
            -d '{ "id": 1, "password": "test" }')
        echo -n "$CODE "
    done
    echo ""
    # We expect 429 at the end
    if [ "$CODE" == "429" ]; then
        echo "   ✅ Rate Limit Triggered (429 Too Many Requests)"
    else
        echo "   ❌ Rate Limit NOT Triggered (Got $CODE)"
    fi
fi

echo "[3] Testing Account Lockout..."
# Create victim user
curl -s -X POST "$BASE_URL/auth/signup" \
    -H "Content-Type: application/json" \
    -d '{ "username": "victim", "password": "Password123!", "role": "Automation" }' > /dev/null

# Fail 5 times
echo "   Simulating 6 failed logins for 'victim'..."
for i in {1..6}; do
    RESP=$(curl -s -X POST "$BASE_URL/auth/login" \
        -H "Content-Type: application/json" \
        -d '{ "username": "victim", "password": "WRONG_PASSWORD" }')
    
    if echo "$RESP" | grep -q "locked"; then
        echo "   ✅ Lockout Triggered on attempt #$i"
        break
    fi
done

echo "========================================"
echo "    Security Tests Complete"
echo "========================================"
