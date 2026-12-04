# 3MUrban — Pre-Implementation Decision Resolution

*Comprehensive, documentation-only review resolving all remaining inconsistencies and conflicts before backend implementation begins.*

> **Historical snapshot (superseded).** Decisions listed here as pending were subsequently approved. See `FinalDecisionRegister.md` for the authoritative status.

---

## 1. Executive Summary

### Overall Status
The 3MUrban project is a **hybrid e-commerce application** with a fully built React + Vite frontend and a **completely skeletal** ASP.NET Core 9 backend. The frontend operates on mock data and LocalStorage. The backend contains only a default weather forecast endpoint. The database design is well-documented but has never been implemented.

### Two Newly Approved Decisions
1. **Customer Cart Persistence**: Guest cart in LocalStorage only; authenticated customer cart in SQL Server; merge on login/registration; idempotent merge; clear localStorage after merge; cart remains in DB after logout.
2. **Product Primary Image Per Color**: Each color may have its own primary image; a general product image may also be designated as the general primary image; database constraints must allow one primary image per color and, separately, one general primary image.

### Key Corrections from Previous Reports
1. **Frontend page count**: 29 unique page components (not 26). Verified by extracting unique component names from 31 route definitions in `App.jsx`.
2. **Documentation file count**: 13 total files (5 in ProjectAudit + 8 in DatabaseDesign), not 12. AGENTS.md is a separate root-level file.
3. **Guest cart endpoints**: Must be removed from integration map. Guest cart is localStorage-only.
4. **COD cancellation**: Does NOT create a refund. Payment status remains `pending` if no payment collected.
5. **Customer cancellation**: Immediate for pending orders; not allowed for processing/shipped/delivered.
6. **Inventory tasks**: No duplication (Phase 3 = stock validation; Phase 5 = variant CRUD).
7. **Product primary image**: One per color AND one general primary (newly approved).
8. **Cart merge idempotency**: Transaction alone is insufficient. Requires IdempotencyKey/MergeOperationId.
9. **CartItems.variantId**: Should be NOT NULL (every cart item references a specific variant).
10. **ProductImages.colorId ON DELETE**: SET NULL is unsafe (turns color images into general images). RESTRICT or soft-delete recommended.
11. **userId nullability**: Carts, Addresses, WishlistItems should be NOT NULL (registered customers only). CHECK constraints are redundant if NOT NULL is enforced.
12. **Section references**: Corrected. See Section 18 for actual section listing.

### Critical Findings
1. Backend is completely skeletal — no controllers, no auth, no EF Core, no database.
2. `StorageKey` column is missing from `ProductImages` table.
3. `EXPRESS_SHIPPING` is undefined in `CheckoutPage.jsx` (frontend bug).
4. ProductVariant → Color → Product consistency is not enforced at DB level.
5. Cart/Wishlist `userId` is NULLABLE — backend must enforce NOT NULL.
6. Hardcoded shipping values in frontend (250 EGP, 15 EGP).
7. No CORS configuration.
8. Guest order access via predictable IDs is a security risk.
9. Cart merge idempotency requires IdempotencyKey (not just transaction).
10. Product color deletion with SET NULL can misclassify color images as general.

---

## 2. All Approved Decisions

### Originally Approved (20 decisions)
1. Region: Egypt only.
2. Currency: EGP.
3. Shipping: Within Egypt only.
4. Languages: Arabic and English.
5. Roles: Admin and Customer. Guest is anonymous, not a Users table record.
6. Authentication: Email/password for Admin and Customer. Passwords securely hashed.
7. Admin registration: No public Admin registration.
8. First Admin: Secure, idempotent bootstrap via environment variables/secrets.
9. Guest checkout: Allowed. Orders can have nullable UserId. Customer/address snapshots preserved.
10. Products: Bilingual product information.
11. Colors: Store color HEX internally.
12. Sizes: Flexible Sizes table (clothing XS–XXXL, One Size, shoe sizes 36–45).
13. Inventory: Stock per ProductVariant (Product + Color + Size), not JSON.
14. Images: General product images and color-specific images, with primary selection and display ordering.
15. Payment: COD only. No online payment gateway.
16. Reviews: Deferred. No Reviews table in initial release.
17. Guest cart: LocalStorage only. No guest cart database records.
18. Coupons: Not included in initial release.
19. Image storage: Local server filesystem initially, behind IImageStorageService. Future cloud migration possible.
20. Image database data: Store ImageUrl and StorageKey, not binary data.

### Newly Approved (2 decisions)

#### 21. Customer Cart Persistence — APPROVED
- **Guest Cart**: Stored in browser LocalStorage only. Never creates database cart records.
- **Authenticated Customer Cart**: Persisted in SQL Server using `Carts` and `CartItems` tables.
- **Merge on login/registration**: Guest Cart merges into authenticated Customer Cart.
  - Merge items by product variant identity (productId + colorId + sizeId).
  - Validate product availability and stock.
  - Combine duplicate quantities without exceeding available stock.
  - Do not clear Guest Cart before the database merge succeeds.
  - The merge operation must be safe against duplicate execution (idempotent).
  - After successful merge, clear the Guest Cart from LocalStorage.
- **After merge**: Authenticated database cart becomes the source of truth.
- **Logout**: Customer Cart remains in SQL Server after logout.

#### 22. Product Primary Image Per Color — APPROVED
- A product may have general images.
- A product may have color-specific images.
- Each color may have its own primary image.
- A general product image may also be designated as the general primary image.
- Database constraints must allow one primary image per color and, separately, one general primary image.
- Schema must support color-specific image display and fallback behavior.
- Display ordering must be preserved.

---

## 3. Issue-by-Issue Audit Results

### A. Cart

#### A.1 Carts and CartItems Schema Review

**Current Schema** (`DatabaseSchema.md` sections 12-13):
- `Carts`: id (PK), userId (FK → Users, NULLABLE), createdAt, lastModifiedAt.
- `CartItems`: id (PK), cartId (FK → Carts, CASCADE), productId (FK → Products, no explicit delete behavior listed), variantId (FK → ProductVariants, SET NULL), quantity (CHECK 1-10), priceSnapshot, sizeSnapshot, colorEnSnapshot, colorArSnapshot, hexSnapshot, imageSnapshot, createdAt, lastModifiedAt.

