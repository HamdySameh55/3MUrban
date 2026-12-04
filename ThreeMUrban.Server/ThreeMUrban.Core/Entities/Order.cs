using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Core.Entities;

public class Order
{
    public int Id { get; set; }
    public int? UserId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public decimal Subtotal { get; set; }
    public decimal Shipping { get; set; }
    public decimal Discount { get; set; }
    public decimal Total { get; set; }
    public string PaymentMethod { get; set; } = "cod";
    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;
    public OrderStatus Status { get; set; } = OrderStatus.Pending;
    public string ShippingMethod { get; set; } = "standard";
    public decimal ShippingCost { get; set; }
    public string? TrackingNumber { get; set; }
    public string? GuestAccessTokenHash { get; set; }
    public bool IsGuest { get; set; }
    public DateTime OrderDate { get; set; } = DateTime.UtcNow;
    public DateTime? ShippedAt { get; set; }
    public DateTime? DeliveredAt { get; set; }
    public DateTime? CancelledAt { get; set; }

    // Embedded shipping address snapshot
    public string ShippingAddressLine1 { get; set; } = string.Empty;
    public string? ShippingAddressLine2 { get; set; }
    public string? ShippingAddressGovernorate { get; set; }
    public string ShippingAddressCity { get; set; } = string.Empty;
    public string ShippingAddressCountry { get; set; } = "Egypt";
    public string? ShippingAddressPostalCode { get; set; }

    // Optional customer order notes captured at checkout.
    public string? Notes { get; set; }

    // Navigation properties
    public User? User { get; set; }
    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
    public ICollection<OrderStatusHistory> StatusHistory { get; set; } = new List<OrderStatusHistory>();
}