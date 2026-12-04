using Microsoft.EntityFrameworkCore;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Catalog.Interfaces;
using ThreeMUrban.Infrastructure.Data;

namespace ThreeMUrban.Infrastructure.Catalog;

public class SizeService : ISizeService
{
    private readonly AppDbContext _db;

    public SizeService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<ProductSizeDto>> GetAllSizesAsync(CancellationToken ct = default)
    {
        return await _db.Sizes
            .AsNoTracking()
            .OrderBy(s => s.IsNumeric)
            .ThenBy(s => s.Id)
            .Select(s => new ProductSizeDto
            {
                Id = s.Id,
                SizeCode = s.SizeCode,
                SizeNameEn = s.SizeNameEn,
                SizeNameAr = s.SizeNameAr,
                IsNumeric = s.IsNumeric
            })
            .ToListAsync(ct);
    }
}
