using ThreeMUrban.Core.Enums;

namespace ThreeMUrban.Application.Admin.DTOs;

public class StoreSettingDto
{
    public int Id { get; set; }
    public string Key { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string ValueEn { get; set; } = string.Empty;
    public string ValueAr { get; set; } = string.Empty;
    public bool IsConfigurable { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class UpdateStoreSettingRequest
{
    public string ValueEn { get; set; } = string.Empty;
    public string ValueAr { get; set; } = string.Empty;
}

public class ShippingMethodDto
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public decimal Cost { get; set; }
    public string? DeliveryTime { get; set; }
    public bool IsActive { get; set; }
}

public class CreateShippingMethodRequest
{
    public string Code { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public decimal Cost { get; set; }
    public string? DeliveryTime { get; set; }
}

public class UpdateShippingMethodRequest
{
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public decimal Cost { get; set; }
    public string? DeliveryTime { get; set; }
    public bool IsActive { get; set; }
}

public class AdminUserDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public int TotalOrders { get; set; }
}

public class CreateAdminUserRequest
{
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}

public class UpdateUserStatusRequest
{
    public UserStatus Status { get; set; }
}

public class DashboardSummaryDto
{
    public int TotalOrders { get; set; }
    public int PendingOrders { get; set; }
    public int ProcessingOrders { get; set; }
    public int ShippedOrders { get; set; }
    public int DeliveredOrders { get; set; }
    public int CancelledOrders { get; set; }
    public decimal TotalRevenue { get; set; }
    public int TotalProducts { get; set; }
    public int LowStockVariantsCount { get; set; }
    public int TotalCustomers { get; set; }
}
