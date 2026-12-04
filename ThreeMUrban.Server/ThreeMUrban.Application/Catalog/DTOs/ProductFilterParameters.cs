using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Application.Catalog.DTOs;

public class ProductFilterParameters
{
    public int? CategoryId { get; set; }
    public string? CategorySlug { get; set; }
    public int? ColorId { get; set; }
    public int? SizeId { get; set; }
    public decimal? MinPrice { get; set; }
    public decimal? MaxPrice { get; set; }
    public string? Search { get; set; }
    public string? SortBy { get; set; } // "newest", "price_asc", "price_desc", "bestseller", "featured"
    public bool? InStockOnly { get; set; }
    public ProductStatus? Status { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 12;
}
