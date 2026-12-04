# 3MUrban — Deployment Readiness (Phase 9)

Generated: 2026-11-27 (Phase 9 final verification)

## 1. Required Environment Variables / Configuration

Backend (`ThreeMUrban.API/appsettings*.json` or environment):

| Key | Purpose | Example |
|---|---|---|
| `ConnectionStrings:DefaultConnection` | SQL Server connection | `Server=...;Database=3MUrban_Prod;Trusted_Connection=True;TrustServerCertificate=True;` |
| `Jwt:Key` | JWT signing key (>= 32 chars) | (secret, never commit) |
| `Jwt:Issuer` | JWT issuer | `ThreeMUrban` |
| `Jwt:Audience` | JWT audience | `ThreeMUrban` |
| `Cors:AllowedOrigins` | Frontend origins (array) | `["https://app.3murban.com"]` |
| `RateLimit:Auth:PermitLimit` | Auth requests per window | `10` |
| `RateLimit:Auth:WindowMinutes` | Rate-limit window | `1` |
| `AdminBootstrap:Email` | First admin email (idempotent) | `admin@3murban.com` |
| `AdminBootstrap:Password` | First admin password (idempotent) | (secret, never commit) |
| `ForwardedHeaders:KnownProxies` | Trusted proxy IPs (array) | `["10.0.0.1"]` |
| `ForwardedHeaders:KnownNetworks` | Trusted proxy CIDRs (array) | `["10.0.0.0/8"]` |

Frontend (`E:\um\3murban\.env`):

| Key | Purpose | Example |
|---|---|---|
| `VITE_API_URL` | Backend base URL | `https://api.3murban.com` |

## 2. SQL Server Requirements

- SQL Server 2019+ (tested on Developer/Express).
- Database created via EF Core migrations (`dotnet ef database update`).
- Do NOT drop or recreate the production database.
- Run migrations before starting the API.
- Connection uses `DefaultConnection`.

## 3. JWT Signing Key

- Minimum 32 characters.
- Stored in configuration/secrets, never in source control.
- Rotate by updating config and redeploying (existing tokens invalidate).

## 4. CORS Production Origins

- Set `Cors:AllowedOrigins` to the production frontend origin(s) only.
- `AllowCredentials()` is required for cookie auth — keep origins explicit (no wildcard).

## 5. Trusted Reverse Proxies

- Configure `ForwardedHeaders:KnownProxies` / `KnownNetworks` for the reverse proxy.
- `UseForwardedHeaders()` runs before `UseHttpsRedirection()`.

## 6. HTTPS and HSTS

- `UseHttpsRedirection()` always on.
- `UseHsts()` only in non-Development.
- Terminate TLS at the reverse proxy or Kestrel with a valid certificate.

## 7. Admin Bootstrap Credentials

- `AdminBootstrap:Email` + `AdminBootstrap:Password` create the first admin idempotently on startup.
- If the admin already exists, bootstrap is a no-op.
- Password must meet complexity rules.
- Never log or commit these values.

## 8. Persistent Image Storage

- Default upload dir: `wwwroot/images/products` (configurable via `LocalImageStorageService`).
- In production, mount a persistent volume at that path (or change the configured upload dir).
- Back up the image storage directory alongside the database.
- Never store image bytes in SQL Server.

## 9. Backend Deployment

1. Publish: `dotnet publish ThreeMUrban.API -c Release -o ./publish`
2. Set all environment variables / appsettings.
3. Run EF migrations against the production DB.
4. Start the API behind a reverse proxy with HTTPS.
5. Ensure `wwwroot` is writable for image uploads.

## 10. Frontend Deployment

1. Set `VITE_API_URL` to the production backend URL.
2. Build: `npm run build` → outputs to `dist/`.
3. Serve `dist/` via static host (nginx, Azure Static Web Apps, etc.).
4. Ensure the host supports client-side routing (SPA fallback to index.html).

## 11. Database Migration Procedure

1. Back up the production database.
2. Run: `dotnet ef database update --project ThreeMUrban.Infrastructure --startup-project ThreeMUrban.API`
3. Verify with `dotnet ef migrations has-pending-model-changes`.
4. Never modify already-applied historical migrations.
5. Never drop or recreate the database.

## 12. Static Image Hosting

- Images are served via `app.UseStaticFiles()` from `wwwroot`.
- Ensure the production reverse proxy passes through `/images/*`.
- For CDN usage later, update `ImageUrl` generation in `IImageStorageService` implementation.

## 13. Backup Requirements

- SQL Server: scheduled full + differential + log backups.
- Image storage directory: filesystem backup (rsync/snapshot).
- Configuration/secrets: stored in a secret manager, never in git.

## 14. Remaining Manual Steps

- Provision SQL Server and run migrations.
- Configure all secrets in the secret manager.
- Mount persistent storage for images.
- Configure reverse proxy + TLS certificate.
- Smoke-test all endpoints (auth, products, cart, orders, admin).
- Verify frontend `VITE_API_URL` points to production backend.
- Run full test suite in CI before release.
