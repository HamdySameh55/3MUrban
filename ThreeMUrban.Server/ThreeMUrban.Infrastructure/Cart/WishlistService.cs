using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Carts.DTOs;
using ThreeMUrban.Application.Carts.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Carts;

public class WishlistService : IWishlistService
{
    private readonly AppDbContext _db;

    public WishlistService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<WishlistItemDto>> GetWishlistAsync(int userId, CancellationToken ct = default)
    {
        var items = await _db.WishlistItems
            .AsNoTracking()
            .Include(w => w.Product).ThenInclude(p => p.Images)
            .Include(w => w.Product).ThenInclude(p => p.Variants)
            .Where(w => w.UserId == userId)
            .OrderByDescending(w => w.CreatedAt)
            .ToListAsync(ct);

        return items.Select(w =>
        {
            var p = w.Product;
            var primaryImage = p.Images.FirstOrDefault(i => i.IsActive && i.IsPrimary)?.ImageUrl
                ?? p.Images.OrderBy(i => i.DisplayOrder).FirstOrDefault(i => i.IsActive)?.ImageUrl
                ?? "/images/placeholder.jpg";

            var inStock = p.Variants.Any(v => v.StockQuantity > 0);

            return new WishlistItemDto
            {
                Id = w.Id,
                ProductId = w.ProductId,
                ProductNameEn = p.NameEn,
                ProductNameAr = p.NameAr,
                ProductSlug = p.Slug,
                Price = p.Price,
                CompareAtPrice = p.CompareAtPrice,
                PrimaryImageUrl = primaryImage,
                InStock = inStock,
                CreatedAt = w.CreatedAt
            };
        }).ToList();
    }

    public async Task<WishlistItemDto> AddToWishlistAsync(int userId, int productId, CancellationToken ct = default)
    {
        var product = await _db.Products
            .Include(p => p.Images)
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == productId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product not found.");

        if (product.Status != ProductStatus.Active)
            throw new CatalogException("PRODUCT_INACTIVE", "Cannot add an inactive product to wishlist.");

        var existing = await _db.WishlistItems.FirstOrDefaultAsync(w => w.UserId == userId && w.ProductId == productId, ct);
        if (existing != null)
        {
            var primaryImageExisting = product.Images.FirstOrDefault(i => i.IsActive && i.IsPrimary)?.ImageUrl
                ?? product.Images.OrderBy(i => i.DisplayOrder).FirstOrDefault(i => i.IsActive)?.ImageUrl
                ?? "/images/placeholder.jpg";

            return new WishlistItemDto
            {
                Id = existing.Id,
                ProductId = existing.ProductId,
                ProductNameEn = product.NameEn,
                ProductNameAr = product.NameAr,
                ProductSlug = product.Slug,
                Price = product.Price,
                CompareAtPrice = product.CompareAtPrice,
                PrimaryImageUrl = primaryImageExisting,
                InStock = product.Variants.Any(v => v.StockQuantity > 0),
                CreatedAt = existing.CreatedAt
            };
        }

        var item = new WishlistItem
        {
            UserId = userId,
            ProductId = productId,
            CreatedAt = DateTime.UtcNow
        };

        _db.WishlistItems.Add(item);
        await _db.SaveChangesAsync(ct);

        var primaryImage = product.Images.FirstOrDefault(i => i.IsActive && i.IsPrimary)?.ImageUrl
            ?? product.Images.OrderBy(i => i.DisplayOrder).FirstOrDefault(i => i.IsActive)?.ImageUrl
            ?? "/images/placeholder.jpg";

        return new WishlistItemDto
        {
            Id = item.Id,
            ProductId = item.ProductId,
            ProductNameEn = product.NameEn,
            ProductNameAr = product.NameAr,
            ProductSlug = product.Slug,
            Price = product.Price,
            CompareAtPrice = product.CompareAtPrice,
            PrimaryImageUrl = primaryImage,
            InStock = product.Variants.Any(v => v.StockQuantity > 0),
            CreatedAt = item.CreatedAt
        };
    }

    public async Task RemoveFromWishlistAsync(int userId, int productId, CancellationToken ct = default)
    {
        var existing = await _db.WishlistItems.FirstOrDefaultAsync(w => w.UserId == userId && w.ProductId == productId, ct);
        if (existing != null)
        {
            _db.WishlistItems.Remove(existing);
            await _db.SaveChangesAsync(ct);
        }
    }
}
