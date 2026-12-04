namespace ThreeMUrban.Application.CMS.DTOs;

public class SizeGuideDto
{
    public int Id { get; set; }
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? DescriptionEn { get; set; }
    public string? DescriptionAr { get; set; }
    public string? ImageUrl { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; }
    public List<int> CategoryIds { get; set; } = new();
    public List<SizeGuideMeasurementDto> Measurements { get; set; } = new();
}

public class SizeGuideMeasurementDto
{
    public int Id { get; set; }
    public string SizeLabel { get; set; } = string.Empty;
    public string MeasurementNameEn { get; set; } = string.Empty;
    public string MeasurementNameAr { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }
}

public class CreateSizeGuideRequest
{
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? DescriptionEn { get; set; }
    public string? DescriptionAr { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public List<int> CategoryIds { get; set; } = new();
    public List<SizeGuideMeasurementDto> Measurements { get; set; } = new();
}

public class UpdateSizeGuideRequest
{
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? DescriptionEn { get; set; }
    public string? DescriptionAr { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsActive { get; set; } = true;
    public List<int> CategoryIds { get; set; } = new();
    public List<SizeGuideMeasurementDto> Measurements { get; set; } = new();
}