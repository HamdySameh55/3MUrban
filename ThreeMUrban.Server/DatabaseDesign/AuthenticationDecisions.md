# 3MUrban — Authentication Decisions: Initial Admin Bootstrap

*Documentation only. No implementation performed. Approved business decision.*

---

## 1. Why Bootstrap Admin is Needed

### Problem
The 3MUrban e-commerce application requires at least one Admin account to:
- Manage products, categories, and inventory.
- Process and update orders.
- View customer data and analytics.
- Configure store settings (shipping thresholds, etc.).
- Create additional Admin accounts.

### Business Rule
Per the approved design decisions (DesignDecisions.md, section 5.6):
> "Admin accounts cannot be publicly registered."

This means:
- The public `POST /api/auth/register` endpoint must **only** create Customer accounts (`role = 'Customer'`).
- There is no public UI or API endpoint for Admin registration.
- Without a bootstrap mechanism, the first Admin account cannot be created through any legitimate means.

### Solution
A secure, idempotent **bootstrap/seed process** that runs during initial application setup to create the first Admin account from configuration values. This process:
- Is **not** exposed as a public API endpoint.
- Runs **once** (or safely multiple times — idempotent).
- Requires secure configuration values (environment variables).
- Hashes the password before storage.
- Never stores or logs plaintext credentials.

---

## 2. Initial Setup Workflow

### Step-by-Step Bootstrap Flow

```
Application Startup
       │
       ▼
┌──────────────────────────────┐
│ Check: Does any Admin        │
│ account already exist?      │
└──────────────┬───────────────┘
               │
       ┌───────┴───────┐
       │               │
       ▼               ▼
   YES (Admin      NO (No Admin
    exists)          exists)
       │               │
       ▼               ▼
   ┌─────────┐     ┌──────────────────────┐
   │ Skip    │     │ Read bootstrap       │
   │ bootstrap│     │ credentials from     │
   │ process │     │ secure config        │
   └─────────┘     └──────────┬───────────┘
                              │
                    ┌─────────┴──────────┐
                    │ Credentials        │
                    │ present?           │
                    └─────────┬──────────┘
                              │
                    ┌─────────┴──────────┐
                    │                    │
                    ▼                    ▼
               YES (Credentials    NO (Missing
                present)            credentials)
                    │                    │
                    ▼                    ▼
            ┌──────────────┐      ┌──────────────────────┐
            │ Hash password │      │ Log clear error       │
            │ using secure  │      │ message: "Bootstrap   │
            │ hashing (BCrypt)│     │ credentials missing.  │
            └──────┬───────┘      │ Admin creation         │
                   │              │ skipped."              │
                   ▼              └──────────────────────┘
            ┌──────────────┐
            │ Create Admin  │
            │ account in DB │
            │ (role='Admin')│
            └──────┬───────┘
                   │
                   ▼
            ┌──────────────┐
            │ Admin created │
            │ successfully  │
            │ (log success  │
            │ message only, │
            │ no credentials)│
            └──────────────┘
```

### Detailed Steps

1. **Application Startup**: During the first startup (or any startup), the application checks if an Admin account exists in the `Users` table where `role = 'Admin'`.

2. **Admin Exists Check**: Query `Users` table for `role = 'Admin'` and `status = 'active'`. If at least one exists, **skip** the bootstrap process entirely.

3. **Read Configuration**: If no Admin exists, read the bootstrap credentials from secure configuration (environment variables — see Section 3).

4. **Validate Configuration**: If credentials are missing or empty, log a clear error message and **do not create** an Admin account. The application can still start, but Admin functionality will be unavailable until credentials are provided.

5. **Hash Password**: Hash the bootstrap password using a secure password-hashing algorithm (BCrypt or ASP.NET Core `PasswordHasher`) before storing.

6. **Create Admin**: Insert a new `Users` record with:
   - `name`: from configuration (optional — default to "Admin" if not provided)
   - `email`: from `ADMIN_BOOTSTRAP_EMAIL`
   - `passwordHash`: hashed password from `ADMIN_BOOTSTRAP_PASSWORD`
   - `role`: `'Admin'` (enforced, cannot be overridden)
   - `status`: `'active'`
   - `createdAt`: current timestamp

7. **Log Success**: Log a success message (e.g., "Initial Admin account created successfully.") — **never** log the email or password.

8. **Idempotency**: On subsequent startups, the Admin exists check (Step 2) will find the existing Admin and skip the process.

---

## 3. Required Environment Variables

### Variable Names and Purpose

| Variable Name | Purpose | Required? | Notes |
|---|---|---|---|
| `ADMIN_BOOTSTRAP_EMAIL` | The email address for the initial Admin account. | ✅ Yes (for bootstrap) | Must be a valid email format. Must be unique (not already in Users table). Should be a real, monitored email address. |
| `ADMIN_BOOTSTRAP_PASSWORD` | The plaintext password for the initial Admin account (will be hashed before storage). | ✅ Yes (for bootstrap) | Must meet minimum password requirements (see Section 4). **Never logged or stored in plaintext.** |
| `ADMIN_BOOTSTRAP_NAME` | The display name for the initial Admin account. | ❌ No (optional) | Defaults to `"Admin"` if not provided. |

