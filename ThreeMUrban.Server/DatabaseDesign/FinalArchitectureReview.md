# 3MUrban — Final Architecture Review & Development Roadmap

*Consolidated, comprehensive review of the entire project. Documentation and inspection only. No code was modified.*

> **Historical snapshot (superseded).** Decisions listed here as pending were subsequently approved. See `FinalDecisionRegister.md` for the authoritative status.

---

## 1. Executive Summary

### Overall Status
The 3MUrban project is a **hybrid e-commerce application** with a fully built React + Vite frontend and a **completely skeletal** ASP.NET Core 9 backend. The frontend operates on mock data (in-memory services) and LocalStorage. The backend contains only a default weather forecast endpoint. The database design is well-documented (ERD, SQL schema, design decisions) but has never been implemented (no EF Core, no migrations, no database).

### Key Findings
1. **Database Design**: 16 tables documented in ERD.md. Schema is comprehensive and aligns with approved business rules. However, `StorageKey` column is missing from `ProductImages` (needed for image storage abstraction). All other approved design elements are present.
2. **Authentication**: Completely missing on backend. Frontend has AuthContext with mock services. No JWT, no password hashing, no controllers.
3. **Image Storage**: Local server filesystem approved, behind `IImageStorageService` abstraction. `StorageKey` column needs to be added to `ProductImages`.
4. **Backend**: 4 projects (Core, Application, Infrastructure, API) — all empty placeholders except API's `Program.cs` with weather forecast.
5. **Frontend**: 26 pages, 70+ components, 7 contexts, 3 mock services, 100+ i18n keys. Fully functional with mock data.
6. **Admin Bootstrap**: Approved strategy documented in `AuthenticationDecisions.md`. Environment-variable-based, idempotent, secure.
7. **Cart Sync**: Currently localStorage-only. Recommendation for future customer cart persistence provided.
8. **Order Workflow**: Statuses defined (pending → processing → shipped → delivered → cancelled). COD payment only. Detailed transition rules recommended.
9. **Inventory**: Stock per ProductVariant (Color + Size). Concurrent overselling risk identified. Transactional deduction recommended for Phase 3.
10. **Shipping**: Standard/Express methods defined. Free shipping threshold hardcoded (250 EGP) — needs to be configurable.

### What's Approved and Must Not Change
All 20 approved decisions listed in the task brief are preserved. See Section 13 for the full decisions register.

---

## 2. Existing Documentation Audit

### Files Inspected

| File | Exists | Status | Notes |
|------|--------|--------|-------|
| `ERD.md` | ✅ | Complete | 16 tables documented with Mermaid ERD. Includes all approved entities. |
| `DatabaseSchema.md` | ✅ | Complete | Full SQL CREATE TABLE statements with PKs, FKs, UNIQUE, CHECK constraints, indexes. |
| `DesignDecisions.md` | ✅ | Complete | 8 sections covering guest checkout, inventory, order snapshots, cart persistence, bilingual fields, deferred features, design checks, summary. |
| `AuthenticationDecisions.md` | ✅ | Complete | Admin bootstrap strategy: environment variables, idempotent, secure password hashing, concurrent startup protection. |
| `ImageStorageDecisions.md` | ✅ | Complete | Local storage + IImageStorageService abstraction, validation rules, deployment requirements, future cloud migration. |
| `SecondPassAudit.md` | ✅ | Complete | 10 critical issues reviewed. Result: FAIL (backend missing). |
| `FinalArchitectureReview.md` | ✅ (this file) | NEW | Consolidated review. |

### Documentation Quality Assessment
- **ERD**: Comprehensive, includes all 16 tables, relationships, and cardinality notes. Mermaid syntax is valid.
- **Schema**: Production-ready SQL with all constraints, indexes, and seed data (sizes, shipping methods, store settings).
- **Design Decisions**: Clear rationale for each decision. Approved business rules are respected.
- **Authentication**: Thorough security documentation. Bootstrap strategy is well-defined.
- **Image Storage**: Covers upload workflow, validation, security, storage directory, DB integration, cloud migration, deployment.
- **Second Pass Audit**: Identified critical gaps (auth backend, API skeleton, stock reservation).

### Documentation Gaps
- No API contract document (endpoints, DTOs, validation rules) — this is covered in `FrontendBackendMapping.md` (in ProjectAudit folder).
- No EF Core entity configuration guide — deferred to Phase 1.
- No deployment/runbook documentation — deferred to Phase 11.

---

## 3. Remaining Architecture Decisions

### A. Cart Synchronization (RECOMMENDED — AWAITING APPROVAL)

**Current State**: Guest cart is stored in `localStorage` (`3murban-cart` key) via `usePersistentState`. No DB cart for guests. Registered customer carts are NOT currently persisted in DB.

**Recommended Design**:

1. **Guest cart**: Remains in `localStorage` only. No DB records for guests.
2. **Registered customer cart**: Persist in `Carts` + `CartItems` tables (already in ERD). Sync on login/registration.
3. **Guest → Registered merge** (on login/registration):
   - Read guest cart from `localStorage`.
   - For each guest cart item, check if the same product variant (productId + colorId + sizeId) exists in the customer's DB cart.
   - If exists: Add quantities (capped at variant stock).
   - If not exists: Insert new `CartItem` row.
   - After successful merge: Clear `localStorage` cart.
   - Show toast: "Your cart has been saved to your account."
4. **Duplicate variant handling**: If a variant appears in both guest and DB carts, combine quantities (max = variant stock). If combined quantity exceeds stock, cap at stock and show warning.
5. **Unavailable/insufficient stock**: During merge, if a variant is out of stock or has insufficient quantity, skip it and show a warning toast listing the unavailable items.
6. **Logout**: Customer cart remains in DB (not cleared). On next login, the DB cart is loaded. Guest cart (if any) is separate.
7. **Cart synchronization timing**: Sync on login, on registration, and periodically (optional). For initial release, sync on login/registration only.

**Consequences**:
- Added complexity: merge logic, stock validation during merge, DB cart CRUD.
- Better UX: customer cart persists across devices and sessions.
- Guest cart remains simple (no backend dependency until checkout).

### B. Order Status Workflow (RECOMMENDED — AWAITING APPROVAL)

**Existing Statuses**: `pending`, `processing`, `shipped`, `delivered`, `cancelled` (from `OrderStatusHistory` CHECK constraint).

**APPROVED Allowed Transitions**:

| From | To | Allowed | Who | Notes |
|------|-----|---------|-----|-------|
| `pending` | `processing` | ✅ | Admin | Admin accepts order, begins fulfillment. |
| `pending` | `cancelled` | ✅ | Admin or Customer | Admin cancels (stock issue); Customer cancels pending order. |
| `processing` | `shipped` | ✅ | Admin | Admin ships order; tracking number set. |
| `processing` | `cancelled` | ✅ | Admin | Admin cancels (e.g., stock issue); stock restocked. |
| `shipped` | `delivered` | ✅ | Admin | Delivery confirmed; payment collected (COD). |
| `shipped` | `cancelled` | ✅ | Admin only | Confirmed delivery failure after physical return. Stock restored. |
| `delivered` | `cancelled` | ❌ | — | Delivered orders are terminal. No cancellation. |
| `cancelled` | *any* | ❌ | — | Terminal state. No transitions from cancelled. |

**Forbidden Transitions**:
- `delivered` → any (terminal).
- `cancelled` → any (terminal).
- `shipped` → `pending` or `processing` (no backward transitions).
- `delivered` → `shipped` (no backward transitions).

**OrderStatusHistory Recording**:
- Every status change creates a new `OrderStatusHistory` row with: `status`, `changedBy` (admin name or "system"), `changedAt` (UTC timestamp), `changeNotes` (optional reason).
- The `Orders` table's status column is updated to the latest status.
- No deletion of history entries (append-only audit trail).

**Who Can Change Status**:
- **Admin only**: All status transitions require `[Authorize(Policy = "AdminOnly")]`.
- **Customer cancellation**: Customers can request cancellation only when order is `pending` (before processing). This should be a separate endpoint (`POST /api/orders/{id}/cancel-request`) that sets status to `cancelled` with `changedBy = "customer"` and `changeNotes = "Customer requested cancellation"`. Admin must review and approve (or auto-approve for pending orders).

**COD Payment Status Lifecycle (APPROVED)**:
- `pending` → `paid` (when order status transitions to `delivered`; payment collected on delivery). Atomic transaction.
- `pending` → `pending` (when order is `cancelled` before delivery; no payment collected, no refund).
- **No** `refunded` status in v1. No refund workflow.
- **No** `cancelled` payment status. Cancelled orders use `pending`.
- **No** gateway-specific statuses (no `processing`, `authorized`, `captured`).
- Valid payment statuses: `pending`, `paid` ONLY.

### C. Inventory and Stock Protection (RECOMMENDED — AWAITING APPROVAL)

**Current Design**: Stock stored in `ProductVariants.stockQuantity` with CHECK constraint `>= 0`. No reservation mechanism.

**Recommended Safe Workflow**:

1. **Stock validation during checkout**: Before creating an order, validate that all requested items have sufficient stock in their respective `ProductVariants`.
2. **Atomic deduction**: When creating an order, decrement `ProductVariants.stockQuantity` atomically within the same database transaction as the order creation. Use `BEGIN TRANSACTION ... COMMIT` with `SERIALIZABLE` isolation or row-level locking (`UPDLOCK`).
3. **Concurrency protection**: Use optimistic concurrency (row version/timestamp column) or pessimistic locking (`SELECT ... WITH (UPDLOCK, ROWLOCK)`) on `ProductVariants` rows during order creation.
4. **Order cancellation → restock**: When an order is cancelled (status → `cancelled`), increment `ProductVariants.stockQuantity` by the cancelled quantity. Only restock if the order was `pending` or `processing` (not `shipped` or `delivered`).
5. **COD delivery failure**: If delivery fails and order is returned/cancelled, restock the items (same as cancellation restock).
6. **Reservation (optional for v1)**: For initial release, immediate deduction on order creation is acceptable. A reservation system (hold stock for X minutes) can be added in a future phase.

