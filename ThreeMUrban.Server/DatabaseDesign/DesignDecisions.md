# 3MUrban Database Design Decisions

## Overview
This document explains the major database design decisions for the 3MUrban clothing store, based on approved business rules and frontend requirements.

---

## 1. Guest Checkout Design

### Decision
- **Guest orders do not require a registered user.** The `Users` table is optional for checkout.
- `Orders.userId` is `NULLABLE`. When `isGuest = 1`, the `userId` column is NULL.
- All customer contact data (name, email, phone, address) is stored as **order snapshots** in the `Orders` table itself, not by reference to a user profile.

### Rationale
- The frontend explicitly supports guest checkout with no account requirement.
- The `AuthContext` and `Users` table serve registered customers only.
- Guest carts use `localStorage` (as approved), so no DB tables are needed for guest carts.
- Order history can still be looked up by email/tracking number even without an account.

### Implementation
```sql
-- Order record for a guest
INSERT INTO [dbo].[Orders] (
    userId, customerName, customerEmail, phone, isGuest, ...
) VALUES (
    NULL, 'Ahmed Hassan', 'ahmed@ex.com', '+20 123 4567', 1, ...
);
```

---

## 2. Inventory Design (ProductVariants + Stock)

### Decision
- **Stock is NOT stored as JSON** in a single column.
- A separate `ProductVariants` table tracks each `Product + Color + Size` combination with its own `stockQuantity`.
- A **UNIQUE constraint** on `(productId, colorId, sizeId)` prevents duplicate combinations.

### Rationale
- The frontend `productService.js` uses `getStockForVariant(product, colorName, size)` and `isVariantAvailable()` which require per-combination stock data.
- Storing `stockPerSize` as JSON was explicitly **rejected** in the approved requirements.
- The `ProductVariants` + `Sizes` + `ProductColors` approach provides relational integrity and easier querying.

### Implementation
```sql
-- Example: A "Sculpted Wool Blazer" in Color "Camel" (id=1), Size "M" (id=3)
INSERT INTO [dbo].[ProductVariants] (productId, colorId, sizeId, stockQuantity)
VALUES (1, 1, 3, 8);

-- Query: Get stock for a specific combination
SELECT stockQuantity FROM [dbo].[ProductVariants]
WHERE productId = 1 AND colorId = 1 AND sizeId = 3;
```

### Duplicate Prevention
```sql
CONSTRAINT [UQ_ProductVariants_ColorSize] UNIQUE NONCLUSTERED ([productId], [colorId], [sizeId])
```

---

## 3. Order Snapshots

### Decision
- **Order items snapshot product data at purchase time.** This means `OrderItems` stores:
  - `productPriceSnapshot` - price at order time
  - `sizeSnapshot` - size selected by customer
  - `colorEnSnapshot` / `colorArSnapshot` - color names
  - `hexSnapshot` - HEX code
  - `imageSnapshot` - product image URL
  - `productNameEnSnapshot` / `productNameArSnapshot` - product name

- This ensures **historical order data remains accurate** even if product prices, descriptions, or images are later updated.

### Rationale
- The frontend `orderService.js` and `CheckoutPage.jsx` map cart items to orders, but product data may change after purchase.
- Without snapshots, a customer could open an old order and see different prices/colors than what they originally ordered.
- The frontend audit confirmed this pattern: `OrderItems` must preserve data independently from current product data.

### Implementation
```sql
-- Example order item snapshot
INSERT INTO [dbo].[OrderItems] (
    orderId, productId, variantId, productPriceSnapshot, quantity,
    sizeSnapshot, colorEnSnapshot, colorArSnapshot, hexSnapshot,
    imageSnapshot, productNameEnSnapshot, productNameArSnapshot
) VALUES (
    1, 1, 1, 289, 1, 'M', 'Camel', 'كامل', '#A58B6A',
    '/images/blazer-1.jpg', 'Sculpted Wool Blazer', 'بليزر صوف منحوت'
);
```

---

## 4. Cart Persistence

### Decision
- **Guest carts exist ONLY in browser `localStorage`** via the `usePersistentState` hook (`3murban-cart`).
- **No database tables for guest carts.** The `Carts` and `CartItems` tables are **only for registered customers**.
- Registered customers' carts MAY be synchronized with the backend, but the initial implementation uses browser-only storage.

### Rationale
- The frontend `CartContext.jsx` uses `usePersistentState('3murban-cart', [])` which saves to `localStorage`.
- Creating DB tables for carts would add complexity without immediate benefit, since the existing frontend heavily depends on `localStorage`.
- The approved requirements state: "Guest cart remains in browser LocalStorage. Do NOT create database tables for Guest carts."
- Registered customer cart sync can be added in a future version.

