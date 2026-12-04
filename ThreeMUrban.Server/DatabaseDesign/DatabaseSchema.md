# 3MUrban Database Schema

## SQL Server Table Schemas

> **Phase 1 implementation note (EF Core 9 / Code First)**
> The implemented model uses PascalCase property/column names (for example `Users.Id`, `Users.Name`, `Orders.ShippingAddressLine1`). This document keeps the original logical camelCase names for readability; the mapping is one-to-one by property name. Constraint and index names are shown as implemented in the `InitialCreate` migration. Phase 1 does not insert business seed data (shipping costs, free-shipping threshold, sizes); reference/business configuration is deferred to later phases.

### 1. USERS
```sql
CREATE TABLE [dbo].[Users] (
    [id] int IDENTITY(1,1) NOT NULL,
    [name] nvarchar(100) NOT NULL,
    [email] varchar(150) NOT NULL UNIQUE,
    [passwordHash] varchar(255) NOT NULL,
    [role] varchar(20) NOT NULL CHECK ([role] IN ('Admin', 'Customer')),
    [status] varchar(20) NOT NULL DEFAULT 'active' CHECK ([status] IN ('active', 'inactive')),
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),
    [lastLoginAt] datetime2 NULL,

    CONSTRAINT [PK_Users] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [UQ_Users_Email] UNIQUE NONCLUSTERED ([email] ASC)
);
```

### 2. CATEGORIES
```sql
CREATE TABLE [dbo].[Categories] (
    [id] int IDENTITY(1,1) NOT NULL,
    [nameEn] nvarchar(100) NOT NULL,
    [nameAr] nvarchar(100) NOT NULL,
    [slug] varchar(100) NOT NULL UNIQUE,
    [descriptionEn] nvarchar(max) NULL,
    [descriptionAr] nvarchar(max) NULL,
    [imageUrl] varchar(255) NULL,
    [featured] bit NOT NULL DEFAULT 0,
    [order] int NOT NULL DEFAULT 0, -- Bracketed because ORDER is a reserved word
    [parentId] int NULL,
    [isActive] bit NOT NULL DEFAULT 1,
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_Categories] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [UQ_Categories_Slug] UNIQUE NONCLUSTERED ([slug] ASC),

    -- Phase 1: NO ACTION (not CASCADE). SQL Server rejects CASCADE here because
    -- Categories participates in multiple cascade paths (Products, ProductColors,
    -- ProductVariants, ProductImages). The application must reparent/remove
    -- children before deleting a category.
    CONSTRAINT [FK_Categories_Parent] FOREIGN KEY ([parentId]) REFERENCES [dbo].[Categories] ([id]) ON DELETE NO ACTION
);
```

### 3. PRODUCTS
```sql
CREATE TABLE [dbo].[Products] (
    [id] int IDENTITY(1,1) NOT NULL,
    [categoryId] int NOT NULL,
    [slug] varchar(200) NOT NULL UNIQUE,
    [nameEn] nvarchar(100) NOT NULL,
    [nameAr] nvarchar(100) NOT NULL,
    [shortDescriptionEn] nvarchar(max) NULL,
    [shortDescriptionAr] nvarchar(max) NULL,
    [descriptionEn] nvarchar(max) NOT NULL,
    [descriptionAr] nvarchar(max) NOT NULL,
    [price] decimal(18,2) NOT NULL CHECK ([price] >= 0),
    [compareAtPrice] decimal(18,2) NULL CHECK ([compareAtPrice] IS NULL OR [compareAtPrice] > [price]),
    [materialEn] nvarchar(200) NULL,
    [materialAr] nvarchar(200) NULL,
    [isNew] bit NOT NULL DEFAULT 0,
    [isBestSeller] bit NOT NULL DEFAULT 0,
    [isFeatured] bit NOT NULL DEFAULT 0,
    [status] varchar(50) NOT NULL DEFAULT 'active' CHECK ([status] IN ('active', 'draft', 'archived')),
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),
    [updatedAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_Products] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [UQ_Products_Slug] UNIQUE NONCLUSTERED ([slug] ASC),

    CONSTRAINT [FK_Products_Category] FOREIGN KEY ([categoryId]) REFERENCES [dbo].[Categories] ([id]) ON DELETE RESTRICT
);
```

