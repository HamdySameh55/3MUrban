using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Logging;
using ThreeMUrban.Application.Carts.DTOs;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Orders.DTOs;
using ThreeMUrban.Application.Orders.Interfaces;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Orders;

public class OrderService : IOrderService
{
    private readonly AppDbContext _db;
    private readonly IOrderNotificationService _orderNotifications;
    private readonly ILogger<OrderService> _logger;

    public OrderService(
        AppDbContext db,
        IOrderNotificationService orderNotifications,
        ILogger<OrderService> logger)
    {
        _db = db;
        _orderNotifications = orderNotifications;
        _logger = logger;
    }

    public async Task<OrderDto> CreateCustomerOrderAsync(int userId, CheckoutRequest request, CancellationToken ct = default)
    {
        ValidateAddressAndCustomer(request);

        var isRelational = _db.Database.ProviderName != "Microsoft.EntityFrameworkCore.InMemory";
        IDbContextTransaction? transaction = null;
        if (isRelational)
            transaction = await _db.Database.BeginTransactionAsync(ct);

        OrderDto dto;
        try
        {
        var cart = await _db.Carts
            .Include(c => c.Items).ThenInclude(i => i.Variant).ThenInclude(v => v.Color)
            .Include(c => c.Items).ThenInclude(i => i.Variant).ThenInclude(v => v.Size)
            .Include(c => c.Items).ThenInclude(i => i.Product).ThenInclude(p => p.Images)
            .FirstOrDefaultAsync(c => c.UserId == userId, ct)
            ?? throw new CatalogException("EMPTY_CART", "Cart not found.");

        if (!cart.Items.Any())
            throw new CatalogException("EMPTY_CART", "Cart is empty.");

        // Shipping is pending: no automatic fee. The store contacts the customer on
        // WhatsApp to confirm the order and agree on shipping cost. Not treated as free.
        const string shippingMethodCode = "pending";

        var itemsToOrder = new List<(CartItem item, ProductVariant variant)>();
        foreach (var item in cart.Items)
        {
            var variant = item.Variant;
            if (variant == null || variant.Product.Status != ProductStatus.Active)
                throw new CatalogException("PRODUCT_UNAVAILABLE", $"Product '{item.Product?.NameEn}' is no longer active.");

            itemsToOrder.Add((item, variant));
        }

        // Atomic, concurrency-safe stock deduction (no reservation system in v1).
        // Uses a conditional UPDATE on relational providers (SQL Server) to prevent
        // overselling under concurrency; falls back to tracked decrement on InMemory (tests).
        foreach (var (cartItem, variant) in itemsToOrder)
        {
            if (_db.Database.ProviderName != "Microsoft.EntityFrameworkCore.InMemory")
            {
                var affected = await _db.Database.ExecuteSqlRawAsync(
                    "UPDATE ProductVariants SET StockQuantity = StockQuantity - {0} WHERE Id = {1} AND StockQuantity >= {0}",
                    new object[] { cartItem.Quantity, variant.Id },
                    ct);
                if (affected == 0)
                    throw new CatalogException("INSUFFICIENT_STOCK", $"Insufficient stock for '{variant.Product?.NameEn}'. Available: {variant.StockQuantity}.");
                variant.StockQuantity -= cartItem.Quantity;
                _db.Entry(variant).State = EntityState.Unchanged;
            }
            else
            {
                if (variant.StockQuantity < cartItem.Quantity)
                    throw new CatalogException("INSUFFICIENT_STOCK", $"Insufficient stock for '{variant.Product?.NameEn}'. Available: {variant.StockQuantity}.");
                variant.StockQuantity -= cartItem.Quantity;
            }
        }

        var subtotal = itemsToOrder.Sum(x => x.item.Product.Price * x.item.Quantity);
        // Shipping is pending; total currently reflects subtotal only (not confirmed final).
        var total = subtotal;

        var order = new Order
        {
            UserId = userId,
            IsGuest = false,
            GuestAccessTokenHash = null,
            CustomerName = request.CustomerName.Trim(),
            CustomerEmail = request.CustomerEmail.Trim().ToLowerInvariant(),
            Phone = request.Phone.Trim(),
            Subtotal = subtotal,
            Shipping = 0m,
            Discount = 0m,
            Total = total,
            PaymentMethod = "cod",
            PaymentStatus = PaymentStatus.Pending,
            Status = OrderStatus.Pending,
            ShippingMethod = shippingMethodCode,
            ShippingCost = 0m,
            OrderDate = DateTime.UtcNow,
            ShippingAddressLine1 = request.ShippingAddressLine1.Trim(),
            ShippingAddressLine2 = request.ShippingAddressLine2?.Trim(),
            ShippingAddressGovernorate = request.ShippingAddressGovernorate?.Trim(),
            ShippingAddressCity = request.ShippingAddressCity.Trim(),
            ShippingAddressCountry = "Egypt",
            ShippingAddressPostalCode = request.ShippingAddressPostalCode?.Trim(),
            Notes = request.Notes?.Trim()
        };

        foreach (var (cartItem, variant) in itemsToOrder)
        {
            var product = variant.Product;
            var hex = !string.IsNullOrWhiteSpace(variant.Color?.Hex) ? variant.Color.Hex : "#000000";
            var primaryImage = ResolvePrimaryImage(product, variant.ColorId);

            order.Items.Add(new OrderItem
            {
                ProductId = variant.ProductId,
                VariantId = variant.Id,
                ProductPriceSnapshot = product.Price,
                Quantity = cartItem.Quantity,
                SizeSnapshot = variant.Size?.SizeCode ?? "One Size",
                ColorEnSnapshot = variant.Color?.ColorEn ?? "Default",
                ColorArSnapshot = variant.Color?.ColorAr ?? "افتراضي",
                HexSnapshot = hex,
                ImageSnapshot = primaryImage,
                ProductNameEnSnapshot = product.NameEn,
                ProductNameArSnapshot = product.NameAr,
                CreatedAt = DateTime.UtcNow
            });
        }

        order.StatusHistory.Add(new OrderStatusHistory
        {
            Status = OrderStatus.Pending,
            ChangedBy = "Customer",
            ChangedAt = DateTime.UtcNow,
            ChangeNotes = "Order placed via checkout."
        });

        _db.Orders.Add(order);

        // Clear cart
        _db.CartItems.RemoveRange(cart.Items);
        cart.LastModifiedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        if (transaction != null) await transaction.CommitAsync(ct);

        dto = MapToOrderDto(order);
        }
        catch
        {
            if (transaction != null) await transaction.RollbackAsync(ct);
            throw;
        }

        await NotifyOrderCreatedSafelyAsync(dto);
        return dto;
    }

