using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Admin.Interfaces;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Admin;

public class DashboardService : IDashboardService
{
    private readonly AppDbContext _db;

    public DashboardService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<DashboardSummaryDto> GetSummaryAsync(CancellationToken ct = default)
    {
        var totalOrders = await _db.Orders.CountAsync(ct);
        var pendingOrders = await _db.Orders.CountAsync(o => o.Status == OrderStatus.Pending, ct);
        var processingOrders = await _db.Orders.CountAsync(o => o.Status == OrderStatus.Processing, ct);
        var shippedOrders = await _db.Orders.CountAsync(o => o.Status == OrderStatus.Shipped, ct);
        var deliveredOrders = await _db.Orders.CountAsync(o => o.Status == OrderStatus.Delivered, ct);
        var cancelledOrders = await _db.Orders.CountAsync(o => o.Status == OrderStatus.Cancelled, ct);

        var totalRevenue = await _db.Orders
            .Where(o => o.Status == OrderStatus.Delivered)
            .SumAsync(o => (decimal?)o.Total, ct) ?? 0m;

        var totalProducts = await _db.Products.CountAsync(p => p.Status == ProductStatus.Active, ct);

        var lowStockVariants = await _db.ProductVariants
            .CountAsync(v => v.StockQuantity <= 5, ct);

        var totalCustomers = await _db.Users
            .CountAsync(u => u.Role == UserRole.Customer, ct);

        return new DashboardSummaryDto
        {
            TotalOrders = totalOrders,
            PendingOrders = pendingOrders,
            ProcessingOrders = processingOrders,
            ShippedOrders = shippedOrders,
            DeliveredOrders = deliveredOrders,
            CancelledOrders = cancelledOrders,
            TotalRevenue = totalRevenue,
            TotalProducts = totalProducts,
            LowStockVariantsCount = lowStockVariants,
            TotalCustomers = totalCustomers
        };
    }
}