### How to Supply Credentials

#### Development
Set environment variables in your local development environment:

**Windows PowerShell:**
```powershell
$env:ADMIN_BOOTSTRAP_EMAIL = "admin@3murban.com"
$env:ADMIN_BOOTSTRAP_PASSWORD = "YourSecurePassword123!"
```

**Windows Command Prompt:**
```cmd
set ADMIN_BOOTSTRAP_EMAIL=admin@3murban.com
set ADMIN_BOOTSTRAP_PASSWORD=YourSecurePassword123!
```

**.NET User Secrets (Development only):**
```bash
dotnet user-secrets set "AdminBootstrap:Email" "admin@3murban.com"
dotnet user-secrets set "AdminBootstrap:Password" "YourSecurePassword123!"
```

#### Production
- Use a secrets manager (Azure Key Vault, AWS Secrets Manager, HashiCorp Vault, etc.) or deployment platform environment variables.
- **Never** store credentials in `appsettings.json`, `appsettings.Production.json`, or any committed configuration file.
- **Never** commit credentials to Git.
- Document the credential source in deployment runbooks.

### Configuration Reading
The bootstrap process should read from `IConfiguration` (ASP.NET Core configuration system) with a fallback to environment variables:

```
Configuration Key: AdminBootstrap:Email
Configuration Key: AdminBootstrap:Password
Configuration Key: AdminBootstrap:Name (optional)
```

These keys can be set via:
- Environment variables (highest priority)
- User secrets (development)
- Azure Key Vault / AWS Secrets Manager (production)
- `appsettings.json` (development only — NOT for production passwords)

---

## 4. Password Hashing Requirements

### Algorithm
- **Recommended**: BCrypt (via `BCrypt.Net-Next` NuGet package) or ASP.NET Core `PasswordHasher<T>` (built-in, uses PBKDF2 with HMAC-SHA256).
- **Minimum work factor**: 12 (BCrypt) or 100,000+ iterations (PBKDF2).

### Requirements
1. **Hash before storage**: The plaintext password must be hashed before inserting into the `Users` table.
2. **Never store plaintext**: The `Users.passwordHash` column must contain only the hashed value.
3. **Never log plaintext**: The password must never appear in application logs, console output, or error messages.
4. **Verify on login**: When a user logs in, the provided password is hashed and compared against the stored hash using a constant-time comparison.
5. **Salt**: The hashing algorithm must include a per-user salt (BCrypt handles this automatically; PBKDF2 requires explicit salt generation).
6. **Cost factor**: Must be sufficient to resist brute-force attacks (current hardware: BCrypt work factor 12 ≈ 250ms per hash).

### Validation (Before Hashing)
The bootstrap password must be validated before hashing:
- Minimum length: 8 characters (per frontend RegisterPage requirement).
- Must not be a common/weak password (recommended: check against a top-1000 password list).
- Must contain at least one uppercase letter, one lowercase letter, one digit, and one special character (recommended for Admin accounts).
- **Must not be a default production password** (e.g., "password123", "admin", "12345678").

---

## 5. Idempotency

### Definition
The bootstrap process must be **safe to run repeatedly** without creating duplicate Admin accounts.

### Implementation
1. **Check-before-create**: Always query `Users` table for `role = 'Admin'` before attempting creation.
2. **If Admin exists**: Skip the entire bootstrap process — no error, no warning (or informational log only).
3. **If no Admin exists**: Proceed with creation only if valid credentials are available.
4. **Database constraint**: The `Users.email` UNIQUE constraint prevents duplicate accounts even if the bootstrap check fails due to a race condition.

### Idempotent Behavior
| Scenario | Behavior |
|----------|----------|
| No Admin exists, credentials present | Create Admin account. |
| No Admin exists, credentials missing | Skip creation, log error. |
| Admin exists (any status) | Skip creation, log informational message (optional). |
| Bootstrap runs 100 times | Only first successful run creates Admin; subsequent runs skip. |
| Application restarts | No duplicate creation; existing Admin found. |

---

## 6. Protection Against Duplicate Creation

### Race Condition Risk
If multiple instances of the application start simultaneously (e.g., load-balanced deployment, container restart), both could pass the "Admin exists" check and attempt to create an Admin account.

### Mitigation Strategies

1. **Database-Level Enforcement**:
   - `Users.email` has a UNIQUE constraint (`UQ_Users_Email`).
   - If two instances attempt to insert the same Admin email, one will fail with a unique constraint violation.
   - The application must catch this exception and treat it as "Admin already exists" (not an error).

2. **Transaction Isolation**:
   - The bootstrap check and creation should be wrapped in a database transaction with `SERIALIZABLE` isolation level (or use a database-level lock).
   - This ensures the check and creation are atomic.

3. **Application-Level Lock**:
   - Use a distributed lock (e.g., Redis, database advisory lock) to ensure only one instance runs the bootstrap process at a time.
   - For single-instance deployments, this may be unnecessary.

