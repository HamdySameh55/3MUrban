using System.Text.Json.Serialization;
using ThreeMUrban.Application.Carts.DTOs;
using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Application.Orders.DTOs;

public class CheckoutRequest
{
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string ShippingAddressLine1 { get; set; } = string.Empty;
    public string? ShippingAddressLine2 { get; set; }
    public string? ShippingAddressGovernorate { get; set; }
    public string ShippingAddressCity { get; set; } = string.Empty;
    public string? ShippingAddressPostalCode { get; set; }
    public string? Notes { get; set; }
    public string ShippingMethod { get; set; } = "pending";

    // For guest checkout
    public List<GuestCartItemDto>? Items { get; set; }
}

public class OrderDto
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public bool IsGuest { get; set; }
    public string? GuestAccessToken { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public decimal Subtotal { get; set; }
    public decimal? Shipping { get; set; }
    public decimal Discount { get; set; }
    public decimal? Total { get; set; }
    public string PaymentMethod { get; set; } = "cod";
    public string PaymentStatus { get; set; } = "pending";
    public string Status { get; set; } = "pending";
    public string ShippingMethod { get; set; } = "pending";
    public bool ShippingConfirmed { get; set; }
    public decimal? ShippingCost { get; set; }
    public string? TrackingNumber { get; set; }
    public DateTime OrderDate { get; set; }
    public DateTime? ShippedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public DateTime? CancelledAt { get; set; }

    public string ShippingAddressLine1 { get; set; } = string.Empty;
    public string? ShippingAddressLine2 { get; set; }
    public string? ShippingAddressGovernorate { get; set; }
    public string ShippingAddressCity { get; set; } = string.Empty;
    public string ShippingAddressCountry { get; set; } = "Egypt";
    public string? ShippingAddressPostalCode { get; set; }

    public string? Notes { get; set; }
    public List<OrderItemDto> Items { get; set; } = new();
    public List<OrderStatusHistoryDto> StatusHistory { get; set; } = new();
}

public class OrderItemDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public int? VariantId { get; set; }
    public string ProductNameEn { get; set; } = string.Empty;
    public string ProductNameAr { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int Quantity { get; set; }
    public decimal LineTotal => Price * Quantity;
    public string Size { get; set; } = string.Empty;
    public string ColorEn { get; set; } = string.Empty;
    public string ColorAr { get; set; } = string.Empty;
    public string Hex { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
}

public class OrderStatusHistoryDto
{
    public int Id { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? ChangedBy { get; set; }
    public DateTime ChangedAt { get; set; }
    public string? ChangeNotes { get; set; }
}

public class UpdateOrderStatusRequest
{
    [JsonConverter(typeof(JsonStringEnumConverter))]
    public OrderStatus Status { get; set; }
    public string? TrackingNumber { get; set; }
    public string? ChangeNotes { get; set; }

    /// <summary>
    /// Required (true) when transitioning a Shipped order to Cancelled, to confirm
    /// that delivery failed and the shipment has been physically returned.
    /// </summary>
    public bool PhysicalReturnConfirmed { get; set; }
}

public class CancelOrderRequest
{
    public string? Reason { get; set; }
}

/// <summary>
/// Admin-entered agreed shipping fee. When applied, shipping is marked confirmed
/// and the order total is recomputed as subtotal + shipping - discount.
/// </summary>
public class UpdateOrderShippingRequest
{
    public decimal ShippingAmount { get; set; }
    public string? ChangeNotes { get; set; }
}

public class OrderFilterParameters
{
    public OrderStatus? Status { get; set; }
    public string? Search { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
