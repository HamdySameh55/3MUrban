# 3MUrban — Frontend-to-Backend Integration Map

*Complete feature-to-API mapping identified from inspecting actual source code and database design. No implementation performed.*

---

## Overview

This map connects every frontend feature to its required backend API endpoint, database entities, and data flow. The current frontend operates entirely on mock data via React Context ( ProductsContext, CartContext, OrdersContext, AuthContext, WishlistContext) with in-memory services (`productService`, `authService`, `orderService`). The backend (`ThreeMUrban.API`) has NO implemented endpoints — only a skeleton `Program.cs` with a weather forecast endpoint.

This section documents the **proposed** integration map based on approved design and frontend requirements. Arrows (`→`) indicate "requires API endpoint." Dotted lines (`→...`) indicate "may be implemented in future phase."

---

## Authentication

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **Login** | `AuthContext.login(email, password)` → `authService.login()` | Mock `users.js` (7 customers + admin) | `POST /api/auth/login` | `{ email: string, password: string }` | `{ user: { id, name, email, role, token }, token: string }` | ✅ Credentials verified against DB `Users` table; password hashed; token issued. |
| **Register** | `AuthContext.register(payload)` → `authService.register()` | Mock `users.js` | `POST /api/auth/register` | `{ name, email, password }` | `{ user: { id, name, email, role: 'Customer' }, message }` | ✅ `role` forced to `'Customer'`; `password` hashed via BCrypt; `email` UNIQUE constrained. |
| **Logout** | `AuthContext.logout()` → `setUser(null)` | LocalStorage `3murban-session` | `POST /api/auth/logout` | None (empty) | `{ success: boolean }` | ❌ Optional for guest; required for registered user session invalidation. |
| **Forgot Password** | `ForgoPasswordPage` → `authService.forgotPassword(email)` | Mock service call | `POST /api/auth/forgot-password` | `{ email: string }` | `{ message: 'reset email sent' }` | ✅ Validate email exists in DB; send reset link (email sending deferred v1). |
| **Reset Password** | (Deferred — not in UI yet) | — | `POST /api/auth/reset-password` | `{ token, newPassword }` | `{ success: boolean }` | ⚠️ Deferred — would require token-based reset flow. |
| **Current User** | `useAuth().user` (read-only) | LocalStorage session | `GET /api/auth/me` | Bearer token | `{ user: { id, name, email, role, } }` | ✅ Protected endpoint; returns user without password hash. |
| **Admin Registration Restriction** | Design rule: admin not publicly registerable | — | `POST /api/auth/register` (enforce) | `{ name, email, password }` | `403 Forbidden` if `role = 'admin'` attempted. | ✅ Backend must enforce `role = 'Customer'` on public registration. |

---

