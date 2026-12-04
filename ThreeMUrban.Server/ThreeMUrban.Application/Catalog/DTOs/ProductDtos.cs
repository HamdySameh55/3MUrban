namespace ThreeMUrban.Application.Catalog.DTOs;

public class ProductSizeDto
{
    public int Id { get; set; }
    public string SizeCode { get; set; } = string.Empty;
    public string SizeNameEn { get; set; } = string.Empty;
    public string SizeNameAr { get; set; } = string.Empty;
    public bool IsNumeric { get; set; }
}

public class ProductColorDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string ColorEn { get; set; } = string.Empty;
    public string ColorAr { get; set; } = string.Empty;
    public string Hex { get; set; } = string.Empty;
    public string? ImageMain { get; set; }
    public bool IsActive { get; set; }
}

public class ProductImageDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public int? ColorId { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public bool IsPrimary { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; }
}

public class ProductVariantDto
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public int ColorId { get; set; }
    public string ColorEn { get; set; } = string.Empty;
    public string ColorAr { get; set; } = string.Empty;
    public string Hex { get; set; } = string.Empty;
    public int SizeId { get; set; }
    public string SizeCode { get; set; } = string.Empty;
    public string SizeNameEn { get; set; } = string.Empty;
    public string SizeNameAr { get; set; } = string.Empty;
    public int StockQuantity { get; set; }
}

public class ProductSummaryDto
{
    public int Id { get; set; }
    public int CategoryId { get; set; }
    public string CategoryNameEn { get; set; } = string.Empty;
    public string CategoryNameAr { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public decimal? CompareAtPrice { get; set; }
    public bool IsNew { get; set; }
    public bool IsBestSeller { get; set; }
    public bool IsFeatured { get; set; }
    public string Status { get; set; } = string.Empty;
    public string PrimaryImageUrl { get; set; } = string.Empty;
    public int TotalStock { get; set; }
    public bool InStock => TotalStock > 0;
    public List<ProductColorDto> Colors { get; set; } = new();
    public List<string> Sizes { get; set; } = new();
}

public class ProductDto
{
    public int Id { get; set; }
    public int CategoryId { get; set; }
    public string CategoryNameEn { get; set; } = string.Empty;
    public string CategoryNameAr { get; set; } = string.Empty;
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
    public bool SizeChartEnabled { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public string PrimaryImageUrl { get; set; } = string.Empty;
    public int TotalStock { get; set; }
    public bool InStock => TotalStock > 0;
    public List<ProductColorDto> Colors { get; set; } = new();
    public List<ProductVariantDto> Variants { get; set; } = new();
    public List<ProductImageDto> Images { get; set; } = new();
    public List<ProductSizeMeasurementDto> SizeMeasurements { get; set; } = new();
}

public class ProductSizeMeasurementDto
{
    public string Size { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
}
