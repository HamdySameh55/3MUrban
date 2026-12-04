namespace ThreeMUrban.Core.Entities;

public class StoreSetting
{
    public int Id { get; set; }
    public string Key { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string ValueEn { get; set; } = string.Empty;
    public string ValueAr { get; set; } = string.Empty;
    public bool IsConfigurable { get; set; } = true;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}