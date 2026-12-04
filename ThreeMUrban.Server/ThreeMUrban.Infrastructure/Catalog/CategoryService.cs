using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Catalog.Interfaces;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Catalog;

public class CategoryService : ICategoryService
{
    private readonly AppDbContext _db;
    private readonly IImageStorageService _storage;

    public CategoryService(AppDbContext db, IImageStorageService storage)
    {
        _db = db;
        _storage = storage;
    }

    public async Task<IReadOnlyList<CategoryDto>> GetAllCategoriesAsync(bool includeInactive = false, CancellationToken ct = default)
    {
        var query = _db.Categories
            .AsNoTracking()
            .Include(c => c.Products);

        var list = await (includeInactive ? query : query.Where(c => c.IsActive))
            .OrderBy(c => c.Order)
            .ThenBy(c => c.Id)
            .ToListAsync(ct);

        var dtos = list.Select(c => new CategoryDto
        {
            Id = c.Id,
            NameEn = c.NameEn,
            NameAr = c.NameAr,
            Slug = c.Slug,
            DescriptionEn = c.DescriptionEn,
            DescriptionAr = c.DescriptionAr,
            ImageUrl = c.ImageUrl,
            Featured = c.Featured,
            Order = c.Order,
            ParentId = c.ParentId,
            IsActive = c.IsActive,
            ProductsCount = c.Products.Count(p => p.Status == Core.Enums.ProductStatus.Active)
        }).ToList();

        // Build hierarchical tree
        var lookup = dtos.ToDictionary(d => d.Id);
        var roots = new List<CategoryDto>();

        foreach (var dto in dtos)
        {
            if (dto.ParentId.HasValue && lookup.TryGetValue(dto.ParentId.Value, out var parent))
            {
                parent.Children.Add(dto);
            }
            else
            {
                roots.Add(dto);
            }
        }

        return roots;
    }

    public async Task<CategoryDto?> GetCategoryByIdOrSlugAsync(string idOrSlug, CancellationToken ct = default)
    {
        var query = _db.Categories
            .AsNoTracking()
            .Include(c => c.Products)
            .Include(c => c.Children);

        Category? cat;
        if (int.TryParse(idOrSlug, out var id))
        {
            cat = await query.FirstOrDefaultAsync(c => c.Id == id, ct);
        }
        else
        {
            var slug = idOrSlug.Trim().ToLowerInvariant();
            cat = await query.FirstOrDefaultAsync(c => c.Slug == slug, ct);
        }

        if (cat is null) return null;

        return new CategoryDto
        {
            Id = cat.Id,
            NameEn = cat.NameEn,
            NameAr = cat.NameAr,
            Slug = cat.Slug,
            DescriptionEn = cat.DescriptionEn,
            DescriptionAr = cat.DescriptionAr,
            ImageUrl = cat.ImageUrl,
            Featured = cat.Featured,
            Order = cat.Order,
            ParentId = cat.ParentId,
            IsActive = cat.IsActive,
            ProductsCount = cat.Products.Count(p => p.Status == Core.Enums.ProductStatus.Active),
            Children = cat.Children.Select(ch => new CategoryDto
            {
                Id = ch.Id,
                NameEn = ch.NameEn,
                NameAr = ch.NameAr,
                Slug = ch.Slug,
                DescriptionEn = ch.DescriptionEn,
                DescriptionAr = ch.DescriptionAr,
                ImageUrl = ch.ImageUrl,
                Featured = ch.Featured,
                Order = ch.Order,
                ParentId = ch.ParentId,
                IsActive = ch.IsActive
            }).ToList()
        };
    }

