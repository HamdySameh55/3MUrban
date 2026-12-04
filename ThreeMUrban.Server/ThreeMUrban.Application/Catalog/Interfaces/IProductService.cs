using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Application.Catalog.Interfaces;

public interface IProductService
{
    Task<PagedResult<ProductSummaryDto>> GetProductsAsync(ProductFilterParameters parameters, CancellationToken ct = default);
    Task<ProductDto?> GetProductByIdOrSlugAsync(string idOrSlug, bool includeInactive = false, CancellationToken ct = default);
    Task<ProductDto> CreateProductAsync(CreateProductRequest request, CancellationToken ct = default);
    Task<ProductDto> UpdateProductAsync(int id, UpdateProductRequest request, CancellationToken ct = default);
    Task<ProductDto> SetProductStatusAsync(int id, ProductStatus status, CancellationToken ct = default);
    Task DeleteProductAsync(int id, CancellationToken ct = default);

    Task<ProductColorDto> AddColorAsync(int productId, CreateProductColorRequest request, CancellationToken ct = default);
    Task<ProductColorDto> UpdateColorAsync(int productId, int colorId, UpdateProductColorRequest request, CancellationToken ct = default);
    Task DeleteColorAsync(int productId, int colorId, CancellationToken ct = default);

    Task<ProductVariantDto> AddVariantAsync(int productId, CreateProductVariantRequest request, CancellationToken ct = default);
    Task<ProductVariantDto> UpdateVariantStockAsync(int productId, int variantId, int stockQuantity, CancellationToken ct = default);
    Task DeleteVariantAsync(int productId, int variantId, CancellationToken ct = default);
}
