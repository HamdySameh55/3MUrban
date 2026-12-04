using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Catalog.Interfaces;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Catalog;

public class ProductService : IProductService
{
    private static readonly Regex HexRegex = new(@"^#[0-9a-fA-F]{6}$", RegexOptions.Compiled);
    private readonly AppDbContext _db;

    public ProductService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<PagedResult<ProductSummaryDto>> GetProductsAsync(ProductFilterParameters parameters, CancellationToken ct = default)
    {
        var query = _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Colors)
            .Include(p => p.Variants).ThenInclude(v => v.Size)
            .Include(p => p.Images)
            .AsQueryable();

        // Status filter: defaults to Active for public queries
        var targetStatus = parameters.Status ?? ProductStatus.Active;
        query = query.Where(p => p.Status == targetStatus);

        // Category filter
        if (parameters.CategoryId.HasValue)
        {
            query = query.Where(p => p.CategoryId == parameters.CategoryId.Value || p.Category.ParentId == parameters.CategoryId.Value);
        }
        else if (!string.IsNullOrWhiteSpace(parameters.CategorySlug))
        {
            var slug = parameters.CategorySlug.Trim().ToLowerInvariant();
            query = query.Where(p => p.Category.Slug == slug || (p.Category.Parent != null && p.Category.Parent.Slug == slug));
        }

        // Color filter
        if (parameters.ColorId.HasValue)
        {
            query = query.Where(p => p.Colors.Any(c => c.Id == parameters.ColorId.Value));
        }

        // Size filter
        if (parameters.SizeId.HasValue)
        {
            query = query.Where(p => p.Variants.Any(v => v.SizeId == parameters.SizeId.Value && v.StockQuantity > 0));
        }

        // Price range
        if (parameters.MinPrice.HasValue)
        {
            query = query.Where(p => p.Price >= parameters.MinPrice.Value);
        }
        if (parameters.MaxPrice.HasValue)
        {
            query = query.Where(p => p.Price <= parameters.MaxPrice.Value);
        }

        // Search in NameEn, NameAr, DescriptionEn, DescriptionAr
        if (!string.IsNullOrWhiteSpace(parameters.Search))
        {
            var term = parameters.Search.Trim().ToLowerInvariant();
            query = query.Where(p =>
                p.NameEn.ToLower().Contains(term) ||
                p.NameAr.ToLower().Contains(term) ||
                p.DescriptionEn.ToLower().Contains(term) ||
                p.DescriptionAr.ToLower().Contains(term) ||
                p.Slug.ToLower().Contains(term));
        }

        // In-stock only
        if (parameters.InStockOnly == true)
        {
            query = query.Where(p => p.Variants.Any(v => v.StockQuantity > 0));
        }

        // Sorting
        query = parameters.SortBy?.ToLowerInvariant() switch
        {
            "price_asc" => query.OrderBy(p => p.Price),
            "price_desc" => query.OrderByDescending(p => p.Price),
            "bestseller" => query.OrderByDescending(p => p.IsBestSeller).ThenByDescending(p => p.CreatedAt),
            "featured" => query.OrderByDescending(p => p.IsFeatured).ThenByDescending(p => p.CreatedAt),
            _ => query.OrderByDescending(p => p.CreatedAt) // default "newest"
        };

        var totalCount = await query.CountAsync(ct);

        var page = Math.Max(1, parameters.Page);
        var pageSize = Math.Clamp(parameters.PageSize, 1, 100);

        var products = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var items = products.Select(p =>
        {
            var totalStock = p.Variants.Sum(v => v.StockQuantity);
            var primaryImage = ResolvePrimaryImageUrl(p);

            return new ProductSummaryDto
            {
                Id = p.Id,
                CategoryId = p.CategoryId,
                CategoryNameEn = p.Category.NameEn,
                CategoryNameAr = p.Category.NameAr,
                Slug = p.Slug,
                NameEn = p.NameEn,
                NameAr = p.NameAr,
                Price = p.Price,
                CompareAtPrice = p.CompareAtPrice,
                IsNew = p.IsNew,
                IsBestSeller = p.IsBestSeller,
                IsFeatured = p.IsFeatured,
                Status = p.Status.ToString().ToLowerInvariant(),
                PrimaryImageUrl = primaryImage,
                TotalStock = totalStock,
                Colors = p.Colors.Where(c => c.IsActive).Select(c => new ProductColorDto
                {
                    Id = c.Id,
                    ProductId = c.ProductId,
                    ColorEn = c.ColorEn,
                    ColorAr = c.ColorAr,
                    Hex = c.Hex,
                    ImageMain = c.ImageMain,
                    IsActive = c.IsActive
                }).ToList(),
                Sizes = p.Variants
                    .Where(v => v.Size != null)
                    .Select(v => v.Size.SizeCode)
                    .Distinct()
                    .ToList()
            };
        }).ToList();

