using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Catalog.Interfaces;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Catalog;

public class ProductImageService : IProductImageService
{
    private readonly AppDbContext _db;
    private readonly IImageStorageService _storageService;

    public ProductImageService(AppDbContext db, IImageStorageService storageService)
    {
        _db = db;
        _storageService = storageService;
    }

    public async Task<ProductImageDto> UploadImageAsync(
        int productId,
        Stream stream,
        string fileName,
        string contentType,
        int? colorId,
        bool isPrimary,
        int displayOrder,
        CancellationToken ct = default)
    {
        var product = await _db.Products
            .Include(p => p.Colors)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        ProductColor? color = null;
        if (colorId.HasValue)
        {
            color = product.Colors.FirstOrDefault(c => c.Id == colorId.Value)
                ?? throw new CatalogException("NOT_FOUND", "Product color not found or does not belong to this product.");
        }

        // Save file to storage
        var (storageKey, imageUrl) = await _storageService.SaveImageAsync(stream, fileName, contentType, ct);

        // If this is set as primary, unset any existing primary in the same scope
        if (isPrimary)
        {
            UnsetExistingPrimary(product, colorId);
        }
        else
        {
            // If this is the FIRST image in this scope, make it primary automatically
            var hasExistingInScope = product.Images.Any(i => i.IsActive && i.ColorId == colorId);
            if (!hasExistingInScope)
            {
                isPrimary = true;
            }
        }

        var productImage = new ProductImage
        {
            ProductId = productId,
            ColorId = colorId,
            ImageUrl = imageUrl,
            StorageKey = storageKey,
            IsPrimary = isPrimary,
            DisplayOrder = displayOrder,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        _db.ProductImages.Add(productImage);

        // If color exists and its ImageMain is empty, update it
        if (color != null && (string.IsNullOrEmpty(color.ImageMain) || isPrimary))
        {
            color.ImageMain = imageUrl;
        }

        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return new ProductImageDto
        {
            Id = productImage.Id,
            ProductId = productImage.ProductId,
            ColorId = productImage.ColorId,
            ImageUrl = productImage.ImageUrl,
            IsPrimary = productImage.IsPrimary,
            DisplayOrder = productImage.DisplayOrder,
            IsActive = productImage.IsActive
        };
    }

    public async Task<ProductImageDto> SetPrimaryAsync(int productId, int imageId, CancellationToken ct = default)
    {
        var product = await _db.Products
            .Include(p => p.Colors)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        var targetImage = product.Images.FirstOrDefault(i => i.Id == imageId && i.IsActive)
            ?? throw new CatalogException("NOT_FOUND", "Product image not found.");

        UnsetExistingPrimary(product, targetImage.ColorId);
        targetImage.IsPrimary = true;

        if (targetImage.ColorId.HasValue)
        {
            var color = product.Colors.FirstOrDefault(c => c.Id == targetImage.ColorId.Value);
            if (color != null)
            {
                color.ImageMain = targetImage.ImageUrl;
            }
        }

        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return new ProductImageDto
        {
            Id = targetImage.Id,
            ProductId = targetImage.ProductId,
            ColorId = targetImage.ColorId,
            ImageUrl = targetImage.ImageUrl,
            IsPrimary = targetImage.IsPrimary,
            DisplayOrder = targetImage.DisplayOrder,
            IsActive = targetImage.IsActive
        };
    }

    public async Task ReorderImagesAsync(int productId, List<ReorderImageItemRequest> items, CancellationToken ct = default)
    {
        var product = await _db.Products
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        var imageMap = product.Images.ToDictionary(i => i.Id);

        foreach (var item in items)
        {
            if (imageMap.TryGetValue(item.ImageId, out var img))
            {
                img.DisplayOrder = item.DisplayOrder;
            }
        }

        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    public async Task DeleteImageAsync(int productId, int imageId, CancellationToken ct = default)
    {
        var product = await _db.Products
            .Include(p => p.Colors)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        var targetImage = product.Images.FirstOrDefault(i => i.Id == imageId)
            ?? throw new CatalogException("NOT_FOUND", "Product image not found.");

        // Rule: If product is Active, cannot delete last image if it would leave the product with no display image
        if (product.Status == ProductStatus.Active)
        {
            var remainingActiveImages = product.Images.Count(i => i.Id != imageId && i.IsActive);
            var hasColorImages = product.Colors.Any(c => !string.IsNullOrEmpty(c.ImageMain) && c.ImageMain != targetImage.ImageUrl);

            if (remainingActiveImages == 0 && !hasColorImages)
            {
                throw new CatalogException("CANNOT_DELETE_LAST_IMAGE", "Cannot delete the last image of an active product. Deactivate product first or upload a replacement.");
            }
        }

        var wasPrimary = targetImage.IsPrimary;
        var colorId = targetImage.ColorId;
        var storageKey = targetImage.StorageKey;

        _db.ProductImages.Remove(targetImage);

        // If it was primary, promote another image in the same scope to primary
        if (wasPrimary)
        {
            var nextPrimary = product.Images
                .Where(i => i.Id != imageId && i.IsActive && i.ColorId == colorId)
                .OrderBy(i => i.DisplayOrder)
                .FirstOrDefault();

            if (nextPrimary != null)
            {
                nextPrimary.IsPrimary = true;
                if (colorId.HasValue)
                {
                    var color = product.Colors.FirstOrDefault(c => c.Id == colorId.Value);
                    if (color != null)
                    {
                        color.ImageMain = nextPrimary.ImageUrl;
                    }
                }
            }
        }

        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        // Delete physical file from storage
        await _storageService.DeleteImageAsync(storageKey, ct);
    }

    private static void UnsetExistingPrimary(Product product, int? colorId)
    {
        foreach (var img in product.Images.Where(i => i.ColorId == colorId && i.IsPrimary))
        {
            img.IsPrimary = false;
        }
    }
}
