namespace ThreeMUrban.Core.Entities;

public class SizeGuideCategory
{
    public int SizeGuideId { get; set; }
    public int CategoryId { get; set; }

    public SizeGuide SizeGuide { get; set; } = null!;
    public Category Category { get; set; } = null!;
}