### Implementation
- `Carts` table has `userId FK` **NOT NULL** (corrected by S3; see Section 7.1). Guest carts remain in frontend LocalStorage and have no DB rows.
- `CartItems` reference `Carts.cartId`; every persisted cart belongs to a registered customer.

---

## 5. Bilingual Fields Design

### Decision
- **Every textual field available in both English and Arabic.** The schema uses `*En` and `*Ar` suffixes on virtually all string fields.

### Fields requiring bilingual support:
| Entity | English Field | Arabic Field |
|---|---|---|
| `Categories` | `nameEn`, `descriptionEn`, `imageUrl` | `nameAr`, `descriptionAr` |
| `Products` | `nameEn`, `shortDescriptionEn`, `materialEn`, `status` | `nameAr`, `shortDescriptionAr`, `materialAr` |
| `ProductColors` | `colorEn` | `colorAr` |
| `Categories` (ordering) | `[ord]` | (visual ordering, not language) |
| `Users` | `name`, `email`, `role`, `status` | Arabic UI handled via i18next, not DB storage |
| `Orders` | `customerName`, `customerEmail`, `paymentMethod`, `shippingMethod` | Arabic translations via UI, not stored separately |
| `ShippingMethods` | `nameEn`, `code` | `nameAr` |
| `StoreSettings` | `key`, `nameEn`, `valueEn` | `nameAr`, `valueAr` |

### Rationale
- The frontend renders both Arabic and English simultaneously for all product/category UI.
- Arabic is the primary language of the country (Egypt), but English is used for international compatibility and admin UI.
- Storing both in the DB avoids runtime translation lookups for static content and ensures consistency.

### Implementation Pattern
```sql
-- Product example
[nameEn] varchar(100) NOT NULL,
[nameAr] varchar(100) NOT NULL,

-- ProductColor example
[colorEn] varchar(50) NOT NULL,
[colorAr] varchar(50) NOT NULL,
```

---

## 5. Deferred Features (Not in Initial Version)

### 5.1 Product Reviews & Ratings
- **Decision:** Postponed. No `Reviews` or `Ratings` tables created.
- **Rationale:** Approved business rule #14: "Reviews and ratings are postponed."
- **Future addition:** Would require `Products.id FK → Reviews.productId`, `Users.id FK → Reviews.userId`, etc.

### 5.2 Online Payment Gateway
- **Decision:** Cash on Delivery ONLY for v1. No online payment tables.
- **Rationale:** Approved business rule #11: "Cash on Delivery ONLY for the initial version."
- **No `Payments`, `Transactions`, or `GatewayConfig` tables.**
- `Orders.paymentMethod` is fixed to `'cod'`.
- `Orders.paymentStatus` tracks `'pending'` (default) or `'paid'` (upon delivery). No `refunded` or `cancelled` payment status in v1 (APPROVED: O2).

### 5.6 Additional Features
- No wishlist for guests (registered customers only).
- No shopping cart database persistence for guests (LocalStorage only).
- No product search indexing beyond `slug` uniqueness.
- No advanced filtering or faceted search.

---

## 6. Key Design Checks Verification

| Check | Status | Details |
|---|---|---|
| Every ProductVariant belongs to valid ProductColor + Size | ✅ | FK constraints enforced; UNIQUE prevents duplicates |
| ProductColor belongs to same Product as its Variant | ✅ | `ProductVariants.colorId FK → ProductColors.id`; `ProductColors.productId FK → Products.id` |
| ProductVariants prevent duplicate Color+Size per Product | ✅ | `UNIQUE NONCLUSTERED (productId, colorId, sizeId)` |
| OrderItems preserve snapshots independently | ✅ | All snapshot columns stored directly in `OrderItems`, not referenced |
| Guest orders work without UserId | ✅ | `Orders.userId FK` is NULLABLE; `isGuest` flag |
| Registered customers can have multiple addresses | ✅ | `Addresses.userId FK`; multiple rows per user allowed |
| Guest must not be represented as registered User | ✅ | `isGuest` bit on Orders; `Users` table separate |
| Guest carts must not have DB tables | ✅ | Only `Carts`/`CartItems` for registered users; guests use LocalStorage |
| Reviews and online payments excluded | ✅ | No `Reviews`, `Payments`, or `Transactions` tables |
| Prevent negative prices, stock, quantities | ✅ | CHECK constraints on `Products.price >= 0`, `ProductVariants.stockQuantity >= 0`, `OrderItems.quantity > 0` |

---

## 7. Approved Database Schema Corrections (Newly Approved)

