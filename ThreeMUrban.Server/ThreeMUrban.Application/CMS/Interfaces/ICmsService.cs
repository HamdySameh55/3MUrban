using ThreeMUrban.Application.CMS.DTOs;

namespace ThreeMUrban.Application.CMS.Interfaces;

public interface ICmsService
{
    Task<List<HeroSlideDto>> GetActiveHeroSlidesAsync(CancellationToken ct = default);
    Task<List<HeroSlideDto>> GetAllHeroSlidesAsync(CancellationToken ct = default);
    Task<HeroSlideDto> CreateHeroSlideAsync(CreateHeroSlideRequest request, CancellationToken ct = default);
    Task<HeroSlideDto> UpdateHeroSlideAsync(int id, UpdateHeroSlideRequest request, CancellationToken ct = default);
    Task DeleteHeroSlideAsync(int id, CancellationToken ct = default);
    Task<HeroSlideDto> UploadHeroImageAsync(int id, Stream stream, string fileName, string contentType, CancellationToken ct = default);

    Task<bool> IsTickerEnabledAsync(CancellationToken ct = default);
    Task SetTickerEnabledAsync(bool enabled, CancellationToken ct = default);
    Task<List<AnnouncementDto>> GetActiveAnnouncementsAsync(CancellationToken ct = default);
    Task<List<AnnouncementDto>> GetAllAnnouncementsAsync(CancellationToken ct = default);
    Task<AnnouncementDto> CreateAnnouncementAsync(CreateAnnouncementRequest request, CancellationToken ct = default);
    Task<AnnouncementDto> UpdateAnnouncementAsync(int id, UpdateAnnouncementRequest request, CancellationToken ct = default);
    Task DeleteAnnouncementAsync(int id, CancellationToken ct = default);

    Task<PublicHomepageContentDto> GetPublicHomepageContentAsync(CancellationToken ct = default);

    // Size guides
    Task<List<SizeGuideDto>> GetActiveSizeGuidesAsync(CancellationToken ct = default);
    Task<List<SizeGuideDto>> GetAllSizeGuidesAsync(CancellationToken ct = default);
    Task<SizeGuideDto?> GetSizeGuideByIdAsync(int id, CancellationToken ct = default);
    Task<SizeGuideDto> CreateSizeGuideAsync(CreateSizeGuideRequest request, CancellationToken ct = default);
    Task<SizeGuideDto> UpdateSizeGuideAsync(int id, UpdateSizeGuideRequest request, CancellationToken ct = default);
    Task DeleteSizeGuideAsync(int id, CancellationToken ct = default);
    Task<SizeGuideDto> UploadSizeGuideImageAsync(int id, Stream stream, string fileName, string contentType, CancellationToken ct = default);
}