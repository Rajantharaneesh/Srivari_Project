#!/bin/bash

# Define password
PASS="password"

echo "========================================"
echo "    Configuring MySQL for DB2 Vault"
echo "========================================"

# Try to connect with password first, if that fails, try sudo (socket)
AUTH_CMD="mysql -u root -p$PASS"
if ! $AUTH_CMD -e "SELECT 1;" &> /dev/null; then
  echo "[Warning] Password connection failed. Trying sudo socket..."
  AUTH_CMD="sudo mysql"
fi

# 1. Create Database
echo "[1] Creating Database 'db2_vault'..."
$AUTH_CMD -e "CREATE DATABASE IF NOT EXISTS db2_vault;"

# 2. Update/Verify Root Password using modern plugin
echo "[2] Ensuring 'root' uses caching_sha2_password..."
# We use separate commands to handle "IF EXISTS" logic safely across versions via simple SQL
$AUTH_CMD -e "ALTER USER 'root'@'localhost' IDENTIFIED WITH caching_sha2_password BY '$PASS';"

# 3. Flush Privileges
echo "[3] Flushing privileges..."
$AUTH_CMD -e "FLUSH PRIVILEGES;"

echo "========================================"
echo "    MySQL Configuration Complete!"
echo "========================================"
