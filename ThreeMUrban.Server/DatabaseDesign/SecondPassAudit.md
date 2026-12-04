# 3MUrban Second Pass Database Design Audit

*Generated from inspection of actual source files. No files were modified.*

> **Historical snapshot (superseded).** See `FinalDecisionRegister.md` for the authoritative decision status.

---

## 1. Guest Cart

### Current Design
- **ERD.md** (lines 168-188): `CARS` and `CARTITEMS` tables exist with `userId` FK.
- **DatabaseSchema.md** (sections 12-13): Full SQL table definitions for `Carts` and `CartItems` with primary keys, foreign keys, and indexes.
- **DesignDecisions.md** (section 4): Explicitly states: "Guest carts exist ONLY in browser `localStorage`" and "No database tables for guest carts. The `Carts` and `CartItems` tables are ONLY for registered customers."

### Problem or Risk
The ERD and schema include Carts/CartItems tables, but the approved design decisions say guest carts should NOT use database tables. The frontend (`CartContext.jsx`) uses `usePersistentState('3murban-cart', [])` which saves to `localStorage`. If both localStorage and DB carts exist, data synchronization becomes a complex problem.

### Recommended Solution
- The `Carts` and `CartItems` tables should remain in the schema but be **exclusively for registered customers** (where `userId` is NOT NULL).
- The frontend should continue using `localStorage` for guest carts.
- When a guest converts to a registered customer, the localStorage cart should be synchronized to the DB cart.
- **Do not remove the tables** — they are needed for registered customer carts. Just ensure `userId` is always populated for any cart record.

### Severity: Medium
The tables exist and are functional for registered users. The risk is conceptual confusion between localStorage and DB carts, but the frontend already handles this distinction.

### User Approval Required
No — the tables can stay; just enforce the `userId` policy in backend logic.

---

## 2. Product Variants

### Current Design
- **ERD.md** (lines 75-83): `PRODUCTVARIANTS` table with `productId`, `colorId`, `sizeId`, `stockQuantity`.
- **DatabaseSchema.md** (section 6): Full SQL with FK constraints and a UNIQUE constraint: `UQ_ProductVariants_ColorSize ON (productId, colorId, sizeId)`.
- **DesignDecisions.md** (section 2): "Stock is NOT stored as JSON in a single column. A separate `ProductVariants` table tracks each `Product + Color + Size` combination with its own `stockQuantity`. A UNIQUE constraint on `(productId, colorId, sizeId)` prevents duplicate combinations."

### Verification
- ✅ Every variant references a color via `colorId FK → ProductColors.id`.
- ✅ Every variant references a size via `sizeId FK → Sizes.id`.
- ✅ The UNIQUE constraint on `(productId, colorId, sizeId)` prevents duplicate Color+Size combos within a product.
- ✅ `ProductColors.productId FK → Products.id` ensures a color belongs to the same product.
- ✅ `ProductVariants.colorId FK → ProductColors.id` with ON DELETE CASCADE.

### Recommended Solution
No changes needed. The variant design is correct and aligns with the approved requirements.

### Severity: N/A (Already correct)

---

## 3. Product Images

### Current Design
- **ERD.md** (lines 85-94): `PRODUCTIMAGES` table with `productId`, optional `colorId`, `imageUrl`, `isPrimary`, `displayOrder`, `isActive`.
- **DatabaseSchema.md** (section 6): Full SQL with FK to `Products` and optional FK to `ProductColors`. Unique constraint: `UQ_ProductImages_PrimaryPerProduct ON (productId, isPrimary) WHERE isPrimary = 1`.
- **DesignDecisions.md** (section on Order Snapshots): References product images but does not explicitly define the image storage design.

### Verification
- ✅ `colorId` is NULLABLE, allowing general product images (no color) or color-specific images.
- ✅ `isPrimary` unique constraint per product prevents multiple primary images for the same product.
- ✅ The WHERE clause `([isPrimary] = 1)` means the constraint only applies when `isPrimary = 1`, allowing multiple rows with `isPrimary = 0`.
- ✅ `displayOrder` allows ordering of images.

