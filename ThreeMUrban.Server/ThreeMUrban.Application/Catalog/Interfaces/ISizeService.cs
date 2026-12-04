using ThreeMUrban.Application.Catalog.DTOs;

namespace ThreeMUrban.Application.Catalog.Interfaces;

public interface ISizeService
{
    Task<IReadOnlyList<ProductSizeDto>> GetAllSizesAsync(CancellationToken ct = default);
}