    public async Task<OrderDto> CreateGuestOrderAsync(CheckoutRequest request, CancellationToken ct = default)
    {
        ValidateAddressAndCustomer(request);

        if (request.Items == null || !request.Items.Any())
            throw new CatalogException("EMPTY_CART", "Guest order must contain at least one item.");

        var isRelational = _db.Database.ProviderName != "Microsoft.EntityFrameworkCore.InMemory";
        IDbContextTransaction? transaction = null;
        if (isRelational)
            transaction = await _db.Database.BeginTransactionAsync(ct);

        OrderDto dto;
        try
        {
        var variantIds = request.Items.Select(i => i.VariantId).Distinct().ToList();
        var variants = await _db.ProductVariants
            .Include(v => v.Product).ThenInclude(p => p.Images)
            .Include(v => v.Color)
            .Include(v => v.Size)
            .Where(v => variantIds.Contains(v.Id))
            .ToDictionaryAsync(v => v.Id, ct);

        var itemsToOrder = new List<(GuestCartItemDto item, ProductVariant variant)>();
        foreach (var item in request.Items)
        {
            if (!variants.TryGetValue(item.VariantId, out var variant))
                throw new CatalogException("NOT_FOUND", $"Product variant #{item.VariantId} not found.");

            if (variant.Product.Status != ProductStatus.Active)
                throw new CatalogException("PRODUCT_UNAVAILABLE", $"Product '{variant.Product.NameEn}' is not active.");

            if (item.Quantity <= 0 || item.Quantity > 10)
                throw new CatalogException("INVALID_QUANTITY", "Item quantity must be between 1 and 10.");

            itemsToOrder.Add((item, variant));
        }

        // Shipping is pending: no automatic fee. The store contacts the customer on
        // WhatsApp to confirm the order and agree on shipping cost. Not treated as free.
        const string shippingMethodCode = "pending";

        var subtotal = itemsToOrder.Sum(x => x.variant.Product.Price * x.item.Quantity);
        // Shipping is pending; total currently reflects subtotal only (not confirmed final).
        var total = subtotal;

        // Atomic, concurrency-safe stock deduction (no reservation system in v1).
        foreach (var (reqItem, variant) in itemsToOrder)
        {
            if (_db.Database.ProviderName != "Microsoft.EntityFrameworkCore.InMemory")
            {
                var affected = await _db.Database.ExecuteSqlRawAsync(
                    "UPDATE ProductVariants SET StockQuantity = StockQuantity - {0} WHERE Id = {1} AND StockQuantity >= {0}",
                    new object[] { reqItem.Quantity, variant.Id },
                    ct);
                if (affected == 0)
                    throw new CatalogException("INSUFFICIENT_STOCK", $"Insufficient stock for '{variant.Product.NameEn}'. Available: {variant.StockQuantity}.");
                variant.StockQuantity -= reqItem.Quantity;
                _db.Entry(variant).State = EntityState.Unchanged;
            }
            else
            {
                if (variant.StockQuantity < reqItem.Quantity)
                    throw new CatalogException("INSUFFICIENT_STOCK", $"Insufficient stock for '{variant.Product.NameEn}'. Available: {variant.StockQuantity}.");
                variant.StockQuantity -= reqItem.Quantity;
            }
        }

        // Generate 128-bit+ cryptographically secure guest token
        var rawToken = Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
        var tokenHash = HashGuestToken(rawToken);

        var order = new Order
        {
            UserId = null,
            IsGuest = true,
            GuestAccessTokenHash = tokenHash,
            CustomerName = request.CustomerName.Trim(),
            CustomerEmail = request.CustomerEmail.Trim().ToLowerInvariant(),
            Phone = request.Phone.Trim(),
            Subtotal = subtotal,
            Shipping = 0m,
            Discount = 0m,
            Total = total,
            PaymentMethod = "cod",
            PaymentStatus = PaymentStatus.Pending,
            Status = OrderStatus.Pending,
            ShippingMethod = shippingMethodCode,
            ShippingCost = 0m,
            OrderDate = DateTime.UtcNow,
            ShippingAddressLine1 = request.ShippingAddressLine1.Trim(),
            ShippingAddressLine2 = request.ShippingAddressLine2?.Trim(),
            ShippingAddressGovernorate = request.ShippingAddressGovernorate?.Trim(),
            ShippingAddressCity = request.ShippingAddressCity.Trim(),
            ShippingAddressCountry = "Egypt",
            ShippingAddressPostalCode = request.ShippingAddressPostalCode?.Trim(),
            Notes = request.Notes?.Trim()
        };

        foreach (var (reqItem, variant) in itemsToOrder)
        {
            var product = variant.Product;
            var hex = !string.IsNullOrWhiteSpace(variant.Color?.Hex) ? variant.Color.Hex : "#000000";
            var primaryImage = ResolvePrimaryImage(product, variant.ColorId);

            order.Items.Add(new OrderItem
            {
                ProductId = variant.ProductId,
                VariantId = variant.Id,
                ProductPriceSnapshot = product.Price,
                Quantity = reqItem.Quantity,
                SizeSnapshot = variant.Size?.SizeCode ?? "One Size",
                ColorEnSnapshot = variant.Color?.ColorEn ?? "Default",
                ColorArSnapshot = variant.Color?.ColorAr ?? "افتراضي",
                HexSnapshot = hex,
                ImageSnapshot = primaryImage,
                ProductNameEnSnapshot = product.NameEn,
                ProductNameArSnapshot = product.NameAr,
                CreatedAt = DateTime.UtcNow
            });
        }

        order.StatusHistory.Add(new OrderStatusHistory
        {
            Status = OrderStatus.Pending,
            ChangedBy = "Guest",
            ChangedAt = DateTime.UtcNow,
            ChangeNotes = "Order placed via guest checkout."
        });

        _db.Orders.Add(order);
        await _db.SaveChangesAsync(ct);
        if (transaction != null) await transaction.CommitAsync(ct);

        dto = MapToOrderDto(order);
        dto.GuestAccessToken = rawToken; // Only populated on initial creation
        }
        catch
        {
            if (transaction != null) await transaction.RollbackAsync(ct);
            throw;
        }

        await NotifyOrderCreatedSafelyAsync(dto);
        return dto;
    }