4. **Graceful Failure**:
   - If creation fails due to a duplicate key, log an informational message ("Admin account already exists — bootstrap skipped.") and continue startup.
   - Do not crash the application due to a bootstrap race condition.

---

## 7. Customer Registration vs. Admin Creation

### Public Registration (`POST /api/auth/register`)
- **Allowed role**: `'Customer'` only.
- **Enforced by**: Backend logic — the registration endpoint must hardcode `role = 'Customer'` and ignore any `role` field in the request payload.
- **Validation**: Email uniqueness, password strength, terms acceptance.
- **Result**: New `Users` record with `role = 'Customer'`, `status = 'active'`.

### Admin Creation
Admin accounts can be created through:
1. **Bootstrap process** (initial setup — this document).
2. **Admin-only endpoint** (future) — `POST /api/admin/users` with `role = 'Admin'`, protected by `[Authorize(Policy = "AdminOnly")]`.
3. **Database seed/migration** (manual, for development/testing only).

### Security Boundaries
| Action | Who Can Do It | How |
|--------|---------------|-----|
| Register as Customer | Anyone (public) | `POST /api/auth/register` |
| Create initial Admin | System (bootstrap) | Environment variables + startup check |
| Create additional Admins | Authenticated Admin | `POST /api/admin/users` (deferred) |
| Modify user roles | Authenticated Admin | `PUT /api/admin/users/{id}/role` (deferred) |
| Deactivate Admin | Authenticated Admin | `PUT /api/admin/users/{id}/status` (deferred) |

---

## 8. Development and Production Considerations

### Development
- Use `.NET User Secrets` or environment variables to supply bootstrap credentials locally.
- The bootstrap Admin account can use a simpler password for development (but still hashed).
- Development credentials should be documented in `README.md` or `.env.example` (without real values).
- The bootstrap process should run automatically when the database is empty (first run after migration).

### Production
- **Credentials must be supplied via a secrets manager** (Azure Key Vault, AWS Secrets Manager, HashiCorp Vault, Kubernetes secrets, etc.).
- **Never** use `appsettings.Production.json` to store passwords.
- **Never** use a default/weak password in production.
- **Never** commit production credentials to Git.
- The bootstrap process should be idempotent and safe to run on every deployment.
- After initial setup, the bootstrap variables can be removed from the deployment configuration (but the process will simply skip since Admin exists).
- Consider rotating the bootstrap Admin password immediately after first login (deferred feature — recommend as best practice).

### Credential Rotation
- If the bootstrap Admin password is compromised, an authenticated Admin can reset it via `PUT /api/users/{id}/password` (deferred endpoint).
- The bootstrap process will not re-create the Admin with the old password since Admin already exists.
- To force re-bootstrap (e.g., after a fresh database), remove all Admin accounts from the `Users` table and re-run the application with bootstrap credentials set.

### Audit Trail
- All Admin actions (including bootstrap) should be logged (without credentials) for security auditing.
- The bootstrap success/failure should be recorded in application logs.
- Consider adding a `Users.lastLoginAt` timestamp to track Admin account usage.

---

## 9. Security Safeguards Summary

| Safeguard | Implementation |
|-----------|----------------|
| **No public Admin registration** | `POST /api/auth/register` enforces `role = 'Customer'` in backend code. |
| **No hardcoded credentials** | Credentials read from environment variables / secure config only. |
| **Password hashing** | BCrypt or PBKDF2 with sufficient work factor; never store plaintext. |
| **No credential logging** | Password and email never appear in logs, console, or API responses. |
| **Idempotency** | Check-before-create; safe to run repeatedly. |
| **Duplicate prevention** | DB UNIQUE constraint on `email`; transaction isolation; graceful failure on race condition. |
| **Missing credentials handling** | Clear error message; skip creation; application continues running. |
| **No default production password** | Bootstrap requires explicit credentials; no fallback default. |
| **No secrets in Git** | Use `.gitignore` for `.env` files; use secrets managers for production. |
| **Concurrent startup safety** | DB-level unique constraint + transaction isolation; graceful duplicate-key handling. |

---

## 10. What This Document Does NOT Cover

The following are **deferred** to future implementation phases:

- ❌ JWT token generation and validation (Phase 2).
- ❌ Role-based authorization policies (Phase 2).
- ❌ Admin-only user management endpoints (Phase 6).
- ❌ Password reset flow (Phase 2).
- ❌ Email sending for password reset (Phase 2+).
- ❌ Admin account deactivation/reactivation (Phase 6).
- ❌ Audit logging of Admin actions (Phase 9).
- ❌ Password rotation on first login (Phase 2+).

---

## References

- `DesignDecisions.md` — Section 5.6 (Deferred Features) and Section on Guest Checkout.
- `ERD.md` — `Users` table definition (`role`, `status`, `email` UNIQUE).
- `DatabaseSchema.md` — Section 1 (Users table with CHECK constraints).
- `SecondPassAudit.md` — Section 6 (Authentication) and Unresolved Business Decisions.
- `FrontendBackendMapping.md` — AuthController endpoints (proposed).