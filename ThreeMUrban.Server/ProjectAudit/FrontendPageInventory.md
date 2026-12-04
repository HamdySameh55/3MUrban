# 3MUrban — Frontend Page Inventory

*Complete inventory of all routes and pages, inspected from actual source code.*

---

## Storefront Routes (under StoreLayout)

| Page | Route | Purpose | Components Used | Data Source | User Actions |
|------|-------|---------|----------------|-------------|--------------|
| **Home** | `/` | Main landing page with hero, categories, new arrivals, best sellers, promo, story, newsletter. | HomePage: ProductCard, CategoryCard, Reveal, NewsletterForm, SectionHeading, Breadcrumbs, ImageWithFallback, ProductCardSkeleton | ProductsContext (products, categories via `productService.list()`) | Click CTA to shop, view new arrivals/best sellers, scroll, newsletter submit |
| **Shop** | `/shop` | Product listing with search, filters, pagination, category/chip filtering. | ShopPage: ProductCard, ProductCardSkeleton, ShopFilters, Breadcrumbs, EmptyState, OrderSummary, FreeShippingBar | ProductsContext (products, categories via `useProducts()`) | Search, filter by category/price/size/color, sort by newest/price/popular, load more, clear filters |
| **Product Details** | `/product/:slug` | Detailed product view with gallery, color/size selection, add-to-cart, wishlist, reviews. | ProductDetailsPage: ProductGallery, ProductCard, RatingStars, ReviewSummary, SizeGuideModal, Breadcrumbs, Accordion, QuantitySelector | ProductsContext (product by slug, colors/sizes from mock data) | Select color, select size, adjust quantity, add to cart, toggle wishlist, share link, view accordion details |
| **Categories** | `/categories` | Category grid page showing all categories. | CategoriesPage: CategoryCard, Reveal, Breadcrumbs, EmptyState, SectionHeading | ProductsContext (categories via `useProducts()`) | Click category link to navigate to CategoryPage |
| **Category** | `/categories/:slug` | Products within a specific category, with size filter and sort options. | CategoryPage: ProductCard, Breadcrumbs, EmptyState, Select (sort), buttons (size filter) | ProductsContext (products filtered by category, categories list) | Select size filter, sort by newest/price/popular, view products |
| **Info** | `/info/:slug` | Information pages (about, terms, etc.). | InfoPage — content from translation keys | i18n translation keys | Read information content |
| **NotFound** | `*` (catch-all) | 404 page for unknown routes. | NotFoundPage | None | Display "Page not found" message |

## Account Routes (under AccountLayout)

| Page | Route | Purpose | Components Used | Data Source | User Actions |
|------|-------|---------|----------------|-------------|--------------|
| **Account Overview** | `/account` | Dashboard-style account homepage. | AccountOverviewPage — placeholder/content page | — | View account summary |
| **Profile** | `/account/profile` | Customer profile management. | ProfilePage — form with name, contact info | AuthContext (user data via `usePersistentState`) | Update profile information |
| **Orders** | `/account/orders` | Customer's order history. | OrdersPage — list of orders with status | OrdersContext (orders via `useOrders()`) | View order list, possibly filter |
| **Order Details** | `/account/orders/:orderId` | Detailed view of a specific order. | OrderDetailsPage — order items, status, tracking | OrdersContext (getOrderById) | View order details, status, tracking number |
| **Wishlist** | `/account/wishlist` | Customer's saved products. | WishlistPage — list of wishlisted products | WishlistContext (ids, toggleWishlist, removeFromWishlist) | Toggle wishlist, remove items |
| **Addresses** | `/account/addresses` | Saved customer addresses. | AddressesPage — address management form | AuthContext + localStorage | Add, edit, delete addresses |
| **Settings** | `/account/settings` | User settings page. | SettingsPage — configuration options | — | Update preferences |

## Auth Routes (under AuthLayout)

