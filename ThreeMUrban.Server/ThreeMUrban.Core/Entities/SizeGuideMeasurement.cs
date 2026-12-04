namespace ThreeMUrban.Core.Entities;

public class SizeGuideMeasurement
{
    public int Id { get; set; }
    public int SizeGuideId { get; set; }
    public string SizeLabel { get; set; } = string.Empty;
    public string MeasurementNameEn { get; set; } = string.Empty;
    public string MeasurementNameAr { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
    public int DisplayOrder { get; set; }

    public SizeGuide SizeGuide { get; set; } = null!;
}