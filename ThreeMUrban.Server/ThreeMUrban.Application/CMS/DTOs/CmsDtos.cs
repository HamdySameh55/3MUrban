using ThreeMUrban.Application.Catalog.DTOs;

namespace ThreeMUrban.Application.CMS.DTOs;

public class HeroSlideDto
{
    public int Id { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? SubtitleEn { get; set; }
    public string? SubtitleAr { get; set; }
    public string? CtaTextEn { get; set; }
    public string? CtaTextAr { get; set; }
    public string? CtaUrl { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; }
}

public class CreateHeroSlideRequest
{
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? SubtitleEn { get; set; }
    public string? SubtitleAr { get; set; }
    public string? CtaTextEn { get; set; }
    public string? CtaTextAr { get; set; }
    public string? CtaUrl { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public class UpdateHeroSlideRequest
{
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? SubtitleEn { get; set; }
    public string? SubtitleAr { get; set; }
    public string? CtaTextEn { get; set; }
    public string? CtaTextAr { get; set; }
    public string? CtaUrl { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public class AnnouncementDto
{
    public int Id { get; set; }
    public string MessageEn { get; set; } = string.Empty;
    public string MessageAr { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; }
}

public class CreateAnnouncementRequest
{
    public string MessageEn { get; set; } = string.Empty;
    public string MessageAr { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public class UpdateAnnouncementRequest
{
    public string MessageEn { get; set; } = string.Empty;
    public string MessageAr { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
}

public class PublicHomepageContentDto
{
    public List<HeroSlideDto> HeroSlides { get; set; } = new();
    public bool TickerEnabled { get; set; }
    public List<AnnouncementDto> Announcements { get; set; } = new();
}