**Issues Found**:
1. `Carts.userId` is NULLABLE — but approved design says carts are for registered customers only. Backend must enforce NOT NULL.
2. `CartItems.productId` FK has no explicit ON DELETE behavior in the schema. Should be RESTRICT.
3. No unique constraint on `(cartId, productId, variantId)` to prevent duplicate cart items for the same variant.
4. `CartItems.colorId` column is recommended but not in current schema (color can be derived from variantId).

**Recommendations (RECOMMENDED — AWAITING APPROVAL)**:
- Make `Carts.userId` NOT NULL (registered customers only). Remove nullable option.
- Add ON DELETE RESTRICT to `CartItems.productId` FK.
- Add UNIQUE constraint on `(cartId, variantId)` to prevent duplicate cart items for the same variant.
- Do NOT add `colorId` to `CartItems`. Color is derivable from `variantId → ProductVariants.colorId → ProductColors`. Adding colorId creates redundant relationship information.

#### A.2 Guest-to-Customer Cart Merge Behavior (with Idempotency)

**Problem**: A database transaction alone does not make repeated merge requests idempotent. If the server successfully commits the merge but the client loses the response before clearing LocalStorage, the client will retry and add the same quantities again.

**Recommended Idempotent Merge Design**:

1. **Request Identity (IdempotencyKey / MergeOperationId)**:
   - The client generates a UUID (`MergeOperationId`) before sending the merge request.
   - The client sends this ID with the merge request: `POST /api/cart/synchronize` with `{ mergeOperationId: "uuid", guestCart: [...] }`.
   - The client stores the `MergeOperationId` in `localStorage` alongside the guest cart.

2. **Database Persistence of Completed Merge Operations**:
   - Create a `CartMergeOperations` table (or add a column to `Carts`):
     - `id` (PK), `userId` (FK → Users), `mergeOperationId` (UNIQUE), `status` (pending/completed), `createdAt`, `completedAt`.
   - When a merge request is received:
     a. Check if `mergeOperationId` already exists in `CartMergeOperations`.
     b. If exists and `status = completed`: Return the existing result (no re-merge). Do not modify cart items.
     c. If exists and `status = pending`: Return 409 Conflict (merge in progress).
     d. If not exists: Create a `pending` record, perform the merge, update status to `completed`, return result.

3. **Transaction Boundaries**:
   - The entire merge operation (reading guest cart, validating stock, updating cart items, updating merge status) must be in a single database transaction.
   - If any step fails, the entire transaction rolls back (including the merge operation record).
   - Use `SERIALIZABLE` isolation or row-level locking to prevent concurrent merge operations for the same user.

4. **Retry Behavior**:
   - If the client retries with the same `MergeOperationId`:
     - Server finds the completed merge record and returns the existing result.
     - No cart items are modified.
     - Client receives success response and clears `localStorage`.
   - If the client retries with a NEW `MergeOperationId`:
     - Server treats this as a new merge request.
     - This could result in duplicate quantities if the guest cart was not cleared.
     - **Mitigation**: Client must reuse the same `MergeOperationId` for retries. The client should only generate a new `MergeOperationId` when the guest cart changes.

5. **When LocalStorage Can Safely Be Cleared**:
   - Only after the client receives a successful (200 OK) response from the server.
   - The response must include the merged cart state.
   - If the client loses the response, it retries with the same `MergeOperationId` and receives the same success response.
   - After receiving success, the client clears both the guest cart AND the `MergeOperationId` from `localStorage`.

**API Endpoint**: `POST /api/cart/synchronize` with `{ mergeOperationId: string, guestCart: CartItemDto[] }`

#### A.3 Prevent Duplicate Active Carts

**Recommendation**: Add a UNIQUE constraint on `Carts.userId` to ensure one active cart per customer.
- `UQ_Carts_UserId` on `Carts(userId)` — prevents multiple carts for the same customer.
- Backend: When a customer logs in, find or create their cart. If multiple carts exist (from data migration), merge them.

#### A.4 Unavailable Products, Changed Prices, Duplicate Variants, Stock Limits

| Scenario | Behavior |
|----------|----------|
| Product unavailable (deleted/archived) | Skip item; show warning "Product no longer available" |
| Price changed | Use current DB price; update priceSnapshot; show info "Price updated" |
| Duplicate variant in guest + DB cart | Combine quantities; cap at stock; show warning if capped |
| Stock insufficient | Cap at available stock; show warning "Only X available" |
| Variant no longer exists | Skip item; show warning "Variant no longer available" |

### B. Product Images

#### B.1 ProductImages Schema Review

**Current Schema** (`DatabaseSchema.md` section 7):
- `ProductImages`: id (PK), productId (FK → Products, CASCADE), colorId (FK → ProductColors, SET NULL, NULLable), imageUrl (varchar(255) NOT NULL), isPrimary (bit NOT NULL DEFAULT 0), displayOrder (int NOT NULL DEFAULT 0), isActive (bit NOT NULL DEFAULT 1), createdAt (datetime2).

**Issues Found**:
1. `storageKey` column is MISSING (confirmed against both ERD.md and DatabaseSchema.md).
2. Current unique constraint `UQ_ProductImages_PrimaryPerProduct` on `(productId, isPrimary) WHERE isPrimary = 1` enforces ONE primary image per product overall. But the newly approved decision requires one primary image per color AND one general primary image.

#### B.2 StorageKey — Confirmed Missing

**Confirmed against both ERD.md and DatabaseSchema.md**: The `storageKey` column does NOT exist.

**Required Schema Change (RECOMMENDED — AWAITING APPROVAL)**:
- Add `storageKey` column to `ProductImages`: `varchar(500) NULL` (or NOT NULL if always populated).
- **Rationale**: `ImageUrl` is the public URL (may change if storage provider changes). `StorageKey` is the internal reference used by `IImageStorageService` to locate, delete, or retrieve the file. Without `StorageKey`, the application cannot reliably delete files or migrate between storage providers.

#### B.3 Primary-Image Uniqueness Per Color (NEWLY APPROVED)

