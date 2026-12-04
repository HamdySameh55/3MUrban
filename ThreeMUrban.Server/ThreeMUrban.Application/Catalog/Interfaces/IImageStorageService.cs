namespace ThreeMUrban.Application.Catalog.Interfaces;

public interface IImageStorageService
{
    Task<(string StorageKey, string ImageUrl)> SaveImageAsync(Stream stream, string originalFileName, string contentType, CancellationToken ct = default);
    Task DeleteImageAsync(string storageKey, CancellationToken ct = default);
}
