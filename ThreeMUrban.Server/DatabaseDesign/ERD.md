# 3MUrban Database ERD

## Entity Relationship Diagram (Mermaid Syntax)

```mermaid
erDiagram
    %% ===== CORE ENTITIES =====
    USERS {
        int id PK
        nvarchar(100) name
        varchar(150) email UNIQUE
        varchar(255) passwordHash
        varchar(20) role
        varchar(20) status
        datetime createdAt
        datetime? lastLoginAt
    }

    CATEGORIES {
        int id PK
        nvarchar(100) nameEn
        nvarchar(100) nameAr
        varchar(100) slug UNIQUE
        nvarchar(max) descriptionEn
        nvarchar(max) descriptionAr
        varchar(255) imageUrl
        bit featured
        int [order]
        int? parentId
        bit isActive
        datetime createdAt
    }

    PRODUCTS {
        int id PK
        int categoryId FK
        varchar(200) slug UNIQUE
        nvarchar(100) nameEn
        nvarchar(100) nameAr
        nvarchar(max) shortDescriptionEn
        nvarchar(max) shortDescriptionAr
        nvarchar(max) descriptionEn
        nvarchar(max) descriptionAr
        decimal(18,2) price
        decimal(18,2)? compareAtPrice
        nvarchar(200) materialEn
        nvarchar(200) materialAr
        bit isNew
        bit isBestSeller
        bit isFeatured
        varchar(50) status
        datetime createdAt
        datetime updatedAt
    }

    PRODUCTCOLORS {
        int id PK
        int productId FK
        nvarchar(50) colorEn
        nvarchar(50) colorAr
        varchar(7) hex
        varchar(50) imageMain
        bit isActive
        datetime createdAt
    }

    SIZES {
        int id PK
        varchar(10) sizeCode UNIQUE
        nvarchar(50) sizeNameEn
        nvarchar(50) sizeNameAr
        bit isNumeric
    }

    PRODUCTVARIANTS {
        int id PK
        int productId FK
        int colorId FK
        int sizeId FK
        int stockQuantity
        datetime createdAt
        datetime updatedAt
    }

    PRODUCTIMAGES {
        int id PK
        int productId FK
        int? colorId FK
        varchar(255) imageUrl
        varchar(500) storageKey
        bit isPrimary
        int [displayOrder]
        bit isActive
        datetime createdAt
    }

    ADDRESSES {
        int id PK
        int userId FK
        nvarchar(100) fullName
        varchar(20) phone
        nvarchar(50) country
        nvarchar(50) governorate
        nvarchar(100) city
        nvarchar(100) district
        nvarchar(200) street
        nvarchar(50) building
        nvarchar(50) apartment
        nvarchar(100) landmark
        varchar(10) postalCode
        bit isDefault
        datetime createdAt
    }

    ORDERS {
        int id PK
        int? userId FK
        nvarchar(100) customerName
        varchar(150) customerEmail
        varchar(20) phone
        decimal(18,2) subtotal
        decimal(18,2) shipping
        decimal(18,2) discount
        decimal(18,2) total
        varchar(50) paymentMethod
        varchar(50) paymentStatus
        varchar(50) status
        varchar(50) shippingMethod
        decimal(18,2) shippingCost
        varchar(50) trackingNumber
        varchar(255) guestAccessTokenHash
        bit isGuest
        datetime orderDate
        datetime? shippedAt
        datetime? deliveredAt
        datetime? cancelledAt
        nvarchar(200) shippingAddressLine1
        nvarchar(200) shippingAddressLine2
        nvarchar(100) shippingAddressCity
        nvarchar(50) shippingAddressCountry
        varchar(10) shippingAddressPostalCode
    }

    ORDERITEMS {
        int id PK
        int orderId FK
        int productId FK
        int? variantId FK
        decimal(18,2) productPriceSnapshot
        int quantity
        nvarchar(50) sizeSnapshot
        nvarchar(50) colorEnSnapshot
        nvarchar(50) colorArSnapshot
        varchar(7) hexSnapshot
        varchar(255) imageSnapshot
        nvarchar(100) productNameEnSnapshot
        nvarchar(100) productNameArSnapshot
        datetime createdAt
    }

    ORDERSTATUSHISTORY {
        int id PK
        int orderId FK
        varchar(50) status
        nvarchar(100) changedBy
        datetime changedAt
        nvarchar(max) changeNotes
    }

    WISHLISTITEMS {
        int id PK
        int userId FK
        int productId FK
        datetime createdAt
    }

    CARTS {
        int id PK
        int userId FK
        datetime createdAt
        datetime lastModifiedAt
    }

    CARTITEMS {
        int id PK
        int cartId FK
        int productId FK
        int variantId FK
        int quantity
        decimal(18,2) priceSnapshot
        nvarchar(50) sizeSnapshot
        nvarchar(50) colorEnSnapshot
        nvarchar(50) colorArSnapshot
        varchar(7) hexSnapshot
        varchar(255) imageSnapshot
        datetime createdAt
        datetime lastModifiedAt
    }

    CARTMERGEOPERATIONS {
        int id PK
        int userId FK
        varchar(36) mergeOperationId UNIQUE
        varchar(64) requestFingerprint
        varchar(20) status
        datetime createdAt
        datetime completedAt
    }

    SHIPPINGMETHODS {
        int id PK
        varchar(50) code UNIQUE
        nvarchar(50) nameEn
        nvarchar(50) nameAr
        decimal(18,2) cost
        varchar(20) deliveryTime
        bit isActive
    }

    STORESETTINGS {
        int id PK
        varchar(50) key UNIQUE
        nvarchar(100) nameEn
        nvarchar(100) nameAr
        nvarchar(max) valueEn
        nvarchar(max) valueAr
        bit isConfigurable
        datetime updatedAt
    }

    %% ===== RELATIONSHIPS =====
    USERS ||--o{ ORDERS : places
    USERS ||--o{ ADDRESSES : saves
    USERS ||--o{ WISHLISTITEMS : wishlists
    USERS ||--o{ CARTS : has
    USERS ||--o{ CARTMERGEOPERATIONS : has
    CATEGORIES ||--o{ PRODUCTS : contains
    PRODUCTS ||--o{ PRODUCTCOLORS : has
    PRODUCTS ||--o{ PRODUCTVARIANTS : has
    PRODUCTS ||--o{ PRODUCTIMAGES : has
    PRODUCTS ||--o{ ORDERITEMS : appears_in
    PRODUCTCOLORS ||--o{ PRODUCTVARIANTS : supports
    SIZES ||--o{ PRODUCTVARIANTS : defines
    ORDERS ||--o{ ORDERITEMS : contains
    ORDERS ||--o{ ORDERSTATUSHISTORY : has_status_history
    PRODUCTS ||--o{ WISHLISTITEMS : wishlisted
    CARTS ||--o{ CARTITEMS : contains
    PRODUCTS ||--o{ CARTITEMS : referenced_by
    PRODUCTVARIANTS ||--o{ CARTITEMS : referenced_by
    PRODUCTCOLORS ||--o{ PRODUCTIMAGES : has_color_images
    %% Orders store a shipping-method code and shipping cost as snapshots.
    %% There is no FK from Orders to ShippingMethods, and no FK from Orders
    %% to StoreSettings.
```

