# 3MUrban — Backend Architecture Audit

*Inspection of existing backend projects and their current contents. No files were modified.*

---

## Solution Structure

```
ThreeMUrban.Server/
├── ThreeMUrban.API/                                    # Web project (ProjectReferences: Application + Infrastructure)
│   ├── Program.cs                                      # Only: AddOpenApi(), MapOpenApi(), WeatherForecast endpoint
│   ├── ThreeMUrban.API.csproj                        # TargetFramework net9.0; Package: Microsoft.AspNetCore.OpenApi 9.0.23
│   ├── appsettings.Development.json                  # Logging config only
│   ├── launchSettings.json                           # NOT FOUND at inspection (may be machine-specific)
│   └── ThreeMUrban.API.http                        # HTTP test script: GET /weatherforecast (host: localhost:5134)
│
├── ThreeMUrban.Application/                          # Clean Architecture layer
│   ├── ThreeMUrban.Application.csproj                # TargetFramework net9.0; ProjectReference: ThreeMUrban.Core
│   └── Class1.cs                                     # Empty placeholder — namespace ThreeMUrban.Application; public class Class1 {}
│
├── ThreeMUrban.Core/                                 # Core layer (root of dependency chain)
│   ├── ThreeMUrban.Core.csproj                       # TargetFramework net9.0; NO dependencies
│   └── Class1.cs                                     # Empty placeholder — namespace ThreeMUrban.Core; public class class1 {}
│
└── ThreeMUrban.Infrastructure/                       # Infrastructure layer
    ├── ThreeMUrban.Infrastructure.csproj             # TargetFramework net9.0; ProjectReferences: Core + Application
    └── Class1.cs                                     # Empty placeholder — namespace ThreeMUrban.Infrastructure; public class class1 {}
```

---

## Project Responsibilities

| Project | Intended Responsibility | Current Status |
|---------|------------------------|----------------|
| **ThreeMUrban.Core** | Root-level domain entities, interfaces, enums, base classes. All other projects depend on this. | ❌ Empty — only `Class1.cs`. No entities, no interfaces, no domain logic. |
| **ThreeMUrban.Application** | Application services, use cases, CQRS mediators, service interfaces. Depends on Core. | ❌ Empty — only `Class1.cs`. No services, no use cases, no interfaces. |
| **ThreeMUrban.Infrastructure** | DB repositories, EF Core configuration, external services (Storage, Email, etc.). Depends on Core + Application. | ❌ Empty — only `Class1.cs`. No repositories, no EF Core DbContext, no configuration. |
| **ThreeMUrban.API** | HTTP entry point, controllers, middleware, DI configuration, OpenAPI/Swagger. Depends on Application + Infrastructure. | ⚠️ Partially configured — `Program.cs` registers `AddOpenApi()` and a single `GET /weatherforecast` endpoint. No controllers, no middleware beyond default template. |

---

## Existing Source Files

| Project | File | Inspection Result |
|---------|------|-------------------|
| API | `Program.cs` | 41 lines. Creates builder, adds OpenAPI, builds app, conditionally maps OpenAPI, uses HTTPS redirection, maps `/weatherforecast` returning random forecasts. `WeatherForecast` record defined inline at bottom. **No using statements for services, no DI configuration, no endpoint registration beyond weather.** |
| API | `ThreeMUrban.API.http` | Test script: `GET {{host}}/weatherforecast` with `Accept: application/json`. Host set to `localhost:5134`. **No authentication, no other endpoints.** |
| Application | `Class1.cs` | Empty class in namespace `ThreeMUrban.Application`. **No code.** |
| Core | `Class1.cs` | Empty class in namespace `ThreeMUrban.Core`. **No code.** |
| Infrastructure | `Class1.cs` | Empty class in namespace `ThreeMUrban.Infrastructure`. **No code.** |
| All Projects | `.csproj` files | Standard SDK configurations. API: `Microsoft.AspNetCore.OpenApi 9.0.23`. No EF Core NuGet packages referenced. No custom NuGet packages. |

---

## Dependency Injection