    public async Task<CategoryDto> CreateCategoryAsync(CreateCategoryRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.NameEn))
            throw new CatalogException("VALIDATION_ERROR", "Category English name is required.");
        if (string.IsNullOrWhiteSpace(request.NameAr))
            throw new CatalogException("VALIDATION_ERROR", "Category Arabic name is required.");

        var slug = string.IsNullOrWhiteSpace(request.Slug)
            ? GenerateSlug(request.NameEn)
            : GenerateSlug(request.Slug);

        // Ensure unique slug
        if (await _db.Categories.AnyAsync(c => c.Slug == slug, ct))
        {
            slug = $"{slug}-{Guid.NewGuid():N}"[..Math.Min(100, slug.Length + 9)];
        }

        if (request.ParentId.HasValue && !await _db.Categories.AnyAsync(c => c.Id == request.ParentId.Value, ct))
        {
            throw new CatalogException("NOT_FOUND", "Parent category does not exist.");
        }

        var category = new Category
        {
            NameEn = request.NameEn.Trim(),
            NameAr = request.NameAr.Trim(),
            Slug = slug,
            DescriptionEn = request.DescriptionEn?.Trim(),
            DescriptionAr = request.DescriptionAr?.Trim(),
            ImageUrl = request.ImageUrl?.Trim(),
            Featured = request.Featured,
            Order = request.Order,
            ParentId = request.ParentId,
            IsActive = request.IsActive,
            CreatedAt = DateTime.UtcNow
        };

        _db.Categories.Add(category);
        await _db.SaveChangesAsync(ct);

        return (await GetCategoryByIdOrSlugAsync(category.Id.ToString(), ct))!;
    }

    public async Task<CategoryDto> UpdateCategoryAsync(int id, UpdateCategoryRequest request, CancellationToken ct = default)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Category not found.");

        if (string.IsNullOrWhiteSpace(request.NameEn))
            throw new CatalogException("VALIDATION_ERROR", "Category English name is required.");
        if (string.IsNullOrWhiteSpace(request.NameAr))
            throw new CatalogException("VALIDATION_ERROR", "Category Arabic name is required.");

        if (!string.IsNullOrWhiteSpace(request.Slug))
        {
            var slug = GenerateSlug(request.Slug);
            if (slug != category.Slug && await _db.Categories.AnyAsync(c => c.Slug == slug && c.Id != id, ct))
            {
                throw new CatalogException("DUPLICATE_SLUG", "A category with this slug already exists.");
            }
            category.Slug = slug;
        }

        if (request.ParentId.HasValue)
        {
            if (request.ParentId.Value == id)
                throw new CatalogException("VALIDATION_ERROR", "A category cannot be its own parent.");

            if (!await _db.Categories.AnyAsync(c => c.Id == request.ParentId.Value, ct))
                throw new CatalogException("NOT_FOUND", "Parent category does not exist.");
        }

        category.NameEn = request.NameEn.Trim();
        category.NameAr = request.NameAr.Trim();
        category.DescriptionEn = request.DescriptionEn?.Trim();
        category.DescriptionAr = request.DescriptionAr?.Trim();
        category.ImageUrl = request.ImageUrl?.Trim();
        category.Featured = request.Featured;
        category.Order = request.Order;
        category.ParentId = request.ParentId;
        category.IsActive = request.IsActive;

        await _db.SaveChangesAsync(ct);

        return (await GetCategoryByIdOrSlugAsync(category.Id.ToString(), ct))!;
    }

    public async Task<CategoryDto> UploadCategoryImageAsync(int id, Stream stream, string fileName, string contentType, CancellationToken ct = default)
    {
        var category = await _db.Categories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Category not found.");

        var (storageKey, imageUrl) = await _storage.SaveImageAsync(stream, fileName, contentType, ct);

        // Delete old image if exists (category uses ImageUrl as both URL and storage key reference)
        category.ImageUrl = imageUrl;
        await _db.SaveChangesAsync(ct);

        var dto = await GetCategoryByIdOrSlugAsync(id.ToString(), ct);
        return dto ?? throw new CatalogException("NOT_FOUND", "Category not found.");
    }

    public async Task DeleteCategoryAsync(int id, CancellationToken ct = default)
    {
        var category = await _db.Categories
            .Include(c => c.Products)
            .Include(c => c.Children)
            .FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Category not found.");

        if (category.Products.Any())
        {
            throw new CatalogException("CATEGORY_IN_USE", "Cannot delete category that contains products. Reassign or delete products first.");
        }

        if (category.Children.Any())
        {
            throw new CatalogException("CATEGORY_HAS_CHILDREN", "Cannot delete category that has subcategories. Remove subcategories first.");
        }

        _db.Categories.Remove(category);
        await _db.SaveChangesAsync(ct);
    }

    private static string GenerateSlug(string text)
    {
        var str = text.ToLowerInvariant().Trim();
        str = Regex.Replace(str, @"[^a-z0-9\s-]", "");
        str = Regex.Replace(str, @"\s+", "-").Trim('-');
        return string.IsNullOrEmpty(str) ? "category" : str[..Math.Min(100, str.Length)];
    }
}