## Key Relationship Details

1. **USERS Ã¢â€ â€™ ORDERS**: One-to-Many. `userId` is NULLABLE for Guest orders.
2. **USERS Ã¢â€ â€™ ADDRESSES**: One-to-Many. Registered customers only. Guest addresses are order snapshots.
3. **USERS Ã¢â€ â€™ WISHLISTITEMS**: One-to-Many. Registered customers only. Guest wishlist uses LocalStorage.
4. **USERS Ã¢â€ â€™ CARTS**: One-to-Many. Only for registered customers; guest carts use LocalStorage. userId is NOT NULL.
5. **CATEGORIES Ã¢â€ â€™ PRODUCTS**: One-to-Many. Products belong to one category.
6. **PRODUCTS Ã¢â€ â€™ PRODUCTCOLORS**: One-to-Many. Each product can have multiple colors.
7. **PRODUCTS Ã¢â€ â€™ PRODUCTVARIANTS**: One-to-Many. Each variant is a unique Color+Size combination.
8. **PRODUCTCOLORS Ã¢â€ â€™ PRODUCTVARIANTS**: Many-to-One. Variants reference their parent color.
9. **SIZES Ã¢â€ â€™ PRODUCTVARIANTS**: Many-to-One. Each variant has exactly one size.
10. **PRODUCTS Ã¢â€ â€™ PRODUCTIMAGES**: One-to-Many. Product and color-specific images. Includes storageKey for IImageStorageService. Primary image: one general per product + one per color.
11. **ORDERS Ã¢â€ â€™ ORDERITEMS**: One-to-Many. Order items snapshot product data at purchase time.
12. **ORDERS Ã¢â€ â€™ ORDERSTATUSHISTORY**: One-to-Many. Full status change history.
13. **WISHLISTITEMS Ã¢â€ â€™ PRODUCTS**: Many-to-One. Products can be in multiple wishlists.
14. **CARTS Ã¢â€ â€™ CARTITEMS**: One-to-Many. Cart items are specific to a cart.
15. **USERS Ã¢â€ â€™ CARTMERGEOPERATIONS**: One-to-Many. Merge operations track idempotent cart merges.
16. **SHIPPINGMETHODS / STORESETTINGS Ã¢â€ â€™ ORDERS**: No database FK. Orders snapshot `shippingMethod` and `shippingCost`; business settings are configuration, not order relationships.
17. **ORDERS Ã¢â€ â€™ SHIPPING ADDRESS SNAPSHOT**: Orders embed line1/line2/city/country/postalCode columns copied at order creation; they do not reference Addresses.