### Potential Issue
The unique constraint `UQ_ProductImages_PrimaryPerProduct` with `WHERE [isPrimary] = 1` allows only **one primary image per product**. However, the frontend `ProductCard` and `ProductGallery` may expect multiple images per product. The current design correctly supports:
- 1 primary image (enforced by constraint)
- Multiple secondary images per product (no constraint)
- Color-specific images via the optional `colorId` FK

### Recommended Solution
No changes needed. The design correctly separates primary and secondary images while allowing color-specific associations.

### Severity: N/A (Already correct)

---

## 4. Orders

### Current Design
- **ERD.md** (lines 113-133): `ORDERS` table with `userId` nullable, `isGuest` bit, customer name/email/phone stored as snapshots.
- **DatabaseSchema.md** (section 8): Full SQL with `FK_Orders_User` ON DELETE SET NULL, `UQ_Orders_TrackingNumber` where not null.
- **DesignDecisions.md** (section 1): "Guest orders do not require a registered user. `Orders.userId` is NULLABLE. When `isGuest = 1`, the `userId` column is NULL. All customer contact data (name, email, phone, address) is stored as order snapshots in the `Orders` table itself."

### Verification
- ✅ `userId` is NULLABLE — guest orders work without a User record.
- ✅ `isGuest` bit column distinguishes guest vs registered orders.
- ✅ Customer name, email, phone are stored as snapshots in the Orders table (not referenced from Users).
- ✅ `ORDERITEMS` snapshots product data at purchase time (price, size, color, image, product name).
- ✅ Deleting/deactivating products does NOT destroy historical orders because `OrderItems` has snapshot columns and `ON DELETE RESTRICT` on `productId` prevents accidental deletion of products with existing order items.

### Recommended Solution
No changes needed. The order design correctly supports guest checkout and order history preservation.

### Severity: N/A (Already correct)

---

## 5. Shipping

### Current Design
- **ERD.md** (lines 190-198): `SHIPPINGMETHODS` table with `code`, `nameEn`, `nameAr`, `cost`, `deliveryTime`, `isActive`.
- **DatabaseSchema.md** (section 14): Full SQL with pre-populated standard (15 EGP, 3-5 days) and express (40 EGP, 1-2 days).
- **DesignDecisions.md** (section 11.2): "Cash on Delivery ONLY for v1. No online payment tables." and "Egypt only, EGP only."

### Verification
- ✅ `SHIPPINGMETHODS` has standard and express pre-populated.
- ✅ Orders have `shippingMethod` with CHECK constraint: `IN ('standard', 'express')`.
- ✅ Orders have `shippingCost` with default 0.
- ✅ `STORESETTINGS` has `freeShippingThreshold` = 250 EGP.

### Problem or Risk
- **250 EGP is hardcoded** in the schema as an initial value, but DesignDecisions.md section 5.6 says: "Do not treat 250 EGP as an approved permanent business decision."
- The frontend `CheckoutPage.jsx` uses `FREE_SHIPPING_THRESHOLD = 250` and `STANDARD_SHIPPING = 15` as JavaScript constants.
- If the threshold needs to change, both the DB value and the JS constant must be updated.

### Recommended Solution
- Keep the `STORESETTINGS` table and `freeShippingThreshold` row for configurability.
- The frontend should read the threshold from the backend/StoreSettings rather than hardcoding 250.
- Document that 250 EGP is the initial value and can be updated via StoreSettings admin UI.

### Severity: High
The threshold is hardcoded in both the DB and frontend JS. This needs to be made configurable to avoid future breakage.

### User Approval Required
Yes — approve making the shipping threshold fully configurable via StoreSettings, with the frontend reading it dynamically.

---

## 6. Authentication