### 7.1 Carts and CartItems (APPROVED)

**Decision**: Carts and CartItems are exclusively for authenticated customers.

**Changes**:
- `Carts.userId`: Changed from NULLABLE to NOT NULL.
- `Carts.userId`: Added UNIQUE constraint (one active cart per customer).
- `CartItems.variantId`: Changed from NULLABLE to NOT NULL.
- `CartItems`: Added UNIQUE constraint on `(cartId, variantId)`.
- `CartItems.colorId`: NOT added. Color is derivable from `variantId → ProductVariants.colorId`.
- `CartItems.productId` FK: ON DELETE RESTRICT (prevent deleting product with cart items).
- `CartItems.variantId` FK: ON DELETE RESTRICT (prevent deleting variant with cart items).

**Rationale**: Every cart item represents a specific product variant (product + color + size). A cart item without a variant is meaningless. Color is derivable from the variant, avoiding redundant data.

### 7.2 Addresses and WishlistItems (APPROVED)

**Decision**: Addresses and WishlistItems are exclusively for registered customers.

**Changes**:
- `Addresses.userId`: Changed from NULLABLE to NOT NULL.
- `WishlistItems.userId`: Changed from NULLABLE to NOT NULL.
- Guest addresses are stored as embedded snapshots in `Orders`.
- Guest wishlist remains in `localStorage`.

**Rationale**: Saved addresses and wishlists are customer features. Guest data is stored as order snapshots or in localStorage.

### 7.3 ProductImages and ProductColors (APPROVED)

**Decision**: Product color deletion must not turn color-specific images into general images.

**Changes**:
- `ProductImages.colorId` FK: Changed from ON DELETE SET NULL to ON DELETE NO ACTION (RESTRICT).
- `ProductVariants.colorId` FK: Changed from ON DELETE CASCADE to ON DELETE NO ACTION (RESTRICT).
- `ProductImages.storageKey`: Added column `varchar(500) NOT NULL` for IImageStorageService (S1 APPROVED). Every image row must have a storage key; there is no nullable fallback.

**Rationale**: SET NULL would turn color-specific images into general images, which is incorrect. RESTRICT forces explicit reassignment or deletion before color removal. Soft deletion (isActive = 0) is the preferred approach for colors.

### 7.4 Product Primary Image Per Color (APPROVED)

**Decision**: Each color may have its own primary image. A general product image may also be designated as the general primary image.

**Changes**:
- Replace single unique constraint `UQ_ProductImages_PrimaryPerProduct` with two filtered unique indexes:
  1. `UQ_ProductImages_GeneralPrimary` on `(productId, isPrimary) WHERE isPrimary = 1 AND colorId IS NULL`
  2. `UQ_ProductImages_ColorPrimary` on `(productId, colorId, isPrimary) WHERE isPrimary = 1 AND colorId IS NOT NULL`
- Application validation must ensure a publishable product has at least one primary image.

**Rationale**: Supports per-color primary images while maintaining one general primary. Indexes enforce "at most one" not "exactly one."

### 7.5 Cart Merge Operations (APPROVED)

**Decision**: Idempotent cart merge using MergeOperationId and request fingerprint.

**New Table**: `CartMergeOperations`
- `id` (PK), `userId` (FK → Users, NOT NULL), `mergeOperationId` (varchar(36), UNIQUE per user), `requestFingerprint` (varchar(64)), `status` (completed), `createdAt`, `completedAt`.
- UNIQUE constraint on `(userId, mergeOperationId)`.

**Merge Behavior**:
- Client generates UUID `MergeOperationId` and persists it with guest cart snapshot.
- Retries reuse the same ID.
- Server checks if operation exists. If completed with same fingerprint, return existing result (no re-merge).
- If same ID with different fingerprint, reject with 409 Conflict.
- Merge and operation record committed atomically in one transaction.
- No persistent `pending` state required for v1.
- LocalStorage cleared only after successful server confirmation.
- Server resolves product/variant validity, current prices, and stock from database.

**Rationale**: Combining quantities is not inherently idempotent. Idempotency comes from persisted operation identity and server-side duplicate-operation protection.

### 7.6 ProductVariant → ProductColor Consistency (S12 — APPROVED)

**Decision**: Enforce the same-product rule in application code for v1. No composite foreign key.

**Changes**:
- `ProductVariants.colorId` FK remains a plain reference to `ProductColors.id`.
- The application layer must validate that the referenced color belongs to the variant's own `productId` before insert/update.

**Rationale**: A composite FK `(productId, colorId)` would also require a matching unique index on `ProductColors(productId, colorId)` and cascades identical to the existing relationships, adding migration complexity without business value for v1. Backend validation is sufficient and is explicitly approved.

