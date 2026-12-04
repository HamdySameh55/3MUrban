using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Carts.DTOs;
using ThreeMUrban.Application.Carts.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Carts;

public class CartService : ICartService
{
    private readonly AppDbContext _db;

    public CartService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<CartDto> GetCartAsync(int userId, CancellationToken ct = default)
    {
        var cart = await GetOrCreateUserCartAsync(userId, ct);
        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task<CartDto> AddItemAsync(int userId, AddCartItemRequest request, CancellationToken ct = default)
    {
        if (request.Quantity <= 0 || request.Quantity > 10)
            throw new CatalogException("INVALID_QUANTITY", "Item quantity must be between 1 and 10.");

        var variant = await _db.ProductVariants
            .Include(v => v.Product).ThenInclude(p => p.Images)
            .Include(v => v.Color)
            .Include(v => v.Size)
            .FirstOrDefaultAsync(v => v.Id == request.VariantId && v.ProductId == request.ProductId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product variant not found.");

        if (variant.Product.Status != ProductStatus.Active)
            throw new CatalogException("PRODUCT_INACTIVE", "Cannot add an inactive product to cart.");

        if (variant.StockQuantity < request.Quantity)
            throw new CatalogException("INSUFFICIENT_STOCK", $"Only {variant.StockQuantity} items in stock.");

        var cart = await GetOrCreateUserCartAsync(userId, ct);

        var existingItem = cart.Items.FirstOrDefault(ci => ci.VariantId == request.VariantId);
        if (existingItem != null)
        {
            var newQty = existingItem.Quantity + request.Quantity;
            if (newQty > 10)
                throw new CatalogException("MAX_QUANTITY_EXCEEDED", "Maximum 10 items per product variant allowed in cart.");

            if (newQty > variant.StockQuantity)
                throw new CatalogException("INSUFFICIENT_STOCK", $"Cannot add more. Available stock is {variant.StockQuantity}.");

            existingItem.Quantity = newQty;
            existingItem.PriceSnapshot = variant.Product.Price;
            existingItem.LastModifiedAt = DateTime.UtcNow;
        }
        else
        {
            var primaryImage = ResolvePrimaryImage(variant.Product, variant.ColorId);

            var newItem = new CartItem
            {
                CartId = cart.Id,
                ProductId = variant.ProductId,
                VariantId = variant.Id,
                Quantity = request.Quantity,
                PriceSnapshot = variant.Product.Price,
                SizeSnapshot = variant.Size?.SizeCode,
                ColorEnSnapshot = variant.Color?.ColorEn,
                ColorArSnapshot = variant.Color?.ColorAr,
                HexSnapshot = variant.Color?.Hex,
                ImageSnapshot = primaryImage,
                CreatedAt = DateTime.UtcNow,
                LastModifiedAt = DateTime.UtcNow
            };
            cart.Items.Add(newItem);
        }

        cart.LastModifiedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task<CartDto> UpdateItemQuantityAsync(int userId, int cartItemId, int quantity, CancellationToken ct = default)
    {
        if (quantity <= 0 || quantity > 10)
            throw new CatalogException("INVALID_QUANTITY", "Item quantity must be between 1 and 10.");

        var cart = await GetOrCreateUserCartAsync(userId, ct);
        var item = cart.Items.FirstOrDefault(i => i.Id == cartItemId)
            ?? throw new CatalogException("NOT_FOUND", "Cart item not found.");

        var variant = await _db.ProductVariants.FirstOrDefaultAsync(v => v.Id == item.VariantId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Product variant no longer exists.");

        if (quantity > variant.StockQuantity)
            throw new CatalogException("INSUFFICIENT_STOCK", $"Only {variant.StockQuantity} items in stock.");

        item.Quantity = quantity;
        item.LastModifiedAt = DateTime.UtcNow;
        cart.LastModifiedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task<CartDto> RemoveItemAsync(int userId, int cartItemId, CancellationToken ct = default)
    {
        var cart = await GetOrCreateUserCartAsync(userId, ct);
        var item = cart.Items.FirstOrDefault(i => i.Id == cartItemId);
        if (item != null)
        {
            _db.CartItems.Remove(item);
            cart.LastModifiedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }

        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task ClearCartAsync(int userId, CancellationToken ct = default)
    {
        var cart = await GetOrCreateUserCartAsync(userId, ct);
        _db.CartItems.RemoveRange(cart.Items);
        cart.LastModifiedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    public async Task<CartDto> MergeGuestCartAsync(int userId, MergeCartRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.MergeOperationId))
            throw new CatalogException("INVALID_OPERATION", "MergeOperationId is required.");

        var operationId = request.MergeOperationId.Trim();
        var fingerprint = ComputeFingerprint(request.Items ?? new());

        // Check idempotency
        var existingOp = await _db.CartMergeOperations
            .FirstOrDefaultAsync(op => op.UserId == userId && op.MergeOperationId == operationId, ct);

        if (existingOp != null)
        {
            if (existingOp.RequestFingerprint == fingerprint)
            {
                // Idempotent retry: return current cart
                return await GetCartAsync(userId, ct);
            }
            throw new CatalogException("CONFLICTING_FINGERPRINT", "MergeOperationId already used with different cart items.");
        }

        var cart = await GetOrCreateUserCartAsync(userId, ct);

        if (request.Items != null && request.Items.Any())
        {
            var variantIds = request.Items.Select(i => i.VariantId).Distinct().ToList();
            var variants = await _db.ProductVariants
                .Include(v => v.Product).ThenInclude(p => p.Images)
                .Include(v => v.Color)
                .Include(v => v.Size)
                .Where(v => variantIds.Contains(v.Id))
                .ToDictionaryAsync(v => v.Id, ct);

            foreach (var guestItem in request.Items)
            {
                if (!variants.TryGetValue(guestItem.VariantId, out var variant))
                    continue;

                if (variant.Product.Status != ProductStatus.Active || variant.StockQuantity <= 0)
                    continue;

                var existingItem = cart.Items.FirstOrDefault(ci => ci.VariantId == guestItem.VariantId);
                var validQuantity = Math.Clamp(guestItem.Quantity, 1, 10);

                if (existingItem != null)
                {
                    var newQty = Math.Min(10, Math.Min(variant.StockQuantity, existingItem.Quantity + validQuantity));
                    existingItem.Quantity = newQty;
                    existingItem.PriceSnapshot = variant.Product.Price;
                    existingItem.LastModifiedAt = DateTime.UtcNow;
                }
                else
                {
                    var qty = Math.Min(validQuantity, variant.StockQuantity);
                    var primaryImage = ResolvePrimaryImage(variant.Product, variant.ColorId);

                    cart.Items.Add(new CartItem
                    {
                        CartId = cart.Id,
                        ProductId = variant.ProductId,
                        VariantId = variant.Id,
                        Quantity = qty,
                        PriceSnapshot = variant.Product.Price,
                        SizeSnapshot = variant.Size?.SizeCode,
                        ColorEnSnapshot = variant.Color?.ColorEn,
                        ColorArSnapshot = variant.Color?.ColorAr,
                        HexSnapshot = variant.Color?.Hex,
                        ImageSnapshot = primaryImage,
                        CreatedAt = DateTime.UtcNow,
                        LastModifiedAt = DateTime.UtcNow
                    });
                }
            }
        }

        // Record merge operation
        var mergeRecord = new CartMergeOperation
        {
            UserId = userId,
            MergeOperationId = operationId,
            RequestFingerprint = fingerprint,
            Status = "completed",
            CreatedAt = DateTime.UtcNow,
            CompletedAt = DateTime.UtcNow
        };
        _db.CartMergeOperations.Add(mergeRecord);

        cart.LastModifiedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        return await BuildCartDtoAsync(cart, ct);
    }

    public async Task<GuestCartValidationResultDto> ValidateGuestCartAsync(ValidateGuestCartRequest request, CancellationToken ct = default)
    {
        var result = new GuestCartValidationResultDto();
        var threshold = await GetFreeShippingThresholdAsync(ct);
        result.FreeShippingThreshold = threshold;

        if (request.Items == null || !request.Items.Any())
            return result;

        var variantIds = request.Items.Select(i => i.VariantId).Distinct().ToList();
        var variants = await _db.ProductVariants
            .Include(v => v.Product).ThenInclude(p => p.Images)
            .Include(v => v.Color)
            .Include(v => v.Size)
            .Where(v => variantIds.Contains(v.Id))
            .ToDictionaryAsync(v => v.Id, ct);

        foreach (var reqItem in request.Items)
        {
            if (!variants.TryGetValue(reqItem.VariantId, out var variant))
            {
                result.Warnings.Add($"Item with variant #{reqItem.VariantId} is no longer available.");
                continue;
            }

            if (variant.Product.Status != ProductStatus.Active)
            {
                result.Warnings.Add($"'{variant.Product.NameEn}' is no longer active.");
                continue;
            }

            var inStock = variant.StockQuantity > 0;
            var availableQty = Math.Clamp(reqItem.Quantity, 1, Math.Min(10, Math.Max(0, variant.StockQuantity)));

            if (variant.StockQuantity < reqItem.Quantity)
            {
                result.Warnings.Add($"Quantity for '{variant.Product.NameEn}' ({variant.Size?.SizeCode}) adjusted to available stock ({variant.StockQuantity}).");
            }

            var primaryImage = ResolvePrimaryImage(variant.Product, variant.ColorId);

            var itemDto = new CartItemDto
            {
                Id = 0,
                ProductId = variant.ProductId,
                ProductNameEn = variant.Product.NameEn,
                ProductNameAr = variant.Product.NameAr,
                ProductSlug = variant.Product.Slug,
                VariantId = variant.Id,
                Quantity = availableQty,
                Price = variant.Product.Price,
                PriceSnapshot = variant.Product.Price,
                Size = variant.Size?.SizeCode,
                ColorEn = variant.Color?.ColorEn,
                ColorAr = variant.Color?.ColorAr,
                Hex = variant.Color?.Hex,
                ImageUrl = primaryImage,
                AvailableStock = variant.StockQuantity,
                InStock = inStock
            };

            result.Items.Add(itemDto);
        }

        result.TotalItems = result.Items.Sum(i => i.Quantity);
        result.Subtotal = result.Items.Sum(i => i.LineTotal);
        result.QualifiesForFreeShipping = result.Subtotal >= threshold;
        result.AmountNeededForFreeShipping = result.QualifiesForFreeShipping ? 0 : threshold - result.Subtotal;

        return result;
    }

    private async Task<ThreeMUrban.Core.Entities.Cart> GetOrCreateUserCartAsync(int userId, CancellationToken ct)
    {
        var cart = await _db.Carts
            .Include(c => c.Items).ThenInclude(i => i.Variant).ThenInclude(v => v.Size)
            .Include(c => c.Items).ThenInclude(i => i.Variant).ThenInclude(v => v.Color)
            .Include(c => c.Items).ThenInclude(i => i.Product).ThenInclude(p => p.Images)
            .FirstOrDefaultAsync(c => c.UserId == userId, ct);

        if (cart == null)
        {
            cart = new ThreeMUrban.Core.Entities.Cart
            {
                UserId = userId,
                CreatedAt = DateTime.UtcNow,
                LastModifiedAt = DateTime.UtcNow
            };
            _db.Carts.Add(cart);
            await _db.SaveChangesAsync(ct);
        }

        return cart;
    }

    private async Task<CartDto> BuildCartDtoAsync(ThreeMUrban.Core.Entities.Cart cart, CancellationToken ct)
    {
        var threshold = await GetFreeShippingThresholdAsync(ct);

        var items = cart.Items.Select(ci =>
        {
            var product = ci.Product;
            var variant = ci.Variant;
            var currentPrice = product?.Price ?? ci.PriceSnapshot;
            var inStock = variant != null && variant.StockQuantity > 0;
            var availableStock = variant?.StockQuantity ?? 0;

            return new CartItemDto
            {
                Id = ci.Id,
                ProductId = ci.ProductId,
                ProductNameEn = product?.NameEn ?? string.Empty,
                ProductNameAr = product?.NameAr ?? string.Empty,
                ProductSlug = product?.Slug ?? string.Empty,
                VariantId = ci.VariantId,
                Quantity = ci.Quantity,
                Price = currentPrice,
                PriceSnapshot = ci.PriceSnapshot,
                Size = ci.SizeSnapshot ?? variant?.Size?.SizeCode,
                ColorEn = ci.ColorEnSnapshot ?? variant?.Color?.ColorEn,
                ColorAr = ci.ColorArSnapshot ?? variant?.Color?.ColorAr,
                Hex = ci.HexSnapshot ?? variant?.Color?.Hex,
                ImageUrl = ci.ImageSnapshot,
                AvailableStock = availableStock,
                InStock = inStock
            };
        }).ToList();

        var subtotal = items.Sum(i => i.LineTotal);
        var qualifies = subtotal >= threshold;

        return new CartDto
        {
            Id = cart.Id,
            UserId = cart.UserId,
            Items = items,
            TotalItems = items.Sum(i => i.Quantity),
            Subtotal = subtotal,
            FreeShippingThreshold = threshold,
            QualifiesForFreeShipping = qualifies,
            AmountNeededForFreeShipping = qualifies ? 0 : threshold - subtotal
        };
    }

    private async Task<decimal> GetFreeShippingThresholdAsync(CancellationToken ct)
    {
        var setting = await _db.StoreSettings.FirstOrDefaultAsync(s => s.Key == "FreeShippingThreshold", ct);
        if (setting == null || !decimal.TryParse(setting.ValueEn, out var val))
            throw new CatalogException("SETTING_MISSING", "FreeShippingThreshold store setting is not configured.");
        return val;
    }

    private static string? ResolvePrimaryImage(Product product, int? colorId)
    {
        if (colorId.HasValue)
        {
            var colorPrimary = product.Images.FirstOrDefault(i => i.IsActive && i.ColorId == colorId && i.IsPrimary);
            if (colorPrimary != null) return colorPrimary.ImageUrl;
        }

        var genPrimary = product.Images.FirstOrDefault(i => i.IsActive && !i.ColorId.HasValue && i.IsPrimary);
        if (genPrimary != null) return genPrimary.ImageUrl;

        var first = product.Images.OrderBy(i => i.DisplayOrder).FirstOrDefault(i => i.IsActive);
        if (first != null) return first.ImageUrl;

        return "/images/placeholder.jpg";
    }

    private static string ComputeFingerprint(List<GuestCartItemDto> items)
    {
        var raw = string.Join(";", items.OrderBy(i => i.VariantId).Select(i => $"{i.ProductId}:{i.VariantId}:{i.Quantity}"));
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(raw));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