### Current DI Configuration (Program.cs)
```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();  // Only registration
var app = builder.Build();
if (app.Environment.IsDevelopment()) { app.MapOpenApi(); }
app.UseHttpsRedirection();
app.MapGet("/weatherforecast", ...);  // Inline endpoint
app.Run();
```

**Missing DI registrations:**
- ❌ No `AddDbContext<>() — EF Core DbContext not configured.
- ❌ No service registrations (productService, orderService, authService).
- ❌ No repository registrations.
- ❌ No JWT authentication services.
- ❌ No CORS configuration.
- ❌ No Swagger/OpenAPI info (title, version, description — default template uses minimal info).
- ❌ No policy-based authorization.

### Required DI additions (Phase 2+)
- `builder.Services.AddDbContext<AppDbContext>(...)` with SQL Server connection string.
- `builder.Services.AddScoped<IProductRepository, ProductRepository>()`.
- `builder.Services.AddScoped<IOrderRepository, OrderRepository>()`.
- `builder.Services.AddAuthentication(...)` with JWT bearer.
- `builder.Services.AddAuthorization(options => { options.AddPolicy("AdminOnly", ...); ... })`.
- `builder.Services.AddCors(...)` if frontend on different origin.

---

## Controllers

**Zero controllers exist** in the solution. The API has exactly one endpoint:

| Endpoint | Method | Route | Response | Notes |
|----------|--------|-------|----------|-------|
| `GetWeatherForecast` | GET | `/weatherforecast` | `WeatherForecast[]` (5 random forecasts with temps -20 to 55°C) | Only endpoint; used for testing only. |

**Required controllers (Phase 3+):**

| Controller | Purpose | Key Actions |
|------------|---------|-------------|
| `ProductsController` | Product CRUD | GET (list, details, search, filter), POST (create), PUT (update), DELETE (delete) |
| `CategoriesController` | Category CRUD | GET (list), POST (create), PUT (update), DELETE (delete) |
| `OrdersController` | Order management | POST (create order), PUT (status update), PUT (tracking number), GET (list, by ID, by customer) |
| `AuthController` | Authentication | POST (login), POST (register), POST (logout), POST (forgot password), GET (current user) |
| `UsersController` | User management (admin) | GET (list), GET (by ID), PUT (update profile), PUT (toggle status) |
| `AddressesController` | Address management | GET (user addresses), POST (add), PUT (update), DELETE (delete) |
| `WishlistController` | Wishlist operations | GET (user wishlist), POST (add), DELETE (remove) |
| `ShippingMethodsController` | Shipping config | GET (list active) — pre-populated from DB |
| `StoreSettingsController` | Config retrieval | GET (by key) — freeShippingThreshold, shipping costs |

---

## Services (Mock vs Real)

| Service | Current Implementation | Required Implementation |
|---------|----------------------|------------------------|
| `productService` (frontend) | Mock — in-memory store from `src/data/mock/products.js`; async `wait()` calls; clone on every operation. | **Backend service** or API layer — EF Core operations on `Products`, `ProductColors`, `ProductVariants`, `ProductImages` tables. |
| `authService` (frontend) | Mock — in-memory from `src/data/mock/users.js`; `login()`, `register()`, `forgotPassword()`, `updateProfile()`. | **Real auth service** — password hashing (BCrypt), JWT generation, user verification, token validation. |
| `orderService` (frontend) | Mock with localStorage — `initialOrders` from `src/data/mock/orders.js`; `create()`, `updateStatus()`, `list()`, persists to `localStorage` key `3murban-orders-v1`. | **Real order service** — EF Core `Orders` + `OrderItems` + `OrderStatusHistory` tables; transactional stock deduction; guest order support (NULL userId). |
| `productService` (backend) | **Not implemented** — needs EF Core mappings for all product-related entities. | DB operations on products, colors, sizes, variants, images. |

---

## Database Access

**Zero database access code exists.** The infrastructure project has no `DbContext`, no migrations, no connection string configuration.

### Required EF Core Configuration

1. **DbContext** — `AppDbContext` inheriting from `DbContext` with `DbSet` for all tables:
   - `DbSet<User> Users`
   - `DbSet<Category> Categories`
   - `DbSet<Product> Products`
   - `DbSet<ProductColor> ProductColors`
   - `DbSet<ProductVariant> ProductVariants`
   - `DbSet<Size> Sizes`
   - `DbSet<ProductImage> ProductImages`
   - `DbSet<Order> Orders`
   - `DbSet<OrderItem> OrderItems`
   - `DbSet<OrderStatusHistory> OrderStatusHistory`
   - `DbSet<ShippingMethod> ShippingMethods`
   - `DbSet<StoreSetting> StoreSettings`
   - `DbSet<WishlistItem> WishlistItems`
   - `DbSet<Cart> Carts`
   - `DbSet<CartItem> CartItems`

2. **Entity Configurations** — Fluent API or Data Annotations for:
   - All PKs, FKs, UNIQUE constraints, CHECK constraints (from DatabaseSchema.md).
   - Bilingual field patterns (`*En`/ `*Ar`).
   - `ProductVariants` UNIQUE `(productId, colorId, sizeId)`.
   - `ProductImages` unique primary per product.
   - `Orders` `paymentMethod = 'cod'` CHECK.
   - `Orders` `total = subtotal + shipping - discount` calculation (or stored procedure).
   - `Sizes` pre-populated seed data (from DatabaseSchema.md INSERT statements).

3. **Connection String** — `appsettings.json` / `appsettings.Development.json` with `Server=.;Database=3MUrban;Trusted_Connection=True;TrustServerCertificate=True;` (or appropriate).

4. **Migrations** — `dotnet ef migrations add InitialCreate`; `dotnet ef database update` to create SQL Server schema.

5. **Seed Data** — OnModelCreating override to insert:
   - 8 standard sizes (XS-XXL, 36-45, One Size).
   - 2 shipping methods (standard: 15 EGP/3-5d, express: 40 EGP/1-2d).
   - Free shipping threshold store setting (250 EGP initial value).

---

## Middleware

**Current middleware in Program.cs:**
- `UseHttpsRedirection()` — default template.
- `MapOpenApi()` — only in Development environment.

**Missing middleware (needed):**
- ✅ `UseCors()` — if frontend runs on different origin/port; configure with allowed origins.
- ❌ `UseAuthentication()` — must be added before `UseAuthorization()`.
- ❌ `UseAuthorization()` — policy-based: `AdminOnly`, `CustomerOnly`, `AuthenticatedOnly`.
- ❌ Endpoint mapping for all planned controllers (`mapControllers()`).
- ❌ Custom middleware for token extraction (Authorization header parsing).
- ❌ Exception handler (`UseExceptionHandler`) for production error pages.

---

## API Configuration

### Current State
- **Single endpoint**: `GET /weatherforecast` returning random data.
- **OpenAPI/Swagger**: Minimally configured — only `AddOpenApi()` called; no custom `ActionFilter` or `SwaggerGen` configuration.
- **No API versioning**: Not configured.
- **No global exception handling**: Unhandled exceptions return default 500.
- **No request validation**: No model state validation middleware; would rely on Data Annotations on DTOs.

### Required API Configuration (Phase 3+)
- `builder.Services.AddEndpointsApiExplorer();`
- `builder.Services.AddSwaggerGen(options => { ... });`
- Attribute routing `[HttpGet("...")]` on controllers.
- `[Authorize]` or `[Authorize(Policy = "...")]` on protected endpoints.
- `[FromBody] DTO` parameters on all POST/PUT endpoints.
- Model state validation: `if (!ModelState.IsValid) return BadRequest(ModelState);`.
- Custom middleware for consistent error response format.

---

## Authentication Configuration

**Currently NONE.** The backend has no authentication infrastructure.

### Required Authentication (Phase 2 — Critical)

1. **JWT Bearer Token Authentication**
   - `AddJwtBearer()` configuration.
   - Token validation parameters (validAudience, validIssuer, validateLifetime, etc.).
   - Secret key from `appsettings.json` (not hardcoded).

2. **User Model** — `Users` table with:
   - `id`, `name`, `email` (UNIQUE), `passwordHash` (NOT plaintext!), `role` (`'Admin'`/`'Customer'`), `status` (`'active'`/`'inactive'`), `createdAt`, `lastLoginAt`.

3. **Password Hashing**
   - BCrypt or ASP.NET Core Identity `PasswordHasher`.
   - **CRITICAL**: Current mock `authService` stores passwords in plaintext (`password: 'password123'` in users.js). Backend MUST hash on register, verify on login.

4. **Role-Based Authorization**
   - `policy: 'AdminOnly'` — requires `role = 'Admin'`.
   - `policy: 'CustomerOnly'` — requires `role = 'Customer'`.
   - `policy: 'AuthenticatedOnly'` — requires authenticated user.
   - Admin endpoints protected by `AdminOnly`.
   - Customer endpoints protected by `CustomerOnly` or `AuthenticatedOnly`.
   - Guest checkout — `AuthenticatedOnly` NOT required; allow anonymous order creation.

5. **Admin Registration Restriction**
   - Public `POST /api/auth/register` must set `role = 'Customer'` ONLY.
   - Admin accounts must be created via seed script or admin-only onboarding flow.
   - **Never** allow `role = 'admin'` via public registration endpoint.

6. **Token Expiration**
   - Access token: 15-30 minute expiration.
   - Refresh token: optional (if implemented); 7-30 day expiration.
   - Sliding expiration if needed.

7. **Login Flow**
   - `POST /api/auth/login` → verify email/password → generate JWT → return token + user info (without password).
   - `POST /api/auth/logout` → invalidate token (server-side blacklist or client-side token discard).
   - `GET /api/auth/me` — return current user from token (for profile pages).

8. **Forgot Password Flow**
   - `POST /api/auth/forgot-password` → validate email exists → send reset link (email sending deferred for v1).
   - `POST /api/auth/reset-password` → validate token → reset password with new hashed password.

---

## Authorization Requirements (from DesignDecisions.md)

| Rule | Implementation |
|------|----------------|
| **Admin and Customer only as registered users** | `Users.role` CHECK `('Admin', 'Customer')`; `Users.status` CHECK `('active', 'inactive')`. |
| **Guest is anonymous** | Orders can be created with `userId = NULL`, `isGuest = 1`; no authentication required for guest checkout. |
| **Admin accounts cannot be publicly registered** | `POST /api/auth/register` must enforce `role = 'Customer'`; admin creation via seed script only. |
| **Egypt only, EGP only** | Business rule — not a DB constraint; frontend validation + possibly config settings. |
| **COD only** | `Orders.paymentMethod` DEFAULT `'cod'` CHECK `([paymentMethod] = 'cod')`; no payment gateway tables. |

---

## Summary

| Aspect | Status | Gap |
|--------|--------|-----|
| **Project Structure** | ✅ Solution + 4 projects exist | Projects are empty placeholders (only `Class1.cs`). |
| **DbContext / EF Core** | ❌ Not configured | No database access layer; migrations not run. |
| **Controllers** | ❌ Zero controllers | Only `WeatherForecast` endpoint exists. |
| **Authentication** | ❌ None | No JWT, no password hashing, no token validation. |
| **Authorization** | ❌ None | No policies, no role-based protection. |
| **DI Registrations** | ❌ Minimal | Only `AddOpenApi()` registered. |
| **Middleware** | ⚠️ Partial | HTTPS redirection + OpenAPI only; auth middleware missing. |
| **API Exploration** | ❌ None | Swagger/OpenAPI not fully configured. |
| **Dependency Injection** | ❌ Incomplete | No service repositories, no DbContext registration. |
| **Seed Data** | ❌ Not run | No migrations executed; no database populated. |
| **Testing** | ❌ None | No unit/integration tests defined. |

**Overall Backend Status: NOT FUNCTIONAL for e-commerce requirements.** The backend is a minimal ASP.NET Core template with only a weather forecast endpoint. All e-commerce functionality (product CRUD, order processing, authentication, inventory management) must be implemented from scratch.

**Next Immediate Step:** Phase 1 — Configure EF Core DbContext, create initial migration, seed database with approved data (categories, sizes, shipping methods, store settings). Phase 2 — Implement authentication with JWT and password hashing. Phase 3 — Implement API controllers for core e-commerce operations.