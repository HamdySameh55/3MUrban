namespace ThreeMUrban.Core.Entities;

public class ShippingMethod
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public decimal Cost { get; set; }
    public string? DeliveryTime { get; set; }
    public bool IsActive { get; set; } = true;
}