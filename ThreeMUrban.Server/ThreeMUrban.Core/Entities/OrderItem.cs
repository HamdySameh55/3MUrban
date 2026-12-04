namespace ThreeMUrban.Core.Entities;

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public int ProductId { get; set; }
    public int? VariantId { get; set; }
    public decimal ProductPriceSnapshot { get; set; }
    public int Quantity { get; set; }
    public string SizeSnapshot { get; set; } = string.Empty;
    public string ColorEnSnapshot { get; set; } = string.Empty;
    public string ColorArSnapshot { get; set; } = string.Empty;
    public string HexSnapshot { get; set; } = string.Empty;
    public string ImageSnapshot { get; set; } = string.Empty;
    public string ProductNameEnSnapshot { get; set; } = string.Empty;
    public string ProductNameArSnapshot { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public Order Order { get; set; } = null!;
    public Product Product { get; set; } = null!;
    public ProductVariant? Variant { get; set; }
}