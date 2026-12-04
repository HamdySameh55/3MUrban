using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Application.Catalog.DTOs;

public class CreateProductRequest
{
    public int CategoryId { get; set; }
    public string? Slug { get; set; }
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
    public ProductStatus Status { get; set; } = ProductStatus.Draft;
    public List<ProductSizeMeasurementDto>? SizeMeasurements { get; set; }
    public List<CreateProductColorRequest>? Colors { get; set; }
    public List<CreateProductVariantRequest>? Variants { get; set; }
}

public class UpdateProductRequest
{
    public int CategoryId { get; set; }
    public string? Slug { get; set; }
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
    public ProductStatus Status { get; set; }
    public List<ProductSizeMeasurementDto>? SizeMeasurements { get; set; }
}

public class CreateProductColorRequest
{
    public string ColorEn { get; set; } = string.Empty;
    public string ColorAr { get; set; } = string.Empty;
    public string Hex { get; set; } = string.Empty;
    public string? ImageMain { get; set; }
}

public class UpdateProductColorRequest
{
    public string ColorEn { get; set; } = string.Empty;
    public string ColorAr { get; set; } = string.Empty;
    public string Hex { get; set; } = string.Empty;
    public string? ImageMain { get; set; }
    public bool IsActive { get; set; } = true;
}

public class CreateProductVariantRequest
{
    public int ColorId { get; set; }
    public int SizeId { get; set; }
    public int StockQuantity { get; set; }
}

public class UpdateVariantStockRequest
{
    public int StockQuantity { get; set; }
}

public class CreateCategoryRequest
{
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string? Slug { get; set; }
    public string? DescriptionEn { get; set; }
    public string? DescriptionAr { get; set; }
    public string? ImageUrl { get; set; }
    public bool Featured { get; set; }
    public int Order { get; set; }
    public int? ParentId { get; set; }
    public bool IsActive { get; set; } = true;
}

public class UpdateCategoryRequest
{
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string? Slug { get; set; }
    public string? DescriptionEn { get; set; }
    public string? DescriptionAr { get; set; }
    public string? ImageUrl { get; set; }
    public bool Featured { get; set; }
    public int Order { get; set; }
    public int? ParentId { get; set; }
    public bool IsActive { get; set; } = true;
}
