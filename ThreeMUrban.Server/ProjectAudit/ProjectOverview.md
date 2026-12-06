# 3MUrban — Project Overview

> **Historical note:** this file is an audit snapshot from the project's scaffold stage, kept for reference. Statements below about the backend being a scaffold, EF Core being unconfigured, or there being no auth describe that earlier state and no longer apply. For the current architecture and how to run the project, see the repository [README](../../README.md).

## Overall Architecture

3MUrban is a hybrid e-commerce project combining a React + Vite frontend with an ASP.NET Core 9 Web API backend. The frontend is fully built with 26 pages, comprehensive component library, and context-based state management. The backend has since been implemented as an N-layer ASP.NET Core 9 Web API (Core, Application, Infrastructure, API) with EF Core 9 on SQL Server, JWT bearer authentication with CSRF protection, and four migrations.

### Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6, React Router 6, Tailwind CSS 3, i18next i18n |
| Backend | ASP.NET Core 9, Entity Framework Core (not yet configured) |
| Styling | Tailwind CSS 3 with custom design tokens (canvas, sand, ink, muted, accent, line, success, danger) |
| Internationalization | i18next with English (`en`) and Arabic (`ar`) language resources |
| State Management | 7 React Context providers (Language, Toast, Products, Cart, Wishlist, Auth, Orders) |
| Forms | React Hook Form via custom FormField/Input components |
| Icons | lucide-react |

### Project Structure (High-Level)

```
3murban/
├── src/                                                  # React frontend
│   ├── components/                                       # UI components (layout, products, cart, common, admin)
│   ├── contexts/                                         # React providers (7 contexts)
│   ├── pages/                                            # 26 page components routed by React Router
│   ├── services/                                         # Mock data services (productService, authService, orderService)
│   ├── data/mock/                                        # Seed data (products, categories, users, orders, analytics)
│   ├── i18n/                                             # Translation JSON (en, ar locales)
│   ├── hooks/                                            # Custom hooks (usePersistentState, useDebounce, etc.)
│   └── utils/                                            # Utilities (cn, formatCurrency, validators, etc.)
├── ThreeMUrban.Server/                                   # .NET backend solution
│   ├── ThreeMUrban.API/                                  # Web project (Program.cs only has weather forecast)
│   ├── ThreeMUrban.Application/                        # Clean Architecture layer (Class1 placeholder)
│   ├── ThreeMUrban.Core/                               # Core layer (Class1 placeholder)
│   └── ThreeMUrban.Infrastructure/                     # Infrastructure layer (Class1 placeholder)
├── ThreeMUrban.Server\DatabaseDesign/                    # Database design documents
│   ├── ERD.md                                            # Mermaid ER diagram
│   ├── DatabaseSchema.md                                 # SQL Server CREATE TABLE statements
│   ├── DesignDecisions.md                                # Approved business rules and design decisions
│   └── SecondPassAudit.md                                # This audit (critical gaps identified)
├── package.json                                          # Node dependencies (no test/lint/typecheck scripts)
├── vite.config.js                                        # Vite config (port 5173, ignores ThreeMUrban.Server)
├── tailwind.config.js                                    # Tailwind config with custom tokens
└── index.html                                            # Entry HTML
```

### Current Project Status

| Component | Status |
|---|---|
| Frontend UI | ✅ Complete — all 26 pages built, all components implemented |
| Frontend State Management | ✅ Complete — 7 providers with context values |
| Frontend Mock Data | ✅ Complete — products (75+), categories (4), users (7 + admin), orders (30+), analytics |
| Backend API | ❌ Skeletal — only Program.cs with weather forecast; no controllers, no auth, no EF Core config |
| Database Design | ✅ Documented — ERD, SQL schema, and design decisions all present |
| Image Upload | ❌ Not implemented — frontend has image selection UI, no backend endpoints |
| Authentication | ❌ Frontend AuthContext exists; backend has no auth scaffolding |
| Admin Functionality | ❌ Frontend admin pages exist; backend has no CRUD endpoints |
| Shipping Logic | ✅ Frontend implemented (standard/express, free threshold 250 EGP); backend not configured |
| Order Processing | ⚠️ Frontend checkout flow exists; backend orderService uses localStorage mock only |

### Key Directories

**Frontend (`src/`)**
- `components/layout/` — StoreLayout, AccountLayout, AdminLayout, Navbar, Footer, MobileMenu
- `components/products/` — ProductCard, ProductGallery, CategoryCard, ShopFilters, ReviewSummary, SizeGuideModal
- `components/cart/` — CartLineItem, OrderSummary, FreeShippingBar
- `components/admin/` — AdminPageHeader, StatCard, SalesChart, DonutChart, HorizontalBars, AdminLayout, AdminSidebar, AdminTopbar
- `components/common/` — ~17 reusable modals, badges, spinners, breadcrumbs, language switcher, etc.
- `contexts/` — Language, Toast, Products, Cart, Wishlist, Auth, Orders providers
- `pages/` — 26 pages across home, shop, product, categories, cart, checkout, auth, account, admin, info
- `services/` — productService (mock), authService (mock), orderService (mock with localStorage)
- `i18n/locales/{en,ar}/translation.json` — translation key files