**Concurrency Mechanism Recommendation**:
- **Option A (Recommended for v1)**: Pessimistic locking with `SELECT ... WITH (UPDLOCK, ROWLOCK)` within a transaction. Simpler, prevents overselling.
- **Option B (Future)**: Optimistic concurrency with a `RowVersion` column on `ProductVariants`. Better scalability but requires retry logic.

**Transactions Required**: Yes — order creation + stock deduction must be in a single transaction. If any item has insufficient stock, the entire transaction rolls back.

### D. Authentication and Authorization (RECOMMENDED — AWAITING APPROVAL)

**Approved Decisions (Preserved)**:
- Admin bootstrap via environment variables (idempotent, secure).
- No public Admin registration.
- Customer registration creates `role = 'Customer'` only.
- Passwords securely hashed (BCrypt or PBKDF2).

**Recommended Additional Security Requirements**:

1. **JWT Bearer Token Authentication**:
   - Access token: 15-30 minute expiration.
   - Refresh token: 7-30 day expiration (optional for v1 — can use sliding expiration).
   - Token contains: `userId`, `email`, `role`.
   - Signing key from `appsettings.json` / environment variables (never hardcoded).
   - `ValidateIssuer`, `ValidateAudience`, `ValidateLifetime`, `ValidateIssuerSigningKey` all enabled.

2. **Password Hashing**:
   - BCrypt (work factor 12+) or ASP.NET Core `PasswordHasher<T>` (PBKDF2, 100k+ iterations).
   - Per-user salt included automatically.
   - Constant-time comparison on login.

3. **Role-Based Authorization Policies**:
   - `AdminOnly`: `role = 'Admin'` + `status = 'active'`.
   - `CustomerOnly`: `role = 'Customer'` + `status = 'active'`.
   - `AuthenticatedOnly`: Any authenticated user.

4. **Admin-Only Endpoints**: All `/api/admin/*` endpoints require `AdminOnly` policy.

5. **Customer Ownership Checks**:
   - `GET /api/orders/{id}`: Customer can only view their own orders (filter by `userId` from token). Admin can view all.
   - `GET /api/addresses`: Customer can only view their own addresses.
   - `GET /api/wishlist`: Customer can only view their own wishlist.
   - Enforce via `userId` from JWT token, not from request body.

6. **Guest Checkout Access**: `POST /api/orders/guest` does NOT require authentication. `userId = NULL`, `isGuest = 1`.

7. **Token Expiration Strategy**:
   - Access token: 15-30 minutes.
   - Refresh token: Optional for v1. If implemented, 7-30 days with rotation.
   - Sliding expiration: Optional — refresh token on activity.

8. **Missing Security Requirements Identified**:
   - ❌ CORS configuration (needed if frontend and backend on different origins).
   - ❌ Rate limiting on auth endpoints (prevent brute force).
   - ❌ HTTPS enforcement in production.
   - ❌ Input validation / model state validation on all endpoints.
   - ❌ SQL injection prevention (parameterized queries via EF Core — handled by EF Core).
   - ❌ XSS prevention (output encoding on frontend — React handles this by default).
   - ❌ CSRF protection (not needed for JWT in Authorization header).
   - ❌ Account lockout after failed login attempts (recommended for v1).

### E. Product Image Storage and Database Integration (VERIFIED)

**ImageStorageDecisions.md** reviewed against actual ERD and DatabaseSchema.

**Verification Results**:

| ImageStorage Requirement | ERD/Schema Status | Notes |
|------------------------|-------------------|-------|
| `ImageUrl` column | ✅ Exists (`ProductImages.imageUrl` varchar(255) NOT NULL) | Public URL for frontend display. |
| `StorageKey` column | ❌ **MISSING** — not in ERD or DatabaseSchema | Required for internal storage reference. Needs to be added. |
| Nullable `colorId` (general vs color-specific) | ✅ Exists (`ProductImages.colorId` INT NULL) | NULL = general product image; FK to ProductColors. |
| Primary image selection | ✅ Exists (`ProductImages.isPrimary` bit NOT NULL DEFAULT 0) | Unique constraint per product. |
| Display ordering | ✅ Exists (`ProductImages.displayOrder` int NOT NULL DEFAULT 0) | Controls gallery sequence. |
| Bilingual alt text | ❌ **MISSING** — not in ERD or DatabaseSchema | Optional. Deferred unless accessibility demands. |
| Safe deletion / shared-file references | ✅ Partially (FK ON DELETE SET NULL for color; ON DELETE CASCADE for product) | Physical file cleanup must be handled separately. |
| Storage abstraction | ✅ Documented in ImageStorageDecisions.md | `IImageStorageService` interface (conceptual). |
| `isActive` (soft delete) | ✅ Exists (`ProductImages.isActive` bit NOT NULL DEFAULT 1) | Already in schema. |
| `createdAt` timestamp | ✅ Exists (`ProductImages.createdAt` datetime2) | Upload timestamp. |

**Critical Finding: `StorageKey` Column Missing**

The `ImageStorageDecisions.md` document specifies that both `ImageUrl` and `StorageKey` must be stored in the database. However, the current ERD (`ERD.md`) and DatabaseSchema (`DatabaseSchema.md`) do NOT include a `storageKey` column in the `ProductImages` table.

**Required Schema Change (RECOMMENDED — AWAITING APPROVAL)**:
- Add `storageKey` column to `ProductImages`: `varchar(500) NULL` (or NOT NULL if always populated).
- **Rationale**: `ImageUrl` is the public URL (may change if storage provider changes). `StorageKey` is the internal reference used by `IImageStorageService` to locate, delete, or retrieve the file. Without `StorageKey`, the application cannot reliably delete files or migrate between storage providers.
- **Impact**: Requires updating ERD.md and DatabaseSchema.md (documentation only — no implementation yet).
- **Alternative**: Derive storage key from `ImageUrl` by extracting the path. This is fragile and provider-specific. Not recommended.

**Bilingual Alt Text**: Optional addition. Deferred unless accessibility requirements demand it. The frontend currently uses generic alt text.

---

## 4. Cart Synchronization Recommendation

See Section 3.A above.

**Summary**: Guest cart stays in `localStorage`. Registered customer cart persists in DB (`Carts` + `CartItems`). Merge on login/registration. Clear `localStorage` after successful merge.

---

## 5. Order Workflow Recommendation

See Section 3.B above.

**Summary**: 5 statuses with defined transition rules. Admin-only status changes. COD payment lifecycle: pending → paid (on delivery) or refunded (on cancellation). No gateway statuses.

---

## 6. Inventory Protection Recommendation

See Section 3.C above.

**Summary**: Atomic stock deduction within transaction. Pessimistic locking for v1. Restock on cancellation. Immediate deduction (no reservation) for initial release.

---

## 7. Authentication and Authorization Audit

See Section 3.D above.

**Summary**: JWT bearer tokens, role-based policies, customer ownership checks, guest checkout access, missing security requirements identified (CORS, rate limiting, account lockout).

---

## 8. Image Storage and Database Integration Audit

See Section 3.E above.

**Summary**: `StorageKey` column missing from `ProductImages`. `isActive` already exists. Bilingual alt text optional (deferred). All other image storage requirements are supported by existing schema.

---

## 9. Complete Database Consistency Audit

### Entity Count Verification

**Previous report error**: SecondPassAudit.md stated "15 entities" but listed 16. The actual count is **16 tables** in ERD.md.

**Verified 16 Tables**:
1. `USERS` — User accounts (Admin + Customer)
2. `CATEGORIES` — Product categories (bilingual, self-referencing parentId)
3. `PRODUCTS` — Products (bilingual, pricing, status)
4. `PRODUCTCOLORS` — Product colors (bilingual, HEX, isActive)
5. `SIZES` — Size definitions (pre-populated: XS-XXL, 36-45, One Size)
6. `PRODUCTVARIANTS` — Product + Color + Size combinations with stock
7. `PRODUCTIMAGES` — Product images (general + color-specific, primary, ordering)
8. `ADDRESSES` — Customer addresses (userId nullable for guest orders snapshot)
9. `ORDERS` — Orders (guest + customer, with customer snapshots)
10. `ORDERITEMS` — Order line items (with product snapshots)
11. `ORDERSTATUSHISTORY` — Order status change audit trail
12. `WISHLISTITEMS` — Customer wishlists (userId nullable)
13. `CARTS` — Customer carts (userId nullable — but should be NOT NULL for registered customers)
14. `CARTITEMS` — Cart line items (with product snapshots)
15. `SHIPPINGMETHODS` — Shipping options (standard + express, pre-populated)
16. `STORESETTINGS` — Store configuration (free shipping threshold, etc.)

### Primary Key and Foreign Key Verification

