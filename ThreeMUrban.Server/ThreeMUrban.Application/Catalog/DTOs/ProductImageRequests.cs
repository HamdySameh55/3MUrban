namespace ThreeMUrban.Application.Catalog.DTOs;

public class UploadProductImageRequest
{
    public int? ColorId { get; set; }
    public bool IsPrimary { get; set; }
    public int DisplayOrder { get; set; }
}

public class ReorderImagesRequest
{
    public List<ReorderImageItemRequest> Items { get; set; } = new();
}

public class ReorderImageItemRequest
{
    public int ImageId { get; set; }
    public int DisplayOrder { get; set; }
}