## Cardinality Summary

| Relationship | Type | Details |
|---|---|---|
| Users Ã¢â€ â€™ Orders | 1:n | userId nullable (Guest orders) |
| Users Ã¢â€ â€™ Addresses | 1:n | Registered customers only; guest addresses are order snapshots |
| Users Ã¢â€ â€™ WishlistItems | 1:n | Registered customers only; guest wishlist uses LocalStorage |
| Users Ã¢â€ â€™ Carts | 1:n | Registered customers only; userId NOT NULL; guest carts use LocalStorage |
| Categories Ã¢â€ â€™ Products | 1:n | Products belong to one category |
| Products Ã¢â€ â€™ ProductColors | 1:n | Each product has multiple colors |
| Products Ã¢â€ â€™ ProductVariants | 1:n | Variants = Color + Size combos |
| ProductColors Ã¢â€ â€™ ProductVariants | n:1 | Variants reference their color |
| Sizes Ã¢â€ â€™ ProductVariants | n:1 | Variants define one size each |
| Products Ã¢â€ â€™ ProductImages | 1:n | Main + color-specific images; one general primary + one per color primary |
| Orders Ã¢â€ â€™ OrderItems | 1:n | Snapshot at purchase time |
| Orders Ã¢â€ â€™ OrderStatusHistory | 1:n | Full audit trail |
| WishlistItems Ã¢â€ â€™ Products | n:1 | Products can be wishlisted by users |
| Carts Ã¢â€ â€™ CartItems | 1:n | Items specific to cart |
| Users Ã¢â€ â€™ CartMergeOperations | 1:n | Idempotent merge operation tracking |
| ShippingMethods Ã¢â€ â€™ Orders | none | No FK; orders snapshot the method code and cost |
| StoreSettings Ã¢â€ â€™ Orders | none | Configuration only; no FK |
```



