namespace ThreeMUrban.Core.Entities;

public class CartMergeOperation
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public string MergeOperationId { get; set; } = string.Empty;
    public string RequestFingerprint { get; set; } = string.Empty;
    public string Status { get; set; } = "completed";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime CompletedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public User User { get; set; } = null!;
}