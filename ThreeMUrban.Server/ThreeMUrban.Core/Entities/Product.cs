using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Core.Entities;

public class Product
{
    public int Id { get; set; }
    public int CategoryId { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string? ShortDescriptionEn { get; set; }
    public string? ShortDescriptionAr { get; set; }
    public string DescriptionEn { get; set; } = string.Empty;
    public string DescriptionAr { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public decimal? CompareAtPrice { get; set; }
    public string? MaterialEn { get; set; }
    public string? MaterialAr { get; set; }
    public bool IsNew { get; set; }
    public bool IsBestSeller { get; set; }
    public bool IsFeatured { get; set; }
    // Admin-controlled per-product size chart. Only shown publicly when enabled + measurements exist.
    public bool SizeChartEnabled { get; set; }
    public ProductStatus Status { get; set; } = ProductStatus.Active;
    // Per-product size measurements entered by Admin as JSON list of {size,nameEn,nameAr,value}.
    public string? SizeMeasurementsJson { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public Category Category { get; set; } = null!;
    public ICollection<ProductColor> Colors { get; set; } = new List<ProductColor>();
    public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();
    public ICollection<ProductImage> Images { get; set; } = new List<ProductImage>();
    public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
    public ICollection<CartItem> CartItems { get; set; } = new List<CartItem>();
    public ICollection<WishlistItem> WishlistItems { get; set; } = new List<WishlistItem>();
}