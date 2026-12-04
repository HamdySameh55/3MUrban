namespace ThreeMUrban.Core.Entities;

public class CartItem
{
    public int Id { get; set; }
    public int CartId { get; set; }
    public int ProductId { get; set; }
    public int VariantId { get; set; }
    public int Quantity { get; set; }
    public decimal PriceSnapshot { get; set; }
    public string? SizeSnapshot { get; set; }
    public string? ColorEnSnapshot { get; set; }
    public string? ColorArSnapshot { get; set; }
    public string? HexSnapshot { get; set; }
    public string? ImageSnapshot { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime LastModifiedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public Cart Cart { get; set; } = null!;
    public Product Product { get; set; } = null!;
    public ProductVariant Variant { get; set; } = null!;
}