---

## 8. Approved Authentication & Security Decisions (Newly Approved)

### 8.1 JWT Token Lifecycle (APPROVED — A1)
- **Access token**: 15-minute lifetime.
- **Storage**: HttpOnly, Secure cookie. SameSite configured per deployment.
- **CSRF protection**: Required for cookie-based authentication.
- **No refresh tokens in v1**: Users must re-authenticate after token expiration.
- **No token storage in localStorage/sessionStorage**: Tokens stored in HttpOnly cookies only.

### 8.2 Password Hashing (APPROVED — A2)
- **Algorithm**: Microsoft.AspNetCore.Identity.PasswordHasher<TUser> (PBKDF2 with HMAC-SHA256).
- **Do NOT adopt full ASP.NET Core Identity** — use only the password hasher.
- **Never store plaintext passwords**.
- **Same approach** for customer registration and Admin bootstrap/account creation.

### 8.3 Role-Based Authorization (APPROVED — A3)
- **Policies**: AdminOnly, CustomerOnly, AuthenticatedOnly.
- **Validate current account status** server-side (not stale JWT claim).
- **Enforce resource ownership** for customer carts, orders, addresses, wishlist.
- **Public registration** always assigns Customer role server-side.
- **Never trust** a role supplied by the client.

### 8.4 Guest Order Access (APPROVED — A4)
- **Dedicated guest access token**: Cryptographically secure random (≥128 bits entropy).
- **Store only SHA-256 hash** in database (`guestAccessTokenHash` column on Orders).
- **Raw token returned to guest** at order creation.
- **Order ID and tracking number alone** never authorize access.
- **Tracking number remains separate** from guest access credential.
- **Schema change**: Add `guestAccessTokenHash varchar(255) NULL` to Orders table.
- **Expiry period**: Implementation-level decision (not yet approved).

### 8.5 Rate Limiting (APPROVED — A5)
- **ASP.NET Core built-in rate limiting**.
- **By IP and account/email identity**.
- **Protect login and registration endpoints**.
- **Return HTTP 429** when limits exceeded.
- **Trusted proxy/IP handling** configured.
- **Exact thresholds and window durations**: Configurable implementation details.

### 8.6 Failed Login Protection (APPROVED — A6)
- **Progressive protection** against repeated failed logins.
- **No rigid 5-attempt/30-minute lockout** as approved fixed rule.
- **Avoid easy DoS** against legitimate accounts.
- **Coordinate** with IP/account rate limiting.
- **No DB lockout columns** unless later decision establishes persistent lockout needed.
- **Exact thresholds and delays**: Configurable.

### 8.7 CORS Configuration (APPROVED — A7)
- **Explicit allowed origins** from configuration.
- **Development**: `http://localhost:5173`.
- **Production**: Actual configured frontend domain.
- **No AllowAnyOrigin** in production.
- **Credentials configured** for cookie-based authentication.
- **CSRF protection** consistent with cookie approach.

### 8.8 HTTPS Enforcement (APPROVED — A8)
- **HTTPS in production**.
- **HTTPS redirection + HSTS** in production.
- **HTTP for local development**.
- **includeSubDomains** only after confirming all subdomains support HTTPS.
- **Valid TLS certificate** required in production.

---

## 9. Summary of Design Decisions

| Decision | Impact |
|---|---|
| Separate `ProductVariants` table (no JSON stock) | Enables relational integrity; prevents duplicate Color+Size combos |
| Bilingual `*En`/ `*Ar` fields on all text entities | Ensures consistent Arabic/English UI without runtime i18n for static data |
| Order item snapshots | Historical orders remain accurate if product data changes later |
| Guest orders with NULLable `userId` | Supports checkout without account creation |
| Cart in LocalStorage only for guests | Matches existing frontend architecture; no DB table overhead |
| Cash on Delivery only (no payment gateway) | Simplifies v1; defers online payment integration |
| Deferred: reviews, online payments, advanced search | Keeps initial scope manageable; approved as postponed |

---

## 8. Entity Relationship Diagramming Notes

The Mermaid ERD in `ERD.md` uses the following convention:
- **Boxes** represent tables.
- **Lines** with crow's foot notation represent relationships.
- **PK/FK** are declared in the `DatabaseSchema.md` tables.
- **Unique constraints** (like `ProductVariants` Color+Size) are explicitly shown in the diagram's relationship text.
- **Nullable FKs** are shown with dashed lines or `(1,n)` cardinality where appropriate.

The ERD and Schema are designed to be **self-documenting**: any developer can read either file and understand the full data model without needing external explanations.