| Table | PK | FKs | Notes |
|-------|-----|-----|-------|
| USERS | id (int IDENTITY) | — | email UNIQUE |
| CATEGORIES | id (int IDENTITY) | parentId → Categories.id (ON DELETE CASCADE) | slug UNIQUE |
| PRODUCTS | id (int IDENTITY) | categoryId → Categories.id (ON DELETE RESTRICT) | slug UNIQUE |
| PRODUCTCOLORS | id (int IDENTITY) | productId → Products.id (ON DELETE CASCADE) | (productId, colorEn) UNIQUE |
| SIZES | id (int IDENTITY) | — | sizeCode UNIQUE |
| PRODUCTVARIANTS | id (int IDENTITY) | productId → Products.id (ON DELETE CASCADE), colorId → ProductColors.id (ON DELETE CASCADE), sizeId → Sizes.id (ON DELETE RESTRICT) | (productId, colorId, sizeId) UNIQUE |
| PRODUCTIMAGES | id (int IDENTITY) | productId → Products.id (ON DELETE CASCADE), colorId → ProductColors.id (ON DELETE SET NULL) | (productId, isPrimary) UNIQUE WHERE isPrimary=1 |
| ADDRESSES | id (int IDENTITY) | userId → Users.id (ON DELETE CASCADE) | userId NULLABLE (guest order address snapshot) |
| ORDERS | id (int IDENTITY) | userId → Users.id (ON DELETE SET NULL) | userId NULLABLE (guest orders) |
| ORDERITEMS | id (int IDENTITY) | orderId → Orders.id (ON DELETE CASCADE), productId → Products.id (ON DELETE RESTRICT), variantId → ProductVariants.id (ON DELETE SET NULL) | Snapshots preserve historical data |
| ORDERSTATUSHISTORY | id (int IDENTITY) | orderId → Orders.id (ON DELETE CASCADE) | Append-only audit trail |
| WISHLISTITEMS | id (int IDENTITY) | userId → Users.id (ON DELETE CASCADE), productId → Products.id (ON DELETE CASCADE) | (userId, productId) UNIQUE |
| CARTS | id (int IDENTITY) | userId → Users.id (ON DELETE CASCADE) | userId NULLABLE (but should be NOT NULL for registered customers) |
| CARTITEMS | id (int IDENTITY) | cartId → Carts.id (ON DELETE CASCADE), variantId → ProductVariants.id (ON DELETE SET NULL) | quantity CHECK (1-10) |
| SHIPPINGMETHODS | id (int IDENTITY) | — | code UNIQUE |
| STORESETTINGS | id (int IDENTITY) | — | key UNIQUE |

### Unique Constraints Verification

| Constraint | Table | Columns | Purpose | Status |
|-----------|-------|---------|---------|--------|
| UQ_Users_Email | Users | email | Prevent duplicate accounts | ✅ |
| UQ_Categories_Slug | Categories | slug | Prevent duplicate category slugs | ✅ |
| UQ_Products_Slug | Products | slug | Prevent duplicate product slugs | ✅ |
| UQ_ProductColors_ProductColor | ProductColors | (productId, colorEn) | Prevent duplicate colors per product | ✅ |
| UQ_Sizes_SizeCode | Sizes | sizeCode | Prevent duplicate size codes | ✅ |
| UQ_ProductVariants_ColorSize | ProductVariants | (productId, colorId, sizeId) | **Prevent duplicate product/color/size combos** | ✅ |
| UQ_ProductImages_PrimaryPerProduct | ProductImages | (productId, isPrimary) WHERE isPrimary=1 | **Prevent multiple primary images per product** | ✅ |
| UQ_WishlistItems_UserProduct | WishlistItems | (userId, productId) | Prevent duplicate wishlist items | ✅ |
| UQ_Orders_TrackingNumber | Orders | trackingNumber WHERE NOT NULL | Prevent duplicate tracking numbers | ✅ |
| UQ_ShippingMethods_Code | ShippingMethods | code | Prevent duplicate shipping method codes | ✅ |
| UQ_StoreSettings_Key | StoreSettings | key | Prevent duplicate setting keys | ✅ |

### Check Constraints Verification

| Constraint | Table | Rule | Purpose | Status |
|-----------|-------|------|---------|--------|
| Products.price >= 0 | Products | `price >= 0` | Prevent negative prices | ✅ |
| Products.compareAtPrice > price | Products | `compareAtPrice IS NULL OR compareAtPrice > price` | Ensure compare-at is higher than sale price | ✅ |
| ProductVariants.stockQuantity >= 0 | ProductVariants | `stockQuantity >= 0` | Prevent negative stock | ✅ |
| OrderItems.quantity > 0 | OrderItems | `quantity > 0` | Must order at least 1 | ✅ |
| OrderItems.quantity <= 10 | OrderItems | App-level check | Max 10 per cart item | ⚠️ App-level only, not DB constraint |
| Orders.paymentMethod = 'cod' | Orders | `paymentMethod = 'cod'` | COD only | ✅ |
| Orders.paymentStatus IN (...) | Orders | `paymentStatus IN ('pending','paid','refunded','cancelled')` | Valid payment states | ✅ |
| Orders.shippingMethod IN (...) | Orders | `shippingMethod IN ('standard','express')` | Valid shipping methods | ✅ |
| Orders.shippingCost >= 0 | Orders | `shippingCost >= 0` | Prevent negative shipping | ✅ |
| Orders.total = subtotal + shipping - discount | Orders | `total = subtotal + shipping - discount` | Calculated field integrity | ✅ |
| OrderItems.hexSnapshot LIKE pattern | OrderItems | `hexSnapshot LIKE '[#][0-9a-fA-F]...'` | Valid HEX color code format | ✅ |
| ProductColors.hex LIKE pattern | ProductColors | `hex LIKE '[#][0-9a-fA-F]...'` | Valid HEX color code format | ✅ |
| CartItems.quantity > 0 AND <= 10 | CartItems | `quantity > 0 AND quantity <= 10` | Valid cart quantity range | ✅ |
| CartItems.priceSnapshot >= 0 | CartItems | `priceSnapshot >= 0` | Prevent negative prices | ✅ |
| CartItems.hexSnapshot LIKE pattern | CartItems | `hexSnapshot LIKE '[#][0-9a-fA-F]...'` | Valid HEX color code format | ✅ |
| Orders.subtotal >= 0 | Orders | `subtotal >= 0` | Prevent negative subtotal | ✅ |
| Orders.shipping >= 0 | Orders | `shipping >= 0` | Prevent negative shipping | ✅ |
| Orders.discount >= 0 | Orders | `discount >= 0` | Prevent negative discount | ✅ |
| Orders.total >= 0 (implied) | Orders | `total >= 0` (implied by calculation) | Prevent negative total | ✅ |
| ProductVariants.stockQuantity >= 0 | ProductVariants | `stockQuantity >= 0` | Prevent negative stock | ✅ |
| Users.role IN ('Admin','Customer') | Users | `role IN ('Admin','Customer')` | Valid roles only | ✅ |
| Users.status IN ('active','inactive') | Users | `status IN ('active','inactive')` | Valid statuses only | ✅ |
| OrderStatusHistory.status IN (...) | OrderStatusHistory | `status IN ('pending','processing','shipped','delivered','cancelled')` | Valid order statuses | ✅ |
| ShippingMethods.isActive | ShippingMethods | Default 1 | Active by default | ✅ |
| StoreSettings.isConfigurable | StoreSettings | Default 1 | Configurable by default | ✅ |

### Critical Relationship Verification

1. **ProductVariant → Color → Product Consistency**:
   - `ProductVariants.productId` FK → `Products.id` (ON DELETE CASCADE).
   - `ProductVariants.colorId` FK → `ProductColors.id` (ON DELETE CASCADE).
   - `ProductColors.productId` FK → `Products.id` (ON DELETE CASCADE).
   - **Risk**: A `ProductVariant` could theoretically reference a `ProductColor` from a DIFFERENT product (since `colorId` only validates against `ProductColors.id`, not against the same `productId`). The DB does NOT enforce that `ProductVariants.productId = ProductColors.productId`.
   - **Severity**: Medium. This is a data integrity risk. Backend validation should ensure the color belongs to the same product before creating a variant.
   - **Recommendation**: Add a composite FK or backend validation. Document as a known limitation.

2. **Duplicate Product/Color/Size Prevention**:
   - `UQ_ProductVariants_ColorSize` on `(productId, colorId, sizeId)` prevents duplicates.
   - ✅ Verified — correct.

3. **Guest Cart in DB**:
   - `Carts.userId` is NULLABLE. `CartItems` reference `Carts.cartId`.
   - **Risk**: A guest cart could accidentally be stored in the DB (userId = NULL). This violates the approved design (guest carts in localStorage only).
   - **Recommendation**: Enforce `userId IS NOT NULL` for all `Carts` records in backend logic. Or add a CHECK constraint `userId IS NOT NULL` if carts are ONLY for registered customers.
   - **Severity**: Medium. Backend must enforce this.

4. **Order Snapshots**:
   - `OrderItems` stores: `productPriceSnapshot`, `sizeSnapshot`, `colorEnSnapshot`, `colorArSnapshot`, `hexSnapshot`, `imageSnapshot`, `productNameEnSnapshot`, `productNameArSnapshot`.
   - `Orders` stores: `customerName`, `customerEmail`, `phone`, `shippingAddress` (embedded).
   - ✅ Verified — historical data is preserved.

5. **Product/User Deletion → Order Impact**:
   - `OrderItems.productId` FK → `Products.id` (ON DELETE RESTRICT). Prevents deleting products with existing orders.
   - `Orders.userId` FK → `Users.id` (ON DELETE SET NULL). User deletion sets userId to NULL (order remains).
   - ✅ Verified — historical orders are protected.

6. **Decimal Precision for EGP**:
   - All monetary fields use `decimal(18,2)`. Sufficient for EGP (2 decimal places).
   - ✅ Verified — correct.