### 4. PRODUCTCOLORS
```sql
CREATE TABLE [dbo].[ProductColors] (
    [id] int IDENTITY(1,1) NOT NULL,
    [productId] int NOT NULL,
    [colorEn] nvarchar(50) NOT NULL,
    [colorAr] nvarchar(50) NOT NULL,
    [hex] varchar(7) NOT NULL CHECK ([hex] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'),
    [imageMain] varchar(255) NULL,
    [isActive] bit NOT NULL DEFAULT 1,
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_ProductColors] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [UQ_ProductColors_ProductColor] UNIQUE NONCLUSTERED ([productId], [colorEn]),

    CONSTRAINT [FK_ProductColors_Product] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products] ([id]) ON DELETE CASCADE
);
```

### 5. SIZES
```sql
CREATE TABLE [dbo].[Sizes] (
    [id] int IDENTITY(1,1) NOT NULL,
    [sizeCode] varchar(10) NOT NULL UNIQUE,
    [sizeNameEn] nvarchar(50) NOT NULL,
    [sizeNameAr] nvarchar(50) NOT NULL,
    [isNumeric] bit NOT NULL DEFAULT 0,

    CONSTRAINT [PK_Sizes] PRIMARY KEY CLUSTERED ([id] ASC)
);

-- Reference sizes are NOT seeded by the Phase 1 migration.
-- They will be seeded/configured in a later phase when the catalog is built.
-- Planned standard values: XS, S, M, L, XL, XXL, XXXL, One Size, and numeric shoe sizes 36-45.
```

### 6. PRODUCTVARIANTS
```sql
CREATE TABLE [dbo].[ProductVariants] (
    [id] int IDENTITY(1,1) NOT NULL,
    [productId] int NOT NULL,
    [colorId] int NOT NULL,
    [sizeId] int NOT NULL,
    [stockQuantity] int NOT NULL DEFAULT 0 CHECK ([stockQuantity] >= 0),
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),
    [updatedAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_ProductVariants] PRIMARY KEY CLUSTERED ([id] ASC),

    CONSTRAINT [FK_ProductVariants_Product] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products] ([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_ProductVariants_Color] FOREIGN KEY ([colorId]) REFERENCES [dbo].[ProductColors] ([id]) ON DELETE NO ACTION, -- RESTRICT (EF Core DeleteBehavior.Restrict)
    CONSTRAINT [FK_ProductVariants_Size] FOREIGN KEY ([sizeId]) REFERENCES [dbo].[Sizes] ([id]) ON DELETE RESTRICT,

    -- BUSINESS RULE: Prevent duplicate Color + Size combinations within a Product
    CONSTRAINT [UQ_ProductVariants_ColorSize] UNIQUE NONCLUSTERED ([productId], [colorId], [sizeId])
);
```

### 7. PRODUCTIMAGES
```sql
CREATE TABLE [dbo].[ProductImages] (
    [id] int IDENTITY(1,1) NOT NULL,
    [productId] int NOT NULL,
    [colorId] INT NULL,
    [imageUrl] varchar(255) NOT NULL,
    [storageKey] varchar(500) NOT NULL, -- S1 APPROVED: required for IImageStorageService
    [isPrimary] bit NOT NULL DEFAULT 0,
    [displayOrder] int NOT NULL DEFAULT 0,
    [isActive] bit NOT NULL DEFAULT 1,
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_ProductImages] PRIMARY KEY CLUSTERED ([id] ASC),

    CONSTRAINT [FK_ProductImages_Product] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products] ([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_ProductImages_Color] FOREIGN KEY ([colorId]) REFERENCES [dbo].[ProductColors] ([id]) ON DELETE NO ACTION, -- RESTRICT (EF Core DeleteBehavior.Restrict)

    -- Ensure at most one general primary image per product (colorId IS NULL)
    -- and at most one primary image per product/color combination (colorId IS NOT NULL).
    -- Implemented as two filtered unique indexes in the InitialCreate migration.
);

CREATE UNIQUE NONCLUSTERED INDEX [UQ_ProductImages_GeneralPrimary]
    ON [dbo].[ProductImages] ([productId], [isPrimary])
    WHERE [isPrimary] = 1 AND [colorId] IS NULL;

CREATE UNIQUE NONCLUSTERED INDEX [UQ_ProductImages_ColorPrimary]
    ON [dbo].[ProductImages] ([productId], [colorId], [isPrimary])
    WHERE [isPrimary] = 1 AND [colorId] IS NOT NULL;
```

