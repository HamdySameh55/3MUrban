using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Admin.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Admin;

public class StoreSettingService : IStoreSettingService
{
    private readonly AppDbContext _db;

    public StoreSettingService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<StoreSettingDto>> GetAllSettingsAsync(CancellationToken ct = default)
    {
        var settings = await _db.StoreSettings.AsNoTracking().ToListAsync(ct);
        return settings.Select(s => new StoreSettingDto
        {
            Id = s.Id,
            Key = s.Key,
            NameEn = s.NameEn,
            NameAr = s.NameAr,
            ValueEn = s.ValueEn,
            ValueAr = s.ValueAr,
            IsConfigurable = s.IsConfigurable,
            UpdatedAt = s.UpdatedAt
        }).ToList();
    }

    public async Task<StoreSettingDto?> GetSettingByKeyAsync(string key, CancellationToken ct = default)
    {
        var s = await _db.StoreSettings.AsNoTracking().FirstOrDefaultAsync(ss => ss.Key == key, ct);
        if (s == null) return null;

        return new StoreSettingDto
        {
            Id = s.Id,
            Key = s.Key,
            NameEn = s.NameEn,
            NameAr = s.NameAr,
            ValueEn = s.ValueEn,
            ValueAr = s.ValueAr,
            IsConfigurable = s.IsConfigurable,
            UpdatedAt = s.UpdatedAt
        };
    }

    public async Task<StoreSettingDto> UpdateSettingAsync(string key, UpdateStoreSettingRequest request, CancellationToken ct = default)
    {
        var setting = await _db.StoreSettings.FirstOrDefaultAsync(s => s.Key == key, ct)
            ?? throw new CatalogException("NOT_FOUND", $"Setting '{key}' not found.");

        if (!setting.IsConfigurable)
            throw new CatalogException("NOT_CONFIGURABLE", "This setting is protected and cannot be modified.");

        setting.ValueEn = request.ValueEn.Trim();
        setting.ValueAr = request.ValueAr.Trim();
        setting.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);

        return new StoreSettingDto
        {
            Id = setting.Id,
            Key = setting.Key,
            NameEn = setting.NameEn,
            NameAr = setting.NameAr,
            ValueEn = setting.ValueEn,
            ValueAr = setting.ValueAr,
            IsConfigurable = setting.IsConfigurable,
            UpdatedAt = setting.UpdatedAt
        };
    }

    // Allowlist of settings safe to expose publicly (no secrets / admin-only values).
    private static readonly HashSet<string> PublicSettingKeys = new(StringComparer.OrdinalIgnoreCase)
    {
        "FreeShippingThreshold",
        "StandardShippingFee",
        "ExpressShippingFee",
        "StoreName",
    };

    public async Task<Dictionary<string, string>> GetPublicSettingsAsync(CancellationToken ct = default)
    {
        var settings = await _db.StoreSettings
            .AsNoTracking()
            .Where(s => PublicSettingKeys.Contains(s.Key))
            .ToListAsync(ct);
        return settings.ToDictionary(s => s.Key, s => s.ValueEn);
    }
}