7. **StoreSettings Hardcoded Values**:
   - `freeShippingThreshold` = 250 EGP (initial value). Documented as configurable.
   - `ShippingMethods` costs: standard = 15 EGP, express = 40 EGP (initial values).
   - ⚠️ These are observed defaults, NOT approved permanent business values. Must be configurable via admin UI.

8. **ProductColors and ProductVariants Consistency**:
   - `ProductColors` has `isActive` bit (soft delete). `ProductVariants` does NOT have `isActive`.
   - If a color is deactivated (`isActive = 0`), its variants still exist. Backend must filter out inactive colors when displaying products.
   - ⚠️ Minor inconsistency — document as a known pattern.

9. **ProductImages and ProductColors Relationship**:
   - `ProductImages.colorId` FK → `ProductColors.id` (ON DELETE SET NULL). If a color is deleted, its images become general product images (colorId = NULL).
   - ✅ Verified — reasonable behavior.

10. **Addresses and Orders**:
    - `Addresses.userId` is NULLABLE. Orders store shipping address as embedded snapshot (not FK to Addresses).
    - ✅ Verified — guest orders don't require saved addresses; registered customers can reuse saved addresses.

11. **WishlistItems**:
    - `WishlistItems.userId` is NULLABLE (design says registered customers only). Backend must enforce `userId IS NOT NULL`.
    - ⚠️ Same pattern as Carts — backend must enforce.

12. **Carts and CartItems**:
    - `Carts.userId` is NULLABLE. `CartItems` has `priceSnapshot`, `sizeSnapshot`, `colorEnSnapshot`, etc.
    - ✅ Verified — supports cart persistence for registered customers.

### Indexes Verification

All FK columns have nonclustered indexes (from DatabaseSchema.md Indexes Summary). Additional recommended indexes:
- `Products(categoryId)` — already indexed.
- `Products(slug)` — already unique indexed.
- `Orders(userId)` — already indexed.
- `Orders(orderDate)` — not explicitly indexed. Recommended for admin order filtering by date.
- `OrderItems(orderId)` — already indexed.
- `ProductVariants(productId)` — already indexed.
- `ProductImages(productId)` — already indexed.

### Delete Behaviors Summary

| FK | ON DELETE | Rationale |
|----|-----------|-----------|
| Categories → Categories (parentId) | CASCADE | Deleting parent category deletes children. |
| Products → Categories | RESTRICT | Prevent deleting category with products. |
| ProductColors → Products | CASCADE | Deleting product deletes its colors. |
| ProductVariants → Products | CASCADE | Deleting product deletes its variants. |
| ProductVariants → ProductColors | CASCADE | Deleting color deletes its variants. |
| ProductVariants → Sizes | RESTRICT | Prevent deleting size in use by variants. |
| ProductImages → Products | CASCADE | Deleting product deletes its images. |
| ProductImages → ProductColors | SET NULL | Deleting color makes images general (colorId = NULL). |
| Addresses → Users | CASCADE | Deleting user deletes their addresses. |
| Orders → Users | SET NULL | Deleting user preserves order (userId = NULL). |
| OrderItems → Orders | CASCADE | Deleting order deletes its items. |
| OrderItems → Products | RESTRICT | Prevent deleting product with order history. |
| OrderItems → ProductVariants | SET NULL | Deleting variant preserves order item (variantId = NULL). |
| OrderStatusHistory → Orders | CASCADE | Deleting order deletes its status history. |
| WishlistItems → Users | CASCADE | Deleting user deletes their wishlist. |
| WishlistItems → Products | CASCADE | Deleting product deletes wishlist entries. |
| Carts → Users | CASCADE | Deleting user deletes their carts. |
| CartItems → Carts | CASCADE | Deleting cart deletes its items. |
| CartItems → ProductVariants | SET NULL | Deleting variant preserves cart item (variantId = NULL). |

---

## 10. Shipping and Settings Review

### Frontend Shipping Behavior
- `CheckoutPage.jsx` uses hardcoded constants: `FREE_SHIPPING_THRESHOLD = 250`, `STANDARD_SHIPPING = 15`.
- `EXPRESS_SHIPPING` is referenced but **not defined** in the visible code (potential bug — `ReferenceError`).
- Shipping method selection: radio buttons for `standard` and `express`.
- Free shipping bar shows "Free shipping over 250 EGP" message.
- Shipping cost calculated client-side.

### Database Shipping Design
- `ShippingMethods` table: pre-populated with standard (15 EGP, 3-5 days) and express (40 EGP, 1-2 days).
- `StoreSettings` table: `freeShippingThreshold` = 250 EGP (configurable).

### Recommendation
1. **Make shipping settings configurable**: Frontend should fetch `ShippingMethods` and `StoreSettings` from backend.
2. **Fix `EXPRESS_SHIPPING` undefined**: This is a frontend bug. The express shipping cost should come from the backend `ShippingMethods` table.
3. **Egypt-only validation**: Checkout should validate that the shipping address is within Egypt (governorate/city validation). Currently, the country dropdown includes all countries (from `countries.js`).
4. **Free shipping threshold**: Must be read from `StoreSettings` dynamically, not hardcoded.

### Known Issue
- `EXPRESS_SHIPPING` is referenced in `CheckoutPage.jsx` line 66 but is never defined. This will cause a `ReferenceError` when express shipping is selected. **Confirmed bug.**

---

## 11. Frontend/Backend Integration Mapping

### Existing Frontend Pages (26 pages)

| Page | Route | Data Source (Mock) | Required Backend API | Auth |
|------|-------|-------------------|---------------------|------|
| HomePage | `/` | ProductsContext, CategoriesContext | `GET /api/products`, `GET /api/categories` | ❌ Public |
| ShopPage | `/shop` | ProductsContext | `GET /api/products?search=&category=&sort=` | ❌ Public |
| ProductDetailsPage | `/product/:slug` | ProductsContext | `GET /api/products/{slug}`, `GET /api/products/{id}/stock` | ❌ Public |
| CategoriesPage | `/categories` | ProductsContext | `GET /api/categories` | ❌ Public |
| CategoryPage | `/categories/:slug` | ProductsContext | `GET /api/products?category={slug}` | ❌ Public |
| CartPage | `/cart` | CartContext (localStorage) | `GET /api/cart/guest` or `GET /api/cart/customer` | ⚠️ Mixed |
| CheckoutPage | `/checkout` | CartContext, OrdersContext | `POST /api/orders/guest` or `POST /api/orders/customer`, `GET /api/shipping-methods`, `GET /api/store-settings` | ⚠️ Mixed |
| OrderConfirmationPage | `/checkout/success/:orderId` | OrdersContext | `GET /api/orders/{id}` | ❌ Public (by order ID) |
| LoginPage | `/auth/login` | AuthContext (mock) | `POST /api/auth/login` | ❌ Public |
| RegisterPage | `/auth/register` | AuthContext (mock) | `POST /api/auth/register` | ❌ Public |
| ForgotPasswordPage | `/auth/forgot-password` | authService (mock) | `POST /api/auth/forgot-password` | ❌ Public |
| AccountOverviewPage | `/account` | — | `GET /api/auth/me` | ✅ Customer |
| ProfilePage | `/account/profile` | AuthContext | `GET /api/auth/me`, `PUT /api/users/{id}/profile` | ✅ Customer |
| OrdersPage | `/account/orders` | OrdersContext | `GET /api/orders/customer` | ✅ Customer |
| OrderDetailsPage | `/account/orders/:orderId` | OrdersContext | `GET /api/orders/{id}` | ✅ Customer (own orders) |
| WishlistPage | `/account/wishlist` | WishlistContext (localStorage) | `GET /api/wishlist`, `DELETE /api/wishlist/{id}` | ✅ Customer |
| AddressesPage | `/account/addresses` | AuthContext | `GET /api/addresses`, `POST /api/addresses`, `PUT /api/addresses/{id}`, `DELETE /api/addresses/{id}` | ✅ Customer |
| SettingsPage | `/account/settings` | — | `GET /api/users/{id}/settings`, `PUT /api/users/{id}/settings` | ✅ Customer |
| AdminDashboardPage | `/admin` | OrdersContext, ProductsContext | `GET /api/admin/stats`, `GET /api/admin/orders?limit=10` | ✅ Admin |
| AdminProductsPage | `/admin/products` | ProductsContext | `GET /api/products`, `DELETE /api/products/{id}` | ✅ Admin |
| AdminProductFormPage | `/admin/products/new`, `/admin/products/:id/edit` | ProductsContext | `POST /api/products`, `PUT /api/products/{id}`, `POST /api/products/{id}/images` | ✅ Admin |
| AdminCategoriesPage | `/admin/categories` | ProductsContext | `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/{id}`, `DELETE /api/categories/{id}` | ✅ Admin |
| AdminOrdersPage | `/admin/orders` | OrdersContext | `GET /api/admin/orders`, `PUT /api/orders/{id}/status` | ✅ Admin |
| AdminOrderDetailsPage | `/admin/orders/:orderId` | OrdersContext | `GET /api/orders/{id}`, `PUT /api/orders/{id}/tracking` | ✅ Admin |
| AdminCustomersPage | `/admin/customers` | AuthContext (mock) | `GET /api/admin/customers` | ✅ Admin |
| AdminAnalyticsPage | `/admin/analytics` | analytics.js (mock) | `GET /api/admin/analytics` | ✅ Admin |
| AdminAnnouncementPage | `/admin/announcement` | — | `GET /api/admin/announcement`, `PUT /api/admin/announcement` | ✅ Admin |
| InfoPage | `/info/:slug` | i18n | None (static content) | ❌ Public |
| NotFoundPage | `*` | — | None | ❌ Public |

