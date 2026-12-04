using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Catalog;

public class ProductImageTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public ProductImageTests(TestWebApplicationFactory factory)
    {
        _factory = factory;
    }

    private static string? ExtractCsrfToken(HttpResponseMessage response)
    {
        if (!response.Headers.TryGetValues("Set-Cookie", out var cookies))
            return null;

        foreach (var cookie in cookies)
        {
            var match = Regex.Match(cookie, @"3murban_csrf=([^;]+)");
            if (match.Success)
                return Uri.UnescapeDataString(match.Groups[1].Value);
        }
        return null;
    }

    private async Task<HttpClient> CreateAdminClientAsync()
    {
        var client = _factory.CreateClient();
        var loginRes = await client.PostAsJsonAsync("/api/auth/login", new
        {
            email = "bootstrap@test.com",
            password = "Bootstrap1!Test"
        });
        loginRes.EnsureSuccessStatusCode();

        var csrfToken = ExtractCsrfToken(loginRes);
        if (!string.IsNullOrEmpty(csrfToken))
        {
            client.DefaultRequestHeaders.Add("X-CSRF-Token", csrfToken);
        }

        return client;
    }

    private async Task<HttpClient> CreateCustomerClientAsync(string email = "imgcustomer@test.com")
    {
        var client = _factory.CreateClient();
        await client.PostAsJsonAsync("/api/auth/register", new
        {
            name = "Customer User",
            email,
            password = "Password1!"
        });
        var loginRes = await client.PostAsJsonAsync("/api/auth/login", new
        {
            email,
            password = "Password1!"
        });

        var csrfToken = ExtractCsrfToken(loginRes);
        if (!string.IsNullOrEmpty(csrfToken))
        {
            client.DefaultRequestHeaders.Add("X-CSRF-Token", csrfToken);
        }

        return client;
    }

    private static byte[] CreateValidJpegBytes()
    {
        // JPEG magic header: FF D8 FF E0 00 10 4A 46 49 46 00 01
        return new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01 };
    }

    private static byte[] CreateValidPngBytes()
    {
        // PNG magic header: 89 50 4E 47 0D 0A 1A 0A
        return new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52 };
    }

    private async Task<ProductDto> CreateTestProductAsync(HttpClient adminClient, string nameEn, ProductStatus status = ProductStatus.Draft)
    {
        var catRes = await adminClient.GetAsync("/api/categories");
        var categories = await catRes.Content.ReadFromJsonAsync<List<CategoryDto>>();

        var createRes = await adminClient.PostAsJsonAsync("/api/admin/products", new CreateProductRequest
        {
            CategoryId = categories![0].Id,
            NameEn = nameEn,
            NameAr = "منتج اختبار الصور",
            DescriptionEn = "Testing images",
            DescriptionAr = "اختبار الصور",
            Price = 500m,
            Status = status
        });
        createRes.EnsureSuccessStatusCode();
        return (await createRes.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    [Fact]
    public async Task Admin_CanUploadImage_ValidJpeg_ReturnsCreated()
    {
        var adminClient = await CreateAdminClientAsync();
        var product = await CreateTestProductAsync(adminClient, "Upload Image Test Item");

        using var content = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(CreateValidJpegBytes());
        fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");
        content.Add(fileContent, "file", "test-image.jpg");
        content.Add(new StringContent("true"), "isPrimary");
        content.Add(new StringContent("1"), "displayOrder");

        var response = await adminClient.PostAsync($"/api/admin/products/{product.Id}/images", content);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var imageDto = await response.Content.ReadFromJsonAsync<ProductImageDto>();
        Assert.NotNull(imageDto);
        Assert.Equal(product.Id, imageDto.ProductId);
        Assert.True(imageDto.IsPrimary);
        Assert.StartsWith("/images/products/", imageDto.ImageUrl);
    }

    [Fact]
    public async Task UploadImage_InvalidExtension_ReturnsBadRequest()
    {
        var adminClient = await CreateAdminClientAsync();
        var product = await CreateTestProductAsync(adminClient, "Invalid Ext Item");

        using var content = new MultipartFormDataContent();
        var fileContent = new ByteArrayContent(new byte[] { 1, 2, 3, 4, 5 });
        fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse("application/octet-stream");
        content.Add(fileContent, "file", "malicious.exe");

        var response = await adminClient.PostAsync($"/api/admin/products/{product.Id}/images", content);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UploadImage_MagicBytesMismatch_ReturnsBadRequest()
    {
        var adminClient = await CreateAdminClientAsync();
        var product = await CreateTestProductAsync(adminClient, "Magic Mismatch Item");

        using var content = new MultipartFormDataContent();
        // File extension says .jpg and MIME is image/jpeg, but body does not have JPEG magic bytes
        var fileContent = new ByteArrayContent(new byte[] { 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00 });
        fileContent.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");
        content.Add(fileContent, "file", "fake.jpg");

        var response = await adminClient.PostAsync($"/api/admin/products/{product.Id}/images", content);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Admin_SetPrimaryImage_EnforcesSinglePrimary()
    {
        var adminClient = await CreateAdminClientAsync();
        var product = await CreateTestProductAsync(adminClient, "Primary Switch Item");

        // 1. Upload first image (set as primary)
        using var content1 = new MultipartFormDataContent();
        var file1 = new ByteArrayContent(CreateValidJpegBytes());
        file1.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");
        content1.Add(file1, "file", "first.jpg");
        content1.Add(new StringContent("true"), "isPrimary");
        var res1 = await adminClient.PostAsync($"/api/admin/products/{product.Id}/images", content1);
        var img1 = await res1.Content.ReadFromJsonAsync<ProductImageDto>();

        // 2. Upload second image (not primary initially)
        using var content2 = new MultipartFormDataContent();
        var file2 = new ByteArrayContent(CreateValidPngBytes());
        file2.Headers.ContentType = MediaTypeHeaderValue.Parse("image/png");
        content2.Add(file2, "file", "second.png");
        content2.Add(new StringContent("false"), "isPrimary");
        var res2 = await adminClient.PostAsync($"/api/admin/products/{product.Id}/images", content2);
        var img2 = await res2.Content.ReadFromJsonAsync<ProductImageDto>();

        // 3. Make second image primary via PATCH
        var patchRes = await adminClient.PatchAsync($"/api/admin/products/{product.Id}/images/{img2!.Id}/primary", null);
        Assert.Equal(HttpStatusCode.OK, patchRes.StatusCode);

        // 4. Fetch product and verify: img2 is primary, img1 is not
        var prodRes = await adminClient.GetAsync($"/api/admin/products/{product.Id}");
        var updatedProd = await prodRes.Content.ReadFromJsonAsync<ProductDto>();
        Assert.NotNull(updatedProd);

        var first = updatedProd.Images.First(i => i.Id == img1!.Id);
        var second = updatedProd.Images.First(i => i.Id == img2.Id);

        Assert.False(first.IsPrimary);
        Assert.True(second.IsPrimary);
    }

    [Fact]
    public async Task Admin_CannotDeleteLastImage_OfActiveProduct_ReturnsBadRequest()
    {
        var adminClient = await CreateAdminClientAsync();
        var product = await CreateTestProductAsync(adminClient, "Active Delete Image Test");

        // Add a color
        var colorRes = await adminClient.PostAsJsonAsync($"/api/admin/products/{product.Id}/colors", new CreateProductColorRequest
        {
            ColorEn = "Blue",
            ColorAr = "أزرق",
            Hex = "#0000FF"
        });
        var color = await colorRes.Content.ReadFromJsonAsync<ProductColorDto>();

        var sizeRes = await adminClient.GetAsync("/api/sizes");
        var sizes = await sizeRes.Content.ReadFromJsonAsync<List<ProductSizeDto>>();

        // Add a variant
        await adminClient.PostAsJsonAsync($"/api/admin/products/{product.Id}/variants", new CreateProductVariantRequest
        {
            ColorId = color!.Id,
            SizeId = sizes![0].Id,
            StockQuantity = 10
        });

        // Upload only one image
        using var content = new MultipartFormDataContent();
        var file = new ByteArrayContent(CreateValidJpegBytes());
        file.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");
        content.Add(file, "file", "only-image.jpg");
        content.Add(new StringContent("true"), "isPrimary");
        var imgRes = await adminClient.PostAsync($"/api/admin/products/{product.Id}/images", content);
        var img = await imgRes.Content.ReadFromJsonAsync<ProductImageDto>();

        // Publish product (Active)
        var pubRes = await adminClient.PatchAsJsonAsync($"/api/admin/products/{product.Id}/status", new { status = ProductStatus.Active });
        Assert.Equal(HttpStatusCode.OK, pubRes.StatusCode);

        // Attempt to delete the only image -> should fail with BadRequest
        var delRes = await adminClient.DeleteAsync($"/api/admin/products/{product.Id}/images/{img!.Id}");
        Assert.Equal(HttpStatusCode.BadRequest, delRes.StatusCode);
    }

    [Fact]
    public async Task Admin_CanReorderImages_UpdatesDisplayOrder()
    {
        var adminClient = await CreateAdminClientAsync();
        var product = await CreateTestProductAsync(adminClient, "Reorder Test Item");

        // Upload img 1
        using var content1 = new MultipartFormDataContent();
        var file1 = new ByteArrayContent(CreateValidJpegBytes());
        file1.Headers.ContentType = MediaTypeHeaderValue.Parse("image/jpeg");
        content1.Add(file1, "file", "img1.jpg");
        content1.Add(new StringContent("1"), "displayOrder");
        var res1 = await adminClient.PostAsync($"/api/admin/products/{product.Id}/images", content1);
        var img1 = await res1.Content.ReadFromJsonAsync<ProductImageDto>();

        // Upload img 2
        using var content2 = new MultipartFormDataContent();
        var file2 = new ByteArrayContent(CreateValidPngBytes());
        file2.Headers.ContentType = MediaTypeHeaderValue.Parse("image/png");
        content2.Add(file2, "file", "img2.png");
        content2.Add(new StringContent("2"), "displayOrder");
        var res2 = await adminClient.PostAsync($"/api/admin/products/{product.Id}/images", content2);
        var img2 = await res2.Content.ReadFromJsonAsync<ProductImageDto>();

        // Reorder: img2 -> 1, img1 -> 2
        var reorderReq = new ReorderImagesRequest
        {
            Items = new List<ReorderImageItemRequest>
            {
                new() { ImageId = img2!.Id, DisplayOrder = 1 },
                new() { ImageId = img1!.Id, DisplayOrder = 2 }
            }
        };

        var patchRes = await adminClient.PatchAsJsonAsync($"/api/admin/products/{product.Id}/images/reorder", reorderReq);
        Assert.Equal(HttpStatusCode.NoContent, patchRes.StatusCode);

        // Verify product images order
        var prodRes = await adminClient.GetAsync($"/api/admin/products/{product.Id}");
        var updated = await prodRes.Content.ReadFromJsonAsync<ProductDto>();

        var firstInOrder = updated!.Images[0];
        var secondInOrder = updated.Images[1];

        Assert.Equal(img2.Id, firstInOrder.Id);
        Assert.Equal(img1.Id, secondInOrder.Id);
    }

    [Fact]
    public async Task Customer_CannotAccessAdminProductImages_Returns403()
    {
        var customerClient = await CreateCustomerClientAsync("hacker@test.com");
        var res = await customerClient.DeleteAsync("/api/admin/products/1/images/1");
        Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);
    }
}
