# DB2 Secure Vault

A secure, enterprise-grade credential management system built with React, Node.js, SQLite, and Redis. It enforces strict security controls and cryptographic auditing for managing sensitive secrets like DB2 passwords, API keys, and SSH keys. It includes advanced User Lifecycle Management, comprehensive Bulk Ingestion tools, and native daily cryptology checksums.

---

## 🚀 Core Functionalities & Features

### 1. Robust Security & Authentication
- **HttpOnly Session Cookies:** JWT tokens are secured via `HttpOnly`, `Secure`, and `Strict` SameSite cookies, making them immune to XSS token theft.
- **Account Lockout:** Active Redis-backed monitoring locks out accounts after 5 consecutive failed login attempts to prevent brute-force attacks.
- **Rate-Limiting:** Express rate-limiting middleware restricts high-risk endpoints (e.g., Unlocking forms, Verification APIs) against enumeration and DoS.
- **Strict Password Complexity:** Requires all user and stored credential passwords to contain at least 8 characters, an uppercase letter, a lowercase letter, a number, and a special character.
- **True Backend Logout:** Session invalidation handled directly through Redis to instantly revoke active session validity.
- **Constant-Time Verification:** The backend employs dummy bcrypt hashing for unknown usernames during login to prevent timing enumeration attacks.
- **XSS Sanitization & Security Headers:** Integrated Helmet and a custom recursive JSON body sanitizer to strip malicious payloads before they hit the controllers.
- **Browser UX Hardening:** Native HTML5 `autocomplete="new-password"` and `autocomplete="off"` constraints are applied globally to Login screens, Credential rotation forms, and User single-creation forms to explicitly block Google Chrome and modern password managers from attempting to cache DB2 secrets in public local storage.

### 2. Advanced Storage & Audit Tracking
- **AES-256 Encryption:** Secrets are encrypted at rest securely relying on environment variables.
- **Cryptographic Audit Logs:** Every sensitive action (Login, Decrypt, Rotate, Unlock) is logged securely via Tamper-Evident hash chaining (SHA-256) preventing malicious modification.
- **Daily Vault Integrity Checksums (Cron):** A threaded asynchronous worker process wakes up strictly at `0 0 * * *` (Midnight) inside the backend matrix. It extracts every encrypted data string and IV block stored in the SQL vault, concatenates them into a unified payload, and generates a massive unforgeable SHA-256 integrity hash footprint. This is embedded indelibly within the System Audit Logs to immutably baseline the DB state on a 24-hour ticker.
- **Credential Rotation:** Authorized personnel can securely overwrite and rotate secrets directly from the UI, generating specific rotation audit trails.
- **Runtime Temporary Decryption:** Decrypted values are "flashed" in the UI and automatically cleared from memory after exactly 10 seconds.
- **Clipboard Restrictions:** Prevents copying from and pasting into sensitive credential UI input fields to mitigate accidental exposure and clipboard snooping.

### 3. User Lifecycle Management (Dashboard)
- **Single User Creation:** Admin portal features an aggregated single-shot form allowing instantaneous onboarding of independent `Auditor` and `DevOps` engineers. Accounts generated securely with initial default tracking arrays.
- **Zero-Friction Bulk Ingestion (Drag & Drop):** Integrated natively with `Papaparse` and `XLSX` buffers. Administrators can cleanly construct enterprise deployment matrices by dragging `.csv`, `.xlsx` (Excel), or `.json` employee data sets onto the Application Dashboard. The UI automatically handles file-buffer array translation and submits batched user data creation strings to multiple asynchronous backend channels securely.
- **Safe Administrative Account Deletion Rules:** Administrators can manually purge/delete non-essential system accounts instantly using the Trash UI icon to restrict operational footprint. However, `userController.deleteUser` algorithms cryptographically protect the querying Administrator payload, throwing a `400 Bad Request` safety firewall specifically if an Admin attempts to issue a system wipe against their *own* user matrix slot, preventing lethal self-lockouts.

