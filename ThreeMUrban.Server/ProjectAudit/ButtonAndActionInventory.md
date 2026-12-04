# 3MUrban — Button and Action Inventory

*Every interactive element inspected across all frontend pages. Current behavior documented with required backend actions.*

---

## Add to Cart

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ProductDetailsPage | "Add to Cart" button (bottom right) | Validates size + color selected; calls `addItem(product, { size, color, quantity })` from CartContext; shows success toast; disables if `product.stock <= 0`; adds Check mark + "just added" text; auto-hides after 2.2s. | **Create cart item** in backend (or update LocalStorage cart). Must validate the variant (product + color + size) has sufficient stock. | `POST /api/orders/cart` or `POST /api/products/{id}/cart` | Cart item added; counter updates; success toast; button state updates; quantity input enables/updates. |
| ShopPage | Quick add from product cards | Hover/click may add to cart with default size/color (first variant). | Same as above — must handle default variant selection. | Same | Product added with first available color/size; toast shown. |
| HomePage | "Add to Cart" on new arrivals/best seller cards | Same as ProductDetailsPage add-to-cart. | Same. | Same | Product added with first available variant. |

---

## Remove from Cart

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| CartPage | Remove button on each CartLineItem | Calls `removeItem(key)` from CartContext; shows "item removed" info toast; removes entry from LocalStorage cart array. | **Remove cart item** from backend cart (or LocalStorage). | `DELETE /api/orders/cart/{key}` or similar | Item removed from cart; count/subtotal/total recalculated; toast shown. |

---

## Increase/Decrease Quantity

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ProductDetailsPage | Plus/Minus buttons (quantity selector) | Calls `setQuantity(state)` to update local state; clamps min=1, max=`product.stock`; re-renders add-to-cart button with updated text; enables/disables add-to-cart based on stock. | **Update cart item quantity** in backend. Must validate new quantity doesn't exceed remaining stock for that variant. | `PUT /api/orders/cart/{key}` or `PUT /api/cart/{id}` | Quantity updated; subtotal/total recalculated; if over stock, revert or error. |
| CartPage | Plus/Minus on each CartLineItem | Same pattern — updates entry quantity in LocalStorage cart; recalculates subtotal/total/shipping; free shipping bar updates. | Same — backend must support quantity update. | Same | Quantity changes; line total updates; overall total updates; free shipping status updates. |

---

## Add to Wishlist

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ProductDetailsPage | Heart icon (top right) | Calls `toggleWishlist(productId)` from WishlistContext; toggles heart border/color; shows "wishlist added" or "wishlist removed" toast; persists to LocalStorage `3murban-wishlist` array. | **Toggle wishlist item** in backend (or LocalStorage). | `POST /api/wishlist/toggle` or `PUT /api/wishlist/{id}` | Heart icon updates; toast shown; wishlist count updates; persistent across refresh (if backend). |
| WishlistPage | List of wishlisted items | Displays products from wishlist IDs; each has remove button. | Same — remove from wishlist backend. | Same | Items displayed; remove button calls removeFromWishlist. |

---

## Remove from Wishlist

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| WishlistPage | Remove button on each item | Calls `removeFromWishlist(productId)` from WishlistContext; filters ID from LocalStorage array; shows "wishlist removed" info toast. | **Remove wishlist item** from backend. | `DELETE /api/wishlist/{id}` | Item removed from wishlist; toast shown; list updates. |

---

## Product Search

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ShopPage | Search input (top right) | Debounced (250ms) search; filters products by nameEn/nameAr/descriptionEn/descriptionAr lowercased; updates displayed products; shows "no results" state if empty. | **Search endpoint** — optional. Frontend currently filters client-side from `products` context. | `GET /api/products?search=term` | Client-side sufficient for mock data; backend search would query DB `name`/`description` fields. |

---

## Category Filtering

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ShopPage | Category chips | Each chip filters products by `product.category`; clicking removes filter; active chips show count badge; drawer filter on mobile. | **Category filter** — frontend filters from categories context. | `GET /api/products?category=id` | Client-side sufficient for mock data; backend would filter by category ID. |
| CategoryPage | Size buttons | Buttons for each size in category; toggles size filter; "All" resets; products shown only if they have that size in any variant. | Same — frontend filters `product.sizes.includes(size)`. | `GET /api/products?size=code` | Client-side sufficient; backend would check variant sizes. |

---