## Products

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **List Products** | `useProducts().products` → `productService.list()` | Mock `products.js` (75+) | `GET /api/products` | None (optional: `?page`, `?pageSize`, `?search`, `?category`, `?sort`) | `{ products: ProductDto[], totalCount: int }` | ❌ Public — anyone can browse catalog. |
| **Product Details by slug** | `useProducts().getProductBySlug(slug)` → `productService.getBySlug()` | Mock | `GET /api/products/{slug}` | `{ slug }` | `{ product: ProductDtoDetails }` | ❌ Public — product detail page. |
| **Create Product (Admin)** | `ProductsContext.createProduct(payload)` → `productService.create()` | Mock — adds to in-memory array | `POST /api/products` | `{ nameEn, nameAr, slug, categoryId, price, compareAtPrice, materialEn, materialAr, isNew, isBestSeller, isFeatured, status, shortDescriptionEn, shortDescriptionAr, descriptionEn, descriptionAr, materialEn, materialAr, colors: [{ colorEn, colorAr, hex, images }], sizes: [sizeId], stockPerCombo: [{ sizeId, quantity }] }` | `{ product: ProductDtoDetails, message }` | ✅ Admin only — `[Authorize(Policy = "AdminOnly")]`. Validates category exists; validates colors have hex; validates sizes exist in `Sizes` table; creates `ProductVariants` rows with UNIQUE constraint. |
| **Update Product (Admin)** | `ProductsContext.updateProduct(id, payload)` → `productService.update()` | Mock — updates in-memory array | `PUT /api/products/{id}` | Same as create (all fields optional per business rules) | `{ product: ProductDtoUpdated, message }` | ✅ Admin only. Must handle variant/color/size merging per current logic. |
| **Delete Product (Admin)** | `ProductsContext.deleteProduct(id)` → `productService.remove()` | Mock — filters from array | `DELETE /api/products/{id}` | `{ id }` | `{ deleted: boolean, warning: 'Cannot delete: product has orders' }` | ✅ Admin only. **Business rule**: prevent deletion if `Orders.orderItems` references this product (RESTRICT FK behavior). |
| **List Categories** | `useProducts().categories` → `productService.listCategories()` | Mock `categories.js` (4) | `GET /api/categories` | None | `{ categories: CategoryDto[] }` | ❌ Public — catalog browsing. |
| **Search Products** | ShopPage search input (debounced) | Client-side filter on `products` array | `GET /api/products?search=term` | `{ query: string }` | `{ products: ProductDto[], totalCount: int }` | ❌ Optional — frontend currently filters client-side; backend would query `nameEn/nameAr/descriptionEn/descriptionAr`. |
| **Filter by Category** | ShopPage chips, CategoryPage | Client-side filter | `GET /api/products?category=id` | `{ categoryId: int }` | `{ products: ProductDto[], totalCount: int }` | ❌ Optional — frontend filters from context; backend would JOIN with Categories. |
| **Filter by Size** | CategoryPage size buttons | Client-side filter | `GET /api/products?size=code` | `{ sizeCode: varchar }` | `{ products: ProductDto[], totalCount: int }` | ❌ Optional — frontend filters from `product.sizes` array; backend would JOIN ProductVariants. |
| **Filter by Color** | ProductDetailsPage color selection | Client-side state | `GET /api/products?color=hex` | `{ hex: varchar }` | `{ products: ProductDto[], ... }` | ❌ Optional — frontend manages color state; backend would filter by ProductColor. |
| **Product Stock Check** | `ProductDetailsPage` — `getStockForVariant()`, `isVariantAvailable()` | Mock productService | `GET /api/products/{id}/stock?color=name&size=code` | `{ productId, colorName, sizeCode }` | `{ stockQuantity: int, available: boolean }` | ❌ Public — stock display on product page. |
| **Upload Product Images** | AdminProductFormPage image upload area | UI only — no backend | `POST /api/products/{id}/images` | `multipart/form-data: image files` + `{ isPrimary?, displayOrder }` | `{ image: { id, url, isPrimary, displayOrder } }` | ✅ Admin only. Stores record in `ProductImages` table; saves file to chosen storage (local/Azure/S3); URL returned for frontend display. |
| **Set Primary Image** | Admin image management | — | `POST /api/products/{id}/images/primary` | `{ imageId }` | `{ success: boolean }` | ✅ Admin only. Updates `isPrimary` flag in `ProductImages`; unique constraint ensures only one primary per product. |
| **Manage Colors** | Admin product form — color section | UI only — no backend | `POST /api/product-colors` / `PUT /api/product-colors/{id}` | `{ productId, colorEn, colorAr, hex, imageMain?, isActive }` | `{ color: ProductColorDto }` | ✅ Admin only. Creates `ProductColors` row; each color can have its own variants (product + color + size). |
| **Manage Sizes** | Admin product form — size section | UI only — no backend | `POST /api/product-variants` / `PUT /api/product-variants/{id}` | `{ productId, colorId, sizeId, stockQuantity }` | `{ variant: ProductVariantDto }` | ✅ Admin only. Creates `ProductVariants` row; UNIQUE `(productId, colorId, sizeId)` prevents duplicates. |
| **Update Stock** | Admin product form — stock per combo | UI only — no backend | `PUT /api/product-variants/{id}` | `{ stockQuantity: int }` | `{ variant: ProductVariantDto }` | ✅ Admin only. Must prevent negative stock via CHECK constraint; atomic decrement for orders (see Orders section). |