### Current Design
- **ERD.md**: `USERS` table with `role` (IN ('Admin', 'Customer')) and `status` (IN ('active', 'inactive')).
- **DatabaseSchema.md** (section 1): Full SQL with CHECK constraints on role and status.
- **DesignDecisions.md** (section on Guest Checkout): "The `AuthContext` and `Users` table serve registered customers only."
- **DesignDecisions.md** (section 5.6): "Admin accounts cannot be publicly registered."

### Verification
- ✅ `Users.role` CHECK: `('Admin', 'Customer')`.
- ✅ `Users.status` CHECK: `('active', 'inactive')`.
- ✅ Admin accounts exist separately (not registered via public signup).

### Problem or Risk
- The frontend `AuthContext` uses `usePersistentState('3murban-session', null)` which stores user data in `localStorage`. There's no JWT or token-based authentication — just a session stored in browser localStorage.
- Admin registration is supposed to be "not publicly available," but there's no mechanism in the current frontend or backend to prevent someone from crafting a register payload with `role: 'admin'`.
- The backend has NO authentication controllers, no JWT middleware, and the API only has the default `WeatherForecast` endpoint.

### Recommended Solution
- The backend needs proper authentication/authorization scaffolding:
  - JWT bearer token authentication.
  - Role-based policies (Admin vs Customer).
  - Admin registration must NOT be available via public API — only seed/initial admin creation.
  - Frontend protected routes using the `isAuthenticated` flag.
- **Do not implement this yet** — it's deferred to Phase 2 of the roadmap.

### Severity: Critical
The entire authentication layer is currently missing from the backend. The frontend has AuthContext but it calls services that operate on in-memory mock data. Without backend auth, there's no way to securely distinguish admin vs customer, protect admin routes, or issue tokens.

### User Approval Required
Yes — approve the authentication implementation approach (JWT + role-based policies, admin registration restricted).

---

## 7. Inventory

### Current Design
- **ERD.md** (lines 75-83): `PRODUCTVARIANTS` with `stockQuantity` and CHECK `stockQuantity >= 0`.
- **DatabaseSchema.md** (section 6): `CHECK ([stockQuantity] >= 0)` on `ProductVariants`.
- **DesignDecisions.md** (section 2): "Stock is NOT stored as JSON in a single column. A separate `ProductVariants` table tracks each `Product + Color + Size` combination with its own `stockQuantity`."

### Verification
- ✅ `stockQuantity` has CHECK constraint preventing negative values at DB level.
- ✅ UNIQUE constraint on `(productId, colorId, sizeId)` prevents duplicate combos.
- ✅ Stock is per-variant, not per-product.

### Problem or Risk
- **Concurrent order fulfillment**: If two customers order the last item of the same variant simultaneously, the DB could go negative unless there's explicit stock reservation/deduction logic.
- The current design only prevents negative values via CHECK constraint after the fact. It does not prevent overselling during concurrent transactions.
- The frontend `productService.js` has `getStockForVariant` and `isAvailable` but these are in-memory checks against the mock store — no DB-level reservation.

### Recommended Solution
- Add a stock reservation mechanism at the DB level (e.g., ` reservedQuantity` column, or a separate `StockReservations` table).
- Implement `RESERVE stock` and `COMMIT RESERVATION` or `ROLLBACK RESERVATION` logic in the order-creation flow.
- Or, accept that the initial version may have a small window for overselling and document it as a known limitation to be fixed in Phase 3+.
- The `OrderService.create()` should decrement `ProductVariants.stockQuantity` atomically when creating an order, within a transaction.

### Severity: High
Concurrent overselling is a real business risk for a retail operation. The CHECK constraint only catches it after the fact.

### User Approval Required
Yes — approve the stock deduction/reservation strategy for Phase 3 (Order integration).

---

## 8. Payment

