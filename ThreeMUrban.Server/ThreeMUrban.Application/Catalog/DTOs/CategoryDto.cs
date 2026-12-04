namespace ThreeMUrban.Application.Catalog.DTOs;

public class CategoryDto
{
    public int Id { get; set; }
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? DescriptionEn { get; set; }
    public string? DescriptionAr { get; set; }
    public string? ImageUrl { get; set; }
    public bool Featured { get; set; }
    public int Order { get; set; }
    public int? ParentId { get; set; }
    public bool IsActive { get; set; }
    public int ProductsCount { get; set; }
    public List<CategoryDto> Children { get; set; } = new();
}