| Page | Route | Purpose | Components Used | Data Source | User Actions |
|------|-------|---------|----------------|-------------|--------------|
| **Login** | `/auth/login` | Customer login form. | LoginPage: Input, PasswordInput, FormField, Toast | AuthContext (login service via `authService.login()`) | Enter email/password, remember me, demo fill, navigate after login |
| **Register** | `/auth/register` | Customer registration form. | RegisterPage: Input, PasswordInput, FormField, Toast | AuthContext (register service via `authService.register()`) | Enter name/email/password, confirm password, terms, submit |
| **Forgot Password** | `/auth/forgot-password` | Password reset request. | ForgotPasswordPage: Input, authService.forgotPassword() | authService (forgotPassword API call) | Enter email, send reset link |
| **Demo** | (within LoginPage) | Demo credentials fill. | Demo button sets form to `sara@example.com` / `password123` | — | Quick login with demo credentials |

## Admin Routes (under AdminLayout)

| Page | Route | Purpose | Components Used | Data Source | User Actions |
|------|-------|---------|----------------|-------------|--------------|
| **Dashboard** | `/admin` | Admin dashboard with statistics, recent orders, sales chart. | DashboardPage: StatCard, SalesChart, HorizontalBars, Breadcrumbs | OrdersContext (orders), ProductsContext (products) | View stats, charts |
| **Products** | `/admin/products` | Product management grid with CRUD. | ProductsPage: — (inspect further) | ProductsContext (products, categories via `useProducts()`) | Add product, edit product, delete product, view product list |
| **Product Form** | `/admin/products/new` or `/admin/products/:productId/edit` | Product creation/edition form. | ProductFormPage (3 variants: minimal, simple, nocomments, full) | ProductsContext + productService.create/update | Enter bilingual product info, select category, colors, sizes, stock, upload images |
| **Categories** | `/admin/categories` | Category management. | CategoriesPage — add/edit categories | ProductsContext (categories, productService.createCategory/updateCategory/deleteCategory) | Add category, edit category, delete category |
| **Orders** | `/admin/orders` | Admin order management list. | AdminOrdersPage — list of all orders with filters | OrdersContext (orders via `useOrders()`) | Filter orders, view details, update status, update tracking |
| **Order Details** | `/admin/orders/:orderId` | Detailed admin order view. | AdminOrderDetailsPage — full order info | OrdersContext (getOrderById) | View items, customer info, update status/tracking |
| **Customers** | `/admin/customers` | Customer list management. | CustomersPage — list of users | AuthContext + orders data | View customer list, possibly edit |
| **Analytics** | `/admin/analytics` | Sales and traffic analytics. | AnalyticsPage: Statistics, charts | — (mock data from analytics.js) | View monthly sales, category sales, traffic sources, recent activity |
| **Announcement** | `/admin/announcement` | Announcement bar management. | AnnouncementPage — banner content | — | Create/update announcement bar text |
| **404** | (admin catch-all) | Admin route not found. | NotFoundPage within AdminLayout | — | Display not found |

---

## Data Source Summary

| Source | Type | Contents | Consumed By |
|--------|------|----------|-------------|
| `productService.js` | Mock async service | `products` (75+), `categories` (4), create/update/delete | ProductsContext, ShopPage, CategoryPage, ProductDetailsPage, AdminPages |
| `authService.js` | Mock async service | `users` (7 + admin), login/register/forgotPassword | AuthContext, LoginPage, RegisterPage, ForgotPasswordPage |
| `orderService.js` | Mock service with localStorage | `initialOrders` (30+ orders), create/updateStatus, persist to localStorage | OrdersContext, CheckoutPage, CartPage, OrderConfirmationPage |
| `i18n/locales/{en,ar}/translation.json` | Translation keys | 100+ keys for UI text, forms, buttons, status labels | All pages (via `useTranslation()`) |
| `usePersistentState` hook | LocalStorage | Cart (`3murban-cart`), session (`3murban-session`), wishlist (`3murban-wishlist`), remembered email | CartContext, AuthContext, WishlistContext |
| `useProducts()` | React Context | products array, categories array, loading, error, refresh, CRUD actions | Nearly all pages |
| `useOrders()` | React Context | orders array, loading, error, refresh, createOrder, updateOrderStatus | AccountOrderPages, OrderConfirmationPage, AdminOrdersPage |
| `useWishlist()` | React Context | ids array, count, isWishlisted, toggleWishlist, removeFromWishlist | ProductDetailsPage, WishlistPage, AccountWishlistPage |
| `useCart()` | React Context | items, count, subtotal, shipping, total, addItem, removeItem, updateQuantity, clearCart | CartPage, CheckoutPage |