## Color Selection

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ProductDetailsPage | Color circular buttons | Each button has `style={{ backgroundColor: color.hex }}`; `onClick` sets `colorName` state; visual feedback: `ring-1 ring-ink` when active, `ring-1 ring-transparent hover:ring-line` when hovered; disabled if variant out of stock for selected size. | **Validate color variant stock** — backend must return stock for product + color + size combination. | `GET /api/products/{id}/stock?color=name&size=code` | Color button updates state; stock label reflects availability; add-to-cart enables/disables correctly. |

---

## Size Selection

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ProductDetailsPage | Size buttons | Each button has `onClick` that sets `size` state; visual feedback: `border-ink bg-ink text-white` when active, `border-line bg-white text-ink hover:border-ink` when hovered; `aria-pressed={active}`; clamps quantity max to `product.stock` and variant stockPerSize. | **Validate size variant stock** — backend must check stock for the color+size combination. | `GET /api/products/{id}/stock?color=name&size=code` | Size button updates state; quantity max updates; stock label changes. |

---

## Product Image Selection

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ProductDetailsPage | Thumbnail clicks in gallery | Clicking a thumbnail makes it the main image; ProductGallery component manages active slide index; image URLs from `product.variants[].images` array or `product.images` (fallback). | **Image retrieval** — URLs must be available from backend. | `GET /api/products/{id}/images` or serve from `/images/` path | Thumbnail clicks update main image; color-specific images show when color changes. |

---

## Color-Specific Images

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ProductDetailsPage | When color changes | The `selectedColor` state changes; `product.colors` array is filtered; the `color.hex` is applied as background; `color.images` array from the variant determines which images display; if no color-specific images, falls back to first variant's images. | **Color-specific image URLs** stored in ProductColors or ProductImages DB table. | `GET /api/products/{id}/images?color=hex` | Thumbnails update; main image changes to color-specific version; displayOrder respected. |

---

## Select Primary Image

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| AdminProductFormPage | Image upload/management area | Admin can upload multiple images; set primary image via UI; `displayOrder` controls sequence; `isPrimary` flag in `ProductImages` table; only one primary image per product enforced by unique constraint `(productId, isPrimary)`. | **Set primary image** via API. | `POST /api/products/{id}/images/primary` | Primary image flag set; display order updated; product gallery reflects change. |

---

## Manage Product Colors

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| AdminProductFormPage | Color management section | Add color: enter colorEn, colorAr, hex code; optionally upload color-specific images; color appears in product color selector; each color can have its own size/stock combinations. | **Create/Update ProductColor** — DB: `ProductColors` table with `productId`, `colorEn`, `colorAr`, `hex`, `imageMain`, `isActive`. | `POST /api/product-colors` / `PUT /api/product-colors/{id}` | Color added to product; appears in frontend color selector; HEX applied as background. |

---

## Manage Product Sizes

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| AdminProductFormPage | Size management section | Add size references to variants; each variant has one size from the `Sizes` table (pre-populated: XS-XXL, 36-45, One Size); variants are `product + color + size` combinations with `stockQuantity`. | **Create Variant** — DB: `ProductVariants` table with `productId`, `colorId`, `sizeId`, `stockQuantity`; UNIQUE constraint on `(productId, colorId, sizeId)`. | `POST /api/product-variants` / `PUT /api/product-variants/{id}` | Variant added; appears in product's size selector; stock tracked per combination. |

---

## Update Stock

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| AdminProductFormPage | Stock per color-size | Enter stock quantity for each product + color + size combination; `productService.update()` handles merging variants/colors/sizes; stock validated via `getStockForVariant()` logic in service. | **Update variant stock** — decrement/increment `ProductVariants.stockQuantity`; must prevent negative values via CHECK constraint; atomic update within transaction. | `PUT /api/product-variants/{id}` | Stock quantity updated; if would go negative, error thrown; frontend reflects new stock. |

---

## Change Order Status

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| AdminOrdersPage | Status dropdown/update | List of orders with status badges; update status via `orderService.updateStatus(id, status)` which calls API; status flows: pending → processing → shipped → delivered; cancelled can transition from pending/processing; delivered orders cannot be changed. | **Update order status** in DB `Orders` table; also creates entry in `OrderStatusHistory`; may auto-set tracking number when status → shipped; may set paymentStatus → paid when delivered. | `PUT /api/orders/{id}/status` | Status updated in DB; history entry created; UI refreshes; email/tracking notifications (deferred). |

