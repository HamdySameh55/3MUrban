namespace ThreeMUrban.Core.Entities;

public class HeroSlide
{
    public int Id { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string StorageKey { get; set; } = string.Empty;
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? SubtitleEn { get; set; }
    public string? SubtitleAr { get; set; }
    public string? CtaTextEn { get; set; }
    public string? CtaTextAr { get; set; }
    public string? CtaUrl { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}