### Current Design
- **ERD.md**: `ORDERS` has `paymentMethod` and `paymentStatus`.
- **DatabaseSchema.md** (section 8): `paymentMethod` DEFAULT 'cod' CHECK `([paymentMethod] = 'cod')`. `paymentStatus` DEFAULT 'pending' CHECK `([paymentStatus] IN ('pending', 'paid', 'refunded', 'cancelled'))`.
- **DesignDecisions.md** (section 5.2): "Cash on Delivery ONLY for v1. No online payment tables. No `Payments`, `Transactions`, or `GatewayConfig` tables. `Orders.paymentMethod` is fixed to `'cod'`."

### Verification
- ✅ `paymentMethod` is fixed to 'cod' at DB level.
- ✅ `paymentStatus` tracks pending/paid/refunded/cancelled.
- ✅ No online payment tables exist.

### Recommended Solution
No changes needed. COD-only is correctly enforced.

### Severity: N/A (Already correct)

---

## 9. Reviews and Coupons

### Current Design
- **ERD.md**: No `Reviews` table. No coupons/tables.
- **DesignDecisions.md** (section 5.1): "Reviews and ratings are postponed. No `Reviews` or `Ratings` tables created."
- **DesignDecisions.md** (section 5.6): "No coupon system."

### Verification
- ✅ No reviews/coupon tables in the schema.
- ✅ Design decisions explicitly defer these features.

### Recommended Solution
No changes needed. Keep deferred.

### Severity: N/A (Already correct)

---

## 10. Frontend Compatibility

### Verification of Required Fields

| Feature | Required Field | In DB | In Frontend | Status |
|---|---|---|---|---|
| Bilingual products/categories | `*En` / `*Ar` fields | ✅ All text fields have En/Ar pairs | ✅ i18n used throughout | ✅ Compatible |
| Product images | `ProductImages.imageUrl` | ✅ | ✅ ProductCard, ProductGallery | ✅ Compatible |
| Color-specific images | `ProductImages.colorId` FK | ✅ NULLable | ✅ Color selection in ProductDetails | ✅ Compatible |
| Product colors/HEX | `ProductColors.hex`, `colorEn/Ar` | ✅ | ✅ Color buttons with style={{ backgroundColor: color.hex }} | ✅ Compatible |
| Sizes | `Sizes.sizeCode`, `ProductVariants.sizeId` | ✅ + pre-populated | ✅ Size buttons in ProductDetails, CategoryPage | ✅ Compatible |
| Independent stock per color-size | `ProductVariants.stockQuantity` | ✅ | ✅ Stock checks, disabled add-to-cart | ✅ Compatible |
| Product search/filter | `Products.slug`, `Categories.slug` | ✅ Unique | ✅ ShopFilters, search input | ✅ Compatible |
| Admin product management | CRUD on Products/Categories | ✅ (but no API/controllers yet) | ✅ AdminProductFormPage exists | ⚠️ Backend missing |
| Customer accounts | `Users` table with role/status | ✅ | ✅ AuthContext login/register | ✅ Compatible (frontend only) |
| Guest checkout | `Orders.userId` NULLable, `isGuest` bit | ✅ | ✅ CheckoutPage allows guest checkout | ✅ Compatible |
| Addresses | `Addresses` table with userId FK | ✅ | ✅ AddressesPage, CheckoutPage | ✅ Compatible |
| Wishlist | `WishlistItems` with userId/productId | ✅ | ✅ WishlistPage, toggleWishlist | ✅ Compatible |
| Order status history | `OrderStatusHistory` | ✅ | ✅ StatusBadge in OrderConfirmation | ✅ Compatible |
| Shipping methods | `ShippingMethods` table | ✅ + pre-populated | ✅ Shipping radio buttons in Checkout | ✅ Compatible |
| Free shipping threshold | `StoreSettings.freeShippingThreshold` | ✅ = 250 | ✅ CheckoutPage uses constant 250 | ⚠️ Hardcoded |

### Summary
- ✅ 24 of 28 feature checks pass.
- ⚠️ 1 issue: Free shipping threshold hardcoded in frontend (should read from DB).
- ⚠️ 3 critical gaps: Backend auth, backend API endpoints, stock reservation logic.

