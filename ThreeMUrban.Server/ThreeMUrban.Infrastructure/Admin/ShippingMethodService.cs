using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Admin.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Core.Entities;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Admin;

public class ShippingMethodService : IShippingMethodService
{
    private readonly AppDbContext _db;

    public ShippingMethodService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<List<ShippingMethodDto>> GetAllMethodsAsync(bool includeInactive = true, CancellationToken ct = default)
    {
        var query = _db.ShippingMethods.AsNoTracking().AsQueryable();
        if (!includeInactive)
        {
            query = query.Where(sm => sm.IsActive);
        }

        var list = await query.ToListAsync(ct);
        return list.Select(m => new ShippingMethodDto
        {
            Id = m.Id,
            Code = m.Code,
            NameEn = m.NameEn,
            NameAr = m.NameAr,
            Cost = m.Cost,
            DeliveryTime = m.DeliveryTime,
            IsActive = m.IsActive
        }).ToList();
    }

    public async Task<ShippingMethodDto> CreateMethodAsync(CreateShippingMethodRequest request, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.Code))
            throw new CatalogException("VALIDATION_ERROR", "Code is required.");
        if (string.IsNullOrWhiteSpace(request.NameEn) || string.IsNullOrWhiteSpace(request.NameAr))
            throw new CatalogException("VALIDATION_ERROR", "English and Arabic names are required.");
        if (request.Cost < 0)
            throw new CatalogException("VALIDATION_ERROR", "Shipping cost cannot be negative.");

        var code = request.Code.Trim().ToLowerInvariant();
        if (await _db.ShippingMethods.AnyAsync(sm => sm.Code == code, ct))
            throw new CatalogException("DUPLICATE_CODE", $"Shipping method with code '{code}' already exists.");

        var method = new ShippingMethod
        {
            Code = code,
            NameEn = request.NameEn.Trim(),
            NameAr = request.NameAr.Trim(),
            Cost = request.Cost,
            DeliveryTime = request.DeliveryTime?.Trim(),
            IsActive = true
        };

        _db.ShippingMethods.Add(method);
        await _db.SaveChangesAsync(ct);

        return new ShippingMethodDto
        {
            Id = method.Id,
            Code = method.Code,
            NameEn = method.NameEn,
            NameAr = method.NameAr,
            Cost = method.Cost,
            DeliveryTime = method.DeliveryTime,
            IsActive = method.IsActive
        };
    }

    public async Task<ShippingMethodDto> UpdateMethodAsync(int id, UpdateShippingMethodRequest request, CancellationToken ct = default)
    {
        var method = await _db.ShippingMethods.FirstOrDefaultAsync(sm => sm.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Shipping method not found.");

        if (string.IsNullOrWhiteSpace(request.NameEn) || string.IsNullOrWhiteSpace(request.NameAr))
            throw new CatalogException("VALIDATION_ERROR", "English and Arabic names are required.");
        if (request.Cost < 0)
            throw new CatalogException("VALIDATION_ERROR", "Shipping cost cannot be negative.");

        method.NameEn = request.NameEn.Trim();
        method.NameAr = request.NameAr.Trim();
        method.Cost = request.Cost;
        method.DeliveryTime = request.DeliveryTime?.Trim();
        method.IsActive = request.IsActive;

        await _db.SaveChangesAsync(ct);

        return new ShippingMethodDto
        {
            Id = method.Id,
            Code = method.Code,
            NameEn = method.NameEn,
            NameAr = method.NameAr,
            Cost = method.Cost,
            DeliveryTime = method.DeliveryTime,
            IsActive = method.IsActive
        };
    }

    public async Task DeleteMethodAsync(int id, CancellationToken ct = default)
    {
        var method = await _db.ShippingMethods.FirstOrDefaultAsync(sm => sm.Id == id, ct)
            ?? throw new CatalogException("NOT_FOUND", "Shipping method not found.");

        method.IsActive = false;
        await _db.SaveChangesAsync(ct);
    }
}