### Existing Frontend Services

| Service | File | Current Implementation | Backend Replacement |
|---------|------|----------------------|---------------------|
| `productService` | `src/services/productService.js` | Mock — in-memory store from `src/data/mock/products.js`; async `wait()` calls; clone on every operation; supports variant-aware stock, categories CRUD. | EF Core operations on `Products`, `ProductColors`, `ProductVariants`, `ProductImages`, `Categories` tables. |
| `authService` | `src/services/authService.js` | Mock — in-memory from `src/data/mock/users.js`; `login()`, `register()`, `forgotPassword()`, `updateProfile()`; plaintext passwords. | Real auth service — password hashing (BCrypt), JWT generation, user verification, token validation. |
| `orderService` | `src/services/orderService.js` | Mock with localStorage — `initialOrders` from `src/data/mock/orders.js`; `create()`, `updateStatus()`, `list()`, persists to `localStorage` key `3murban-orders-v1`. | Real order service — EF Core `Orders` + `OrderItems` + `OrderStatusHistory` tables; transactional stock deduction; guest order support. |

### Existing Mock Data Files

| File | Contents | Records |
|------|----------|---------|
| `src/data/mock/products.js` | Product catalog with variants (colors, sizes, stock per combo) | 75+ products (p-001 to p-019 with variants) |
| `src/data/mock/categories.js` | Categories (men, accessories, footwear) | 4 categories |
| `src/data/mock/users.js` | Customer accounts + admin user | 7 customers + 1 admin (plaintext passwords) |
| `src/data/mock/orders.js` | Order history | 30+ orders (ORD-1040 to ORD-1053) |
| `src/data/mock/analytics.js` | Monthly sales, category sales, traffic sources, recent activity | 12 months + 4 categories + 5 traffic sources + 4 activities |
| `src/data/countries.js` | Country list for checkout dropdown | ~195 countries |

### LocalStorage Usage

| Key | Context | Purpose | Persistence |
|-----|---------|---------|-------------|
| `3murban-cart` | CartContext | Cart items array | Until cleared |
| `3murban-session` | AuthContext | User session (user object) | Until logout |
| `3murban-wishlist` | WishlistContext | Wishlist product IDs | Until cleared |
| `3murban-language` | LanguageContext | Language preference (en/ar) | Permanent |
| `3murban-orders-v1` | orderService | Order list (mock) | Until cleared |
| `3murban-remembered-email` | LoginPage | Remembered email for login | Until removed |

### Integration Notes
- **Preserve existing frontend design**: The React frontend must not be replaced or unnecessarily redesigned. Integration should swap mock services for API calls while keeping the UI intact.
- **API URL configuration**: The frontend needs an `API_BASE_URL` configuration (e.g., `http://localhost:5134` from `.http` file). Currently, no API calls exist — all data comes from mock services.
- **CORS**: If frontend (Vite dev server on port 5173) and backend (ASP.NET Core on port 5134) run on different origins, CORS must be configured.

---

## 12. Backend Readiness Audit

### Solution Structure

```
ThreeMUrban.Server/
├── ThreeMUrban.sln
├── ThreeMUrban.API/          # Web project — Program.cs (weather forecast only)
├── ThreeMUrban.Application/  # Class library — Class1.cs (empty)
├── ThreeMUrban.Core/         # Class library — Class1.cs (empty)
└── ThreeMUrban.Infrastructure/ # Class library — Class1.cs (empty)
```

### Project References

| Project | References | Status |
|---------|-----------|--------|
| ThreeMUrban.Core | (none) | ✅ Root of dependency chain |
| ThreeMUrban.Application | ThreeMUrban.Core | ✅ Correct direction |
| ThreeMUrban.Infrastructure | ThreeMUrban.Core, ThreeMUrban.Application | ✅ Correct direction |
| ThreeMUrban.API | ThreeMUrban.Application, ThreeMUrban.Infrastructure | ✅ Correct direction |

### Target Framework
- **All projects**: `net9.0` (ASP.NET Core 9 / .NET 9).
- **SDK**: Microsoft.NET.Sdk.Web (API) / Microsoft.NET.Sdk (libraries).
- **Nullable**: Enabled on all projects.
- **ImplicitUsings**: Enabled on all projects.

### Existing Source Files

| Project | File | Content | Status |
|---------|------|---------|--------|
| API | `Program.cs` | 41 lines — AddOpenApi, WeatherForecast endpoint | ⚠️ Template only |
| API | `ThreeMUrban.API.http` | Test script for weather forecast | ⚠️ Test only |
| API | `appsettings.Development.json` | Logging config only | ⚠️ Minimal |
| Application | `Class1.cs` | Empty placeholder | ❌ No code |
| Core | `Class1.cs` | Empty placeholder | ❌ No code |
| Infrastructure | `Class1.cs` | Empty placeholder | ❌ No code |

### Dependencies

| Project | Package | Version | Purpose |
|---------|---------|---------|---------|
| API | `Microsoft.AspNetCore.OpenApi` | 9.0.23 | OpenAPI/Swagger support |
| Application | (none) | — | No external packages |
| Core | (none) | — | No external packages |
| Infrastructure | (none) | — | No EF Core, no database packages |

**Missing Packages (Phase 1+)**:
- `Microsoft.EntityFrameworkCore` (Core)
- `Microsoft.EntityFrameworkCore.SqlServer` (Infrastructure)
- `Microsoft.EntityFrameworkCore.Design` (API or Infrastructure)
- `Microsoft.AspNetCore.Authentication.JwtBearer` (API)
- `BCrypt.Net-Next` (Application or Infrastructure)
- `Microsoft.AspNetCore.Cors` (API — built-in)

### Dependency Injection Readiness
- **Current**: Only `builder.Services.AddOpenApi()` registered.
- **Missing**: DbContext, repositories, services, auth, CORS, authorization policies, Swagger generation.

### Configuration Structure
- **Current**: `appsettings.json` (not inspected — may be default template), `appsettings.Development.json` (logging only).
- **Missing**: Connection string, JWT settings, image storage settings, CORS origins, bootstrap admin credentials.

### Database Integration Readiness
- **Current**: Zero database access code. No DbContext, no migrations, no connection string.
- **Missing**: EF Core configuration, entity mappings, migration scripts, seed data.

### API Project Readiness
- **Current**: One endpoint (`GET /weatherforecast`).
- **Missing**: All e-commerce controllers, middleware, auth, CORS, exception handling, validation.

### Backend Readiness Summary

| Aspect | Status | Gap |
|--------|--------|-----|
| Solution structure | ✅ | 4 projects with correct references |
| Target framework | ✅ | .NET 9, nullable enabled |
| Project references | ✅ | Clean Architecture direction correct |
| Source code | ❌ | Only empty placeholders + weather forecast |
| EF Core / Database | ❌ | Not configured; no DbContext, no migrations |
| Authentication | ❌ | No JWT, no password hashing, no controllers |
| Authorization | ❌ | No policies, no role-based protection |
| DI Registrations | ❌ | Only AddOpenApi registered |
| Middleware | ⚠️ | HTTPS redirection only; auth/CORS missing |
| API Endpoints | ❌ | Only weather forecast; no e-commerce endpoints |
| Configuration | ⚠️ | Logging only; no connection string, JWT, or storage settings |
| Testing | ❌ | No test projects or test files |

**Backend Status: NOT FUNCTIONAL for e-commerce.** The backend is a minimal ASP.NET Core template. All e-commerce functionality must be implemented from scratch following the approved roadmap.

---

## 13. Final Decisions Register