### 8. ADDRESSES
```sql
CREATE TABLE [dbo].[Addresses] (
    [id] int IDENTITY(1,1) NOT NULL,
    [userId] int NOT NULL,
    [fullName] nvarchar(100) NOT NULL,
    [phone] varchar(20) NOT NULL,
    [country] nvarchar(50) NOT NULL DEFAULT 'Egypt',
    [governorate] nvarchar(50) NOT NULL DEFAULT 'Egypt',
    [city] nvarchar(100) NOT NULL,
    [district] nvarchar(100) NULL,
    [street] nvarchar(200) NULL,
    [building] nvarchar(50) NULL,
    [apartment] nvarchar(50) NULL,
    [landmark] nvarchar(100) NULL,
    [postalCode] varchar(10) NULL,
    [isDefault] bit NOT NULL DEFAULT 0,
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_Addresses] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [CK_Addresses_Country] CHECK ([country] = 'Egypt'), -- D3: Egypt-only shipping

    CONSTRAINT [FK_Addresses_User] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users] ([id]) ON DELETE CASCADE
);
```

### 9. ORDERS
```sql
CREATE TABLE [dbo].[Orders] (
    [id] int IDENTITY(1,1) NOT NULL,
    [userId] int NULL, -- NULL for Guest orders
    [customerName] nvarchar(100) NOT NULL,
    [customerEmail] varchar(150) NOT NULL,
    [phone] varchar(20) NOT NULL,
    [subtotal] decimal(18,2) NOT NULL CHECK ([subtotal] >= 0),
    [shipping] decimal(18,2) NOT NULL DEFAULT 0 CHECK ([shipping] >= 0),
    [discount] decimal(18,2) NOT NULL DEFAULT 0 CHECK ([discount] >= 0),
    [total] decimal(18,2) NOT NULL CHECK ([total] = [subtotal] + [shipping] - [discount]),
    [paymentMethod] varchar(50) NOT NULL DEFAULT 'cod' CHECK ([paymentMethod] = 'cod'),
    [paymentStatus] varchar(50) NOT NULL DEFAULT 'pending' CHECK ([paymentStatus] IN ('pending', 'paid')), -- APPROVED: only pending and paid for v1 COD. No refunded or cancelled payment status.
    [status] varchar(50) NOT NULL DEFAULT 'pending' CHECK ([status] IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')), -- Current order status; history is append-only in OrderStatusHistory.
    [shippingMethod] varchar(50) NOT NULL DEFAULT 'standard' CHECK ([shippingMethod] IN ('standard', 'express')),
    [shippingCost] decimal(18,2) NOT NULL DEFAULT 0 CHECK ([shippingCost] >= 0),
    [trackingNumber] varchar(50) NULL,
    [guestAccessTokenHash] varchar(255) NULL, -- APPROVED (A4): SHA-256 hash of guest access token. Raw token returned to guest at order creation. NOT NULL for guest orders (isGuest=1). NULL for customer orders.
    [isGuest] bit NOT NULL DEFAULT 0,
    [orderDate] datetime2 NOT NULL DEFAULT GETDATE(),
    [shippedAt] datetime2 NULL,
    [deliveredAt] datetime2 NULL,
    [cancelledAt] datetime2 NULL,
    -- B9: retained shipping-address snapshot (copied at order creation)
    [shippingAddressLine1] nvarchar(200) NOT NULL,
    [shippingAddressLine2] nvarchar(200) NULL,
    [shippingAddressCity] nvarchar(100) NOT NULL,
    [shippingAddressCountry] nvarchar(50) NOT NULL DEFAULT 'Egypt' CHECK ([shippingAddressCountry] = 'Egypt'),
    [shippingAddressPostalCode] varchar(10) NULL,

    CONSTRAINT [PK_Orders] PRIMARY KEY CLUSTERED ([id] ASC),

    CONSTRAINT [FK_Orders_User] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users] ([id]) ON DELETE SET NULL,
    CONSTRAINT [CK_Orders_GuestAccessToken] CHECK (([isGuest] = 0 AND [guestAccessTokenHash] IS NULL) OR ([isGuest] = 1 AND [guestAccessTokenHash] IS NOT NULL))
    -- No FK to ShippingMethods: [shippingMethod] and [shippingCost] are snapshots.
);

-- Unique tracking numbers only when present (filtered unique index).
CREATE UNIQUE NONCLUSTERED INDEX [UQ_Orders_TrackingNumber]
    ON [dbo].[Orders] ([trackingNumber])
    WHERE [trackingNumber] IS NOT NULL;
```

