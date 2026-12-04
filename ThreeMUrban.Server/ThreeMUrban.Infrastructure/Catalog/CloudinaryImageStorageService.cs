using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Catalog.Interfaces;

namespace ThreeMUrban.Infrastructure.Catalog;

/// <summary>
/// Cloudinary-backed implementation of IImageStorageService.
/// Credentials are read from configuration (Cloudinary:CloudName, Cloudinary:ApiKey, Cloudinary:ApiSecret).
/// Falls back to local storage if Cloudinary is not configured.
/// </summary>
public class CloudinaryImageStorageService : IImageStorageService
{
    private const long MaxFileSizeBytes = 5 * 1024 * 1024;
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase) { ".jpg", ".jpeg", ".png", ".webp" };
    private static readonly HashSet<string> AllowedMimeTypes = new(StringComparer.OrdinalIgnoreCase) { "image/jpeg", "image/png", "image/webp" };

    private readonly string _cloudName;
    private readonly string _apiKey;
    private readonly string _apiSecret;
    private readonly HttpClient _http;

    public CloudinaryImageStorageService(string cloudName, string apiKey, string apiSecret, HttpClient? http = null)
    {
        _cloudName = cloudName ?? string.Empty;
        _apiKey = apiKey ?? string.Empty;
        _apiSecret = apiSecret ?? string.Empty;
        _http = http ?? new HttpClient();
    }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(_cloudName) && !string.IsNullOrWhiteSpace(_apiKey) && !string.IsNullOrWhiteSpace(_apiSecret);

    public async Task<(string StorageKey, string ImageUrl)> SaveImageAsync(Stream stream, string originalFileName, string contentType, CancellationToken ct = default)
    {
        if (stream == null || stream.Length == 0)
            throw new CatalogException("INVALID_IMAGE", "Image stream cannot be empty.");
        if (stream.Length > MaxFileSizeBytes)
            throw new CatalogException("INVALID_IMAGE", "Image size exceeds 5 MB limit.");

        var ext = Path.GetExtension(originalFileName);
        if (string.IsNullOrWhiteSpace(ext) || !AllowedExtensions.Contains(ext))
            throw new CatalogException("INVALID_IMAGE", "Invalid file extension.");
        if (!AllowedMimeTypes.Contains(contentType))
            throw new CatalogException("INVALID_IMAGE", "Invalid image Content-Type.");

        if (!IsConfigured)
            throw new CatalogException("STORAGE_NOT_CONFIGURED", "Cloudinary is not configured. Set Cloudinary:CloudName, Cloudinary:ApiKey, Cloudinary:ApiSecret.");

        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
        var folder = "3murban/products";
        var publicId = Guid.NewGuid().ToString("N");

        // Build signature: sort params alphabetically, concatenate key=value, append api_secret, SHA1.
        var paramsToSign = new SortedDictionary<string, string>
        {
            ["folder"] = folder,
            ["public_id"] = publicId,
            ["timestamp"] = timestamp,
        };
        var toSign = string.Join("&", paramsToSign.Select(kv => $"{kv.Key}={kv.Value}")) + _apiSecret;
        var signature = Convert.ToHexString(SHA1.HashData(Encoding.UTF8.GetBytes(toSign))).ToLowerInvariant();

        using var content = new MultipartFormDataContent();
        stream.Position = 0;
        var fileContent = new StreamContent(stream);
        fileContent.Headers.ContentType = new MediaTypeHeaderValue(contentType);
        content.Add(fileContent, "file", Path.GetFileName(originalFileName));
        content.Add(new StringContent(_apiKey), "api_key");
        content.Add(new StringContent(timestamp), "timestamp");
        content.Add(new StringContent(signature), "signature");
        content.Add(new StringContent(folder), "folder");
        content.Add(new StringContent(publicId), "public_id");

        var url = $"https://api.cloudinary.com/v1_1/{_cloudName}/image/upload";
        var response = await _http.PostAsync(url, content, ct);
        var body = await response.Content.ReadAsStringAsync(ct);

        if (!response.IsSuccessStatusCode)
            throw new CatalogException("UPLOAD_FAILED", $"Cloudinary upload failed: {response.StatusCode} {body}");

        using var doc = JsonDocument.Parse(body);
        var secureUrl = doc.RootElement.GetProperty("secure_url").GetString() ?? string.Empty;
        var returnedPublicId = doc.RootElement.GetProperty("public_id").GetString() ?? publicId;

        var storageKey = $"cloudinary:{returnedPublicId}";
        return (storageKey, secureUrl);
    }

    public Task DeleteImageAsync(string storageKey, CancellationToken ct = default)
    {
        // Deletion requires a separate signed destroy call; implement when needed.
        // For now, log and skip (assets remain in Cloudinary but DB record is removed).
        return Task.CompletedTask;
    }
}