**Backend (`ThreeMUrban.Server/`)**
- `ThreeMUrban.API/Program.cs` — Only registers OpenAPI and `GET /weatherforecast`
- `ThreeMUrban.Application/Class1.cs` — Empty placeholder
- `ThreeMUrban.Core/Class1.cs` — Empty placeholder
- `ThreeMUrban.Infrastructure/Class1.cs` — Empty placeholder
- Database design docs in `DatabaseDesign/` (ERD.md, DatabaseSchema.md, DesignDecisions.md, SecondPassAudit.md)

### Design Decisions (from DesignDecisions.md)

Approved business rules that constrain the implementation:

1. **Guest Checkout**: Orders can be placed without a registered user (`userId` NULLable, `isGuest` bit).
2. **Inventory Design**: Stock tracked in separate `ProductVariants` table (Color + Size combinations), NOT as JSON. UNIQUE constraint prevents duplicate combos.
3. **Order Snapshots**: `OrderItems` snapshots product data at purchase time (price, size, color, image, product name) to preserve historical accuracy.
4. **Cart Persistence**: Guest carts exist ONLY in browser `localStorage` via `usePersistentState`. DB `Carts`/`CartItems` tables are for registered customers only.
5. **Bilingual Fields**: All textual fields have `*En` and `*Ar` suffixes for English/Arabic support.
6. **COD Only**: Cash on Delivery is the only payment method; no online payment gateway or tables in v1.
7. **Deferred Features**: Product reviews/ratings, online payments, advanced search, coupon system are postponed.
8. **Egypt Only**: Store operates in Egypt with EGP currency.
9. **Arabic & English**: Full bilingual support throughout UI and database.
10. **Admin & Customer Accounts**: Separate accounts; admin registration not publicly available.

### Frontend Features Summary

- **26 pages** covering: home, shop (with filters, search, sort), product details (with color/size selection, wishlist, cart), categories (with size filter), cart, checkout (with address, shipping method, payment), auth (login, register, forgot password), account (profile, addresses, orders, wishlist), admin (products, categories, orders, customers, analytics, announcement), info, and 404.
- **30+ product components** including variant-aware product cards, color/size selectors, image gallery, rating stars, quantity selector.
- **Arabic RTL support** — `LanguageProvider` sets `document.documentElement.lang` and `document.documentElement.dir`; Tailwind `rtl:` variants active.
- **i18next** with 100+ translation keys in both English and Arabic.
- **LocalStorage persistence** for cart (`3murban-cart`), user session (`3murban-session`), wishlist (`3murban-wishlist`), and remembered email (`3murban-remembered-email`).
- **Responsive design** — mobile-first with hamburger menu, drawer, and grid breakpoints.
- **Skeleton loading states** on all data-fetching pages.
- **Error states** with user-friendly messages and retry buttons.

### Backend Requirements (What's Missing)

The backend needs significant implementation:

1. **EF Core Configuration** — DbContext, entity mappings, migration scripts to create the SQL Server schema defined in DatabaseSchema.md.
2. **API Controllers** — Product CRUD, Category CRUD, Order creation/status update, Auth (login/register), User profile, Address management, Wishlist.
3. **Authentication & Authorization** — JWT bearer tokens, role-based policies (Admin vs Customer), protected endpoints.
4. **Image Upload Endpoints** — API for uploading product images, retrieving image URLs, setting primary images.
5. **Stock Deduction Logic** — Atomic decrement of `ProductVariants.stockQuantity` during order creation, within transaction.
6. **StoreSettings Service** — CRUD for configuration values (free shipping threshold, shipping costs).
7. **Database Seed/Migration** — Populate initial data (categories, sizes, shipping methods, store settings).

### Next Steps (Roadmap — See SecondPassAudit.md for detailed phases)

- **Phase 0**: Audit approval, design validation.
- **Phase 1**: Database implementation + EF Core configuration.
- **Phase 2**: Authentication and authorization.
- **Phase 3**: Categories and products APIs.
- **Phase 4**: Image upload and management.
- **Phase 5**: Product variants and inventory.
- **Phase 6**: Customer accounts, addresses, wishlist.
- **Phase 7**: Cart integration.
- **Phase 8**: Checkout, COD, shipping, orders.
- **Phase 9**: Admin dashboard and order management.
- **Phase 10**: Full frontend integration.
- **Phase 11**: Testing, security, deployment preparation.