### 4. Modern UI & UX
- **Dynamic Theming:** Configurable Light and Dark modes managed globally and persistently. A `lucide-react` Sun/Moon toggle interface is hoisted to the initial authentication page so operators can adjust accessibility environments dynamically prior to entering payload credentials.
- **Automated Inactivity Logout:** Security hook monitors peripherals (`mousemove`, `keydown`) and triggers an automatic session purge and logout after 15 minutes of inactivity.
- **Custom Toast Notifications:** Responsive animated alerts (Green for Success, Red for Error) that auto-dismiss after 5 seconds overlay the native browser interactions.
- **Audit Dashboard:** A dedicated UI panel allowing administrators to review chronologically grouped system logs, viewing Actor IDs, Timestamp, IP, and Action details. Includes real-time textual filtration enabling `Auditor` arrays to slice deep logs by explicitly matching target user definitions instantly.

---

## 🧠 Important Modules Explained

The DB2 Secure Vault relies on several highly specialized backend and frontend modules to manage cryptography, routing, and access control. Here is a technical breakdown of the most critical files:

### 1. `backend/src/services/CryptoService.js` (The Cryptographic Core)
This module acts as the beating heart of the vault's security. It is responsible for all symmetric encryption.
- **Functionality**: Utilizes `crypto.createCipheriv` and `crypto.createDecipheriv` with the `aes-256-cbc` algorithm. 
- **Mechanism**: Every time a secret is stored, it generates a cryptographically secure 16-byte random Initialization Vector (IV). The secret is encrypted, and both the ciphertext and the IV are stored. This guarantees that encrypting the exact same password twice yields completely different ciphertexts, preventing frequency analysis.
- **Bcrypt Hashing**: It also exposes the `hashPassword` and `comparePassword` utilities ensuring that user authentication logic is detached from the routing controllers.

### 2. `backend/src/services/AuditService.js` & `AuditLog.js` (Hash Chaining)
The auditing mechanism is designed to be tamper-evident, meaning if an attacker compromises the Database and deletes a log, the system breaks mathematically.
- **Functionality**: When `AuditService.log` is invoked, the database fetches the *most recent* log entry (`previousHash`). 
- **Mechanism**: It concatenates `userId`, `action`, `details`, the timestamp, and the `previousHash`, and passes them entirely through a `crypto.createHash('sha256')` algorithm. The resulting Hash constitutes the current row. This forms an immutable chain (similar to a blockchain ledger). If *any* historical row is edited, its Hash will change, and all subsequent Hashes will immediately fail validation.

### 3. `backend/src/cronJobs.js` (Daily Vault Checksums)
A background threaded scheduler that enforces vault consistency over time without human interaction.
- **Functionality**: Binds to the `node-cron` package and executes natively at Midnight (`0 0 * * *`).
- **Mechanism**: Asynchronously fetches every single `encryptedValue` and `iv` string from the SQL table. It maps them together into a unified string payload and generates an omnibus `SHA-256` integrity hash. This hash proves the exact state of the Vault at midnight and establishes extreme proof-of-state for enterprise auditing.

### 4. `backend/src/middleware/authMiddleware.js` & `rbacMiddleware.js`
The gatekeepers of the Express routes. They validate active tokens before executing logical controllers.
- **`authMiddleware`**: Extracts the generated JWT from the `HttpOnly` cookie header. It verifies the signature against the `JWT_SECRET`. Critically, it then reaches into the Redis cache memory (`redisClient.get('session:${id}')`) to check if the session exists. If the session isn't in Redis (due to inactivity purge or forced logout), it rejects the connection, meaning token theft is useless if the server invalidates the server-side Redis key.
- **`rbacMiddleware`**: Implements Role-Based Access Control. Once `authMiddleware` injects the User object, this checks the `req.user.role` against a whitelist (e.g., `rbacMiddleware(['Admin', 'Auditor'])`). Throws a `403 Forbidden` if a DevOps engineer attempts to query Audit Logs.

