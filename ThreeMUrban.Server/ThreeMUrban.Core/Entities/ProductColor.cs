namespace ThreeMUrban.Core.Entities;

public class ProductColor
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ColorEn { get; set; } = string.Empty;
    public string ColorAr { get; set; } = string.Empty;
    public string Hex { get; set; } = string.Empty;
    public string? ImageMain { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public Product Product { get; set; } = null!;
    public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();
    public ICollection<ProductImage> Images { get; set; } = new List<ProductImage>();
}