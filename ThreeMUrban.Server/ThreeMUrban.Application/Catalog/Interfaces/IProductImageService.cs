using ThreeMUrban.Application.Catalog.DTOs;

namespace ThreeMUrban.Application.Catalog.Interfaces;

public interface IProductImageService
{
    Task<ProductImageDto> UploadImageAsync(int productId, Stream stream, string fileName, string contentType, int? colorId, bool isPrimary, int displayOrder, CancellationToken ct = default);
    Task<ProductImageDto> SetPrimaryAsync(int productId, int imageId, CancellationToken ct = default);
    Task ReorderImagesAsync(int productId, List<ReorderImageItemRequest> items, CancellationToken ct = default);
    Task DeleteImageAsync(int productId, int imageId, CancellationToken ct = default);
}