---

## Categories

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **List Categories** | `useProducts().categories` → `productService.listCategories()` | Mock `categories.js` (4) | `GET /api/categories` | None | `{ categories: CategoryDto with nameEn, nameAr, slug, descriptionEn, descriptionAr, imageUrl, featured, order }` | ❌ Public — catalog browsing. |
| **Create Category (Admin)** | `ProductsContext.createCategory(payload)` → `productService.createCategory()` | Mock — adds to in-memory array | `POST /api/categories` | `{ nameEn, nameAr, slug, descriptionEn, descriptionAr, imageUrl, featured, order }` | `{ category: CategoryDto, message }` | ✅ Admin only. Validates slug uniqueness; `slug` UNIQUE constraint in DB. |
| **Update Category (Admin)** | `ProductsContext.updateCategory(id, payload)` → `productService.updateCategory()` | Mock — updates in-memory array | `PUT /api/categories/{id}` | Same fields as create (partial updates allowed) | `{ category: CategoryDtoUpdated, message }` | ✅ Admin only. |
| **Delete Category (Admin)** | `ProductsContext.deleteCategory(id)` → `productService.removeCategory()` | Mock — filters from array | `DELETE /api/categories/{id}` | `{ id }` | `{ deleted: boolean, warning }` | ✅ Admin only. **Business rule**: prevent deletion if products reference this category (RESTRICT FK; or SET NULL if categories are optional). |

---