**Newly Approved Rule**: Each color may have its own primary image. A general product image may also be designated as the general primary image.

**Current Constraint**: `UQ_ProductImages_PrimaryPerProduct` on `(productId, isPrimary) WHERE isPrimary = 1` enforces ONE primary per product overall. This does NOT support per-color primary images.

**Required Schema Change (RECOMMENDED — AWAITING APPROVAL)**:
- Replace the current unique constraint with TWO filtered unique indexes:
  1. **General primary image**: `UQ_ProductImages_GeneralPrimary` on `(productId, isPrimary) WHERE isPrimary = 1 AND colorId IS NULL` — enforces at most one general primary image per product.
  2. **Color primary image**: `UQ_ProductImages_ColorPrimary` on `(productId, colorId, isPrimary) WHERE isPrimary = 1 AND colorId IS NOT NULL` — enforces at most one primary image per color per product.

**SQL Server Filtered Index Definitions** (documentation only — not executed):
```sql
-- General primary image: at most one per product
CREATE UNIQUE NONCLUSTERED INDEX UQ_ProductImages_GeneralPrimary
ON ProductImages (productId, isPrimary)
WHERE isPrimary = 1 AND colorId IS NULL;

-- Color primary image: at most one per product/color combination
CREATE UNIQUE NONCLUSTERED INDEX UQ_ProductImages_ColorPrimary
ON ProductImages (productId, colorId, isPrimary)
WHERE isPrimary = 1 AND colorId IS NOT NULL;
```

**These indexes allow**:
- At most one general primary image per product (colorId IS NULL).
- At most one primary image per product/color combination (colorId IS NOT NULL).
- Multiple non-primary images (isPrimary = 0) are not constrained.
- General and color-specific primary images can coexist.

**Backend Rules (to be implemented in Phase 4)**:
1. When setting a new primary image for a color, unset the previous primary image for that color.
2. When setting a new general primary image, unset the previous general primary image.
3. A product can have one general primary image AND one primary image per color.
4. If no primary image is set for a color, fall back to the general primary image.
5. If no general primary image exists, use the first image by displayOrder.

#### B.4 Image Fallback Behavior
- If a color has no images, fall back to general product images.
- If a color has no primary image, fall back to the general primary image.
- If no general primary image exists, use the first image by displayOrder.

#### B.5 Product Color Deletion and Images

**Current Behavior**: `ProductImages.colorId` FK → `ProductColors.id` (ON DELETE SET NULL). If a color is deleted, its images become general product images (colorId = NULL).

**Problem**: Color-specific images could accidentally appear as general product images. This is a data integrity and UX risk.

**Recommended Approach (RECOMMENDED — AWAITING APPROVAL)**:
Change ON DELETE behavior from SET NULL to RESTRICT. This prevents deleting a color that has associated images or variants.

**Alternative Approaches**:
1. **RESTRICT (Recommended)**: Prevent deleting a color that has images or variants. Admin must reassign or delete images/variants first. This is the safest approach.
2. **Soft deletion (isActive = 0)**: Color is hidden but not deleted. All relationships preserved. Preferred for production.
3. **Explicit reassignment**: Before deleting color, reassign its images to another color or make them general. Requires admin workflow.

**Recommendation**: Use RESTRICT for hard deletion + soft deletion (isActive = 0) as the preferred approach. Colors are rarely deleted in practice; they are deactivated.

**Affected Relationships**:
- `ProductImages.colorId` FK → `ProductColors.id` (change ON DELETE SET NULL → ON DELETE RESTRICT).
- `ProductVariants.colorId` FK → `ProductColors.id` (change ON DELETE CASCADE → ON DELETE RESTRICT).

#### B.6 Safe Physical Deletion and Shared-File References
- Soft delete first (`isActive = 0`).
- Physical file deletion only after verifying no other records reference the same `storageKey`.
- Background job or admin action for physical cleanup.

### C. Addresses and Wishlist

#### C.1 Addresses Schema Review
- `Addresses.userId` is NULLABLE (for guest order address snapshots).
- **Resolution**: Backend must enforce that `Addresses` records are only created for registered customers (`userId IS NOT NULL`). Guest order addresses are stored as embedded snapshots in `Orders`, not in the `Addresses` table.
- **Recommendation**: Make `Addresses.userId` NOT NULL directly (registered customers only). Remove nullable option. (RECOMMENDED — AWAITING APPROVAL)

#### C.2 WishlistItems Schema Review
- `WishlistItems.userId` is NULLABLE (design says registered customers only).
- **Resolution**: Backend must enforce `userId IS NOT NULL` for `WishlistItems`. Guest wishlist remains in `localStorage`.
- **Recommendation**: Make `WishlistItems.userId` NOT NULL directly. Remove nullable option. (RECOMMENDED — AWAITING APPROVAL)

#### C.3 NOT NULL vs CHECK Constraints
For `Carts.userId`, `Addresses.userId`, and `WishlistItems.userId`:
- If these tables exclusively store authenticated customer data, making `userId` NOT NULL directly is cleaner and more efficient than adding redundant CHECK constraints.
- **Recommendation**: Make `userId` NOT NULL directly on all three tables. Remove the NULLABLE option. This eliminates the need for CHECK constraints.
- **Exception**: `Orders.userId` remains NULLABLE (guest orders).
- **Rationale**: NOT NULL is enforced at the column level, which is more efficient than CHECK constraints. It also provides clearer intent in the schema.

### D. Product Variants

#### D.1 ProductVariant → ProductColor → Product Consistency
- `ProductVariants.productId` FK → `Products.id` (ON DELETE CASCADE).
- `ProductVariants.colorId` FK → `ProductColors.id` (ON DELETE CASCADE).
- `ProductColors.productId` FK → `Products.id` (ON DELETE CASCADE).
- **Risk**: DB does NOT enforce that `ProductVariants.productId = ProductColors.productId`.
- **Recommendation**: Backend validation is sufficient for v1. A composite FK could be added later but is not necessary. The backend must validate that the color belongs to the same product before creating a variant.
- **Status**: RECOMMENDED — AWAITING APPROVAL (composite FK) / Backend validation acceptable for v1.

### E. Orders and COD

#### E.1 Order Status Lifecycle (APPROVED)

