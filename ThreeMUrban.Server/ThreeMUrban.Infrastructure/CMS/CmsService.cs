using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.CMS.DTOs;
using ThreeMUrban.Application.CMS.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Catalog.Interfaces;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.CMS;

public class CmsService : ICmsService
{
    private readonly AppDbContext _db;
    private readonly IImageStorageService _storage;

    public CmsService(AppDbContext db, IImageStorageService storage)
    {
        _db = db;
        _storage = storage;
    }

    public async Task<List<HeroSlideDto>> GetActiveHeroSlidesAsync(CancellationToken ct = default)
    {
        var slides = await _db.HeroSlides
            .AsNoTracking()
            .Where(h => h.IsActive)
            .OrderBy(h => h.DisplayOrder).ThenBy(h => h.Id)
            .ToListAsync(ct);
        return slides.Select(MapHero).ToList();
    }

    public async Task<List<HeroSlideDto>> GetAllHeroSlidesAsync(CancellationToken ct = default)
    {
        var slides = await _db.HeroSlides
            .AsNoTracking()
            .OrderBy(h => h.DisplayOrder).ThenBy(h => h.Id)
            .ToListAsync(ct);
        return slides.Select(MapHero).ToList();
    }

    public async Task<HeroSlideDto> CreateHeroSlideAsync(CreateHeroSlideRequest request, CancellationToken ct = default)
    {
        var slide = new HeroSlide
        {
            ImageUrl = "/images/hero-placeholder.jpg",
            StorageKey = string.Empty,
            TitleEn = request.TitleEn.Trim(),
            TitleAr = request.TitleAr.Trim(),
            SubtitleEn = request.SubtitleEn?.Trim(),
            SubtitleAr = request.SubtitleAr?.Trim(),
            CtaTextEn = request.CtaTextEn?.Trim(),
            CtaTextAr = request.CtaTextAr?.Trim(),
            CtaUrl = request.CtaUrl?.Trim(),
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.HeroSlides.Add(slide);
        await _db.SaveChangesAsync(ct);
        return MapHero(slide);
    }

    public async Task<HeroSlideDto> UpdateHeroSlideAsync(int id, UpdateHeroSlideRequest request, CancellationToken ct = default)
    {
        var slide = await _db.HeroSlides.FirstOrDefaultAsync(h => h.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Hero slide not found.");
        slide.TitleEn = request.TitleEn.Trim();
        slide.TitleAr = request.TitleAr.Trim();
        slide.SubtitleEn = request.SubtitleEn?.Trim();
        slide.SubtitleAr = request.SubtitleAr?.Trim();
        slide.CtaTextEn = request.CtaTextEn?.Trim();
        slide.CtaTextAr = request.CtaTextAr?.Trim();
        slide.CtaUrl = request.CtaUrl?.Trim();
        slide.DisplayOrder = request.DisplayOrder;
        slide.IsActive = request.IsActive;
        slide.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return MapHero(slide);
    }

    public async Task DeleteHeroSlideAsync(int id, CancellationToken ct = default)
    {
        var slide = await _db.HeroSlides.FirstOrDefaultAsync(h => h.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Hero slide not found.");
        if (!string.IsNullOrWhiteSpace(slide.StorageKey))
            await _storage.DeleteImageAsync(slide.StorageKey, ct);
        _db.HeroSlides.Remove(slide);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<HeroSlideDto> UploadHeroImageAsync(int id, Stream stream, string fileName, string contentType, CancellationToken ct = default)
    {
        var slide = await _db.HeroSlides.FirstOrDefaultAsync(h => h.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Hero slide not found.");
        var (storageKey, imageUrl) = await _storage.SaveImageAsync(stream, fileName, contentType, ct);
        if (!string.IsNullOrWhiteSpace(slide.StorageKey))
            await _storage.DeleteImageAsync(slide.StorageKey, ct);
        slide.StorageKey = storageKey;
        slide.ImageUrl = imageUrl;
        slide.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return MapHero(slide);
    }

    public async Task<bool> IsTickerEnabledAsync(CancellationToken ct = default)
    {
        var setting = await _db.StoreSettings.AsNoTracking().FirstOrDefaultAsync(s => s.Key == "TickerEnabled", ct);
        return setting != null && setting.ValueEn.Equals("true", StringComparison.OrdinalIgnoreCase);
    }

    public async Task SetTickerEnabledAsync(bool enabled, CancellationToken ct = default)
    {
        var setting = await _db.StoreSettings.FirstOrDefaultAsync(s => s.Key == "TickerEnabled", ct);
        if (setting == null)
        {
            setting = new StoreSetting
            {
                Key = "TickerEnabled",
                NameEn = "Ticker Enabled",
                NameAr = "تفعيل الشريط",
                ValueEn = enabled ? "true" : "false",
                ValueAr = enabled ? "true" : "false",
                IsConfigurable = true,
                UpdatedAt = DateTime.UtcNow
            };
            _db.StoreSettings.Add(setting);
        }
        else
        {
            setting.ValueEn = enabled ? "true" : "false";
            setting.ValueAr = enabled ? "true" : "false";
            setting.UpdatedAt = DateTime.UtcNow;
        }
        await _db.SaveChangesAsync(ct);
    }

    public async Task<List<AnnouncementDto>> GetActiveAnnouncementsAsync(CancellationToken ct = default)
    {
        if (!await IsTickerEnabledAsync(ct))
            return new List<AnnouncementDto>();
        var msgs = await _db.Announcements
            .AsNoTracking()
            .Where(a => a.IsActive)
            .OrderBy(a => a.DisplayOrder).ThenBy(a => a.Id)
            .ToListAsync(ct);
        return msgs.Select(MapAnnouncement).ToList();
    }

    public async Task<List<AnnouncementDto>> GetAllAnnouncementsAsync(CancellationToken ct = default)
    {
        var msgs = await _db.Announcements
            .AsNoTracking()
            .OrderBy(a => a.DisplayOrder).ThenBy(a => a.Id)
            .ToListAsync(ct);
        return msgs.Select(MapAnnouncement).ToList();
    }

    public async Task<AnnouncementDto> CreateAnnouncementAsync(CreateAnnouncementRequest request, CancellationToken ct = default)
    {
        var msg = new Announcement
        {
            MessageEn = request.MessageEn.Trim(),
            MessageAr = request.MessageAr.Trim(),
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.Announcements.Add(msg);
        await _db.SaveChangesAsync(ct);
        return MapAnnouncement(msg);
    }

    public async Task<AnnouncementDto> UpdateAnnouncementAsync(int id, UpdateAnnouncementRequest request, CancellationToken ct = default)
    {
        var msg = await _db.Announcements.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Announcement not found.");
        msg.MessageEn = request.MessageEn.Trim();
        msg.MessageAr = request.MessageAr.Trim();
        msg.DisplayOrder = request.DisplayOrder;
        msg.IsActive = request.IsActive;
        msg.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return MapAnnouncement(msg);
    }

    public async Task DeleteAnnouncementAsync(int id, CancellationToken ct = default)
    {
        var msg = await _db.Announcements.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Announcement not found.");
        _db.Announcements.Remove(msg);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<PublicHomepageContentDto> GetPublicHomepageContentAsync(CancellationToken ct = default)
    {
        return new PublicHomepageContentDto
        {
            HeroSlides = await GetActiveHeroSlidesAsync(ct),
            TickerEnabled = await IsTickerEnabledAsync(ct),
            Announcements = await GetActiveAnnouncementsAsync(ct)
        };
    }

    private static HeroSlideDto MapHero(HeroSlide h) => new()
    {
        Id = h.Id,
        ImageUrl = h.ImageUrl,
        TitleEn = h.TitleEn,
        TitleAr = h.TitleAr,
        SubtitleEn = h.SubtitleEn,
        SubtitleAr = h.SubtitleAr,
        CtaTextEn = h.CtaTextEn,
        CtaTextAr = h.CtaTextAr,
        CtaUrl = h.CtaUrl,
        DisplayOrder = h.DisplayOrder,
        IsActive = h.IsActive
    };

    private static AnnouncementDto MapAnnouncement(Announcement a) => new()
    {
        Id = a.Id,
        MessageEn = a.MessageEn,
        MessageAr = a.MessageAr,
        DisplayOrder = a.DisplayOrder,
        IsActive = a.IsActive
    };

    public async Task<List<SizeGuideDto>> GetActiveSizeGuidesAsync(CancellationToken ct = default)
    {
        var guides = await _db.SizeGuides
            .AsNoTracking()
            .Include(s => s.Categories)
            .Include(s => s.Measurements)
            .Where(s => s.IsActive)
            .OrderBy(s => s.DisplayOrder).ThenBy(s => s.Id)
            .ToListAsync(ct);
        return guides.Select(MapSizeGuide).ToList();
    }

    public async Task<List<SizeGuideDto>> GetAllSizeGuidesAsync(CancellationToken ct = default)
    {
        var guides = await _db.SizeGuides
            .AsNoTracking()
            .Include(s => s.Categories)
            .Include(s => s.Measurements)
            .OrderBy(s => s.DisplayOrder).ThenBy(s => s.Id)
            .ToListAsync(ct);
        return guides.Select(MapSizeGuide).ToList();
    }

    public async Task<SizeGuideDto?> GetSizeGuideByIdAsync(int id, CancellationToken ct = default)
    {
        var guide = await _db.SizeGuides
            .AsNoTracking()
            .Include(s => s.Categories)
            .Include(s => s.Measurements)
            .FirstOrDefaultAsync(s => s.Id == id, ct);
        return guide == null ? null : MapSizeGuide(guide);
    }

    public async Task<SizeGuideDto> CreateSizeGuideAsync(CreateSizeGuideRequest request, CancellationToken ct = default)
    {
        var guide = new SizeGuide
        {
            TitleEn = request.TitleEn.Trim(),
            TitleAr = request.TitleAr.Trim(),
            DescriptionEn = request.DescriptionEn?.Trim(),
            DescriptionAr = request.DescriptionAr?.Trim(),
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.SizeGuides.Add(guide);
        await _db.SaveChangesAsync(ct);

        foreach (var catId in request.CategoryIds.Distinct())
        {
            _db.SizeGuideCategories.Add(new SizeGuideCategory { SizeGuideId = guide.Id, CategoryId = catId });
        }
        foreach (var m in request.Measurements)
        {
            _db.SizeGuideMeasurements.Add(new SizeGuideMeasurement
            {
                SizeGuideId = guide.Id,
                SizeLabel = m.SizeLabel.Trim(),
                MeasurementNameEn = m.MeasurementNameEn.Trim(),
                MeasurementNameAr = m.MeasurementNameAr.Trim(),
                Value = m.Value.Trim(),
                DisplayOrder = m.DisplayOrder
            });
        }
        await _db.SaveChangesAsync(ct);
        return MapSizeGuide(await _db.SizeGuides.Include(s => s.Categories).Include(s => s.Measurements).FirstAsync(s => s.Id == guide.Id, ct));
    }

    public async Task<SizeGuideDto> UpdateSizeGuideAsync(int id, UpdateSizeGuideRequest request, CancellationToken ct = default)
    {
        var guide = await _db.SizeGuides
            .Include(s => s.Categories)
            .Include(s => s.Measurements)
            .FirstOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Size guide not found.");

        guide.TitleEn = request.TitleEn.Trim();
        guide.TitleAr = request.TitleAr.Trim();
        guide.DescriptionEn = request.DescriptionEn?.Trim();
        guide.DescriptionAr = request.DescriptionAr?.Trim();
        guide.DisplayOrder = request.DisplayOrder;
        guide.IsActive = request.IsActive;
        guide.UpdatedAt = DateTime.UtcNow;

        // Replace categories
        _db.SizeGuideCategories.RemoveRange(guide.Categories);
        foreach (var catId in request.CategoryIds.Distinct())
        {
            _db.SizeGuideCategories.Add(new SizeGuideCategory { SizeGuideId = guide.Id, CategoryId = catId });
        }

        // Replace measurements
        _db.SizeGuideMeasurements.RemoveRange(guide.Measurements);
        foreach (var m in request.Measurements)
        {
            _db.SizeGuideMeasurements.Add(new SizeGuideMeasurement
            {
                SizeGuideId = guide.Id,
                SizeLabel = m.SizeLabel.Trim(),
                MeasurementNameEn = m.MeasurementNameEn.Trim(),
                MeasurementNameAr = m.MeasurementNameAr.Trim(),
                Value = m.Value.Trim(),
                DisplayOrder = m.DisplayOrder
            });
        }

        await _db.SaveChangesAsync(ct);
        return MapSizeGuide(await _db.SizeGuides.Include(s => s.Categories).Include(s => s.Measurements).FirstAsync(s => s.Id == id, ct));
    }

    public async Task DeleteSizeGuideAsync(int id, CancellationToken ct = default)
    {
        var guide = await _db.SizeGuides.FirstOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Size guide not found.");
        if (!string.IsNullOrWhiteSpace(guide.StorageKey))
            await _storage.DeleteImageAsync(guide.StorageKey, ct);
        _db.SizeGuides.Remove(guide);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<SizeGuideDto> UploadSizeGuideImageAsync(int id, Stream stream, string fileName, string contentType, CancellationToken ct = default)
    {
        var guide = await _db.SizeGuides.FirstOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Size guide not found.");
        var (storageKey, imageUrl) = await _storage.SaveImageAsync(stream, fileName, contentType, ct);
        if (!string.IsNullOrWhiteSpace(guide.StorageKey))
            await _storage.DeleteImageAsync(guide.StorageKey, ct);
        guide.StorageKey = storageKey;
        guide.ImageUrl = imageUrl;
        guide.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return MapSizeGuide(await _db.SizeGuides.Include(s => s.Categories).Include(s => s.Measurements).FirstAsync(s => s.Id == id, ct));
    }

    private static SizeGuideDto MapSizeGuide(SizeGuide s) => new()
    {
        Id = s.Id,
        TitleEn = s.TitleEn,
        TitleAr = s.TitleAr,
        DescriptionEn = s.DescriptionEn,
        DescriptionAr = s.DescriptionAr,
        ImageUrl = s.ImageUrl,
        DisplayOrder = s.DisplayOrder,
        IsActive = s.IsActive,
        CategoryIds = s.Categories.Select(c => c.CategoryId).ToList(),
        Measurements = s.Measurements.OrderBy(m => m.DisplayOrder).ThenBy(m => m.Id).Select(m => new SizeGuideMeasurementDto
        {
            Id = m.Id,
            SizeLabel = m.SizeLabel,
            MeasurementNameEn = m.MeasurementNameEn,
            MeasurementNameAr = m.MeasurementNameAr,
            Value = m.Value,
            DisplayOrder = m.DisplayOrder
        }).ToList()
    };
}