### 10. ORDERITEMS
```sql
CREATE TABLE [dbo].[OrderItems] (
    [id] int IDENTITY(1,1) NOT NULL,
    [orderId] int NOT NULL,
    [productId] int NOT NULL,
    [variantId] int NULL, -- Snapshot of variant at purchase time
    [productPriceSnapshot] decimal(18,2) NOT NULL CHECK ([productPriceSnapshot] >= 0),
    [quantity] int NOT NULL CHECK ([quantity] > 0),
    [sizeSnapshot] nvarchar(50) NOT NULL,
    [colorEnSnapshot] nvarchar(50) NOT NULL,
    [colorArSnapshot] nvarchar(50) NOT NULL,
    [hexSnapshot] varchar(7) NOT NULL CHECK ([hexSnapshot] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'),
    [imageSnapshot] varchar(255) NOT NULL,
    [productNameEnSnapshot] nvarchar(100) NOT NULL,
    [productNameArSnapshot] nvarchar(100) NOT NULL,
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_OrderItems] PRIMARY KEY CLUSTERED ([id] ASC),

    CONSTRAINT [FK_OrderItems_Order] FOREIGN KEY ([orderId]) REFERENCES [dbo].[Orders] ([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_OrderItems_Product] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products] ([id]) ON DELETE RESTRICT,
    CONSTRAINT [FK_OrderItems_Variant] FOREIGN KEY ([variantId]) REFERENCES [dbo].[ProductVariants] ([id]) ON DELETE SET NULL
);
```

### 11. ORDERSTATUSHISTORY
```sql
CREATE TABLE [dbo].[OrderStatusHistory] (
    [id] int IDENTITY(1,1) NOT NULL,
    [orderId] int NOT NULL,
    [status] varchar(50) NOT NULL CHECK ([status] IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
    [changedBy] nvarchar(100) NULL,
    [changedAt] datetime2 NOT NULL DEFAULT GETDATE(),
    [changeNotes] nvarchar(max) NULL,

    CONSTRAINT [PK_OrderStatusHistory] PRIMARY KEY CLUSTERED ([id] ASC),

    CONSTRAINT [FK_OrderStatusHistory_Order] FOREIGN KEY ([orderId]) REFERENCES [dbo].[Orders] ([id]) ON DELETE CASCADE
);
```

### 12. WISHLISTITEMS
```sql
CREATE TABLE [dbo].[WishlistItems] (
    [id] int IDENTITY(1,1) NOT NULL,
    [userId] int NOT NULL,
    [productId] int NOT NULL,
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_WishlistItems] PRIMARY KEY CLUSTERED ([id] ASC),

    CONSTRAINT [FK_WishlistItems_User] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users] ([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_WishlistItems_UserProduct] UNIQUE NONCLUSTERED ([userId], [productId])
);
```

