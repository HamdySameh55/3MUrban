using ThreeMUrban.Application.Catalog.DTOs;

namespace ThreeMUrban.Application.Catalog.Interfaces;

public interface ICategoryService
{
    Task<IReadOnlyList<CategoryDto>> GetAllCategoriesAsync(bool includeInactive = false, CancellationToken ct = default);
    Task<CategoryDto?> GetCategoryByIdOrSlugAsync(string idOrSlug, CancellationToken ct = default);
    Task<CategoryDto> CreateCategoryAsync(CreateCategoryRequest request, CancellationToken ct = default);
    Task<CategoryDto> UpdateCategoryAsync(int id, UpdateCategoryRequest request, CancellationToken ct = default);
    Task DeleteCategoryAsync(int id, CancellationToken ct = default);
    Task<CategoryDto> UploadCategoryImageAsync(int id, Stream stream, string fileName, string contentType, CancellationToken ct = default);
}