### 5. `frontend/src/pages/Dashboard.jsx` (Client-Side State Engine)
A monolithic, React-driven user interface panel that binds directly to the backend API via the `services/api.js` client wrapper.
- **Bulk Upload Zone**: Contains the native visual `PapaParse` and `XLSX` logic. It interprets `.csv` and Excel drops, transpiles rows into valid JSON buffers, and pushes arrays heavily into the `bulkCreateUsers` routes without reloading the Page DOM.
- **DOM Timers**: Utilizes `setTimeout` dynamically. For instance, when a secret is requested via `handleDecrypt()`, the raw text is written to the State, and a blind 10-second `setTimeout` immediately destroys the React variable, collapsing the decryption modal automatically to ensure no residual data leakage on unattended operational screens.

---

## 🛠 Tech Stack
- **Frontend Dashboard:** React, React Router, Vite, Tailwind CSS, Lucide Icons, PapaParse, XLSX.
- **Backend API:** Node.js, Express 5, node-cron.
- **Database & Storage:** Sequelize ORM with SQLite (Persistent Storage), Redis (Caching, Rate-Limits, Session State).
- **Security Utilities:** `bcrypt`, `jsonwebtoken`, `helmet`, `cookie-parser`, `joi`, `shamir-secret-sharing`.

---

## 🔐 Cryptographic Algorithms & Protocols
The DB2 Secure Vault relies on industry-standard algorithms to ensure absolute data confidentiality, integrity, and operational security:

1. **Symmetric Encryption (Data at Rest): `AES-256-CBC`**
   - Used to encrypt sensitive credential values (`DB_PASSWORD`, API Keys) before they are stored in the SQLite database.
   - Ensures data unintelligibility even if the underlying database file is compromised.

2. **Secure Boot & Key Splitting: `Shamir's Secret Sharing` (SSS)**
   - The primary application master key is cryptographically split into an `M-of-N` threshold scheme.
   - The server cannot boot and reconstruct the Master Key in memory unless a minimum threshold (e.g., 2 out of 3 operators) input their distributed key shares.

3. **Password Hashing: `bcrypt`**
   - Used to irreversibly hash user passwords using the Blowfish cipher.
   - Incorporates automated salting and a high work-factor (cost: 10) to natively resist dictionary and brute-force attacks.

4. **Tamper-Evident Hashing: `SHA-256`**
   - Employed in the Audit Logging system.
   - Every log action is hashed together with the hash of the *previous* log entry. This hash-chaining protocol guarantees that deleting or modifying historical logs will immediately invalidate the cryptographic chain.
   - Employed natively by the Daily Cron Hashing worker.

5. **Token Signing: `HMAC-SHA256` (HS256)**
   - Used to cryptographically sign JSON Web Tokens (JWT) for secure, undeniable attribution of session cookies back to the backend server.

---

## 👥 Default Roles & Access
System access is strictly provisioned by Administrators. There is no public sign-up. 
Upon initialization (if the database is empty), the system automatically seeds a default `admin` account with the password `admin+1234`. The administrator **must** change this password upon their first login.

- **Admin:** Full access. Can provision and bulk-create employees via Drag & Drop or Single UI forms, approve password resets, create and rotate secrets, physically purge non-admin users, view audit logs, and manually unlock user accounts.
- **Auditor:** Read-only oversight. Has access to view the system Audit Logs and organically filter them by tracked username strings, but cannot decrypt or edit secrets.
- **DevOps:** Deployment operator. Can create and list secrets but cannot access user management, audit logs, or decryption arrays.
- **Automation:** System role. General API boundary role intended for automated jobs consuming secrets.

---

## 🔌 Startup Guide

To run this project, you need to start the Backend and Frontend in separate terminals.

### 1. Backend

Open a terminal in the `backend` folder and run the startup script:

```bash
cd backend
./start_backend.sh
```     

*This will verify the local Redis installation and start the Express server on port 3000.*

### 2. Frontend

Open a **new terminal** in the `frontend` folder:

```bash
cd frontend
npm run dev
```                 

Open [http://localhost:5173](http://localhost:5173) in your browser.