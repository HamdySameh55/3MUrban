using ThreeMUrban.Application.Orders.DTOs;

namespace ThreeMUrban.Application.Orders.Interfaces;

/// <summary>
/// Sends an operational notification after an order has been successfully persisted.
/// Implementations must never throw for delivery failures: the order is already final.
/// </summary>
public interface IOrderNotificationService
{
    Task SendOrderCreatedAsync(OrderDto order, CancellationToken ct = default);
}
