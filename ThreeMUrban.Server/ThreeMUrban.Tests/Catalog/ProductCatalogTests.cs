using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Catalog;

public class ProductCatalogTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public ProductCatalogTests(TestWebApplicationFactory factory)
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

    private async Task<HttpClient> CreateCustomerClientAsync(string email = "catalogcustomer@test.com")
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

    [Fact]
    public async Task GetCategories_ReturnsSuccessWithDefaultCategories()
    {
        var client = _factory.CreateClient();
        var response = await client.GetAsync("/api/categories");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var categories = await response.Content.ReadFromJsonAsync<List<CategoryDto>>();
        Assert.NotNull(categories);
        Assert.NotEmpty(categories);
        Assert.Contains(categories, c => c.Slug == "men");
    }

    [Fact]
    public async Task GetSizes_ReturnsStandardSizes()
    {
        var client = _factory.CreateClient();
        var response = await client.GetAsync("/api/sizes");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var sizes = await response.Content.ReadFromJsonAsync<List<ProductSizeDto>>();
        Assert.NotNull(sizes);
        Assert.Contains(sizes, s => s.SizeCode == "M");
        Assert.Contains(sizes, s => s.SizeCode == "One Size");
        Assert.Contains(sizes, s => s.SizeCode == "42");
    }

    [Fact]
    public async Task Admin_CanCreateProduct_AndManageVariantsAndStock()
    {
        var adminClient = await CreateAdminClientAsync();

        // 1. Get categories and sizes
        var catRes = await adminClient.GetAsync("/api/categories");
        var categories = await catRes.Content.ReadFromJsonAsync<List<CategoryDto>>();
        var categoryId = categories![0].Id;

        var sizeRes = await adminClient.GetAsync("/api/sizes");
        var sizes = await sizeRes.Content.ReadFromJsonAsync<List<ProductSizeDto>>();
        var sizeM = sizes!.First(s => s.SizeCode == "M");

        // 2. Create a product in Draft
        var createReq = new CreateProductRequest
        {
            CategoryId = categoryId,
            NameEn = "Urban Oversized Hoodie",
            NameAr = "هودي أوفرسايز عصري",
            DescriptionEn = "Comfortable heavyweight hoodie.",
            DescriptionAr = "هودي ثقيل ومريح بتصميم عصري.",
            Price = 650.00m,
            CompareAtPrice = 800.00m,
            Status = ProductStatus.Draft
        };

        var createRes = await adminClient.PostAsJsonAsync("/api/admin/products", createReq);
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var product = await createRes.Content.ReadFromJsonAsync<ProductDto>();
        Assert.NotNull(product);
        Assert.Equal("Urban Oversized Hoodie", product.NameEn);
        Assert.Equal("draft", product.Status);

        // 3. Add a color
        var colorRes = await adminClient.PostAsJsonAsync($"/api/admin/products/{product.Id}/colors", new CreateProductColorRequest
        {
            ColorEn = "Midnight Black",
            ColorAr = "أسود ليلي",
            Hex = "#1A1A1A",
            ImageMain = "/images/hoodie-black.jpg"
        });
        Assert.Equal(HttpStatusCode.OK, colorRes.StatusCode);
        var color = await colorRes.Content.ReadFromJsonAsync<ProductColorDto>();
        Assert.NotNull(color);

        // 4. Add a variant with stock
        var variantRes = await adminClient.PostAsJsonAsync($"/api/admin/products/{product.Id}/variants", new CreateProductVariantRequest
        {
            ColorId = color.Id,
            SizeId = sizeM.Id,
            StockQuantity = 25
        });
        Assert.Equal(HttpStatusCode.OK, variantRes.StatusCode);
        var variant = await variantRes.Content.ReadFromJsonAsync<ProductVariantDto>();
        Assert.NotNull(variant);
        Assert.Equal(25, variant.StockQuantity);

        // 5. Update stock
        var stockRes = await adminClient.PatchAsJsonAsync($"/api/admin/products/{product.Id}/variants/{variant.Id}/stock", new UpdateVariantStockRequest
        {
            StockQuantity = 30
        });
        Assert.Equal(HttpStatusCode.OK, stockRes.StatusCode);
        var updatedVariant = await stockRes.Content.ReadFromJsonAsync<ProductVariantDto>();
        Assert.Equal(30, updatedVariant!.StockQuantity);

        // 6. Publish product (since it has valid names, price, color, variant, and imageMain, it should publish)
        var publishRes = await adminClient.PatchAsJsonAsync($"/api/admin/products/{product.Id}/status", new { status = ProductStatus.Active });
        Assert.Equal(HttpStatusCode.OK, publishRes.StatusCode);
        var published = await publishRes.Content.ReadFromJsonAsync<ProductDto>();
        Assert.Equal("active", published!.Status);

        // 7. Verify public can now find it
        var publicClient = _factory.CreateClient();
        var publicRes = await publicClient.GetAsync($"/api/products/{published.Slug}");
        Assert.Equal(HttpStatusCode.OK, publicRes.StatusCode);
        var publicProduct = await publicRes.Content.ReadFromJsonAsync<ProductDto>();
        Assert.NotNull(publicProduct);
        Assert.Equal(30, publicProduct.TotalStock);
        Assert.True(publicProduct.InStock);
    }

    [Fact]
    public async Task Publish_ProductWithoutColorsOrVariants_FailsValidation()
    {
        var adminClient = await CreateAdminClientAsync();

        var catRes = await adminClient.GetAsync("/api/categories");
        var categories = await catRes.Content.ReadFromJsonAsync<List<CategoryDto>>();

        // Create bare draft product
        var createRes = await adminClient.PostAsJsonAsync("/api/admin/products", new CreateProductRequest
        {
            CategoryId = categories![0].Id,
            NameEn = "Incomplete Product",
            NameAr = "منتج غير مكتمل",
            DescriptionEn = "No variants yet",
            DescriptionAr = "لا يوجد تنوعات بعد",
            Price = 100m,
            Status = ProductStatus.Draft
        });
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var product = await createRes.Content.ReadFromJsonAsync<ProductDto>();

        // Attempting to publish must fail
        var publishRes = await adminClient.PatchAsJsonAsync($"/api/admin/products/{product!.Id}/status", new { status = ProductStatus.Active });
        Assert.Equal(HttpStatusCode.BadRequest, publishRes.StatusCode);
    }

    [Fact]
    public async Task Customer_CannotAccessAdminProductEndpoints_Returns403()
    {
        var customerClient = await CreateCustomerClientAsync("badactor@test.com");
        var res = await customerClient.PostAsJsonAsync("/api/admin/products", new CreateProductRequest());

        Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);
    }

    [Fact]
    public async Task Public_CannotSeeDraftProducts()
    {
        var adminClient = await CreateAdminClientAsync();
        var catRes = await adminClient.GetAsync("/api/categories");
        var categories = await catRes.Content.ReadFromJsonAsync<List<CategoryDto>>();

        var createRes = await adminClient.PostAsJsonAsync("/api/admin/products", new CreateProductRequest
        {
            CategoryId = categories![0].Id,
            NameEn = "Secret Draft Jacket",
            NameAr = "جاكيت مسودة سري",
            DescriptionEn = "Coming soon",
            DescriptionAr = "قريباً",
            Price = 900m,
            Status = ProductStatus.Draft
        });
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var product = await createRes.Content.ReadFromJsonAsync<ProductDto>();

        // Public request by slug must return 404
        var publicClient = _factory.CreateClient();
        var publicRes = await publicClient.GetAsync($"/api/products/{product!.Slug}");
        Assert.Equal(HttpStatusCode.NotFound, publicRes.StatusCode);

        // Public list must not include it
        var listRes = await publicClient.GetAsync("/api/products?search=Secret+Draft+Jacket");
        var list = await listRes.Content.ReadFromJsonAsync<PagedResult<ProductSummaryDto>>();
        Assert.Empty(list!.Items);
    }

    [Fact]
    public async Task DeleteColor_WhenColorHasVariants_ReturnsBadRequest()
    {
        var adminClient = await CreateAdminClientAsync();
        var catRes = await adminClient.GetAsync("/api/categories");
        var categories = await catRes.Content.ReadFromJsonAsync<List<CategoryDto>>();
        var sizeRes = await adminClient.GetAsync("/api/sizes");
        var sizes = await sizeRes.Content.ReadFromJsonAsync<List<ProductSizeDto>>();

        // Create product
        var createRes = await adminClient.PostAsJsonAsync("/api/admin/products", new CreateProductRequest
        {
            CategoryId = categories![0].Id,
            NameEn = "Color Protect Item",
            NameAr = "عنصر حماية اللون",
            DescriptionEn = "Desc",
            DescriptionAr = "وصف",
            Price = 200m
        });
        Assert.Equal(HttpStatusCode.Created, createRes.StatusCode);
        var product = await createRes.Content.ReadFromJsonAsync<ProductDto>();

        // Add color
        var colorRes = await adminClient.PostAsJsonAsync($"/api/admin/products/{product!.Id}/colors", new CreateProductColorRequest
        {
            ColorEn = "Emerald Green",
            ColorAr = "أخضر زمردي",
            Hex = "#005522"
        });
        var color = await colorRes.Content.ReadFromJsonAsync<ProductColorDto>();

        // Add variant referencing this color
        await adminClient.PostAsJsonAsync($"/api/admin/products/{product.Id}/variants", new CreateProductVariantRequest
        {
            ColorId = color!.Id,
            SizeId = sizes![0].Id,
            StockQuantity = 10
        });

        // Try deleting color -> should fail
        var deleteRes = await adminClient.DeleteAsync($"/api/admin/products/{product.Id}/colors/{color.Id}");
        Assert.Equal(HttpStatusCode.BadRequest, deleteRes.StatusCode);
    }
}
