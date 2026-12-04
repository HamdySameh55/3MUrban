namespace ThreeMUrban.Core.Entities;

public class Size
{
    public int Id { get; set; }
    public string SizeCode { get; set; } = string.Empty;
    public string SizeNameEn { get; set; } = string.Empty;
    public string SizeNameAr { get; set; } = string.Empty;
    public bool IsNumeric { get; set; }

    // Navigation properties
    public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();
}