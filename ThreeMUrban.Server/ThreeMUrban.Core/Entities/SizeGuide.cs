namespace ThreeMUrban.Core.Entities;

public class SizeGuide
{
    public int Id { get; set; }
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? DescriptionEn { get; set; }
    public string? DescriptionAr { get; set; }
    public string? ImageUrl { get; set; }
    public string? StorageKey { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<SizeGuideCategory> Categories { get; set; } = new List<SizeGuideCategory>();
    public ICollection<SizeGuideMeasurement> Measurements { get; set; } = new List<SizeGuideMeasurement>();
}