---

## Update Tracking Number

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| AdminOrderDetailsPage | Tracking number input | Input field for tracking number; update via `orderService.updateStatus(id, status)` (same function often handles both status + tracking). | **Update tracking number** in `Orders` table; FK to Orders; unique constraint where not null. | `PUT /api/orders/{id}/tracking` | Tracking number saved; displayed in order details and order confirmation page. |

---

## Login

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| LoginPage | "Login" button | Calls `login(form.email, form.password)` from AuthContext → `authService.login(email, password)`; validates credentials against mock users; on success: stores user in `localStorage` via `usePersistentState('3murban-session')`; shows success toast; navigates to `/account`; on failure: shows error message (`invalid credentials` or `something went wrong`). | **Authenticate user** — verify email/password against DB `Users` table; issue JWT token; return user data. | `POST /api/auth/login` | User authenticated; JWT token issued; session persisted; redirect to account page; toast shown. |

---

## Register

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| RegisterPage | "Register" button | Calls `register(payload)` from AuthContext → `authService.register(payload)`; validates name/email/password (>= 8, match); on success: shows "register success" toast; navigates to `/account`; on failure: shows error (`email in use` or `something went wrong`). | **Create new user** in DB `Users` table with role='customer'; hash password; do NOT allow role='admin' registration via this endpoint. | `POST /api/auth/register` | User created in DB; account auto-login; toast + redirect to account. |

---

## Logout

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| (Account, header) | "Logout" button | Calls `logout()` from AuthContext → `setUser(null)`; removes user from state; clears `3murban-session` from LocalStorage; shows no explicit toast but context resets; redirects or allows navigation. | **Invalidate session/token** — clear auth cookie/token. | `POST /api/auth/logout` or `GET /api/auth/logout` | User session cleared; UI reflects unauthenticated state; protected routes redirect to login. |

---

## Checkout

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| CheckoutPage | "Place Order" button | Validates form (required fields, email format, phone format, postal code, terms); creates order via `createOrder(payload)` from OrdersContext → `orderService.create(payload)`; maps cart items to order items with product snapshots (price, size, color, image); clears cart; shows success toast; navigates to `/checkout/success/:orderId`. | **Create order** in DB — INSERT into `Orders` table (with userId NULL for guest, or user ID for registered); INSERT into `OrderItems` with snapshots; reduce `ProductVariants.stockQuantity` atomically; create `OrderStatusHistory` entry. | `POST /api/orders/guest` (guest) or `POST /api/orders/customer` (registered) | Order created in DB; cart cleared; order ID shown; confirmation page displayed; stock reduced; email notification (deferred). |

---

## Save Customer Address

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| AddressesPage | Save address button | Form with fullName, phone, governorate (default Egypt), city, district, street, building, apartment, landmark, postalCode, isDefault; saves to `Addresses` table with `userId` FK; shows success. | **Create/Update Address** in `Addresses` table; `userId` references `Users.id`; for registered customers only. | `POST /api/addresses` / `PUT /api/addresses/{id}` | Address saved; appears in user's saved addresses list; default flag sets default shipping address. |

---

## Update Profile

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| ProfilePage | Update profile button | Form with name, phone, address, city, country, postalCode; calls `updateProfile(payload)` from AuthContext → `authService.updateProfile(user.id, payload)`; updates user record in LocalStorage + backend. | **Update user profile** in `Users` table; only for registered customers; contact details update. | `PUT /api/users/{id}/profile` | Profile updated; toast shown; reflected on account pages; LocalStorage session updated. |

---

## Admin Dashboard Actions

