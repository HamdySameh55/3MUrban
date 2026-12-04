using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Catalog.Interfaces;

namespace ThreeMUrban.Infrastructure.Catalog;

public class LocalImageStorageService : IImageStorageService
{
    private const long MaxFileSizeBytes = 5 * 1024 * 1024; // 5 MB
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp"
    };

    private static readonly HashSet<string> AllowedMimeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg", "image/png", "image/webp"
    };

    private readonly string _uploadDirectory;

    public LocalImageStorageService(string? uploadDirectory = null)
    {
        _uploadDirectory = uploadDirectory ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "images", "products");

        if (!Directory.Exists(_uploadDirectory))
        {
            Directory.CreateDirectory(_uploadDirectory);
        }
    }

    public async Task<(string StorageKey, string ImageUrl)> SaveImageAsync(Stream stream, string originalFileName, string contentType, CancellationToken ct = default)
    {
        if (stream == null || stream.Length == 0)
            throw new CatalogException("INVALID_IMAGE", "Image stream cannot be empty.");

        if (stream.Length > MaxFileSizeBytes)
            throw new CatalogException("INVALID_IMAGE", "Image size exceeds 5 MB limit.");

        var ext = Path.GetExtension(originalFileName);
        if (string.IsNullOrWhiteSpace(ext) || !AllowedExtensions.Contains(ext))
            throw new CatalogException("INVALID_IMAGE", "Invalid file extension. Allowed extensions are: .jpg, .jpeg, .png, .webp.");

        if (!AllowedMimeTypes.Contains(contentType))
            throw new CatalogException("INVALID_IMAGE", "Invalid image Content-Type.");

        // Read first 16 bytes for magic bytes validation
        var header = new byte[16];
        var bytesRead = await stream.ReadAsync(header.AsMemory(0, 16), ct);
        stream.Position = 0; // reset for full copy

        if (!ValidateMagicBytes(header, bytesRead, ext))
            throw new CatalogException("INVALID_IMAGE", "File content does not match the expected image signature.");

        // Generate safe random filename to prevent collisions and path traversal
        var normalizedExt = ext.ToLowerInvariant();
        if (normalizedExt == ".jpeg") normalizedExt = ".jpg";
        var fileName = $"{Guid.NewGuid():N}{normalizedExt}";
        var filePath = Path.Combine(_uploadDirectory, fileName);

        // Security check: ensure path is within uploadDirectory
        var fullPath = Path.GetFullPath(filePath);
        if (!fullPath.StartsWith(Path.GetFullPath(_uploadDirectory), StringComparison.OrdinalIgnoreCase))
            throw new CatalogException("SECURITY_ERROR", "Path traversal detected.");

        using (var dest = new FileStream(fullPath, FileMode.Create, FileAccess.Write, FileShare.None, 4096, useAsync: true))
        {
            await stream.CopyToAsync(dest, ct);
        }

        var storageKey = $"products/{fileName}";
        var imageUrl = $"/images/products/{fileName}";
        return (storageKey, imageUrl);
    }

    public Task DeleteImageAsync(string storageKey, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey))
            return Task.CompletedTask;

        var fileName = Path.GetFileName(storageKey);
        var filePath = Path.Combine(_uploadDirectory, fileName);

        var fullPath = Path.GetFullPath(filePath);
        if (fullPath.StartsWith(Path.GetFullPath(_uploadDirectory), StringComparison.OrdinalIgnoreCase) && File.Exists(fullPath))
        {
            try
            {
                File.Delete(fullPath);
            }
            catch
            {
                // Ignore file system errors on cleanup
            }
        }

        return Task.CompletedTask;
    }

    private static bool ValidateMagicBytes(byte[] header, int length, string extension)
    {
        if (length < 4) return false;

        var ext = extension.ToLowerInvariant();

        if (ext is ".jpg" or ".jpeg")
        {
            // JPEG: FF D8 FF
            return header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;
        }

        if (ext == ".png")
        {
            // PNG: 89 50 4E 47 0D 0A 1A 0A
            if (length < 8) return false;
            return header[0] == 0x89 && header[1] == 0x50 && header[2] == 0x4E && header[3] == 0x47 &&
                   header[4] == 0x0D && header[5] == 0x0A && header[6] == 0x1A && header[7] == 0x0A;
        }

        if (ext == ".webp")
        {
            // WEBP: RIFF at 0..3 and WEBP at 8..11
            if (length < 12) return false;
            var isRiff = header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46;
            var isWebp = header[8] == 0x57 && header[9] == 0x45 && header[10] == 0x42 && header[11] == 0x50;
            return isRiff && isWebp;
        }

        return false;
    }
}