    public async Task<List<OrderDto>> GetCustomerOrdersAsync(int userId, CancellationToken ct = default)
    {
        var orders = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.OrderDate)
            .ToListAsync(ct);

        return orders.Select(MapToOrderDto).ToList();
    }

    public async Task<OrderDto?> GetCustomerOrderByIdAsync(int userId, int orderId, CancellationToken ct = default)
    {
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId, ct);

        return order == null ? null : MapToOrderDto(order);
    }

    public async Task<OrderDto?> GetGuestOrderAsync(int orderId, string guestAccessToken, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(guestAccessToken))
            return null;

        var tokenHash = HashGuestToken(guestAccessToken.Trim());

        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.IsGuest && o.GuestAccessTokenHash == tokenHash, ct);

        return order == null ? null : MapToOrderDto(order);
    }

    public async Task<OrderDto> CancelCustomerOrderAsync(int userId, int orderId, string? reason = null, CancellationToken ct = default)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .FirstOrDefaultAsync(o => o.Id == orderId && o.UserId == userId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Order not found.");

        if (order.Status != OrderStatus.Pending)
        {
            throw new CatalogException("INVALID_STATUS_TRANSITION",
                "Customer can only cancel orders in 'pending' status. Please contact support for assistance.");
        }

        var isRelational = _db.Database.ProviderName != "Microsoft.EntityFrameworkCore.InMemory";

        if (isRelational)
        {
            using var transaction = await _db.Database.BeginTransactionAsync(ct);
            try
            {
                // Atomic conditional transition: only this request wins the right to restore stock.
                var expectedStatus = order.Status.ToString().ToLowerInvariant();
                var affected = await _db.Database.ExecuteSqlRawAsync(
                    "UPDATE Orders SET Status = 'cancelled', CancelledAt = {0} WHERE Id = {1} AND Status = {2}",
                    new object[] { DateTime.UtcNow, orderId, expectedStatus },
                    ct);

                if (affected == 0)
                {
                    // Another request already cancelled — do NOT restore stock.
                    await transaction.CommitAsync(ct);
                    var current = await _db.Orders.AsNoTracking()
                        .Include(o => o.Items).Include(o => o.StatusHistory)
                        .FirstOrDefaultAsync(o => o.Id == orderId, ct);
                    return current == null ? MapToOrderDto(order) : MapToOrderDto(current);
                }

                // We own the transition — restore stock exactly once.
                await RestoreOrderStockAsync(order, ct);

                order.Status = OrderStatus.Cancelled;
                order.CancelledAt = DateTime.UtcNow;
                _db.Entry(order).State = EntityState.Unchanged;
                // Re-apply tracked changes for status/history (EF will persist these).
                order.Status = OrderStatus.Cancelled;
                order.CancelledAt = DateTime.UtcNow;

                order.StatusHistory.Add(new OrderStatusHistory
                {
                    OrderId = order.Id,
                    Status = OrderStatus.Cancelled,
                    ChangedBy = "Customer",
                    ChangedAt = DateTime.UtcNow,
                    ChangeNotes = reason ?? "Cancelled by customer."
                });

                await _db.SaveChangesAsync(ct);
                await transaction.CommitAsync(ct);
                return MapToOrderDto(order);
            }
            catch
            {
                await transaction.RollbackAsync(ct);
                throw;
            }
        }
        else
        {
            // InMemory (tests): no concurrency protection; preserve existing behavior.
            await RestoreOrderStockAsync(order, ct);

            order.Status = OrderStatus.Cancelled;
            order.CancelledAt = DateTime.UtcNow;

            order.StatusHistory.Add(new OrderStatusHistory
            {
                OrderId = order.Id,
                Status = OrderStatus.Cancelled,
                ChangedBy = "Customer",
                ChangedAt = DateTime.UtcNow,
                ChangeNotes = reason ?? "Cancelled by customer."
            });

            await _db.SaveChangesAsync(ct);
            return MapToOrderDto(order);
        }
    }

    public async Task<PagedResult<OrderDto>> GetAdminOrdersAsync(OrderFilterParameters filter, CancellationToken ct = default)
    {
        var query = _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .AsQueryable();

        if (filter.Status.HasValue)
        {
            query = query.Where(o => o.Status == filter.Status.Value);
        }

        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var term = filter.Search.Trim().ToLowerInvariant();
            query = query.Where(o =>
                o.CustomerName.ToLower().Contains(term) ||
                o.CustomerEmail.ToLower().Contains(term) ||
                o.Phone.Contains(term) ||
                (o.TrackingNumber != null && o.TrackingNumber.ToLower().Contains(term)) ||
                o.Id.ToString() == term);
        }

        if (filter.FromDate.HasValue)
        {
            query = query.Where(o => o.OrderDate >= filter.FromDate.Value);
        }

        if (filter.ToDate.HasValue)
        {
            query = query.Where(o => o.OrderDate <= filter.ToDate.Value);
        }

        var total = await query.CountAsync(ct);
        var page = Math.Max(1, filter.Page);
        var pageSize = Math.Clamp(filter.PageSize, 1, 100);

        var orders = await query
            .OrderByDescending(o => o.OrderDate)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        return new PagedResult<OrderDto>
        {
            Items = orders.Select(MapToOrderDto).ToList(),
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        };
    }

    public async Task<OrderDto?> GetAdminOrderByIdAsync(int orderId, CancellationToken ct = default)
    {
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct);

        return order == null ? null : MapToOrderDto(order);
    }

    public async Task<OrderDto> UpdateOrderStatusAsync(int orderId, UpdateOrderStatusRequest request, string changedBy, CancellationToken ct = default)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Order not found.");

        if (order.Status == request.Status)
        {
            return MapToOrderDto(order);
        }

        ValidateTransition(order.Status, request.Status);

        // Shipped -> Cancelled requires explicit physical-return confirmation (approved rule).
        if (order.Status == OrderStatus.Shipped && request.Status == OrderStatus.Cancelled)
        {
            if (!request.PhysicalReturnConfirmed)
                throw new CatalogException("PHYSICAL_RETURN_REQUIRED",
                    "Shipped orders can only be cancelled after confirmed delivery failure and physical return of the shipment.");
        }

        if (request.Status == OrderStatus.Cancelled)
        {
            var isRelational = _db.Database.ProviderName != "Microsoft.EntityFrameworkCore.InMemory";

            if (isRelational)
            {
                using var transaction = await _db.Database.BeginTransactionAsync(ct);
                try
                {
                    // Atomic conditional transition: only this request wins the right to restore stock.
                    var expectedStatus = order.Status.ToString().ToLowerInvariant();
                    var affected = await _db.Database.ExecuteSqlRawAsync(
                        "UPDATE Orders SET Status = 'cancelled', CancelledAt = {0} WHERE Id = {1} AND Status = {2}",
                        new object[] { DateTime.UtcNow, orderId, expectedStatus },
                        ct);

                    if (affected == 0)
                    {
                        // Another request already changed the order — do NOT restore stock.
                        await transaction.CommitAsync(ct);
                        var current = await _db.Orders.AsNoTracking()
                            .Include(o => o.Items).Include(o => o.StatusHistory)
                            .FirstOrDefaultAsync(o => o.Id == orderId, ct);
                        return current == null ? MapToOrderDto(order) : MapToOrderDto(current);
                    }

                    // We own the transition — restore stock exactly once.
                    if (order.Status != OrderStatus.Cancelled)
                        await RestoreOrderStockAsync(order, ct);
                    order.CancelledAt = DateTime.UtcNow;
                    order.Status = OrderStatus.Cancelled;

                    order.StatusHistory.Add(new OrderStatusHistory
                    {
                        OrderId = order.Id,
                        Status = OrderStatus.Cancelled,
                        ChangedBy = changedBy,
                        ChangedAt = DateTime.UtcNow,
                        ChangeNotes = request.ChangeNotes ?? $"Status updated to {request.Status.ToString().ToLowerInvariant()}."
                    });

                    await _db.SaveChangesAsync(ct);
                    await transaction.CommitAsync(ct);
                    return MapToOrderDto(order);
                }
                catch
                {
                    await transaction.RollbackAsync(ct);
                    throw;
                }
            }

            // InMemory (tests): no concurrency protection; preserve existing behavior.
            if (order.Status != OrderStatus.Cancelled)
                await RestoreOrderStockAsync(order, ct);
            order.CancelledAt = DateTime.UtcNow;
            order.Status = OrderStatus.Cancelled;
        }
        else if (request.Status == OrderStatus.Shipped)
        {
            order.ShippedAt = DateTime.UtcNow;
            if (!string.IsNullOrWhiteSpace(request.TrackingNumber))
            {
                order.TrackingNumber = request.TrackingNumber.Trim();
            }
        }
        else if (request.Status == OrderStatus.Delivered)
        {
            order.DeliveredAt = DateTime.UtcNow;
            order.PaymentStatus = PaymentStatus.Paid; // COD collected atomically!
        }

        order.Status = request.Status;

        order.StatusHistory.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            Status = request.Status,
            ChangedBy = changedBy,
            ChangedAt = DateTime.UtcNow,
            ChangeNotes = request.ChangeNotes ?? $"Status updated to {request.Status.ToString().ToLowerInvariant()}."
        });

        await _db.SaveChangesAsync(ct);
        return MapToOrderDto(order);
    }

    private async Task RestoreOrderStockAsync(Order order, CancellationToken ct)
    {
        var variantIds = order.Items.Where(i => i.VariantId.HasValue).Select(i => i.VariantId!.Value).ToList();
        var variants = await _db.ProductVariants.Where(v => variantIds.Contains(v.Id)).ToDictionaryAsync(v => v.Id, ct);

        foreach (var item in order.Items)
        {
            if (item.VariantId.HasValue && variants.TryGetValue(item.VariantId.Value, out var variant))
            {
                variant.StockQuantity += item.Quantity;
            }
        }
    }

    private static void ValidateTransition(OrderStatus current, OrderStatus target)
    {
        if (current == OrderStatus.Delivered)
            throw new CatalogException("INVALID_STATUS_TRANSITION", "Delivered orders are final and cannot be modified.");

        if (current == OrderStatus.Cancelled)
            throw new CatalogException("INVALID_STATUS_TRANSITION", "Cancelled orders are final and cannot be modified.");

        var valid = (current, target) switch
        {
            (OrderStatus.Pending, OrderStatus.Confirmed) => true,
            (OrderStatus.Pending, OrderStatus.Processing) => true,
            (OrderStatus.Pending, OrderStatus.Cancelled) => true,
            (OrderStatus.Confirmed, OrderStatus.Processing) => true,
            (OrderStatus.Confirmed, OrderStatus.Cancelled) => true,
            (OrderStatus.Processing, OrderStatus.Shipped) => true,
            (OrderStatus.Processing, OrderStatus.Cancelled) => true,
            (OrderStatus.Shipped, OrderStatus.Delivered) => true,
            (OrderStatus.Shipped, OrderStatus.Cancelled) => true,
            _ => false
        };

        if (!valid)
        {
            throw new CatalogException("INVALID_STATUS_TRANSITION",
                $"Invalid status transition from '{current.ToString().ToLowerInvariant()}' to '{target.ToString().ToLowerInvariant()}'.");
        }
    }

    // Shipping calculation has been removed. Shipping is pending and is agreed
    // manually with the customer on WhatsApp, then entered by Admin via
    // UpdateOrderShippingAsync. Unknown shipping cost is NOT treated as free.

    private static bool IsShippingConfirmed(Order o) =>
        !string.Equals(o.ShippingMethod, "pending", StringComparison.OrdinalIgnoreCase);

    public async Task<OrderDto> UpdateOrderShippingAsync(int orderId, UpdateOrderShippingRequest request, string changedBy, CancellationToken ct = default)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .Include(o => o.StatusHistory)
            .FirstOrDefaultAsync(o => o.Id == orderId, ct)
            ?? throw new CatalogException("NOT_FOUND", "Order not found.");

        if (order.Status == OrderStatus.Cancelled)
            throw new CatalogException("INVALID_STATUS_TRANSITION", "Cannot set shipping on a cancelled order.");

        var amount = request.ShippingAmount;
        if (amount < 0m)
            throw new CatalogException("VALIDATION_ERROR", "Shipping amount cannot be negative.");

        order.Shipping = amount;
        order.ShippingCost = amount;
        order.ShippingMethod = "confirmed";
        // Total = subtotal + shipping - discount. Shipping is now agreed; mark total final.
        order.Total = order.Subtotal + amount - order.Discount;

        order.StatusHistory.Add(new OrderStatusHistory
        {
            OrderId = order.Id,
            Status = order.Status,
            ChangedBy = changedBy,
            ChangedAt = DateTime.UtcNow,
            ChangeNotes = request.ChangeNotes ?? $"Shipping fee agreed: {amount.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture)} EGP. Total updated."
        });

        await _db.SaveChangesAsync(ct);
        return MapToOrderDto(order);
    }

    private static void ValidateAddressAndCustomer(CheckoutRequest r)
    {
        if (string.IsNullOrWhiteSpace(r.CustomerName))
            throw new CatalogException("VALIDATION_ERROR", "Customer name is required.");
        if (string.IsNullOrWhiteSpace(r.CustomerEmail) || !r.CustomerEmail.Contains('@'))
            throw new CatalogException("VALIDATION_ERROR", "Valid email is required.");
        if (string.IsNullOrWhiteSpace(r.Phone))
            throw new CatalogException("VALIDATION_ERROR", "Phone number is required.");
        if (string.IsNullOrWhiteSpace(r.ShippingAddressLine1))
            throw new CatalogException("VALIDATION_ERROR", "Address line 1 is required.");
        // Governorate is required on the storefront; persisted when provided.
        if (string.IsNullOrWhiteSpace(r.ShippingAddressCity))
            throw new CatalogException("VALIDATION_ERROR", "City is required.");
    }

    private static string HashGuestToken(string token)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }

    private static string ResolvePrimaryImage(Product product, int? colorId)
    {
        if (colorId.HasValue)
        {
            var colPrimary = product.Images.FirstOrDefault(i => i.IsActive && i.ColorId == colorId && i.IsPrimary);
            if (colPrimary != null) return colPrimary.ImageUrl;
        }
        var genPrimary = product.Images.FirstOrDefault(i => i.IsActive && !i.ColorId.HasValue && i.IsPrimary);
        if (genPrimary != null) return genPrimary.ImageUrl;

        var first = product.Images.OrderBy(i => i.DisplayOrder).FirstOrDefault(i => i.IsActive);
        if (first != null) return first.ImageUrl;

        return "/images/placeholder.jpg";
    }

    private async Task NotifyOrderCreatedSafelyAsync(OrderDto order)
    {
        try
        {
            // The order transaction has already committed. CancellationToken.None ensures
            // a disconnected client cannot suppress the notification attempt.
            await _orderNotifications.SendOrderCreatedAsync(order, CancellationToken.None);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(
                ex,
                "Order notification failed for order {OrderId}. The order remains saved.",
                order.Id);
        }
    }

    private static OrderDto MapToOrderDto(Order o) => new()
    {
        Id = o.Id,
        UserId = o.UserId,
        IsGuest = o.IsGuest,
        CustomerName = o.CustomerName,
        CustomerEmail = o.CustomerEmail,
        Phone = o.Phone,
        Subtotal = o.Subtotal,
        Shipping = IsShippingConfirmed(o) ? o.Shipping : null,
        Discount = o.Discount,
        Total = IsShippingConfirmed(o) ? o.Total : null,
        PaymentMethod = o.PaymentMethod,
        PaymentStatus = o.PaymentStatus.ToString().ToLowerInvariant(),
        Status = o.Status.ToString().ToLowerInvariant(),
        ShippingMethod = o.ShippingMethod,
        ShippingConfirmed = IsShippingConfirmed(o),
        ShippingCost = IsShippingConfirmed(o) ? o.ShippingCost : null,
        TrackingNumber = o.TrackingNumber,
        OrderDate = o.OrderDate,
        ShippedAt = o.ShippedAt,
        DeliveredAt = o.DeliveredAt,
        CancelledAt = o.CancelledAt,
        ShippingAddressLine1 = o.ShippingAddressLine1,
        ShippingAddressLine2 = o.ShippingAddressLine2,
        ShippingAddressGovernorate = o.ShippingAddressGovernorate,
        ShippingAddressCity = o.ShippingAddressCity,
        ShippingAddressCountry = o.ShippingAddressCountry,
        ShippingAddressPostalCode = o.ShippingAddressPostalCode,
        Notes = o.Notes,
        Items = o.Items.Select(i => new OrderItemDto
        {
            Id = i.Id,
            ProductId = i.ProductId,
            VariantId = i.VariantId,
            ProductNameEn = i.ProductNameEnSnapshot,
            ProductNameAr = i.ProductNameArSnapshot,
            Price = i.ProductPriceSnapshot,
            Quantity = i.Quantity,
            Size = i.SizeSnapshot,
            ColorEn = i.ColorEnSnapshot,
            ColorAr = i.ColorArSnapshot,
            Hex = i.HexSnapshot,
            ImageUrl = i.ImageSnapshot
        }).ToList(),
        StatusHistory = o.StatusHistory.OrderBy(h => h.ChangedAt).Select(h => new OrderStatusHistoryDto
        {
            Id = h.Id,
            Status = h.Status.ToString().ToLowerInvariant(),
            ChangedBy = h.ChangedBy,
            ChangedAt = h.ChangedAt,
            ChangeNotes = h.ChangeNotes
        }).ToList()
    };
}