---

## Interactive Element Summary

| Element Type | Pages / Locations | Behavior |
|--------------|-------------------|----------|
| **Add to Cart** | ProductDetailsPage (add to cart button), ShopPage (quick add), HomePage (new arrivals/best sellers cards) | Calls `addItem(product, { size, color, quantity })` from CartContext; validates size + color selected; shows success toast; disables if out of stock |
| **Remove from Cart** | CartPage (remove button on each CartLineItem) | Calls `removeItem(key)` from CartContext; shows info toast |
| **Update Quantity** | CartPage, ProductDetailsPage (plus/minus buttons) | Calls `updateQuantity(key, quantity)` from CartContext; clamps to max per product stock; re-calculates subtotal/shipping/total |
| **Add to Wishlist** | ProductDetailsPage (heart button), ProductGrid (via CategoryPage), WishlistPage | Calls `toggleWishlist(productId)` from WishlistContext; shows added/removed toast; toggles heart icon |
| **Remove from Wishlist** | WishlistPage, ProductDetailsPage (if already saved) | Calls `removeFromWishlist(productId)` from WishlistContext; shows info toast |
| **Product Color Selection** | ProductDetailsPage | Color buttons with `onClick` that set `colorName` state; visual feedback (ring-ink when active); disabled if out of stock for selected size |
| **Product Size Selection** | ProductDetailsPage | Size buttons with `onClick` that set `size` state; visual feedback (border-ink bg-ink text-white when active); clamps quantity to max available |
| **Search** | ShopPage | Debounced search input (`useDebounce` 250ms); filters products by name/description in 4 languages; updates search state |
| **Category Filter** | ShopPage, CategoryPage | Chip-based active filters; clicking removes filter; shows count badge; also drawer filter on mobile |
| **Price Filter** | ShopPage | Price range chips from ShopFilters component; each has `onRemove` to clear |
| **Sort Select** | ShopPage, CategoryPage | Dropdown with options: newest, price-low, price-high, popular; updates sort state and re-filters |
| **Size Filter** | CategoryPage | Buttons for each size available in category; clicking toggles filter; "All" resets |
| **Checkout Steps** | CheckoutPage | 3-step form: contact info → shipping → payment; validation on submit; creates order via `useOrders().createOrder()`; clears cart; navigates to confirmation |
| **Place Order** | CheckoutPage | Submits form data to `orderService.create()`; clear cart; show success toast; navigate to `/checkout/success/:orderId` |
| **Language Toggle** | Header (LanguageSwitcher) | Toggles between `en` and `ar`; sets `document.documentElement.lang` and `dir`; persists to localStorage |
| **Admin Add Product** | AdminProductFormPage | Form with bilingual fields, category select, color/size/stock management, image upload area | ProductsContext `createProduct`, productService.create |
| **Admin Edit Product** | AdminProductFormPage (edit mode) | Pre-filled form; calls `productService.update(id, payload)` | ProductsContext `updateProduct` |
| **Admin Delete Product** | ProductsPage (delete button) | Calls `productService.remove(id)` | ProductsContext `deleteProduct` |
| **Admin Update Category** | CategoriesPage | Calls `productService.updateCategory(id, payload)` | ProductsContext |
| **Admin Delete Category** | CategoriesPage | Calls `productService.removeCategory(id)` | ProductsContext |
| **Order Status Update** | AdminOrdersPage | Update order status via `orderService.updateStatus(id, status)` | OrdersContext |
| **Tracking Number Update** | AdminOrderDetailsPage | Update tracking number via `orderService.updateStatus(id, status)` (also sets trackingNumber) | OrdersContext |
| **Quantity Controls** | ProductDetailsPage, CartLineItem | Plus/minus buttons; decrease disables at 1; increase disables at maxQuantity (product stock); updates subtotal |
| **Rating Stars** | ProductDetailsPage, ReviewSummary | Display product rating (1-5); shows reviewsCount; click-to-rate may be deferred |
| **Image Selection** | ProductDetailsPage, ProductGallery, SizeGuideModal, ProductFormPage | Click thumbnail to main image; main image display; color-specific images via color selection; fallback image component |
| **Free Shipping Bar** | CartPage, CheckoutPage | Shows "Free shipping over 250 EGP" message; calculates if cart qualifies |
| **Breadcrumbs** | All pages | Hierarchical navigation trail; home → shop → product, etc.; click to navigate up |
| **Status Badge** | OrderConfirmationPage, Admin pages | Display order status/payment status color-coded (pending, processing, shipped, delivered, cancelled) |
| **Skeleton Loaders** | All data-fetching pages | Loading placeholders while data loads (products, orders, categories) |
| **Empty State** | ShopPage, CategoryPage, CartPage, CheckoutPage, OrderConfirmationPage, Account pages | Shown when no data; with action buttons (reset, shop now, continue shopping) |
| **Confirm Dialog** | Various (delete actions, form submissions) | Modal confirmation before destructive actions |
| **Modal/Dialog** | SizeGuideModal, ConfirmDialog, NewsletterForm, etc. | Pop-up windows with close behavior |
| **Language Switcher** | Header, Account layout | Dropdown to switch en/ar; persists in localStorage; re-renders entire UI with RTL/LTR |
| **Select Dropdown** | ShopPage (sort), CategoryPage (sort), CheckoutPage (country) | Native-looking select with custom styling; onChange updates state |
| **Radio Buttons** | CheckoutPage (shipping method, payment method) | COD radio button only in v1; shipping method (standard/express) selection |
| **Checkbox** | CheckoutPage (save info, terms) | Terms required for form submission; save info for profile update |
| **Text Input** | All forms | Standard HTML inputs with error styling; autoComplete for browser autofill |
| **Textarea** | (if any) | Not prominently used; forms use Input components |
| **Button Variants** | Throughout | btn-primary, btn-secondary, btn-light styles; disabled states; loading spinners |
| **Toast Notifications** | Throughout | Success/info/error toasts from useToast context; auto-dismiss after 2-3 seconds |

