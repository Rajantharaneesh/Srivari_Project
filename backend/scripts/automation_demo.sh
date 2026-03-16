#!/bin/bash

# Configuration
API_URL="http://localhost:3000/api"
USERNAME="automation_bot"
PASSWORD="SecureBotPassword123!"
ROLE="Automation"

echo "=============================================="
echo "   DB2 Credential Security Service Automation"
echo "=============================================="

# 1. Signup (One-time setup, might fail if exists, which is fine)
echo "[1] Registering Automation User..."
curl -s -X POST "$API_URL/auth/signup" \
  -H "Content-Type: application/json" \
  -d "{\"username\": \"$USERNAME\", \"password\": \"$PASSWORD\", \"role\": \"$ROLE\"}" | jq
echo ""

# 2. Login to get Access Token
echo "[2] Authenticating..."
RESPONSE=$(curl -s -X POST "$API_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\": \"$USERNAME\", \"password\": \"$PASSWORD\"}")

# Extract Token
TOKEN=$(echo $RESPONSE | jq -r '.token')

if [ "$TOKEN" == "null" ] || [ -z "$TOKEN" ]; then
  echo "Authentication Failed!"
  echo $RESPONSE
  exit 1
fi

echo "Authentication Successful. Token received."
echo "Token: ${TOKEN:0:20}..." # Log only partial token
echo ""

# 3. List Secrets (Metadata only)
echo "[3] Listing Available Secrets..."
SECRETS=$(curl -s -X GET "$API_URL/secrets" \
  -H "Authorization: Bearer $TOKEN")
echo "$SECRETS" | jq
echo ""

# Get the first secret ID (assuming one exists)
SECRET_ID=$(echo "$SECRETS" | jq -r '.[0].id')

if [ "$SECRET_ID" == "null" ]; then
  echo "No secrets found. Please create one via Dashboard first."
  exit 0
fi

echo "Target Secret ID: $SECRET_ID"

# 4. Decrypt Secret (Runtime Access)
# NOTE: This is the critical security step. Plaintext is in memory here.
echo "[4] Retrieving Decrypted Secret..."
DECRYPT_RESPONSE=$(curl -s -X GET "$API_URL/secrets/$SECRET_ID" \
  -H "Authorization: Bearer $TOKEN")

PLAINTEXT=$(echo $DECRYPT_RESPONSE | jq -r '.value')

if [ "$PLAINTEXT" == "null" ]; then
  echo "Decryption Failed or Access Denied."
  echo $DECRYPT_RESPONSE
else
  echo "Success! Credential retrieved."
  echo "Credential: $PLAINTEXT"
  # In real script: Use $PLAINTEXT immediately then unset
  unset PLAINTEXT
fi
echo "=============================================="