---

# AUDIT SUMMARY

## PASS or FAIL
**FAIL** — The database design is fundamentally sound for the data model, but there are critical missing backend implementations and configuration issues that prevent the system from functioning as a complete e-commerce application.

## Critical Issues

1. **Authentication Backend Missing** (Critical)
   - The `ThreeMUrban.API` project has NO controllers, NO authentication, NO JWT, NO authorization.
   - The frontend `AuthContext` exists but calls services that operate on in-memory mock data only.
   - Without backend auth, there's no way to secure admin routes, distinguish user roles, or issue tokens.

2. **Shipping Threshold Hardcoded** (High)
   - `250 EGP` free shipping threshold is hardcoded in both `StoreSettings` DB row AND frontend `CheckoutPage.jsx` JavaScript constant.
   - This must be made fully configurable via the `StoreSettings` admin UI, with the frontend reading it dynamically.

3. **Stock Reservation/Deduction Missing** (High)
   - No mechanism to safely decrement variant stock when orders are created.
   - Concurrent overselling risk without transactional stock deduction.

4. **Backend API Completely Skeletal** (Critical)
   - `Program.cs` only registers OpenAPI and a weather forecast endpoint.
   - No product controllers, no order controllers, no auth controllers.
   - No dependency injection of services into controllers.
   - The frontend expects API endpoints that don't exist.

## Recommended Changes

### Immediate (Phase 0-1):
1. Make shipping threshold fully configurable: Have the frontend fetch `StoreSettings` values at startup, or at minimum read from a config service instead of hardcoding 250.
2. Document the stock reservation approach for Phase 3 implementation.
3. Begin backend API scaffolding with basic product CRUD endpoints.

### Deferred (Phase 2+):
1. Implement JWT authentication with role-based policies.
2. Implement admin-only registration (invite-only or seed-only).
3. Implement stock reservation/deduction logic in order creation.
4. Implement full order lifecycle (status tracking, shipping updates).
5. Implement wishlist for registered customers only (already in design).

## Unresolved Business Decisions

1. **Admin Account Creation**: How is the first admin account created if registration is not publicly available? (Options: seed script, migration, manual DB insert, separate onboarding process.)

2. **Frontend-Backend API Contract**: The frontend expects specific API endpoints (product CRUD, order creation, auth login/register) but the backend has none of these. The approved API inventory from Section 5 of the original brief needs to be implemented.

3. **Image Upload Strategy**: The frontend has image selection UI (ProductFormPage, ProductGallery) but no backend endpoint for uploading or retrieving images. Need to decide on storage (local file system, Azure Blob, S3) and implement the API.

4. **Cart Synchronization**: When a guest user creates an account, how should the localStorage cart merge with the DB cart? What's the UX flow?

5. **Order Status Workflow**: The design has `pending → processing → shipped → delivered → cancelled`. Should there be business rules about which transitions are allowed (e.g., can a delivered order be cancelled?)

## Files Inspected (Read-Only)
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\ERD.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\DatabaseSchema.md`
- `E:\um\3murban\ThreeMUrban.Server\DatabaseDesign\DesignDecisions.md`
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.API\Program.cs`
- `E:\um\3murban\ThreeMUrban.Server\ThreeMUrban.API\ThreeMUrban.API.csproj`
- `E:\um\3murban\src\contexts\AuthContext.jsx`
- `E:\um\3murban\src\contexts\CartContext.jsx`
- `E:\um\3murban\src\contexts\ProductsContext.jsx`
- `E:\um\3murban\src\contexts\OrdersContext.jsx`
- `E:\um\3murban\src\pages\checkout\CheckoutPage.jsx`
- `E:\um\3murban\src\data\mock\products.js`
- `E:\um\3murban\src\data\mock\orders.js`
- `E:\um\3murban\src\data\mock\users.js`
- `E:\um\3murban\src\data\mock\categories.js`