### 13. CARTS
```sql
CREATE TABLE [dbo].[Carts] (
    [id] int IDENTITY(1,1) NOT NULL,
    [userId] int NOT NULL,
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),
    [lastModifiedAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_Carts] PRIMARY KEY CLUSTERED ([id] ASC),

    CONSTRAINT [FK_Carts_User] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users] ([id]) ON DELETE CASCADE,
    CONSTRAINT [UQ_Carts_UserId] UNIQUE NONCLUSTERED ([userId])
);
```

### 14. CARTITEMS
```sql
CREATE TABLE [dbo].[CartItems] (
    [id] int IDENTITY(1,1) NOT NULL,
    [cartId] int NOT NULL,
    [productId] int NOT NULL,
    [variantId] int NOT NULL,
    [quantity] int NOT NULL CHECK ([quantity] > 0 AND [quantity] <= 10),
    [priceSnapshot] decimal(18,2) NOT NULL CHECK ([priceSnapshot] >= 0),
    [sizeSnapshot] nvarchar(50) NULL,
    [colorEnSnapshot] nvarchar(50) NULL,
    [colorArSnapshot] nvarchar(50) NULL,
    [hexSnapshot] varchar(7) NULL CHECK ([hexSnapshot] LIKE '[#][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]'),
    [imageSnapshot] varchar(255) NULL,
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),
    [lastModifiedAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_CartItems] PRIMARY KEY CLUSTERED ([id] ASC),

    CONSTRAINT [FK_CartItems_Cart] FOREIGN KEY ([cartId]) REFERENCES [dbo].[Carts] ([id]) ON DELETE CASCADE,
    CONSTRAINT [FK_CartItems_Product] FOREIGN KEY ([productId]) REFERENCES [dbo].[Products] ([id]) ON DELETE NO ACTION,
    CONSTRAINT [FK_CartItems_Variant] FOREIGN KEY ([variantId]) REFERENCES [dbo].[ProductVariants] ([id]) ON DELETE NO ACTION,
    CONSTRAINT [UQ_CartItems_CartVariant] UNIQUE NONCLUSTERED ([cartId], [variantId])
);
```

### 15. CARTMERGEOPERATIONS

```sql
CREATE TABLE [dbo].[CartMergeOperations] (
    [id] int IDENTITY(1,1) NOT NULL,
    [userId] int NOT NULL,
    [mergeOperationId] varchar(36) NOT NULL,
    [requestFingerprint] varchar(64) NOT NULL,
    [status] varchar(20) NOT NULL DEFAULT 'completed' CHECK ([status] IN ('completed')),
    [createdAt] datetime2 NOT NULL DEFAULT GETDATE(),
    [completedAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_CartMergeOperations] PRIMARY KEY CLUSTERED ([id] ASC),
    CONSTRAINT [UQ_CartMergeOperations_UserOperation] UNIQUE NONCLUSTERED ([userId], [mergeOperationId]),
    CONSTRAINT [FK_CartMergeOperations_User] FOREIGN KEY ([userId]) REFERENCES [dbo].[Users] ([id]) ON DELETE CASCADE
);
```

### 16. SHIPPINGMETHODS
```sql
CREATE TABLE [dbo].[ShippingMethods] (
    [id] int IDENTITY(1,1) NOT NULL,
    [code] varchar(50) NOT NULL UNIQUE,
    [nameEn] nvarchar(50) NOT NULL,
    [nameAr] nvarchar(50) NOT NULL,
    [cost] decimal(18,2) NOT NULL DEFAULT 0 CHECK ([cost] >= 0),
    [deliveryTime] varchar(20) NULL, -- e.g., '3-5 days', '1-2 days'
    [isActive] bit NOT NULL DEFAULT 1,

    CONSTRAINT [PK_ShippingMethods] PRIMARY KEY CLUSTERED ([id] ASC)
);

-- D1/D2: Shipping costs and the free-shipping threshold are configurable
-- business values, not fixed production defaults. The Phase 1 migration does
-- NOT seed ShippingMethods or StoreSettings. Administrators configure these in
-- a later phase; any development values must remain local and uncommitted.
```