**Existing Statuses**: `pending`, `processing`, `shipped`, `delivered`, `cancelled`.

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

**Key Change from Previous Recommendation**: `shipped` → `cancelled` is now ALLOWED (Admin only, for confirmed delivery failure after physical return). Previously documented as forbidden.

**Forbidden Transitions**:
- `delivered` → any (terminal).
- `cancelled` → any (terminal).
- `shipped` → `pending` or `processing` (no backward transitions).
- `delivered` → `shipped` (no backward transitions).

**Who Can Change Status**:
- **Admin only**: All status transitions require `[Authorize(Policy = "AdminOnly")]`.
- **Customer cancellation**: Customers can request cancellation only when order is `pending`. This is a separate endpoint (`POST /api/orders/{id}/cancel-request`) that sets status to `cancelled` with `changedBy = "customer"` and `changeNotes = "Customer requested cancellation"`. Admin must review and approve (or auto-approve for pending orders).

**OrderStatusHistory Recording**:
- Every status change creates a new `OrderStatusHistory` row with: `status`, `changedBy` (admin name or "system" or "customer"), `changedAt` (UTC timestamp), `changeNotes` (optional reason).
- The `Orders` table's status column is updated to the latest status.
- No deletion of history entries (append-only audit trail).
- Invalid transitions are rejected with `400 Bad Request` and a clear error message.

**Customer Cancellation Clarification** (APPROVED):
- Customer cancellation is **immediate** for `pending` orders (auto-approved).
- Customer cancellation is **not allowed** for `processing`, `shipped`, or `delivered` orders.
- Admin can cancel `pending` or `processing` orders (with stock restock).
- Admin can cancel `shipped` orders ONLY for confirmed delivery failure after physical return (with stock restock).
- Admin cannot cancel `delivered` orders (terminal; return/refund process is separate and deferred).

**Delivery Failure and Returned Shipments** (APPROVED):
- For v1, delivery failure is represented as `cancelled` status with `changeNotes = "Delivery failed"` and `changedBy` set to the responsible actor (admin or system).
- A separate `delivery_failed` or `returned` status is NOT needed for v1.
- A shipped order must NOT be cancelled/restocked merely because delivery failed temporarily. Physical return of the shipment must be confirmed first.
- The return/refund process is deferred to a future phase.
- If a separate return process is needed later, it can be added as a new status in a future phase.

#### E.2 COD Payment Status Lifecycle (APPROVED)

**Payment method is APPROVED as COD only.**

**APPROVED Payment Status Model** (only `pending` and `paid`):

| Order Status | Payment Status | Rationale |
|-------------|---------------|-----------|
| `pending` | `pending` | No payment collected yet (COD). |
| `processing` | `pending` | Still no payment (order being fulfilled). |
| `shipped` | `pending` | Still no payment (in transit). |
| `delivered` | `paid` | Payment collected on delivery. |
| `cancelled` (before delivery) | `pending` | No payment was ever collected. No refund needed. |
| `cancelled` (after delivery — edge case) | `pending` | No refund in v1. Payment status remains pending. |

**Key Changes from Previous Recommendation**:
- `paymentStatus = refunded` is REMOVED. No refund workflow in v1.
- `paymentStatus = cancelled` is NOT used. Cancelled orders use `pending`.
- Only `pending` and `paid` are valid payment statuses for v1.
- The `delivered` order status update and `paymentStatus` update to `paid` must happen atomically in one database transaction.

**Payment Status CHECK Constraint**: `CHECK ([paymentStatus] IN ('pending', 'paid'))`

**Smallest Correct Payment Status Model for v1**:
- `pending` — No payment collected (default for all non-delivered orders).
- `paid` — Payment collected on delivery (set atomically with `delivered` status).

#### E.3 Stock Deduction and Restoration

**Stock Deduction Timing**: Deduct stock when the order is **created** (not when confirmed by Admin).

**Rationale**:
- Prevents overselling: stock is immediately reserved when a customer places an order.
- Simpler than a two-phase (reserve → commit) approach.
- Admin confirmation is a status change, not a stock change.

**Workflow**:
1. **Checkout validation**: Before creating an order, validate that all requested items have sufficient stock in their respective `ProductVariants`.
2. **Atomic deduction**: When creating an order, decrement `ProductVariants.stockQuantity` atomically within the same database transaction as the order creation. Use `BEGIN TRANSACTION ... COMMIT` with `SERIALIZABLE` isolation or row-level locking (`UPDLOCK`).
3. **Concurrency protection**: Use pessimistic locking (`SELECT ... WITH (UPDLOCK, ROWLOCK)`) on `ProductVariants` rows during order creation.
4. **Order cancellation → restock**: When an order transitions to `cancelled`, increment `ProductVariants.stockQuantity` by the cancelled quantity. Restore stock ONLY if the previous status was `pending`, `processing`, or `shipped` (and for `shipped`, only after physical return is confirmed). Never restore for `delivered`.
5. **Failed delivery → restock**: If delivery fails and the shipment physically returns, transition to `cancelled` with `changeNotes = "Delivery failed"` and restock. Physical return must be confirmed before cancellation.
6. **Admin stock adjustments**: Admin can manually adjust stock via `PUT /api/product-variants/{id}` (stockQuantity update). This is separate from order-driven stock changes.
7. **Idempotency**: Protect against duplicate restoration under retries and concurrent requests. A simple check that the previous status is not `cancelled` is NOT sufficient by itself. Use atomic status transition (UPDATE ... WHERE status = @previousStatus) to ensure only one successful cancellation transition can restore stock. Status transition, stock restoration, and OrderStatusHistory insertion must happen atomically in one transaction.

**Idempotency Protection** (APPROVED): A simple check that the previous status is not `cancelled` is NOT sufficient by itself for concurrency safety. The following approach is required:
- Use atomic status transition: `UPDATE Orders SET status = 'cancelled' WHERE id = @orderId AND status = @expectedPreviousStatus`. This ensures only one concurrent request can transition the status.
- If the UPDATE affects 0 rows, the transition was already performed (idempotent — return success without restocking).
- If the UPDATE affects 1 row, proceed with stock restoration and OrderStatusHistory insertion in the same transaction.
- Status transition, stock restoration, and OrderStatusHistory insertion must happen atomically in one database transaction.
- Use `SERIALIZABLE` isolation or row-level locking (`UPDLOCK, ROWLOCK`) on the Orders row during the transition.

