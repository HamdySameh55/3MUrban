using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Orders.DTOs;

namespace ThreeMUrban.Application.Orders.Interfaces;

public interface IOrderService
{
    Task<OrderDto> CreateCustomerOrderAsync(int userId, CheckoutRequest request, CancellationToken ct = default);
    Task<OrderDto> CreateGuestOrderAsync(CheckoutRequest request, CancellationToken ct = default);
    Task<List<OrderDto>> GetCustomerOrdersAsync(int userId, CancellationToken ct = default);
    Task<OrderDto?> GetCustomerOrderByIdAsync(int userId, int orderId, CancellationToken ct = default);
    Task<OrderDto?> GetGuestOrderAsync(int orderId, string guestAccessToken, CancellationToken ct = default);
    Task<OrderDto> CancelCustomerOrderAsync(int userId, int orderId, string? reason = null, CancellationToken ct = default);
    Task<PagedResult<OrderDto>> GetAdminOrdersAsync(OrderFilterParameters filter, CancellationToken ct = default);
    Task<OrderDto?> GetAdminOrderByIdAsync(int orderId, CancellationToken ct = default);
    Task<OrderDto> UpdateOrderStatusAsync(int orderId, UpdateOrderStatusRequest request, string changedBy, CancellationToken ct = default);
    Task<OrderDto> UpdateOrderShippingAsync(int orderId, UpdateOrderShippingRequest request, string changedBy, CancellationToken ct = default);
}