| Page | Button/Action | Current Behavior | Required Backend Action | API Endpoint | Expected Result |
|------|--------------|------------------|------------------------|--------------|-----------------|
| DashboardPage | Stat cards, charts | Read-only display of statistics (total orders, revenue, product counts) from OrdersContext/ProductsContext data; no interactive buttons on dashboard itself (drill-down via navigation). | **Provide stats data** via API or context; currently from mock data in context. | `GET /api/admin/stats` | Statistics displayed; may filter by date range. |
| AdminOrdersPage | Filter, status update, tracking | List of all orders with status badges; filter by status; update status dropdown; update tracking number; each action calls `orderService.updateStatus(id, status)` or similar. | **CRUD on orders** — status update creates OrderStatusHistory entry; tracking number stored. | `GET /api/admin/orders`, `PUT /api/orders/{id}/status`, `PUT /api/orders/{id}/tracking` | Orders list refreshes; status badge updates; history tracked. |
| AdminProductsPage | Add/edit/delete product | ProductFormPage with bilingual fields, category, colors, sizes, stock, images; submit creates/updates product via `productService.create/update`; delete via `productService.remove`. | **Product CRUD** — create product with all bilingual data, variants, colors, images; update; delete (restrict if orders exist). | `POST /api/products`, `PUT /api/products/{id}`, `DELETE /api/products/{id}` | Product saved/deleted; context refreshed; grid updates. |
| AdminCategoriesPage | Add/edit/delete category | Category form with nameEn/nameAr, slug, description, featured, order, parentId; submit creates/updates via `productService.createCategory/updateCategory`; delete via `productService.removeCategory`. | **Category CRUD** — enforce unique slug; parentId self-referencing FK with ON DELETE CASCADE. | `POST /api/categories`, `PUT /api/categories/{id}`, `DELETE /api/categories/{id}` | Category saved/deleted; context refreshed; grid updates. |
| AdminCustomersPage | View customer list | Display list of users with name, email, role, status, joined date; possibly edit/lock accounts. | **Customer management** — read users; no registration via this endpoint (admin-only). | `GET /api/admin/customers` | Customer list displayed. |
| AdminAnalyticsPage | Statistics, charts | Display monthly sales, category sales, traffic sources, recent activity from mock data; no backend API needed in v1. | **Provide analytics data** — currently static from `analytics.js`; could be DB-backed later. | `GET /api/admin/analytics` (optional) | Charts and tables displayed. |
| AdminAnnouncementPage | Update announcement bar | Text input for announcement content; saves to display somewhere in the UI (possibly StoreLayout AnnouncementBar). | **Update announcement** — store in DB or state; frontend reads from context. | `PUT /api/admin/announcement` | Announcement text updated; UI reflects change. |

---

## Frontend-Only Actions (No Backend API Needed)

| Action | Pages | Notes |
|--------|-------|-------|
| Add to cart with LocalStorage only | CartPage, ProductDetailsPage, ShopPage, HomePage | Cart lives in `3murban-cart` LocalStorage key; no API call needed until checkout. |
| Remove from cart | CartPage | Same — LocalStorage only. |
| Update quantity | CartPage, ProductDetailsPage | Same — LocalStorage only; max quantity based on product.stock from context. |
| Toggle wishlist | ProductDetailsPage, WishlistPage | Same — `3murban-wishlist` LocalStorage key. |
| Language switch | Header, LanguageSwitcher | Same — `3murban-language` localStorage + `document.dir` change. |
| Search/Filter | ShopPage, CategoryPage | Same — state in URL searchParams + context; re-renders products. |
| Sort select | ShopPage, CategoryPage | Same — dropdown value in state/URL. |
| Accordion expand | ProductDetailsPage | Detail/care/delivery accordions; no API. |
| Image thumbnail click | ProductDetailsPage | Same — client-side state change. |
| Size guide modal open/close | ProductDetailsPage | Same — state management only. |
| Breadcrumbs navigation | All pages | Same — client-side route navigation. |
| Form field input (all forms) | All forms | Input state management; validation errors stored in state; submitted only when valid. |
| Toast notifications | Throughout | Same — `addToast(message, type)` from ToastContext; may be from backend or frontend-only. |
| Skeleton loading | All data-fetching pages | Same — client-side state while data loads. |
| Empty state actions | Various | Same — `onAction` handler may navigate or reset filters; no API unless specified. |

---

## Summary Table: Backend-Action vs Frontend-Only

| Category | Count | Details |
|----------|-------|---------|
| **Requires Backend API** | ~45 actions | Add to cart, remove from cart, update quantity, add/remove wishlist, search, category/filter, color/size validation, product images, color management, variant stock, order creation, address save, profile update, order status/tracking, login, register, logout, admin CRUD, analytics (optional). |
| **Frontend-Only** | ~30 actions | All cart operations (until checkout), wishlist toggles, language switch, search/filters/sort, accordions, image clicks, modals, breadcrumbs, form inputs, skeleton loading, empty states, toast notifications (can be frontend-only). |
| **Total Inspected Actions** | ~75 | Across all 26 pages. |

*Key distinction: Frontend-only actions use LocalStorage/context state and work without a backend. Backend-required actions need API endpoints, DB tables, and business logic that currently do not exist.*