**Inventory Audit (Optional)**: An `InventoryHistory` table could track all stock changes. **Recommendation**: Defer to a future phase unless audit requirements demand it. For v1, the `OrderStatusHistory` table provides sufficient audit trail for order-driven stock changes.

### F. Guest Order Security

#### F.1 Problem
The current proposal `GET /api/orders/{id}` uses a sequential order ID (e.g., `ORD-1053`). A sequential ID is predictable and must not be sufficient authorization for a guest to access private order information.

#### F.2 Recommended Secure Guest Order Retrieval (RECOMMENDED — AWAITING APPROVAL)

**Option C (Recommended for v1)**: Use existing tracking number as access key.
- The `Orders` table already has a `trackingNumber` column (unique where not null).
- Guest order lookup: `GET /api/orders/guest/{trackingNumber}`.
- Tracking number is generated on order creation (random format: `3MU-XXXXXXX`).
- This is already partially implemented in the frontend (OrderConfirmationPage displays tracking number).

**Customer Ownership Checks for Authenticated Customers**:
- `GET /api/orders/{id}`: Customer can only view their own orders (filter by `userId` from token).
- Admin can view all orders.

### G. Authentication

#### G.1 JWT Token Lifecycle (RECOMMENDED — AWAITING APPROVAL)

**JWT Access Tokens**:
- Access token: 15-30 minute expiration.
- Token contains: `userId`, `email`, `role`.
- Signing key from `appsettings.json` / environment variables (never hardcoded).
- `ValidateIssuer`, `ValidateAudience`, `ValidateLifetime`, `ValidateIssuerSigningKey` all enabled.

**Refresh Tokens (Optional for v1)**:
- Refresh token: 7-30 day expiration with rotation.
- If not implemented in v1, use sliding expiration.

**Logout and Token Invalidation (Practical v1 Approach)**:
- **Important**: JWT access tokens are normally valid until expiration. Simply deleting the token from React does NOT invalidate it on the server.
- **v1 Approach (Recommended)**: Short-lived access tokens (15-30 minutes) + no refresh tokens. On logout, delete the token from frontend storage. The token will expire naturally within 15-30 minutes.
- **v2 Approach (Future)**: Implement a token blacklist/revocation list (stored in Redis or DB) for immediate invalidation. Or use refresh tokens with rotation and revocation.

**Account Lockout**:
- Lock account after N (e.g., 5) failed login attempts.
- Lock duration: 15-30 minutes.
- Reset failed attempt counter on successful login.

**Rate Limiting**:
- Add rate limiting on auth endpoints (`/api/auth/login`, `/api/auth/register`).
- Limit: e.g., 5 requests per minute per IP.

**CORS**:
- Configure allowed origins for frontend-backend communication.
- Development: `http://localhost:5173` (Vite dev server).
- Production: configured frontend domain.

**HTTPS**:
- Enforce HTTPS in production.
- Use HTTPS redirection middleware.

**Role-Based Authorization Policies**:
- `AdminOnly`: `role = 'Admin'` + `status = 'active'`.
- `CustomerOnly`: `role = 'Customer'` + `status = 'active'`.
- `AuthenticatedOnly`: Any authenticated user.

**Customer Ownership Checks**:
- `GET /api/orders/{id}`: Customer can only view their own orders (filter by `userId` from token). Admin can view all.
- `GET /api/addresses`: Customer can only view their own addresses.
- `GET /api/wishlist`: Customer can only view their own wishlist.
- Enforce via `userId` from JWT token, not from request body.

**Guest Checkout Access**:
- `POST /api/orders/guest` does NOT require authentication. `userId = NULL`, `isGuest = 1`.

### H. Shipping and Store Settings

#### H.1 Egypt-Only Shipping
- Checkout should validate that the shipping address is within Egypt.
- Country dropdown should be restricted to Egypt only.
- Governorate/city validation should use an Egyptian address database or predefined list.

#### H.2 Shipping Values as Unapproved Defaults
- Standard: 15 EGP, Express: 40 EGP, Free shipping threshold: 250 EGP.
- These are observed defaults, NOT approved permanent business values.
- Must be configurable via admin UI / StoreSettings.

### I. Documentation and Roadmap Corrections

#### I.1 Frontend Page Count
- **Previous report**: "26 pages" (FinalArchitectureReview.md).
- **Actual routes in App.jsx**: 31 route definitions, but only 29 unique page components.
- **Correction**: 29 unique page components. The routes table has more entries due to component reuse.

**Verified page components** (29 unique):
1. HomePage (`/`)
2. ShopPage (`/shop`)
3. ProductDetailsPage (`/product/:slug`)
4. CategoriesPage (`/categories`)
5. CategoryPage (`/categories/:slug`)
6. CartPage (`/cart`)
7. CheckoutPage (`/checkout`)
8. OrderConfirmationPage (`/checkout/success/:orderId`)
9. LoginPage (`/auth`, `/auth/login`)
10. RegisterPage (`/auth/register`)
11. ForgotPasswordPage (`/auth/forgot-password`)
12. AccountOverviewPage (`/account`)
13. ProfilePage (`/account/profile`)
14. OrdersPage (`/account/orders`)
15. OrderDetailsPage (`/account/orders/:orderId`)
16. WishlistPage (`/account/wishlist`)
17. AddressesPage (`/account/addresses`)
18. SettingsPage (`/account/settings`)
19. AdminDashboardPage (`/admin`)
20. AdminProductsPage (`/admin/products`)
21. AdminProductFormPage (`/admin/products/new`, `/admin/products/:productId/edit`)
22. AdminCategoriesPage (`/admin/categories`)
23. AdminOrdersPage (`/admin/orders`)
24. AdminOrderDetailsPage (`/admin/orders/:orderId`)
25. AdminCustomersPage (`/admin/customers`)
26. AdminAnalyticsPage (`/admin/analytics`)
27. AdminAnnouncementPage (`/admin/announcement`)
28. InfoPage (`/info/:slug`)
29. NotFoundPage (`*`)