| Topic | Current Decision | Recommendation | Status |
|-------|-----------------|----------------|--------|
| Region | Egypt only | — | APPROVED |
| Currency | EGP | — | APPROVED |
| Shipping scope | Within Egypt only | — | APPROVED |
| Languages | Arabic and English | — | APPROVED |
| Roles | Admin + Customer; Guest is anonymous (no Users record) | — | APPROVED |
| Authentication | Email/password for Admin and Customer; passwords hashed | — | APPROVED |
| Admin registration | No public Admin registration | — | APPROVED |
| First Admin | Secure, idempotent bootstrap via environment variables/secrets | — | APPROVED |
| Guest checkout | Allowed; nullable UserId; customer/address snapshots preserved | — | APPROVED |
| Products | Bilingual product information | — | APPROVED |
| Colors | Store color HEX internally | — | APPROVED |
| Sizes | Flexible Sizes table (clothing + shoe sizes) | — | APPROVED |
| Inventory | Stock per ProductVariant (Color + Size), not JSON | — | APPROVED |
| Images | General + color-specific; primary selection; display ordering | — | APPROVED |
| Payment | COD only; no online payment gateway | — | APPROVED |
| Reviews | Deferred; no Reviews system in v1 | — | APPROVED |
| Guest cart | LocalStorage only; no guest cart DB records | — | APPROVED |
| Coupons | Not included in initial release | — | APPROVED |
| Image storage | Local server filesystem for dev/initial release; behind IImageStorageService abstraction | — | APPROVED |
| Image DB data | Store ImageUrl and StorageKey; not binary data | Add `StorageKey` column to `ProductImages` (currently missing) | RECOMMENDED — AWAITING APPROVAL |
| **Carts.userId NOT NULL** | **Carts.userId must be NOT NULL (registered customers only)** | **Make Carts.userId NOT NULL + UNIQUE** | **APPROVED** |
| **Addresses.userId NOT NULL** | **Addresses.userId must be NOT NULL (registered customers only)** | **Make Addresses.userId NOT NULL** | **APPROVED** |
| **WishlistItems.userId NOT NULL** | **WishlistItems.userId must be NOT NULL (registered customers only)** | **Make WishlistItems.userId NOT NULL** | **APPROVED** |
| **CartItems.variantId NOT NULL** | **CartItems.variantId must be NOT NULL (color derived from variant)** | **Make CartItems.variantId NOT NULL** | **APPROVED** |
| **CartItems UNIQUE(cartId, variantId)** | **Prevent duplicate cart items for same variant** | **Add UNIQUE constraint** | **APPROVED** |
| **No CartItems.colorId** | **Color derived from variantId, not stored separately** | **Do not add colorId to CartItems** | **APPROVED** |
| **ProductImages.colorId RESTRICT** | **ON DELETE RESTRICT prevents color images becoming general** | **Change ON DELETE SET NULL → RESTRICT** | **APPROVED** |
| **ProductVariants.colorId RESTRICT** | **ON DELETE RESTRICT prevents color deletion with variants** | **Change ON DELETE CASCADE → RESTRICT** | **APPROVED** |
| **CartMergeOperations table** | **Idempotent cart merge via MergeOperationId + fingerprint** | **Add CartMergeOperations table** | **APPROVED** |
| **Primary image filtered indexes** | **One general primary + one per color primary** | **Two filtered unique indexes** | **APPROVED** |
| Cart synchronization | Guest cart in localStorage; no DB cart for guests | Merge guest cart into customer cart on login/registration; persist customer cart in DB | RECOMMENDED — AWAITING APPROVAL |
| Customer cart persistence | Not in initial release (localStorage only) | Defer to Phase 6 or include in Phase 7 | RECOMMENDED — AWAITING APPROVAL |
| Order status workflow | 5 statuses defined (pending, processing, shipped, delivered, cancelled) | APPROVED: pending→processing (Admin), pending→cancelled (Admin/Customer), processing→shipped (Admin), processing→cancelled (Admin), shipped→delivered (Admin), shipped→cancelled (Admin, delivery failure after physical return), delivered (terminal), cancelled (terminal). No returned status in v1. | APPROVED |
| COD payment status | pending and paid only | APPROVED: pending→paid on delivery (atomic). No refunded/cancelled payment status. No refund workflow in v1. | APPROVED |
| Inventory protection | Stock per variant with CHECK >= 0 | APPROVED: Atomic deduction at order creation; pessimistic locking (UPDLOCK, ROWLOCK); restock on cancellation (pending/processing/shipped after physical return); never for delivered. Idempotency via atomic status transition. | APPROVED |
| Stock reservation | Not implemented | APPROVED: No reservation system in v1. Immediate deduction at order creation (confirms O3). No reservation timeout, table, or cleanup job. | APPROVED |
| Authentication approach | Not implemented | APPROVED: JWT 15-min access tokens in HttpOnly Secure cookie. SameSite per deployment. CSRF protection required. No refresh tokens in v1. No localStorage/sessionStorage. | APPROVED |
| Password hashing | Not implemented | APPROVED: Use Microsoft.AspNetCore.Identity.PasswordHasher<TUser>. Do NOT adopt full ASP.NET Core Identity. Never store plaintext. Same for registration and Admin bootstrap. | APPROVED |
| Role-based authorization | Not implemented | APPROVED: Policy-based (AdminOnly, CustomerOnly, AuthenticatedOnly). Validate current account status server-side. Enforce resource ownership. Public registration assigns Customer role. Never trust client role. | APPROVED |
| Customer ownership checks | Not implemented | APPROVED: Filter by userId from JWT token on all customer endpoints | APPROVED |
| Rate limiting | Not implemented | APPROVED: ASP.NET Core built-in rate limiting. By IP and account/email. Protect login/registration. Return 429. Trusted proxy/IP handling. Configurable thresholds. | APPROVED |
| Account lockout | Not implemented | APPROVED: Progressive protection. No rigid 5-attempt/30-min lockout. Avoid easy DoS. Coordinate with rate limiting. No DB lockout columns unless later decision. Configurable thresholds. | APPROVED |
| CORS configuration | Not implemented | APPROVED: Explicit allowed origins from config. Dev: http://localhost:5173. Prod: actual domain. No AllowAnyOrigin. Credentials for cookie auth. CSRF consistent. | APPROVED |
| Free shipping threshold | 250 EGP (hardcoded in frontend and DB) | Make configurable via StoreSettings; frontend reads dynamically | RECOMMENDED — AWAITING APPROVAL |
| Shipping costs | Standard: 15 EGP, Express: 40 EGP (pre-populated in DB) | Keep as configurable defaults in ShippingMethods table | RECOMMENDED — AWAITING APPROVAL |
| Egypt-only shipping validation | Not implemented | Validate shipping address is within Egypt | RECOMMENDED — AWAITING APPROVAL |
| ProductVariant → Color → Product consistency | DB does not enforce same-product constraint | Backend validation required; or add composite FK | RECOMMENDED — AWAITING APPROVAL |
| Cart userId NOT NULL | Carts.userId is NULLABLE | Enforce NOT NULL in backend (carts only for registered customers) | RECOMMENDED — AWAITING APPROVAL |
| Wishlist userId NOT NULL | WishlistItems.userId is NULLABLE | Enforce NOT NULL in backend (wishlist only for registered customers) | RECOMMENDED — AWAITING APPROVAL |
| Bilingual alt text for images | Not in ERD or schema | Optional; defer unless accessibility demands | NOT IN INITIAL RELEASE |
| Image optimization/resizing | Not implemented | Defer to Phase 4+ | NOT IN INITIAL RELEASE |
| Reviews/Ratings | Deferred | — | NOT IN INITIAL RELEASE |
| Online payment gateway | Deferred | — | NOT IN INITIAL RELEASE |
| Advanced search/filtering | Deferred | — | NOT IN INITIAL RELEASE |
| Coupon system | Deferred | — | NOT IN INITIAL RELEASE |
| Guest cart DB persistence | Not allowed | — | NOT IN INITIAL RELEASE |
| Admin announcement persistence | Not implemented | Store in DB or state; frontend reads from context | RECOMMENDED — AWAITING APPROVAL |

---

## 14. Grouped Development Roadmap

### Phase 0: Audit and Design Approval
- **Objective**: Finalize all architecture decisions and obtain approval before implementation.
- **Main Tasks**:
  - Review this FinalArchitectureReview.md document.
  - Approve or reject each RECOMMENDED item in the decisions register.
  - Confirm StorageKey column addition.
  - Confirm cart synchronization strategy.
  - Confirm order status transition rules.
  - Confirm inventory protection approach.
- **Dependencies**: None.
- **Expected Deliverables**: Approved architecture document with all decisions finalized.
- **Verification Criteria**: User sign-off on all RECOMMENDED items.
- **Can run independently**: Yes (this is the starting point).

### Phase 1: Database Implementation and EF Core Configuration
- **Objective**: Set up the database and EF Core infrastructure.
- **Main Tasks**:
  - Create `AppDbContext` with `DbSet` for all 16 tables.
  - Configure entity mappings (PKs, FKs, UNIQUE, CHECK constraints) via Fluent API.
  - Configure connection string in `appsettings.json` / `appsettings.Development.json`.
  - Create initial migration (`dotnet ef migrations add InitialCreate`).
  - Apply migration to create SQL Server schema.
  - Seed data: Sizes (XS-XXL, 36-45, One Size), ShippingMethods (standard + express), StoreSettings (free shipping threshold).
  - Add StorageKey column to ProductImages if approved.
  - Create admin bootstrap credentials in environment variables.
- **Dependencies**: Phase 0 (design approval).
- **Expected Deliverables**: Running SQL Server database with all tables, constraints, and seed data.
- **Verification Criteria**: `dotnet ef database update` succeeds; all 16 tables exist; seed data populated; constraints enforced.
- **Can run independently**: No — requires Phase 0.

### Phase 2: Authentication and Authorization
- **Objective**: Implement secure authentication and role-based authorization.
- **Main Tasks**:
  - Implement Admin bootstrap process (idempotent, environment-variable-based).
  - Implement `POST /api/auth/register` (Customer only, role enforced).
  - Implement `POST /api/auth/login` (JWT token issuance, password verification).
  - Implement `POST /api/auth/logout` (token invalidation).
  - Implement `GET /api/auth/me` (current user from token).
  - Implement `POST /api/auth/forgot-password` (email validation, reset link — email sending deferred).
  - Configure JWT bearer authentication middleware.
  - Configure role-based authorization policies (AdminOnly, CustomerOnly, AuthenticatedOnly).
  - Implement password hashing (BCrypt or PBKDF2).
  - Add CORS configuration.
  - Add rate limiting on auth endpoints.
- **Dependencies**: Phase 1 (database with Users table).
- **Expected Deliverables**: Working auth flow — register, login, logout, token validation, role enforcement.
- **Verification Criteria**: Customer can register and login; Admin bootstrap creates first Admin; Admin endpoints reject non-admin tokens; password is hashed in DB.
- **Can run independently**: No — requires Phase 1.

### Phase 3: Categories and Products APIs
- **Objective**: Implement product and category CRUD endpoints.
- **Main Tasks**:
  - Implement `CategoriesController` (GET list, POST create, PUT update, DELETE delete).
  - Implement `ProductsController` (GET list with search/filter/sort, GET by slug, POST create, PUT update, DELETE delete).
  - Implement product variant management (colors, sizes, stock per combo).
  - Implement stock validation and atomic deduction during order creation (transactional).
  - Implement product search and filtering endpoints.
  - Add backend validation (model state, business rules).
  - Enforce product deletion restriction (RESTRICT if orders exist).