## Orders

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **Create Guest Order** | `CheckoutPage.handleSubmit()` → `useOrders().createOrder(payload)` → `orderService.create()` | Mock `orderService` with localStorage | `POST /api/orders/guest` | `{ customerName, customerEmail, phone, items: [{ productId, nameEn, nameAr, image, price, quantity, size, colorEn, colorAr }], subtotal, shipping, discount, total, shippingMethod, paymentMethod, shippingAddress: { line1, line2, city, country, postalCode } }` | `{ order: OrderDto with id, customerName, customerEmail, phone, status='pending', isGuest=true, orderDate, subtotal, shipping, discount, total, paymentMethod, trackingNumber? }` | ❌ **Guest — no authentication required.** All customer contact data stored as snapshots in `Orders` table. `userId = NULL`. |
| **Create Customer Order** | `CheckoutPage` — if user logged in | AuthContext user data | `POST /api/orders/customer` | Same as guest but with `userId: string` from JWT; optionally use saved addresses. | Same order DTO with `userId` populated. | ✅ **Registered user** — `[Authorize(Policy = "CustomerOnly")]`. May use `user.id` from token; `isGuest = 0`. |
| **List Orders (Customer)** | `useOrders().orders` → `orderService.list()` | Mock localStorage orders | `GET /api/orders/customer` | Bearer token (optional filters: `?status=pending`, `?page, ?pageSize) | `{ orders: OrderDto[], totalCount: int }` | ✅ Authenticated customer — can only see their own orders (filtered by `userId` from token). |
| **Get Order by ID** | `OrderDetailsPage`, `OrderConfirmationPage` → `useOrders().getOrderById(id)` | Mock | `GET /api/orders/{id}` | `{ id: string }` | `{ order: FullOrderDto with items, customer info, status, tracking, payments }` | ✅ Customer: own orders only. Admin: all orders. |
| **List Admin Orders** | `AdminOrdersPage` → `useOrders().getOrdersForCustomer(email)` (admin view) | Mock | `GET /api/orders/admin` | Bearer token + optional `?status`, `?email`, `?page, ?pageSize` | `{ orders: AdminOrderDto[], totalCount: int }` | ✅ Admin only — `[Authorize(Policy = "AdminOnly")]`. Can view all orders regardless of userId. |
| **Update Order Status** | `AdminOrdersPage` status update | Mock `orderService.updateStatus()` | `PUT /api/orders/{id}/status` | `{ status: 'pending'|'processing'|'shipped'|'delivered'|'cancelled' }` + optional `{ changedBy?: string, changeNotes?: string }` | `{ order: UpdatedOrderDto, historyEntry: OrderStatusHistoryDto }` | ✅ Admin only. Also creates entry in `OrderStatusHistory` table. May auto-set tracking number when → `shipped`. |
| **Update Tracking Number** | `AdminOrderDetailsPage` | Mock | `PUT /api/orders/{id}/tracking` | `{ trackingNumber: string }` | `{ order: OrderDto with trackingNumber }` | ✅ Admin only. Updates `trackingNumber` column; unique constraint where not null. |
| **Cancel Order** | (Deferred — may be admin or customer action) | — | `PUT /api/orders/{id}/cancel` | `{ reason?: string }` | `{ order: UpdatedOrderDto }` | ⚠️ Deferred — business rules about cancellation windows, restock logic. |
| **Calculate Shipping** | CheckoutPage shipping method selection | Frontend computes `shippingCost` from constants (250 threshold, 15 standard, 40 express) | `GET /api/shipping-methods` | None | `{ shippingMethods: ShippingMethodDto[] }` | ✅ Public — pre-populated from `ShippingMethods` table (standard: 15 EGP/3-5d, express: 40 EGP/1-2d). |
| **Free Shipping Threshold Check** | CheckoutPage — `subtotal >= 250` | Hardcoded frontend constant (issue: should read from DB) | `GET /api/store-settings?key=freeShippingThreshold` | None | `{ valueEn: '250', valueAr: '٢٥٠', isConfigurable: boolean }` | ✅ — should be read from `StoreSettings` table dynamically, not hardcoded. |

---

## Cart

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **Get Cart Items** | `useCart().items` → `CartContext` | LocalStorage `3murban-cart` | `GET /api/cart/guest` (for guest) or `GET /api/cart/customer` (for registered) | Bearer token (for customer cart) | `{ items: CartItemDto[], count: int, subtotal: number, shipping: number, total: number }` | ❌ **Guest**: LocalStorage only — no backend needed until checkout. <br>✅ **Registered**: Backend cart sync — items persisted in DB `Carts` + `CartItems` tables with `userId` from token. |
| **Add Item to Cart** | `CartContext.addItem(product, { size, color, quantity })` | LocalStorage | `POST /api/cart/items` (registered) or no-op (guest) | `{ productId, size, colorEn, colorAr, quantity }` | `{ cartItem: CartItemDto, message }` | ❌ Guest: adds to LocalStorage only. <br>✅ Registered: persists to DB; updates `ProductVariants.stockQuantity` atomically. |
| **Remove Item from Cart** | `CartContext.removeItem(key)` | LocalStorage | `DELETE /api/cart/items/{key}` (registered) or no-op (guest) | `{ key }` | `{ success: boolean }` | ❌ Guest: removes from LocalStorage. <br>✅ Registered: removes from DB `CartItems`. |
| **Update Quantity** | `CartContext.updateQuantity(key, quantity)` | LocalStorage | `PUT /api/cart/items/{key}/quantity` (registered) or no-op (guest) | `{ quantity: int }` | `{ cartItem: CartItemDto, newQuantity, available: boolean }` | ❌ Guest: updates LocalStorage, clamps to product.stock. <br>✅ Registered: updates DB; validates against `ProductVariants.stockQuantity`; may reserve stock. |
| **Synchronize Cart (Guest → Registered)** | On user registration/login | LocalStorage → DB migration | `POST /api/cart/synchronize` | `{ guestCartData from LocalStorage, userId: string }` | `{ mergedCart: CartDto, message }` | ⚠️ Future: when guest creates account, merge LocalStorage cart into DB cart. |

---

## Wishlist

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **Toggle Wishlist** | `WishlistContext.toggleWishlist(productId)` → LocalStorage `3muran-wishlist` | LocalStorage (registered customers only per design) | `POST /api/wishlist/toggle` (registered) or no-op (guest) | `{ productId: int }` | `{ isWishlisted: boolean, message }` | ❌ **Guest**: LocalStorage only — design says "No wishlist for guests (registered customers only)." <br>✅ **Registered**: Backend persists wishlist to `WishlistItems` table with `userId` from token. |
| **Get Wishlist** | `WishlistContext.ids` | LocalStorage | `GET /api/wishlist` (registered) | Bearer token | `{ ids: int[], count: int }` | ✅ Registered customers only. |
| **Remove from Wishlist** | `WishlistContext.removeFromWishlist(productId)` | LocalStorage | `DELETE /api/wishlist/{productId}` (registered) or no-op (guest) | `{ productId }` | `{ success: boolean }` | ✅ Registered customers only — per design rule. |

---

## Addresses

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **Get Saved Addresses** | `AddressesPage` | AuthContext user data + localStorage | `GET /api/addresses` | Bearer token | `{ addresses: AddressDto[] }` | ✅ Registered customers only. |
| **Create/Update Address** | `AddressesPage` form submit | — | `POST /api/addresses` / `PUT /api/addresses/{id}` | `{ fullName, phone, governorate, city, district, street, building, apartment, landmark, postalCode, isDefault }` | `{ address: AddressDto }` | ✅ Registered customers only — `userId` from token auto-assigned. |
| **Delete Address** | `AddressesPage` delete button | — | `DELETE /api/addresses/{id}` | `{ id }` | `{ success: boolean }` | ✅ Registered customers only. |

---

## Payment

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **COD Order Confirmation** | CheckoutPage payment method radio (cod only) | Frontend constant `paymentMethod = 'cod'` | `No payment API needed — COD is default` | — | — | ❌ No online payment gateway in v1. `Orders.paymentMethod` DEFAULT `'cod'` CHECK enforces this. |
| **Order Payment Status Update** | Admin order status flow | `orderService.updateStatus()` | `No payment API — paymentStatus tracked internally` | — | — | ✅ `paymentStatus` values: `'pending'` → `'paid'` (upon delivery) or `'refunded'` (if cancelled). |

---

## Shipping

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **List Shipping Methods** | CheckoutPage shipping radio buttons | Frontend constants (`standard: 15 EGP`, `express: 40 EGP`) | `GET /api/shipping-methods` | None | `{ shippingMethods: [ { code, nameEn, nameAr, cost, deliveryTime, isActive } ] }` | ✅ Public — read from `ShippingMethods` DB table (pre-populated: standard + express). |
| **Calculate Free Shipping Threshold** | CheckoutPage `subtotal >= 250` | Hardcoded (should read from DB) | `GET /api/store-settings?key=freeShippingThreshold` | None | `{ valueEn: string, valueAr: string, isConfigurable: boolean }` | ✅ — should read from `StoreSettings` table; frontend dynamically determines free shipping eligibility. |

---

## Admin Dashboard

| Frontend Feature | React Context/Service | Current Data Source | Required Backend API | Request DTO | Response DTO | Auth Req |
|------------------|----------------------|---------------------|--------------------|-------------|--------------|----------|
| **Statistics (Dashboard)** | `DashboardPage` stat cards | Mock data from context (hardcoded counts/charts) | `GET /api/admin/stats` | Bearer token + optional `?dateFrom`, `?dateTo` | `{ stats: { totalOrders, totalRevenue, totalProducts, totalCustomers, lowStockItems } }` | ✅ Admin only. |
| **Recent Orders** | `DashboardPage` / `AdminOrdersPage` | Mock order list | `GET /api/admin/orders?status=&page=1&pageSize=10` | Bearer token | `{ orders: AdminOrderSummaryDto[], totalCount: int }` | ✅ Admin only. |
| **Sales Charts** | `DashboardPage` SalesChart component | Mock data from `analytics.js` (monthlySales, categorySales, trafficSources, recentActivity) | `GET /api/admin/analytics?range=monthly` (or `quarterly`, `yearly`) | Bearer token | `{ monthlySales: [{month, revenue, orders}], categorySales: [...], trafficSources: [...], recentActivity: [...] }` | ✅ Admin only — could be DB-backed or static; currently mock data. |
| **Product Info** | `DashboardPage` product stats | Mock | `GET /api/admin/products/stats` | Bearer token | `{ totalProducts, activeProducts, outOfStock, lowStock, bestSellers }` | ✅ Admin only. |
| **Announcement Bar** | `AdminAnnouncementPage` | Text input UI only | `GET /api/admin/announcement` / `PUT /api/admin/announcement` | Bearer token | `{ announcement: string }` | ✅ Admin only. |

---

## Authentication-Protected Routes (Frontend)

| Route | Requires Auth | Reason |
|-------|--------------|--------|
| `/account/*` | ✅ Yes | `AuthProvider` wraps account pages; `useAuth().isAuthenticated` check; redirects to `/auth/login` if false. |
| `/auth/*` | ❌ No | Public — login, register, forgot password pages. |
| `/admin/*` | ✅ Yes (planned) | Would require `AdminOnly` policy; currently no backend auth to enforce. |
| `/shop/*`, `/product/*`, `/categories/*`, `/info/*` | ❌ No | Public storefront — no auth required for browsing/catalog. |
| `/cart`, `/checkout` | ⚠️ Mixed | Guest checkout = no auth required; registered user cart = auth required (if/when backend cart sync implemented). |

---

## Summary: API Endpoint Inventory

| Category | Endpoints Required | Status |
|----------|-------------------|--------|
| **Authentication** | 7 endpoints (`login`, `register`, `logout`, `me`, `forgot-password`, `reset-password`) | ❌ None implemented. |
| **Products** | ~18 endpoints (list, details, CRUD, search, filter, stock, images, colors, sizes, variants, stock update) | ❌ None implemented. Only weather forecast exists. |
| **Categories** | 5 endpoints (list, CRUD) | ❌ None implemented. |
| **Orders** | ~12 endpoints (guest/customer create, list, details, admin list, status update, tracking, cancel) | ❌ None implemented. |
| **Cart** | 5 endpoints (get, add, remove, update quantity, synchronize guest→registered) | ❌ None implemented. Frontend uses LocalStorage only. |
| **Wishlist** | 4 endpoints (toggle, get, remove) | ❌ None implemented. Frontend uses LocalStorage only (registered only per design). |
| **Addresses** | 4 endpoints (get, create, update, delete) | ❌ None implemented. |
| **Payment** | 0 endpoints — COD only, no gateway | ✅ Correctly deferred per business rules. |
| **Shipping** | 2 endpoints (list methods, get threshold setting) | ❌ None implemented. Frontend uses hardcoded constants. |
| **Admin Dashboard** | 6 endpoints (stats, recent orders, analytics, product stats, announcement) | ❌ None implemented. |
| **Total** | **~68 proposed endpoints** | **Zero implemented; backend is fully skeleton.** |

**Key Observation**: The frontend is fully functional with mock data and LocalStorage, but **zero backend API endpoints exist**. The integration map shows what endpoints need to be built to transition from mock data to a real database-driven system. All authentication, product management, order processing, and inventory features require backend implementation.