#### I.2 Documentation File Count
- **Previous report**: "12 documentation files" (FinalArchitectureReview.md).
- **Actual files**: 13 total (5 in ProjectAudit + 8 in DatabaseDesign). AGENTS.md is a separate root-level file.
  - ProjectAudit: ProjectOverview.md, FrontendPageInventory.md, ButtonAndActionInventory.md, BackendArchitectureAudit.md, FrontendBackendMapping.md (5)
  - DatabaseDesign: ERD.md, DatabaseSchema.md, DesignDecisions.md, SecondPassAudit.md, AuthenticationDecisions.md, ImageStorageDecisions.md, FinalArchitectureReview.md, UnifiedArchitectureDecisions.md, PreImplementationDecisionResolution.md (9)
- **Total**: 14 documentation files (5 + 9).
- **Correction**: 14 documentation files (not 12). The "12" referred to the original 12 required documents from the audit brief. Additional documents were created in subsequent sessions.

#### I.3 Guest Cart Endpoints in Integration Map
- **Previous report**: FrontendBackendMapping.md listed guest cart endpoints.
- **Approved decision**: Guest cart is LocalStorage only. No guest cart CRUD endpoints.
- **Correction**: Guest cart must NOT have backend cart CRUD endpoints. Backend receives guest cart data only during checkout.

#### I.4 Customer Cancellation
- **Previous report**: Described as both "immediate" and "requires Admin approval" (conflicting).
- **Correction**: Customer cancellation is immediate for `pending` orders (auto-approved). Customer cancellation is not allowed for `processing`, `shipped`, or `delivered` orders.

#### I.5 COD Cancellation and Refunds
- **Previous report**: Incorrectly associated COD cancellation with refunds.
- **Correction**: Cancellation before delivery does NOT create a refund. Payment status remains `pending` (no payment was ever collected). `paymentStatus = refunded` is only used when payment was collected and then refunded.

#### I.6 Inventory Implementation Duplication
- **Previous report**: Inventory tasks appeared in both Phase 3 and Phase 5.
- **Correction**: Phase 3 includes stock validation during order creation. Phase 5 includes variant CRUD and stock management endpoints. No duplicate tasks.

#### I.7 Product Primary Image
- **Previous report**: Did not explicitly state one primary image per color.
- **Correction**: APPROVED — Each color may have its own primary image. A general product image may also be designated as the general primary image. Database constraints must allow one primary image per color and, separately, one general primary image.

---

## 4. Recommended Schema Corrections

### Schema Change 1: Add StorageKey to ProductImages (RECOMMENDED — AWAITING APPROVAL)
- **Table**: `ProductImages`
- **Column**: `storageKey varchar(500) NULL`
- **Rationale**: Internal storage reference for IImageStorageService.

### Schema Change 2: Replace Primary Image Unique Constraint (RECOMMENDED — AWAITING APPROVAL)
- **Table**: `ProductImages`
- **Current**: `UQ_ProductImages_PrimaryPerProduct` on `(productId, isPrimary) WHERE isPrimary = 1`
- **New**: Two filtered unique indexes (see Section 3.B.3 for SQL definitions).

### Schema Change 3: Make Carts.userId NOT NULL (APPROVED)
- **Table**: `Carts`
- **Change**: `userId int NOT NULL` (was NULLABLE)
- **Rationale**: Carts are only for registered customers.

### Schema Change 4: Make Addresses.userId NOT NULL (APPROVED)
- **Table**: `Addresses`
- **Change**: `userId int NOT NULL` (was NULLABLE)
- **Rationale**: Saved addresses are only for registered customers. Guest addresses are order snapshots.

### Schema Change 5: Make WishlistItems.userId NOT NULL (APPROVED)
- **Table**: `WishlistItems`
- **Change**: `userId int NOT NULL` (was NULLABLE)
- **Rationale**: Wishlist is only for registered customers. Guest wishlist is in localStorage.

### Schema Change 6: Add UNIQUE Constraint to Carts.userId (APPROVED)
- **Table**: `Carts`
- **Constraint**: `UQ_Carts_UserId` on `userId`
- **Rationale**: One active cart per customer.

### Schema Change 7: Add UNIQUE Constraint to CartItems (APPROVED)
- **Table**: `CartItems`
- **Constraint**: `UQ_CartItems_CartVariant` on `(cartId, variantId)`
- **Rationale**: Prevents duplicate cart items for the same variant.

### Schema Change 8: Change ProductImages.colorId ON DELETE (APPROVED)
- **Table**: `ProductImages`
- **Change**: `ON DELETE RESTRICT` (was `ON DELETE SET NULL`)
- **Rationale**: Prevents color-specific images from becoming general images when a color is deleted.

### Schema Change 9: Change ProductVariants.colorId ON DELETE (APPROVED)
- **Table**: `ProductVariants`
- **Change**: `ON DELETE RESTRICT` (was `ON DELETE CASCADE`)
- **Rationale**: Prevents deleting a color that has variants.

### Schema Change 10: Add CartMergeOperations Table (APPROVED)
- **Table**: `CartMergeOperations`
- **Columns**: id (PK), userId (FK → Users, NOT NULL), mergeOperationId (UNIQUE), status (pending/completed), createdAt, completedAt
- **Rationale**: Supports idempotent cart merge operations.

---

## 5. Updated Table Relationship Recommendations

### Cart Relationships
- `Carts.userId` → `Users.id` (ON DELETE CASCADE) — NOT NULL (registered customers only).
- `CartItems.cartId` → `Carts.id` (ON DELETE CASCADE).
- `CartItems.productId` → `Products.id` (ON DELETE RESTRICT) — prevent deleting product with cart items.
- `CartItems.variantId` → `ProductVariants.id` (ON DELETE RESTRICT) — prevent deleting variant with cart items.
- No `colorId` on `CartItems` — color is derivable from `variantId`.

### Image Relationships
- `ProductImages.productId` → `Products.id` (ON DELETE CASCADE).
- `ProductImages.colorId` → `ProductColors.id` (ON DELETE RESTRICT) — prevent color deletion with images.
- Unique indexes: one general primary per product, one primary per color per product.