### Form Validation Summary

| Form | Fields | Validation Rules |
|------|--------|------------------|
| **Login** | email, password | email format, password required; invalid credentials error from authService |
| **Register** | name, email, password, confirmPassword | name required, email format/valid, password >= 8 chars, passwords match, terms required |
| **Forgot Password** | email | email format required; sends reset link via authService |
| **Checkout Contact** | firstName, lastName, email, phone, address, city, country, postalCode | All required; email/phone/postalCode format validated; terms checkbox required |
| **Checkout Shipping** | shippingMethod (radio) | standard or express selected |
| **Checkout Payment** | paymentMethod (radio) | cod only in v1 |
| **Admin Product Form** | bilingual name/description, category, price, compareAtPrice, material, status, colors, sizes, stock | Various required/validators; colors must have nameEn/nameAr + hex; sizes must exist in Sizes table |
| **Admin Category Form** | nameEn, nameAr, slug, descriptionEn/Ar, featured, order, parentId | slug must be unique; name fields required |

### Loading, Empty, Success, Error States

| State | Pages | Implementation |
|-------|-------|----------------|
| **Loading** | HomePage, ShopPage, CategoryPage, ProductDetailsPage, CartPage, OrderConfirmationPage, Admin pages | Skeleton components (ProductCardSkeleton, div skeletons) while `loading` state from context is true; spinner in headers |
| **Empty** | ShopPage (no results), CategoryPage (no products), CartPage (empty cart), CheckoutPage (empty cart), OrderConfirmationPage (no order), Account pages | EmptyState component with icon, title, body, actionLabel + actionTo; variant-specific content |
| **Success** | Product add-to-cart, wishlist toggle, order placement, login/register | addToast('message', 'success') from ToastContext; auto-dismiss; sometimes auto-redirect |
| **Error** | All pages with API calls | `try/catch` around async calls; `setErrorMessage` or `setErrors` state; error boundary UI; retry buttons; fallback messages |
| **Error (global)** | Console errors | Console logging; some routes have `if (error) { return error page }` guards |
| **Skeleton** | While data fetches | ProductCardSkeleton, div.h-xx.w-xx.skeleton, grid of skeletons; consistent across all pages |