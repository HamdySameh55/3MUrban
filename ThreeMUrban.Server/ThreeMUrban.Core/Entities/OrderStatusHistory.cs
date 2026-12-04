using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Core.Entities;

public class OrderStatusHistory
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public OrderStatus Status { get; set; }
    public string? ChangedBy { get; set; }
    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;
    public string? ChangeNotes { get; set; }

    // Navigation properties
    public Order Order { get; set; } = null!;
}