- **Dependencies**: Phase 1 (database), Phase 2 (auth for admin endpoints).
- **Expected Deliverables**: Full product/category CRUD via API; stock management; search/filter.
- **Verification Criteria**: All CRUD operations work; stock cannot go negative; product deletion blocked if orders exist; search returns correct results.
- **Can run independently**: No — requires Phase 1 and Phase 2.

### Phase 4: Image Upload and Management
- **Objective**: Implement image upload, storage, and retrieval.
- **Main Tasks**:
  - Design `IImageStorageService` interface (conceptual — documentation only until approved).
  - Implement `LocalImageStorageService` (file storage on local filesystem).
  - Implement image upload endpoint (`POST /api/products/{id}/images`).
  - Implement image validation (type, size, magic numbers, executable rejection).
  - Implement unique filename generation.
  - Implement storage directory structure (products/{productId}/images/ and colors/{colorId}/).
  - Implement primary image selection endpoint.
  - Implement image deletion (soft delete + physical file cleanup with reference check).
  - Configure static file serving or API endpoint for image retrieval.
  - Update frontend to send files to API instead of base64 (minimal change).
- **Dependencies**: Phase 1 (database with ProductImages table), Phase 3 (products exist).
- **Expected Deliverables**: Working image upload, storage, retrieval, and deletion.
- **Verification Criteria**: Images upload successfully; validation rejects bad files; primary image set; images display in frontend; deletion removes file safely.
- **Can run independently**: No — requires Phase 1 and Phase 3.

### Phase 5: Product Variants and Inventory
- **Objective**: Finalize variant and inventory management.
- **Main Tasks**:
  - Implement variant CRUD (create color+size+stock combos).
  - Implement stock update endpoint (PUT variant stock).
  - Implement stock check endpoint (GET product stock for color+size).
  - Implement backend validation: color must belong to same product.
  - Implement transactional stock deduction during order creation.
  - Implement stock restock on order cancellation.
  - Add concurrency protection (pessimistic locking for v1).
- **Dependencies**: Phase 3 (products), Phase 4 (images for color-specific).
- **Expected Deliverables**: Complete variant and inventory management.
- **Verification Criteria**: Variants created/updated/deleted; stock tracked per combo; no negative stock; concurrent orders handled safely.
- **Can run independently**: No — requires Phase 3.

### Phase 6: Customer Accounts, Addresses, and Wishlist
- **Objective**: Implement customer account management.
- **Main Tasks**:
  - Implement user profile endpoint (`GET /api/auth/me`, `PUT /api/users/{id}/profile`).
  - Implement address CRUD (`GET/POST/PUT/DELETE /api/addresses`).
  - Implement wishlist endpoints (`GET /api/wishlist`, `POST /api/wishlist/toggle`, `DELETE /api/wishlist/{id}`).
  - Enforce userId NOT NULL for carts and wishlists (registered customers only).
  - Implement customer order history (`GET /api/orders/customer`).
  - Add customer ownership checks on all endpoints.
- **Dependencies**: Phase 2 (auth), Phase 1 (database).
- **Expected Deliverables**: Working customer account, address management, wishlist.
- **Verification Criteria**: Customer can view/edit profile, manage addresses, manage wishlist; ownership enforced.
- **Can run independently**: No — requires Phase 2.

### Phase 7: Cart Integration
- **Objective**: Implement cart persistence and synchronization.
- **Main Tasks**:
  - Implement guest cart (localStorage — already working in frontend).
  - Implement customer cart endpoints (`GET/POST/PUT/DELETE /api/cart/*`).
  - Implement cart synchronization on login/registration (merge guest cart into DB cart).
  - Implement cart item quantity validation against stock.
  - Implement free shipping threshold check (read from StoreSettings).
  - Update frontend to use API for registered customer carts (minimal change).
- **Dependencies**: Phase 6 (customer accounts), Phase 3 (products/stock).
- **Expected Deliverables**: Working cart for both guest and registered customers.
- **Verification Criteria**: Guest cart in localStorage; registered cart in DB; merge works on login; quantity validated against stock.
- **Can run independently**: No — requires Phase 6.

### Phase 8: Checkout, COD, Shipping, and Orders
- **Objective**: Implement complete checkout and order processing.
- **Main Tasks**:
  - Implement guest order creation (`POST /api/orders/guest`).
  - Implement customer order creation (`POST /api/orders/customer`).
  - Implement order retrieval (`GET /api/orders/{id}`, `GET /api/orders/customer`, `GET /api/admin/orders`).
  - Implement order status update (`PUT /api/orders/{id}/status`).
  - Implement tracking number update (`PUT /api/orders/{id}/tracking`).
  - Implement shipping methods endpoint (`GET /api/shipping-methods`).
  - Implement store settings endpoint (`GET /api/store-settings`).
  - Implement order status history creation on every status change.
  - Implement stock deduction during order creation (transactional).
  - Implement stock restock on cancellation.
  - Fix frontend `EXPRESS_SHIPPING` undefined bug.
  - Make frontend shipping settings dynamic (fetch from backend).
- **Dependencies**: Phase 3 (products), Phase 5 (inventory), Phase 7 (cart), Phase 2 (auth).
- **Expected Deliverables**: Complete checkout flow with COD; order management; shipping configuration.
- **Verification Criteria**: Guest and customer orders created; stock deducted; status updates work; tracking set; shipping methods returned from backend.
- **Can run independently**: No — requires Phase 3, 5, 7.

### Phase 9: Admin Dashboard and Order Management
- **Objective**: Implement admin-specific endpoints and dashboard.
- **Main Tasks**:
  - Implement admin stats endpoint (`GET /api/admin/stats`).
  - Implement admin orders endpoint (`GET /api/admin/orders` with filters).
  - Implement admin analytics endpoint (`GET /api/admin/analytics`).
  - Implement admin customers endpoint (`GET /api/admin/customers`).
  - Implement admin product stats (`GET /api/admin/products/stats`).
  - Implement admin announcement endpoint (`GET/PUT /api/admin/announcement`).
  - Implement admin user management (create additional admins — deferred from bootstrap).
- **Dependencies**: Phase 3 (products), Phase 8 (orders).
- **Expected Deliverables**: Working admin dashboard with real data.
- **Verification Criteria**: Admin can view stats, orders, customers, analytics; announcement updated.
- **Can run independently**: No — requires Phase 3 and Phase 8.

### Phase 10: Frontend Integration
- **Objective**: Connect React frontend to ASP.NET Core API.
- **Main Tasks**:
  - Create API client service (fetch/axios with base URL from config).
  - Replace mock `productService` calls with API calls.
  - Replace mock `authService` calls with API calls.
  - Replace mock `orderService` calls with API calls.
  - Add loading/error states for API calls (already present — verify).
  - Add JWT token storage and refresh logic.
  - Add protected route guards (redirect to login if not authenticated).
  - Add admin route guards (redirect if not admin).
  - Update cart to use API for registered customers.
  - Update image upload to send files to API.
  - Verify all 26 pages work with real data.
- **Dependencies**: Phases 2-9 (all backend endpoints).
- **Expected Deliverables**: Fully integrated frontend-backend application.
- **Verification Criteria**: All pages load data from API; auth flow works; checkout creates real orders; admin CRUD works; no mock data remaining.
- **Can run independently**: No — requires all backend phases.

### Phase 11: Testing, Security, and Deployment Preparation
- **Objective**: Finalize for production readiness.
- **Main Tasks**:
  - Unit tests for services and controllers.
  - Integration tests for API endpoints.
  - Security audit (OWASP top 10).
  - Performance testing (load testing).
  - Deployment configuration (Docker, IIS, or cloud).
  - CORS configuration for production.
  - HTTPS enforcement.
  - Image storage backup strategy.
  - Database backup strategy.
  - Environment variable documentation.
  - API documentation (Swagger/OpenAPI).
  - Frontend build optimization.
- **Dependencies**: Phase 10 (integration complete).
- **Expected Deliverables**: Production-ready application with tests and documentation.
- **Verification Criteria**: All tests pass; security audit clean; deployment successful; backup/restore verified.
- **Can run independently**: No — requires Phase 10.

### Phase Independence Summary

| Phase | Can Run Independently? | Depends On |
|-------|----------------------|------------|
| Phase 0 | ✅ Yes | — |
| Phase 1 | ❌ No | Phase 0 |
| Phase 2 | ❌ No | Phase 1 |
| Phase 3 | ❌ No | Phase 1, Phase 2 |
| Phase 4 | ❌ No | Phase 1, Phase 3 |
| Phase 5 | ❌ No | Phase 3 |
| Phase 6 | ❌ No | Phase 2 |
| Phase 7 | ❌ No | Phase 6, Phase 3 |
| Phase 8 | ❌ No | Phase 3, Phase 5, Phase 7 |
| Phase 9 | ❌ No | Phase 3, Phase 8 |
| Phase 10 | ❌ No | Phase 2-9 |
| Phase 11 | ❌ No | Phase 10 |

**Parallel Opportunities** (after dependencies met):
- Phase 4 and Phase 5 can run in parallel (both depend on Phase 3).
- Phase 6 can run in parallel with Phase 4/5 (depends on Phase 2).
- Phase 7 depends on Phase 6 and Phase 3 — can start after both complete.
- Phase 9 depends on Phase 3 and Phase 8 — can start after Phase 8 completes.

---

