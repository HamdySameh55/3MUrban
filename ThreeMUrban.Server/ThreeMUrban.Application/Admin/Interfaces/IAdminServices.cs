using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Application.Admin.Interfaces;

public interface IStoreSettingService
{
    Task<List<StoreSettingDto>> GetAllSettingsAsync(CancellationToken ct = default);
    Task<StoreSettingDto?> GetSettingByKeyAsync(string key, CancellationToken ct = default);
    Task<StoreSettingDto> UpdateSettingAsync(string key, UpdateStoreSettingRequest request, CancellationToken ct = default);
    Task<Dictionary<string, string>> GetPublicSettingsAsync(CancellationToken ct = default);
}

public interface IShippingMethodService
{
    Task<List<ShippingMethodDto>> GetAllMethodsAsync(bool includeInactive = true, CancellationToken ct = default);
    Task<ShippingMethodDto> CreateMethodAsync(CreateShippingMethodRequest request, CancellationToken ct = default);
    Task<ShippingMethodDto> UpdateMethodAsync(int id, UpdateShippingMethodRequest request, CancellationToken ct = default);
    Task DeleteMethodAsync(int id, CancellationToken ct = default);
}

public interface IAdminUserService
{
    Task<PagedResult<AdminUserDto>> GetUsersAsync(string? role, UserStatus? status, string? search, int page = 1, int pageSize = 20, CancellationToken ct = default);
    Task<AdminUserDto?> GetUserByIdAsync(int id, CancellationToken ct = default);
    Task<AdminUserDto> UpdateUserStatusAsync(int id, UserStatus status, CancellationToken ct = default);
    Task<AdminUserDto> CreateAdminUserAsync(CreateAdminUserRequest request, CancellationToken ct = default);
}

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetSummaryAsync(CancellationToken ct = default);
}