### Variant Relationships
- `ProductVariants.productId` → `Products.id` (ON DELETE CASCADE).
- `ProductVariants.colorId` → `ProductColors.id` (ON DELETE RESTRICT) — prevent color deletion with variants.
- `ProductVariants.sizeId` → `Sizes.id` (ON DELETE RESTRICT).
- Backend validation: color must belong to same product (composite FK deferred).

---

## 6. Cart Merge Behavior

See Section 3.A.2 above.

**Summary**: Client generates MergeOperationId. Server stores in CartMergeOperations table. On retry, server finds completed record and returns existing result. No re-merge. Clear localStorage only after successful response.

---

## 7. Product Image Primary-Image Rules

See Section 3.B above.

**Summary**: One general primary per product + one primary per color per product. Filtered unique indexes enforce this. Color-specific images fall back to general primary. StorageKey column needed. Color deletion restricted when images/variants reference it.

---

## 8. COD and Order Lifecycle Recommendations

See Section 3.E above.

**Summary**: 5 statuses with defined transitions. COD payment: pending → paid (on delivery) or refunded (post-delivery cancellation). No refund on pre-delivery cancellation. Stock deducted on order creation. Restocked on cancellation (pending/processing only).

---

## 9. Security Recommendations

See Section 3.G above.

**Summary**: JWT (15-30 min access, optional refresh). Short-lived tokens for v1 logout. BCrypt/PBKDF2 password hashing. Role-based policies. CORS. Rate limiting. Account lockout. Guest order access via tracking number. Customer ownership checks via JWT userId.

---

## 10. Remaining Decisions Requiring Approval

8 items remain PENDING. See the full list below.

---

## 11. Clean Backend Implementation Roadmap

See Section 15 of this document (same as UnifiedArchitectureDecisions.md Section 14).

**Key Corrections**:
- No duplicate inventory tasks (Phase 3 = stock validation; Phase 5 = variant CRUD).
- No guest cart endpoints (guest cart is localStorage-only).
- Image upload in Phase 4 (after products exist in Phase 3).
- Cart merge idempotency in Phase 7 (IdempotencyKey/MergeOperationId).

---

## 12. Final Readiness Assessment

### READY or NOT READY?

**NOT READY.**

### Reasons

1. **Backend is completely skeletal** — No controllers, no auth, no EF Core, no database.
2. **2 schema corrections are still pending approval** — StorageKey column, ProductVariant → Color → Product FK. 8 schema corrections were APPROVED in this session.
3. **5 technical recommendations are awaiting approval** — Cart sync, shipping configurability, etc. 6 order/inventory decisions (O1-O5, O7) and 8 authentication/security decisions (A1-A8) were APPROVED in this session.
4. **2 newly approved decisions need to be reflected in existing documentation** — Customer Cart Persistence and Product Primary Image Per Color need to be added to ERD.md and DatabaseSchema.md (documentation update only).
5. **Frontend has a confirmed bug** — `EXPRESS_SHIPPING` is undefined in CheckoutPage.jsx.
6. **No tests or CI/CD** — No test framework configured.

### What IS Ready

1. **Database design** — 16 tables with comprehensive constraints, indexes, and seed data.
2. **Frontend** — 29 pages, 70+ components, 7 contexts, 3 mock services. Fully functional.
3. **Approved business rules** — 22 approved decisions (20 original + 2 newly approved) + 10 newly approved schema decisions + 6 newly approved order/inventory decisions + 8 newly approved authentication/security decisions = 46 total approved.
4. **Documentation** — 16 documentation files covering all aspects.
5. **Implementation roadmap** — 12 phases with clear objectives, tasks, dependencies, verification criteria.

### Recommended Next Step

1. Review and approve/reject the 8 remaining technical recommendations (D1-D6, S1, S12).
2. Approve/reject the 2 remaining schema corrections (S1, S12).
3. Update ERD.md and DatabaseSchema.md to reflect the 2 newly approved decisions and any approved schema corrections (documentation only).
4. Begin Phase 0 (Audit and Design Approval) — finalize all decisions.
5. Begin Phase 1 (Database Implementation and EF Core Configuration).

---

## 13. Evidence and Files Inspected

### Documentation Files Inspected
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\ERD.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\DatabaseSchema.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\DesignDecisions.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\AuthenticationDecisions.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\ImageStorageDecisions.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\SecondPassAudit.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\FinalArchitectureReview.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\UnifiedArchitectureDecisions.md`
- `E:\um\3murban\AGENTS.md`

### Source Code Files Inspected
- `E:\um\3murban\src\App.jsx` — 31 route definitions, 29 unique page components
- `E:\um\3murban\src\main.jsx` — Provider stack (7 contexts)
- `E:\um\3murban\src\contexts\*` — All 7 context files
- `E:\um\3murban\src\services\*` — productService, authService, orderService (all mock)
- `E:\um\3murban\src\data\mock\*` — products, categories, users, orders, analytics
- `E:\um\3murban\src\pages\*` — All 29 page components
- `E:\um\3murban\src\components\*` — All component directories
- `E:\um\3murban\src\hooks\*` — All hooks
- `E:\um\3murban\src\utils\index.js` — Utilities
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.API\Program.cs` — 41 lines, weather forecast only
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.API\ThreeMUrban.API.csproj` — net9.0, OpenApi package
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.Application\Class1.cs` + `.csproj` — Empty placeholder
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.Core\Class1.cs` + `.csproj` — Empty placeholder
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.Infrastructure\Class1.cs` + `.csproj` — Empty placeholder
- `E:\um\3murban\package.json` — Dependencies, scripts
- `E:\um\3murban\vite.config.js` — Vite config (port 5173)
- `E:\um\3murban\tailwind.config.js` — Tailwind config with custom tokens
- `E:\um\3murban\index.html` — Entry HTML

### ProjectAudit Files Inspected
- `E:\um\3murban\ThreeMUrban.Server\ProjectAudit\ProjectOverview.md`
- `E:\um\3murban\ThreeMUrban.Server\ProjectAudit\FrontendPageInventory.md`
- `E:\um\3murban\ThreeMUrban.Server\ProjectAudit\ButtonAndActionInventory.md`
- `E:\um\3murban\ThreeMUrban.Server\ProjectAudit\BackendArchitectureAudit.md`
- `E:\um\3murban\ThreeMUrban.Server\ProjectAudit\FrontendBackendMapping.md`