### 17. STORESETTINGS
```sql
CREATE TABLE [dbo].[StoreSettings] (
    [id] int IDENTITY(1,1) NOT NULL,
    [key] varchar(50) NOT NULL UNIQUE,
    [nameEn] nvarchar(100) NOT NULL,
    [nameAr] nvarchar(100) NOT NULL,
    [valueEn] nvarchar(max) NOT NULL,
    [valueAr] nvarchar(max) NOT NULL,
    [isConfigurable] bit NOT NULL DEFAULT 1,
    [updatedAt] datetime2 NOT NULL DEFAULT GETDATE(),

    CONSTRAINT [PK_StoreSettings] PRIMARY KEY CLUSTERED ([id] ASC)
);

-- D1: The free-shipping threshold is configurable via StoreSettings.
-- The Phase 1 migration does NOT insert a threshold or any other business value.
```

## Indexes Summary

| Table | Index Name | Columns | Type |
|---|---|---|---|
| Users | PK_Users | id | Primary Key |
| Users | UQ_Users_Email | email | Unique Nonclustered |
| Categories | PK_Categories | id | Primary Key |
| Categories | UQ_Categories_Slug | slug | Unique Nonclustered |
| Categories | IX_Categories_ParentId | parentId | Nonclustered |
| Products | PK_Products | id | Primary Key |
| Products | UQ_Products_Slug | slug | Unique Nonclustered |
| Products | IX_Products_CategoryId | categoryId | Nonclustered |
| ProductColors | PK_ProductColors | id | Primary Key |
| ProductColors | UQ_ProductColors_ProductColor | productId + colorEn | Unique Nonclustered |
| Sizes | PK_Sizes | id | Primary Key |
| Sizes | UQ_Sizes_SizeCode | sizeCode | Unique Nonclustered |
| ProductVariants | PK_ProductVariants | id | Primary Key |
| ProductVariants | UQ_ProductVariants_ColorSize | productId + colorId + sizeId | Unique Nonclustered |
| ProductVariants | IX_ProductVariants_ColorId | colorId | Nonclustered |
| ProductVariants | IX_ProductVariants_SizeId | sizeId | Nonclustered |
| ProductImages | PK_ProductImages | id | Primary Key |
| ProductImages | IX_ProductImages_ColorId | colorId | Nonclustered |
| ProductImages | UQ_ProductImages_GeneralPrimary | productId + isPrimary (filtered) | Unique Nonclustered |
| ProductImages | UQ_ProductImages_ColorPrimary | productId + colorId + isPrimary (filtered) | Unique Nonclustered |
| OrderItems | PK_OrderItems | id | Primary Key |
| OrderItems | IX_OrderItems_OrderId | orderId | Nonclustered |
| OrderItems | IX_OrderItems_ProductId | productId | Nonclustered |
| OrderItems | IX_OrderItems_VariantId | variantId | Nonclustered |
| OrderStatusHistory | PK_OrderStatusHistory | id | Primary Key |
| OrderStatusHistory | IX_OrderStatusHistory_OrderId | orderId | Nonclustered |
| WishlistItems | PK_WishlistItems | id | Primary Key |
| WishlistItems | UQ_WishlistItems_UserProduct | userId + productId | Unique Nonclustered |
| WishlistItems | IX_WishlistItems_ProductId | productId | Nonclustered |
| Carts | PK_Carts | id | Primary Key |
| Carts | UQ_Carts_UserId | userId | Unique Nonclustered |
| CartItems | PK_CartItems | id | Primary Key |
| CartItems | UQ_CartItems_CartVariant | cartId + variantId | Unique Nonclustered |
| CartItems | IX_CartItems_ProductId | productId | Nonclustered |
| CartItems | IX_CartItems_VariantId | variantId | Nonclustered |
| CartMergeOperations | PK_CartMergeOperations | id | Primary Key |
| CartMergeOperations | UQ_CartMergeOperations_UserOperation | userId + mergeOperationId | Unique Nonclustered |
| ShippingMethods | PK_ShippingMethods | id | Primary Key |
| ShippingMethods | UQ_ShippingMethods_Code | code | Unique Nonclustered |
| StoreSettings | PK_StoreSettings | id | Primary Key |
| StoreSettings | UQ_StoreSettings_Key | key | Unique Nonclustered |
| Addresses | PK_Addresses | id | Primary Key |
| Addresses | IX_Addresses_UserId | userId | Nonclustered |
| Orders | PK_Orders | id | Primary Key |
| Orders | IX_Orders_UserId | userId | Nonclustered |
| Orders | UQ_Orders_TrackingNumber | trackingNumber (filtered, where not null) | Unique Nonclustered |