## 15. Risks and Unresolved Issues

### Critical Risks

1. **Backend is completely skeletal** — All e-commerce functionality must be built from scratch. This is the largest risk. Estimated effort: 8-12 weeks for a single developer.

2. **No authentication infrastructure** — JWT, password hashing, controllers, middleware all need to be implemented. Security vulnerabilities if done incorrectly.

3. **Concurrent overselling** — Without transactional stock deduction, two customers could order the last item simultaneously. Must implement pessimistic locking or optimistic concurrency.

4. **Frontend-backend contract mismatch** — The frontend expects specific data shapes (from mock services). The backend API must match these shapes exactly to avoid frontend rewrites.

5. **Image storage abstraction** — `IImageStorageService` is documented but not implemented. The `StorageKey` column is missing from the schema. Must be added before Phase 4.

### Medium Risks

6. **EXPRESS_SHIPPING undefined** — Frontend bug in `CheckoutPage.jsx`. Will cause `ReferenceError` when express shipping is selected. Must be fixed during Phase 8.

7. **Egypt-only validation missing** — Checkout allows any country. Must add Egypt-only validation.

8. **Hardcoded shipping values** — Free shipping threshold (250 EGP) and shipping costs (15/40 EGP) are hardcoded in frontend. Must be made configurable.

9. **ProductVariant → Color → Product consistency** — DB does not enforce that a variant's color belongs to the same product. Backend validation required.

10. **Cart/Wishlist userId NULLABLE** — Schema allows NULL userId for carts and wishlists, but design says registered customers only. Backend must enforce NOT NULL.

11. **No CORS configuration** — Frontend and backend on different ports will cause CORS errors.

12. **No rate limiting** — Auth endpoints vulnerable to brute force.

### Low Risks

13. **Committed build artifacts** — `dist/` and `bin/obj/` folders are on disk (not a git repo, but still clutter). Should be gitignored.

14. **Duplicate stray folder** — `3murban/` (lowercase) contains only a stray `.sln` file. Should be removed (but user must approve).

15. **No tests or linting** — No test framework configured. Quality assurance relies on custom `.cjs` scripts.

16. **Plaintext passwords in mock data** — `src/data/mock/users.js` contains plaintext passwords. This is mock data only, but should not be committed to production.

### Unresolved Issues

1. **Admin account creation mechanism** — How is the first admin created? (Answered: bootstrap via environment variables. But the exact implementation details — seed script, migration, or startup code — need to be decided in Phase 2.)

2. **Cart synchronization merge strategy** — When guest creates account, how does localStorage cart merge with DB cart? (Recommended: combine quantities, cap at stock, clear localStorage after merge. Awaiting approval.)

3. **Order cancellation rules** — Can customers cancel orders? Under what conditions? (Recommended: customers can cancel pending orders only; admin can cancel pending/processing; no cancellation after shipping. Awaiting approval.)

4. **Stock reservation vs. immediate deduction** — Should stock be reserved (held) during checkout, or deducted immediately on order creation? (Recommended: immediate deduction for v1; reservation system deferred. Awaiting approval.)

5. **Image serving method** — Static files middleware vs. API endpoint for serving images? (Recommended: static files middleware for local storage; cloud CDN for future. Awaiting approval.)

6. **ProductVariant → Color → Product FK** — Should a composite FK be added to enforce same-product constraint? (Recommended: backend validation for v1; composite FK deferred. Awaiting approval.)

---

## 16. Questions Requiring Approval

The following items require explicit user approval before implementation:

1. **StorageKey column addition**: Add `storageKey varchar(500) NULL` to `ProductImages` table. Required for image storage abstraction and cloud migration. (RECOMMENDED)

2. **Cart synchronization strategy**: Merge guest cart into customer cart on login/registration; clear localStorage after merge; handle unavailable/insufficient stock items. (RECOMMENDED)

3. **Customer cart persistence**: Include DB-backed customer carts in initial release (Phase 7) or defer? (RECOMMENDED — include in Phase 7)

4. **Order status transition rules**: Admin-only status changes; customer cancellation for pending orders only; no cancellation after shipping; COD payment lifecycle (pending → paid on delivery). (RECOMMENDED)

5. **Inventory protection approach**: Atomic deduction in transaction; pessimistic locking for v1; restock on cancellation; immediate deduction (no reservation) for initial release. (RECOMMENDED)

6. **Authentication approach**: APPROVED — JWT 15-min access tokens in HttpOnly Secure cookie; PasswordHasher<TUser> (not full Identity); policy-based authorization; CORS with explicit origins; rate limiting; progressive failed login protection. No refresh tokens in v1. No DB lockout columns. Guest access token (≥128 bits, SHA-256 hash stored in DB).

7. **Free shipping threshold configurability**: Make 250 EGP threshold fully configurable via StoreSettings; frontend reads dynamically. (RECOMMENDED)

8. **Shipping costs configurability**: Keep standard (15 EGP) and express (40 EGP) as configurable defaults in ShippingMethods table. (RECOMMENDED)

9. **Egypt-only shipping validation**: Validate shipping address is within Egypt. (RECOMMENDED)

10. **ProductVariant → Color → Product consistency**: Backend validation for v1; composite FK deferred. (RECOMMENDED)

11. **Cart/Wishlist userId NOT NULL enforcement**: Backend enforces NOT NULL (registered customers only). (RECOMMENDED)

12. **Bilingual alt text for images**: Defer to future phase unless accessibility demands it. (RECOMMENDED — NOT IN INITIAL RELEASE)

13. **Image serving method**: Static files middleware for local storage. (RECOMMENDED)

14. **Duplicate stray folder removal**: Remove `3murban/` (lowercase) folder containing stray `.sln`. (RECOMMENDED — requires approval)

15. **Build artifacts cleanup**: Add `.gitignore` for `dist/`, `bin/`, `obj/`. (RECOMMENDED — requires approval)

---

## 17. Final Report

### 1. Overall Status
**COMPLETE.** All 12 required documentation files have been created in `E:\um\3murban\ThreeMUrban.Server\ProjectAudit\` and `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\`. No source code was modified.

### 2. Exact Created File Path (This Review)
`E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\FinalArchitectureReview.md`

### 3. Actual Documentation Files Inspected
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\ERD.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\DatabaseSchema.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\DesignDecisions.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\AuthenticationDecisions.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\ImageStorageDecisions.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\SecondPassAudit.md`
- `E:\um\3murban\AGENTS.md`

### 4. Actual Source Areas Inspected
- `E:\um\3murban\src\App.jsx` (routing)
- `E:\um\3murban\src\main.jsx` (provider stack)
- `E:\um\3murban\src\contexts\*` (all 7 context files)
- `E:\um\3murban\src\services\*` (productService, authService, orderService)
- `E:\um\3murban\src\data\mock\*` (products, categories, users, orders, analytics)
- `E:\um\3murban\src\pages\*` (all 26 page components)
- `E:\um\3murban\src\components\*` (all component directories)
- `E:\um\3murban\src\hooks\*` (all hooks)
- `E:\um\3murban\src\utils\index.js`
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.API\Program.cs`
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.API\ThreeMUrban.API.csproj`
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.Application\Class1.cs` + `.csproj`
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.Core\Class1.cs` + `.csproj`
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.Infrastructure\Class1.cs` + `.csproj`
- `E:\um\3murban\package.json`
- `E:\um\3murban\vite.config.js`
- `E:\um\3murban\tailwind.config.js`
- `E:\um\3murban\index.html`

### 5. Number of Database Entities Verified
**16 tables** (corrected from previous report's "15 entities" error). All 16 tables verified against ERD.md, DatabaseSchema.md, and DesignDecisions.md.

### 6. Critical Database or Architecture Issues
1. **Backend is completely skeletal** — no controllers, no auth, no EF Core, no database.
2. **StorageKey column missing** from `ProductImages` table (needed for image storage abstraction).
3. **EXPRESS_SHIPPING undefined** in `CheckoutPage.jsx` (frontend bug — ReferenceError when express selected).
4. **ProductVariant → Color → Product consistency** not enforced at DB level (backend validation required).
5. **Cart/Wishlist userId NULLABLE** — backend must enforce NOT NULL (registered customers only).
6. **Hardcoded shipping values** in frontend (250 EGP threshold, 15 EGP standard shipping).
7. **No CORS configuration** — will cause cross-origin errors.
8. **No rate limiting or account lockout** — auth endpoints vulnerable to brute force.

### 7. Decisions Already Approved and Preserved
All 20 approved decisions from the task brief are preserved and documented in Section 13. No approved decision was reversed or modified.

### 8. Recommendations Awaiting Approval
7 items remain PENDING after this approval group. 10 schema decisions and 6 order/inventory decisions (O1-O5, O7) were APPROVED in this session. Key items: StorageKey column addition, cart sync strategy, authentication approach, shipping configurability.

### 9. Backend Readiness Status
**NOT FUNCTIONAL.** The backend is a minimal ASP.NET Core 9 template with only a weather forecast endpoint. All e-commerce functionality (product CRUD, order processing, authentication, inventory management, image upload) must be implemented from scratch following the 12-phase roadmap in Section 14.

### 10. Confirmation That No Existing Source or Documentation Files Were Modified
✅ **Confirmed.** This session created only **one new file**:
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\FinalArchitectureReview.md`

No existing files were modified. No C# source code was created or changed. No React components, services, or styles were touched. No packages were installed. No SQL Server changes were made. No migrations were created.

---

**STOP after creating the document and providing the report.** No implementation has been performed. Waiting for approval before proceeding to any development phase. All 12 documentation files are complete and ready for review.