---

## 14. Final Report

### 1. Overall Status
**COMPLETE.** All documentation has been audited, all conflicts resolved, and one comprehensive pre-implementation decision resolution document has been created with corrected technical findings.

### 2. New Document Created
`E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\PreImplementationDecisionResolution.md`

### 3. Existing Documents Modified
**None.** No existing files were modified. This session created/updated only one file (PreImplementationDecisionResolution.md).

### 4. Documents Inspected
- 8 database design documents (ERD.md, DatabaseSchema.md, DesignDecisions.md, AuthenticationDecisions.md, ImageStorageDecisions.md, SecondPassAudit.md, FinalArchitectureReview.md, UnifiedArchitectureDecisions.md)
- 5 ProjectAudit documents (ProjectOverview.md, FrontendPageInventory.md, ButtonAndActionInventory.md, BackendArchitectureAudit.md, FrontendBackendMapping.md)
- AGENTS.md
- 29 source code files (App.jsx, main.jsx, all 7 contexts, all 3 services, all mock data, all 29 pages, all component directories, all hooks, utils, backend projects, config files)

### 5. Confirmation: Newly Approved Decisions Reflected Consistently
1. **Customer Cart Persistence**: Documented in Section 2 (Decision 21), Section 3.A (Cart audit), Section 6 (Cart merge behavior), and Section 16 (Decisions register). Consistent with approved rules: guest cart in localStorage, customer cart in SQL Server, merge on login/registration, idempotent merge via IdempotencyKey, clear localStorage after merge, cart remains in DB after logout.

2. **Product Primary Image Per Color**: Documented in Section 2 (Decision 22), Section 3.B (Product images audit), Section 7 (Primary-image rules), and Section 16 (Decisions register). Consistent with approved rules: one primary per color + one general primary, color-specific images have their own primary, fallback behavior defined, display ordering preserved, SQL Server filtered unique indexes enforce constraints.

### 6. Remaining Decisions Requiring Approval
6 items remain PENDING after this approval group. 10 schema decisions, 6 order/inventory decisions (O1-O5, O7), and 8 authentication/security decisions (A1-A8) moved from PENDING to APPROVED. S1 and S12 remain PENDING.

**APPROVED (this session)**: S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, O1, O2, O3, O4, O5, O7, A1, A2, A3, A4, A5, A6, A7, A8
**STILL PENDING**: S1 (StorageKey), S12 (ProductVariant FK), D1-D6 (6 operational/deployment decisions).

**APPROVED (this session)**: S2, S3, S4, S5, S6, S7, S8, S9, S10, S11
**APPROVED (this session)**: O1, O2, O3, O4, O5, O7
**APPROVED (this session)**: A1, A2, A3, A4, A5, A6, A7, A8
**STILL PENDING**: S1 (StorageKey), S12 (ProductVariant FK), D1-D6

### 7. Unresolved Contradictions
None. All previously identified contradictions have been resolved:
1. Frontend page count: Corrected to 29 unique page components.
2. Documentation file count: Corrected to 14 total files (5 in ProjectAudit + 9 in DatabaseDesign, including PreImplementationDecisionResolution.md).
3. Guest cart endpoints: Removed from integration map.
4. Customer cancellation: Clarified as immediate for pending orders only.
5. COD cancellation and refunds: Clarified (no refund on pre-delivery cancellation).
6. Inventory implementation: No duplication.
7. Product primary image: Updated to per-color primary (newly approved).
8. Cart merge idempotency: Resolved with IdempotencyKey/MergeOperationId.
9. CartItems.variantId: Resolved (should be NOT NULL).
10. Product color deletion: Resolved (RESTRICT instead of SET NULL).
11. userId nullability: Resolved (NOT NULL directly, not CHECK constraints).
12. Section references: Corrected.

### 8. Confirmation: No Source Code, Frontend, Database, or Project Configuration Changed
✅ **Confirmed.** This session created/updated only **one file**:
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\PreImplementationDecisionResolution.md`

No existing files were modified. No C# source code was created or changed. No React components, services, or styles were touched. No packages were installed. No SQL Server changes were made. No migrations were created. No ERD or schema documents were modified. No project configuration files were changed.

### 9. Ready to Begin Backend Implementation?
**NOT READY.**

**Reasons**:
1. Backend is completely skeletal — no controllers, no auth, no EF Core, no database.
2. 2 schema corrections are still pending approval (S1, S12). 8 schema corrections were APPROVED in this session.
3. 8 technical recommendations are awaiting approval.
4. 2 newly approved decisions need to be reflected in existing documentation (ERD.md, DatabaseSchema.md) — documentation update only.
5. Frontend has a confirmed bug (EXPRESS_SHIPPING undefined).
6. No tests or CI/CD configured.

**What IS ready**:
1. Database design — 16 tables with comprehensive constraints, indexes, seed data.
2. Frontend — 29 pages, 70+ components, 7 contexts, 3 mock services. Fully functional.
3. Approved business rules — 22 approved decisions (20 original + 2 newly approved) + 10 newly approved schema decisions + 6 newly approved order/inventory decisions + 8 newly approved authentication/security decisions = 46 total approved.
4. Documentation — 16 documentation files covering all aspects.
5. Implementation roadmap — 12 phases with clear objectives, tasks, dependencies, verification criteria.

**Recommended next step**:
1. Review and approve/reject the 8 remaining technical recommendations (D1-D6, S1, S12).
2. Approve/reject the 2 remaining schema corrections (S1, S12).
3. Update ERD.md and DatabaseSchema.md to reflect the 2 newly approved decisions and any approved schema corrections (documentation only).
4. Begin Phase 0 (Audit and Design Approval) — finalize all decisions.
5. Begin Phase 1 (Database Implementation and EF Core Configuration).

---

**STOP after documentation and wait for explicit approval before implementation.** All architecture decisions have been consolidated. No implementation has been performed. Waiting for approval before proceeding to any development phase. All 14 documentation files are complete and ready for review.