## Check Constraints Summary

| Table | Constraint | Purpose |
|---|---|---|
| Users | CK_Users_Role: role IN ('Admin','Customer') | Valid role |
| Users | CK_Users_Status: status IN ('active','inactive') | Valid account status |
| Products | CK_Products_Price: price >= 0 | Prevent negative prices |
| Products | CK_Products_CompareAtPrice: compareAtPrice IS NULL OR compareAtPrice > price | Compare-at must be higher |
| Products | CK_Products_Status: status IN ('active','draft','archived') | Valid product status |
| ProductColors | CK_ProductColors_Hex: hex LIKE '#RRGGBB' | Valid HEX color format |
| ProductVariants | CK_ProductVariants_StockQuantity: stockQuantity >= 0 | Prevent negative stock |
| OrderItems | CK_OrderItems_ProductPriceSnapshot: productPriceSnapshot >= 0 | Non-negative price snapshot |
| OrderItems | CK_OrderItems_Quantity: quantity > 0 | Must order at least 1 |
| OrderItems | CK_OrderItems_HexSnapshot: hexSnapshot LIKE '#RRGGBB' | Valid HEX color snapshot |
| Orders | CK_Orders_Subtotal: subtotal >= 0 | Non-negative subtotal |
| Orders | CK_Orders_Shipping: shipping >= 0 | Non-negative shipping |
| Orders | CK_Orders_Discount: discount >= 0 | Non-negative discount |
| Orders | CK_Orders_ShippingCost: shippingCost >= 0 | Non-negative shipping cost |
| Orders | CK_Orders_Total: total = subtotal + shipping - discount | Calculated field integrity |
| Orders | CK_Orders_PaymentMethod: paymentMethod = 'cod' | Cash on Delivery only |
| Orders | CK_Orders_PaymentStatus: paymentStatus IN ('pending','paid') | Valid COD states |
| Orders | CK_Orders_Status: status IN ('pending','processing','shipped','delivered','cancelled') | Valid order status |
| Orders | CK_Orders_ShippingMethod: shippingMethod IN ('standard','express') | Valid shipping method code |
| Orders | CK_Orders_ShippingAddressCountry: shippingAddressCountry = 'Egypt' | D3: Egypt-only shipping |
| Orders | CK_Orders_GuestAccessToken: guest token required iff isGuest = 1 | Guest access integrity |
| OrderStatusHistory | CK_OrderStatusHistory_Status: status IN (5 statuses) | Valid status history entry |
| CartItems | CK_CartItems_Quantity: quantity > 0 AND quantity <= 10 | Per-item quantity limit |
| CartItems | CK_CartItems_PriceSnapshot: priceSnapshot >= 0 | Non-negative price snapshot |
| CartItems | CK_CartItems_HexSnapshot: hexSnapshot IS NULL OR valid HEX | Valid HEX color snapshot |
| CartMergeOperations | CK_CartMergeOperations_Status: status = 'completed' | Only completed merges recorded |
| Addresses | CK_Addresses_Country: country = 'Egypt' | D3: Egypt-only addresses |
| ShippingMethods | CK_ShippingMethods_Cost: cost >= 0 | Non-negative shipping cost |



