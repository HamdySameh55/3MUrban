using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Catalog;

public static class CatalogDataSeeder
{
    public static async Task SeedAsync(AppDbContext db, CancellationToken ct = default)
    {
        // 1. Seed standard sizes if empty
        if (!await db.Sizes.AnyAsync(ct))
        {
            var standardSizes = new List<Size>
            {
                new() { SizeCode = "XS", SizeNameEn = "Extra Small", SizeNameAr = "صغير جداً", IsNumeric = false },
                new() { SizeCode = "S", SizeNameEn = "Small", SizeNameAr = "صغير", IsNumeric = false },
                new() { SizeCode = "M", SizeNameEn = "Medium", SizeNameAr = "متوسط", IsNumeric = false },
                new() { SizeCode = "L", SizeNameEn = "Large", SizeNameAr = "كبير", IsNumeric = false },
                new() { SizeCode = "XL", SizeNameEn = "Extra Large", SizeNameAr = "كبير جداً", IsNumeric = false },
                new() { SizeCode = "XXL", SizeNameEn = "2X Large", SizeNameAr = "كبير جداً مضاعف", IsNumeric = false },
                new() { SizeCode = "XXXL", SizeNameEn = "3X Large", SizeNameAr = "كبير جداً 3X", IsNumeric = false },
                new() { SizeCode = "One Size", SizeNameEn = "One Size", SizeNameAr = "مقاس موحد", IsNumeric = false },
                new() { SizeCode = "36", SizeNameEn = "36", SizeNameAr = "٣٦", IsNumeric = true },
                new() { SizeCode = "37", SizeNameEn = "37", SizeNameAr = "٣٧", IsNumeric = true },
                new() { SizeCode = "38", SizeNameEn = "38", SizeNameAr = "٣٨", IsNumeric = true },
                new() { SizeCode = "39", SizeNameEn = "39", SizeNameAr = "٣٩", IsNumeric = true },
                new() { SizeCode = "40", SizeNameEn = "40", SizeNameAr = "٤٠", IsNumeric = true },
                new() { SizeCode = "41", SizeNameEn = "41", SizeNameAr = "٤١", IsNumeric = true },
                new() { SizeCode = "42", SizeNameEn = "42", SizeNameAr = "٤٢", IsNumeric = true },
                new() { SizeCode = "43", SizeNameEn = "43", SizeNameAr = "٤٣", IsNumeric = true },
                new() { SizeCode = "44", SizeNameEn = "44", SizeNameAr = "٤٤", IsNumeric = true },
                new() { SizeCode = "45", SizeNameEn = "45", SizeNameAr = "٤٥", IsNumeric = true },
            };

            await db.Sizes.AddRangeAsync(standardSizes, ct);
            await db.SaveChangesAsync(ct);
        }

        // 2. Seed default categories if empty
        if (!await db.Categories.AnyAsync(ct))
        {
            var defaultCategories = new List<Category>
            {
                new()
                {
                    NameEn = "Men",
                    NameAr = "رجالي",
                    Slug = "men",
                    DescriptionEn = "Men's Urban Streetwear Collection",
                    DescriptionAr = "تشكيلة الملابس الرجالية العصرية",
                    Featured = true,
                    Order = 1,
                    IsActive = true
                },
                new()
                {
                    NameEn = "Women",
                    NameAr = "نسائي",
                    Slug = "women",
                    DescriptionEn = "Women's Urban Streetwear Collection",
                    DescriptionAr = "تشكيلة الملابس النسائية العصرية",
                    Featured = true,
                    Order = 2,
                    IsActive = true
                },
                new()
                {
                    NameEn = "Accessories",
                    NameAr = "إكسسوارات",
                    Slug = "accessories",
                    DescriptionEn = "Urban Caps, Bags and Accessories",
                    DescriptionAr = "كابات وحقائب وإكسسوارات عصرية",
                    Featured = true,
                    Order = 3,
                    IsActive = true
                },
                new()
                {
                    NameEn = "Footwear",
                    NameAr = "أحذية",
                    Slug = "footwear",
                    DescriptionEn = "Urban Sneakers and Footwear",
                    DescriptionAr = "أحذية وسنيكرز عصرية",
                    Featured = false,
                    Order = 4,
                    IsActive = true
                }
            };

            await db.Categories.AddRangeAsync(defaultCategories, ct);
            await db.SaveChangesAsync(ct);
        }

        // 3. Seed default shipping methods if empty
        if (!await db.ShippingMethods.AnyAsync(ct))
        {
            var shippingMethods = new List<ShippingMethod>
            {
                new()
                {
                    Code = "standard",
                    NameEn = "Standard Shipping",
                    NameAr = "شحن قياسي",
                    Cost = 50.00m,
                    DeliveryTime = "2-4 Business Days",
                    IsActive = true
                },
                new()
                {
                    Code = "express",
                    NameEn = "Express Shipping",
                    NameAr = "شحن سريع",
                    Cost = 85.00m,
                    DeliveryTime = "1-2 Business Days",
                    IsActive = true
                }
            };

            await db.ShippingMethods.AddRangeAsync(shippingMethods, ct);
            await db.SaveChangesAsync(ct);
        }

        // 4. Seed default store settings if empty
        if (!await db.StoreSettings.AnyAsync(ct))
        {
            var settings = new List<StoreSetting>
            {
                new()
                {
                    Key = "FreeShippingThreshold",
                    NameEn = "Free Shipping Threshold (EGP)",
                    NameAr = "Free Shipping Threshold (EGP)",
                    ValueEn = "500",
                    ValueAr = "500",
                    IsConfigurable = true,
                    UpdatedAt = DateTime.UtcNow
                },
                new()
                {
                    Key = "StoreName",
                    NameEn = "Store Name",
                    NameAr = "اسم المتجر",
                    ValueEn = "3MUrban",
                    ValueAr = "3MUrban",
                    IsConfigurable = true,
                    UpdatedAt = DateTime.UtcNow
                },
                new()
                {
                    Key = "SupportPhone",
                    NameEn = "Support Phone",
                    NameAr = "هاتف خدمة العملاء",
                    ValueEn = "+201000000000",
                    ValueAr = "+201000000000",
                    IsConfigurable = true,
                    UpdatedAt = DateTime.UtcNow
                }
            };

            await db.StoreSettings.AddRangeAsync(settings, ct);
            await db.SaveChangesAsync(ct);
        }
    }
}