        return new PagedResult<ProductSummaryDto>
        {
            Items = items,
            TotalCount = totalCount,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<ProductDto?> GetProductByIdOrSlugAsync(string idOrSlug, bool includeInactive = false, CancellationToken ct = default)
    {
        var query = _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .Include(p => p.Colors)
            .Include(p => p.Variants).ThenInclude(v => v.Size)
            .Include(p => p.Variants).ThenInclude(v => v.Color)
            .Include(p => p.Images)
            .AsQueryable();

        Product? product;
        if (int.TryParse(idOrSlug, out var id))
        {
            product = await query.FirstOrDefaultAsync(p => p.Id == id, ct);
        }
        else
        {
            var slug = idOrSlug.Trim().ToLowerInvariant();
            product = await query.FirstOrDefaultAsync(p => p.Slug == slug, ct);
        }

        if (product is null) return null;

        if (!includeInactive && product.Status != ProductStatus.Active)
            return null;

        return MapToDetailDto(product);
    }

    public async Task<ProductDto> CreateProductAsync(CreateProductRequest request, CancellationToken ct = default)
    {
        ValidateProductRequest(request.NameEn, request.NameAr, request.Price, request.CompareAtPrice);

        if (!await _db.Categories.AnyAsync(c => c.Id == request.CategoryId && c.IsActive, ct))
        {
            throw new CatalogException("NOT_FOUND", "Active category not found.");
        }

        var slug = string.IsNullOrWhiteSpace(request.Slug)
            ? GenerateSlug(request.NameEn)
            : GenerateSlug(request.Slug);

        if (await _db.Products.AnyAsync(p => p.Slug == slug, ct))
        {
            slug = $"{slug}-{Guid.NewGuid():N}"[..Math.Min(200, slug.Length + 9)];
        }

        var product = new Product
        {
            CategoryId = request.CategoryId,
            Slug = slug,
            NameEn = request.NameEn.Trim(),
            NameAr = request.NameAr.Trim(),
            ShortDescriptionEn = request.ShortDescriptionEn?.Trim(),
            ShortDescriptionAr = request.ShortDescriptionAr?.Trim(),
            DescriptionEn = request.DescriptionEn.Trim(),
            DescriptionAr = request.DescriptionAr.Trim(),
            Price = request.Price,
            CompareAtPrice = request.CompareAtPrice,
            MaterialEn = request.MaterialEn?.Trim(),
            MaterialAr = request.MaterialAr?.Trim(),
            IsNew = request.IsNew,
            IsBestSeller = request.IsBestSeller,
            IsFeatured = request.IsFeatured,
            SizeChartEnabled = request.SizeChartEnabled,
            Status = request.Status,
            SizeMeasurementsJson = SerializeSizeMeasurements(request.SizeMeasurements),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        // If colors provided upfront
        if (request.Colors is { Count: > 0 })
        {
            foreach (var col in request.Colors)
            {
                ValidateHex(col.Hex);
                product.Colors.Add(new ProductColor
                {
                    ColorEn = col.ColorEn.Trim(),
                    ColorAr = col.ColorAr.Trim(),
                    Hex = col.Hex.Trim().ToUpperInvariant(),
                    ImageMain = col.ImageMain?.Trim(),
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                });
            }
        }

        _db.Products.Add(product);
        await _db.SaveChangesAsync(ct);

        // If variants provided upfront
        if (request.Variants is { Count: > 0 } && product.Colors.Any())
        {
            foreach (var v in request.Variants)
            {
                if (v.StockQuantity < 0)
                    throw new CatalogException("VALIDATION_ERROR", "Stock quantity cannot be negative.");

                product.Variants.Add(new ProductVariant
                {
                    ProductId = product.Id,
                    ColorId = v.ColorId,
                    SizeId = v.SizeId,
                    StockQuantity = v.StockQuantity,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow
                });
            }
            await _db.SaveChangesAsync(ct);
        }

        // If activated immediately, validate publishable
        if (product.Status == ProductStatus.Active)
        {
            await ValidatePublishableAsync(product.Id, ct);
        }

        return (await GetProductByIdOrSlugAsync(product.Id.ToString(), includeInactive: true, ct))!;
    }

    public async Task<ProductDto> UpdateProductAsync(int id, UpdateProductRequest request, CancellationToken ct = default)
    {
        var product = await _db.Products
            .Include(p => p.Colors)
            .Include(p => p.Variants)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        ValidateProductRequest(request.NameEn, request.NameAr, request.Price, request.CompareAtPrice);

        if (!await _db.Categories.AnyAsync(c => c.Id == request.CategoryId && c.IsActive, ct))
        {
            throw new CatalogException("NOT_FOUND", "Active category not found.");
        }

        if (!string.IsNullOrWhiteSpace(request.Slug))
        {
            var slug = GenerateSlug(request.Slug);
            if (slug != product.Slug && await _db.Products.AnyAsync(p => p.Slug == slug && p.Id != id, ct))
            {
                throw new CatalogException("DUPLICATE_SLUG", "A product with this slug already exists.");
            }
            product.Slug = slug;
        }

        product.CategoryId = request.CategoryId;
        product.NameEn = request.NameEn.Trim();
        product.NameAr = request.NameAr.Trim();
        product.ShortDescriptionEn = request.ShortDescriptionEn?.Trim();
        product.ShortDescriptionAr = request.ShortDescriptionAr?.Trim();
        product.DescriptionEn = request.DescriptionEn.Trim();
        product.DescriptionAr = request.DescriptionAr.Trim();
        product.Price = request.Price;
        product.CompareAtPrice = request.CompareAtPrice;
        product.MaterialEn = request.MaterialEn?.Trim();
        product.MaterialAr = request.MaterialAr?.Trim();
        product.IsNew = request.IsNew;
        product.IsBestSeller = request.IsBestSeller;
        product.IsFeatured = request.IsFeatured;
        product.SizeChartEnabled = request.SizeChartEnabled;
        product.SizeMeasurementsJson = SerializeSizeMeasurements(request.SizeMeasurements);
        product.UpdatedAt = DateTime.UtcNow;

        if (request.Status == ProductStatus.Active && product.Status != ProductStatus.Active)
        {
            await ValidatePublishableAsync(product.Id, ct);
        }
        product.Status = request.Status;

        await _db.SaveChangesAsync(ct);

        return (await GetProductByIdOrSlugAsync(product.Id.ToString(), includeInactive: true, ct))!;
    }

    public async Task<ProductDto> SetProductStatusAsync(int id, ProductStatus status, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        if (status == ProductStatus.Active)
        {
            await ValidatePublishableAsync(id, ct);
        }

        product.Status = status;
        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return (await GetProductByIdOrSlugAsync(product.Id.ToString(), includeInactive: true, ct))!;
    }

    public async Task DeleteProductAsync(int id, CancellationToken ct = default)
    {
        var product = await _db.Products
            .Include(p => p.OrderItems)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        if (product.OrderItems.Any())
        {
            // Soft-archive when referenced by historical orders
            product.Status = ProductStatus.Archived;
            product.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
        else
        {
            _db.Products.Remove(product);
            await _db.SaveChangesAsync(ct);
        }
    }

    public async Task<ProductColorDto> AddColorAsync(int productId, CreateProductColorRequest request, CancellationToken ct = default)
    {
        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        if (string.IsNullOrWhiteSpace(request.ColorEn) || string.IsNullOrWhiteSpace(request.ColorAr))
            throw new CatalogException("VALIDATION_ERROR", "Color English and Arabic names are required.");

        ValidateHex(request.Hex);

        var hexUpper = request.Hex.Trim().ToUpperInvariant();
        var colorEnTrim = request.ColorEn.Trim();

        if (await _db.ProductColors.AnyAsync(pc => pc.ProductId == productId && pc.ColorEn == colorEnTrim, ct))
        {
            throw new CatalogException("DUPLICATE_COLOR", "This color name already exists for this product.");
        }

        var color = new ProductColor
        {
            ProductId = productId,
            ColorEn = colorEnTrim,
            ColorAr = request.ColorAr.Trim(),
            Hex = hexUpper,
            ImageMain = request.ImageMain?.Trim(),
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _db.ProductColors.Add(color);
        await _db.SaveChangesAsync(ct);

        return new ProductColorDto
        {
            Id = color.Id,
            ProductId = color.ProductId,
            ColorEn = color.ColorEn,
            ColorAr = color.ColorAr,
            Hex = color.Hex,
            ImageMain = color.ImageMain,
            IsActive = color.IsActive
        };
    }

    public async Task<ProductColorDto> UpdateColorAsync(int productId, int colorId, UpdateProductColorRequest request, CancellationToken ct = default)
    {
        var color = await _db.ProductColors.FirstOrDefaultAsync(pc => pc.Id == colorId && pc.ProductId == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product color not found.");

        if (string.IsNullOrWhiteSpace(request.ColorEn) || string.IsNullOrWhiteSpace(request.ColorAr))
            throw new CatalogException("VALIDATION_ERROR", "Color English and Arabic names are required.");

        ValidateHex(request.Hex);

        var colorEnTrim = request.ColorEn.Trim();
        if (colorEnTrim != color.ColorEn && await _db.ProductColors.AnyAsync(pc => pc.ProductId == productId && pc.ColorEn == colorEnTrim && pc.Id != colorId, ct))
        {
            throw new CatalogException("DUPLICATE_COLOR", "Another color with this name exists for this product.");
        }

        color.ColorEn = colorEnTrim;
        color.ColorAr = request.ColorAr.Trim();
        color.Hex = request.Hex.Trim().ToUpperInvariant();
        color.ImageMain = request.ImageMain?.Trim();
        color.IsActive = request.IsActive;

        await _db.SaveChangesAsync(ct);

        return new ProductColorDto
        {
            Id = color.Id,
            ProductId = color.ProductId,
            ColorEn = color.ColorEn,
            ColorAr = color.ColorAr,
            Hex = color.Hex,
            ImageMain = color.ImageMain,
            IsActive = color.IsActive
        };
    }

    public async Task DeleteColorAsync(int productId, int colorId, CancellationToken ct = default)
    {
        var color = await _db.ProductColors
            .Include(c => c.Variants)
            .Include(c => c.Images)
            .FirstOrDefaultAsync(c => c.Id == colorId && c.ProductId == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product color not found.");

        if (color.Variants.Any() || color.Images.Any())
        {
            throw new CatalogException("COLOR_IN_USE", "Cannot delete a color that is referenced by product variants or images. Remove variants and images first.");
        }

        _db.ProductColors.Remove(color);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<ProductVariantDto> AddVariantAsync(int productId, CreateProductVariantRequest request, CancellationToken ct = default)
    {
        if (request.StockQuantity < 0)
            throw new CatalogException("VALIDATION_ERROR", "Stock quantity cannot be negative.");

        var product = await _db.Products.FirstOrDefaultAsync(p => p.Id == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        var color = await _db.ProductColors.FirstOrDefaultAsync(c => c.Id == request.ColorId && c.ProductId == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product color not found or does not belong to this product.");

        var size = await _db.Sizes.FirstOrDefaultAsync(s => s.Id == request.SizeId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Size not found.");

        if (await _db.ProductVariants.AnyAsync(v => v.ProductId == productId && v.ColorId == request.ColorId && v.SizeId == request.SizeId, ct))
        {
            throw new CatalogException("DUPLICATE_VARIANT", "A variant with this color and size already exists for this product.");
        }

        var variant = new ProductVariant
        {
            ProductId = productId,
            ColorId = request.ColorId,
            SizeId = request.SizeId,
            StockQuantity = request.StockQuantity,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _db.ProductVariants.Add(variant);
        await _db.SaveChangesAsync(ct);

        return new ProductVariantDto
        {
            Id = variant.Id,
            ProductId = productId,
            ColorId = color.Id,
            ColorEn = color.ColorEn,
            ColorAr = color.ColorAr,
            Hex = color.Hex,
            SizeId = size.Id,
            SizeCode = size.SizeCode,
            SizeNameEn = size.SizeNameEn,
            StockQuantity = variant.StockQuantity
        };
    }

    public async Task<ProductVariantDto> UpdateVariantStockAsync(int productId, int variantId, int stockQuantity, CancellationToken ct = default)
    {
        if (stockQuantity < 0)
            throw new CatalogException("VALIDATION_ERROR", "Stock quantity cannot be negative.");

        var variant = await _db.ProductVariants
            .Include(v => v.Color)
            .Include(v => v.Size)
            .FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product variant not found.");

        variant.StockQuantity = stockQuantity;
        variant.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);

        return new ProductVariantDto
        {
            Id = variant.Id,
            ProductId = productId,
            ColorId = variant.ColorId,
            ColorEn = variant.Color.ColorEn,
            ColorAr = variant.Color.ColorAr,
            Hex = variant.Color.Hex,
            SizeId = variant.SizeId,
            SizeCode = variant.Size.SizeCode,
            SizeNameEn = variant.Size.SizeNameEn,
            StockQuantity = variant.StockQuantity
        };
    }

    public async Task DeleteVariantAsync(int productId, int variantId, CancellationToken ct = default)
    {
        var variant = await _db.ProductVariants
            .Include(v => v.OrderItems)
            .FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product variant not found.");

        if (variant.OrderItems.Any())
        {
            throw new CatalogException("VARIANT_IN_USE", "Cannot delete a variant that is linked to existing order records.");
        }

        _db.ProductVariants.Remove(variant);
        await _db.SaveChangesAsync(ct);
    }

    private async Task ValidatePublishableAsync(int productId, CancellationToken ct)
    {
        var product = await _db.Products
            .Include(p => p.Colors)
            .Include(p => p.Variants)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        if (string.IsNullOrWhiteSpace(product.NameEn) || string.IsNullOrWhiteSpace(product.NameAr))
            throw new CatalogException("CANNOT_PUBLISH", "Product must have both English and Arabic names to be published.");

        if (product.Price <= 0)
            throw new CatalogException("CANNOT_PUBLISH", "Product price must be greater than zero to be published.");

        if (!product.Colors.Any(c => c.IsActive))
            throw new CatalogException("CANNOT_PUBLISH", "Product must have at least one active color to be published.");

        if (!product.Variants.Any())
            throw new CatalogException("CANNOT_PUBLISH", "Product must have at least one variant to be published.");

        var hasValidImage = product.Images.Any(i => i.IsActive) ||
                            product.Colors.Any(c => !string.IsNullOrEmpty(c.ImageMain));

        if (!hasValidImage)
            throw new CatalogException("CANNOT_PUBLISH", "Product must have at least one valid display image to be published.");
    }

    private static string ResolvePrimaryImageUrl(Product p)
    {
        // 1. Color primary image
        var colorPrimary = p.Images.FirstOrDefault(i => i.IsActive && i.ColorId.HasValue && i.IsPrimary);
        if (colorPrimary != null) return colorPrimary.ImageUrl;

        // 2. General primary image
        var generalPrimary = p.Images.FirstOrDefault(i => i.IsActive && !i.ColorId.HasValue && i.IsPrimary);
        if (generalPrimary != null) return generalPrimary.ImageUrl;

        // 3. First available general image
        var firstGeneral = p.Images.OrderBy(i => i.DisplayOrder).FirstOrDefault(i => i.IsActive);
        if (firstGeneral != null) return firstGeneral.ImageUrl;

        // 4. Color main image if set
        var colorMain = p.Colors.FirstOrDefault(c => !string.IsNullOrEmpty(c.ImageMain))?.ImageMain;
        if (colorMain != null) return colorMain;

        return "/images/placeholder.jpg";
    }

    private static ProductDto MapToDetailDto(Product p)
    {
        var totalStock = p.Variants.Sum(v => v.StockQuantity);
        var primaryImage = ResolvePrimaryImageUrl(p);

        return new ProductDto
        {
            Id = p.Id,
            CategoryId = p.CategoryId,
            CategoryNameEn = p.Category?.NameEn ?? string.Empty,
            CategoryNameAr = p.Category?.NameAr ?? string.Empty,
            Slug = p.Slug,
            NameEn = p.NameEn,
            NameAr = p.NameAr,
            ShortDescriptionEn = p.ShortDescriptionEn,
            ShortDescriptionAr = p.ShortDescriptionAr,
            DescriptionEn = p.DescriptionEn,
            DescriptionAr = p.DescriptionAr,
            Price = p.Price,
            CompareAtPrice = p.CompareAtPrice,
            MaterialEn = p.MaterialEn,
            MaterialAr = p.MaterialAr,
            IsNew = p.IsNew,
            IsBestSeller = p.IsBestSeller,
            IsFeatured = p.IsFeatured,
            SizeChartEnabled = p.SizeChartEnabled,
            Status = p.Status.ToString().ToLowerInvariant(),
            CreatedAt = p.CreatedAt,
            UpdatedAt = p.UpdatedAt,
            PrimaryImageUrl = primaryImage,
            TotalStock = totalStock,
            Colors = p.Colors.Where(c => c.IsActive).Select(c => new ProductColorDto
            {
                Id = c.Id,
                ProductId = c.ProductId,
                ColorEn = c.ColorEn,
                ColorAr = c.ColorAr,
                Hex = c.Hex,
                ImageMain = c.ImageMain,
                IsActive = c.IsActive
            }).ToList(),
            Variants = p.Variants.Select(v => new ProductVariantDto
            {
                Id = v.Id,
                ProductId = v.ProductId,
                ColorId = v.ColorId,
                ColorEn = v.Color?.ColorEn ?? string.Empty,
                ColorAr = v.Color?.ColorAr ?? string.Empty,
                Hex = v.Color?.Hex ?? string.Empty,
                SizeId = v.SizeId,
                SizeCode = v.Size?.SizeCode ?? string.Empty,
                SizeNameEn = v.Size?.SizeNameEn ?? string.Empty,
                StockQuantity = v.StockQuantity
            }).ToList(),
            Images = p.Images.Where(i => i.IsActive).OrderBy(i => i.DisplayOrder).Select(i => new ProductImageDto
            {
                Id = i.Id,
                ProductId = i.ProductId,
                ColorId = i.ColorId,
                ImageUrl = i.ImageUrl,
                IsPrimary = i.IsPrimary,
                DisplayOrder = i.DisplayOrder,
                IsActive = i.IsActive
            }).ToList(),
            SizeMeasurements = DeserializeSizeMeasurements(p.SizeMeasurementsJson)
        };
    }

    private static void ValidateProductRequest(string nameEn, string nameAr, decimal price, decimal? compareAtPrice)
    {
        if (string.IsNullOrWhiteSpace(nameEn))
            throw new CatalogException("VALIDATION_ERROR", "Product English name is required.");
        if (string.IsNullOrWhiteSpace(nameAr))
            throw new CatalogException("VALIDATION_ERROR", "Product Arabic name is required.");
        if (price < 0)
            throw new CatalogException("VALIDATION_ERROR", "Price cannot be negative.");
        if (compareAtPrice.HasValue && compareAtPrice.Value <= price)
            throw new CatalogException("VALIDATION_ERROR", "Compare-at price must be greater than original price if specified.");
    }

    private static void ValidateHex(string hex)
    {
        if (string.IsNullOrWhiteSpace(hex) || !HexRegex.IsMatch(hex.Trim()))
        {
            throw new CatalogException("VALIDATION_ERROR", "Hex color must be in the format '#RRGGBB' (e.g. #FFFFFF).");
        }
    }

    private static string SerializeSizeMeasurements(List<ProductSizeMeasurementDto>? measurements)
    {
        if (measurements == null || measurements.Count == 0) return "[]";
        var cleaned = measurements
            .Where(m => !string.IsNullOrWhiteSpace(m.NameEn) || !string.IsNullOrWhiteSpace(m.NameAr))
            .Select(m => new ProductSizeMeasurementDto
            {
                Size = (m.Size ?? string.Empty).Trim(),
                NameEn = (m.NameEn ?? string.Empty).Trim(),
                NameAr = (m.NameAr ?? string.Empty).Trim(),
                Value = (m.Value ?? string.Empty).Trim()
            })
            .ToList();
        return JsonSerializer.Serialize(cleaned);
    }

    private static List<ProductSizeMeasurementDto> DeserializeSizeMeasurements(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return new List<ProductSizeMeasurementDto>();
        try
        {
            return JsonSerializer.Deserialize<List<ProductSizeMeasurementDto>>(json) ?? new List<ProductSizeMeasurementDto>();
        }
        catch
        {
            return new List<ProductSizeMeasurementDto>();
        }
    }

    private static string GenerateSlug(string text)
    {
        var str = text.ToLowerInvariant().Trim();
        str = Regex.Replace(str, @"[^a-z0-9\s-]", "");
        str = Regex.Replace(str, @"\s+", "-").Trim('-');
        return string.IsNullOrEmpty(str) ? "product" : str[..Math.Min(200, str.Length)];
    }
}
