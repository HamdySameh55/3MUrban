using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using ThreeMUrban.Application.Carts.DTOs;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Cart;

public class CartAndWishlistTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public CartAndWishlistTests(TestWebApplicationFactory factory)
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

    private async Task<HttpClient> CreateCustomerClientAsync(string email, string name = "Cart User")
    {
        var client = _factory.CreateClient();
        await client.PostAsJsonAsync("/api/auth/register", new
        {
            name,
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

    private async Task<HttpClient> CreateAdminClientAsync()
    {
        var client = _factory.CreateClient();
        var loginRes = await client.PostAsJsonAsync("/api/auth/login", new
        {
            email = "bootstrap@test.com",
            password = "Bootstrap1!Test"
        });
        var csrfToken = ExtractCsrfToken(loginRes);
        if (!string.IsNullOrEmpty(csrfToken))
        {
            client.DefaultRequestHeaders.Add("X-CSRF-Token", csrfToken);
        }
        return client;
    }

    private async Task<(ProductDto product, ProductVariantDto variant)> CreateActiveProductWithVariantAsync(string nameEn, decimal price, int stock = 20)
    {
        var admin = await CreateAdminClientAsync();
        var catRes = await admin.GetAsync("/api/categories");
        var categories = await catRes.Content.ReadFromJsonAsync<List<CategoryDto>>();
        var sizeRes = await admin.GetAsync("/api/sizes");
        var sizes = await sizeRes.Content.ReadFromJsonAsync<List<ProductSizeDto>>();

        var prodRes = await admin.PostAsJsonAsync("/api/admin/products", new CreateProductRequest
        {
            CategoryId = categories![0].Id,
            NameEn = nameEn,
            NameAr = "منتج تجريبي",
            DescriptionEn = "Test item",
            DescriptionAr = "وصف اختباري",
            Price = price,
            Status = ProductStatus.Draft
        });
        var product = (await prodRes.Content.ReadFromJsonAsync<ProductDto>())!;

        var colorRes = await admin.PostAsJsonAsync($"/api/admin/products/{product.Id}/colors", new CreateProductColorRequest
        {
            ColorEn = "Navy Blue",
            ColorAr = "أزرق كحلي",
            Hex = "#000080",
            ImageMain = "/images/hoodie-navy.jpg"
        });
        var color = (await colorRes.Content.ReadFromJsonAsync<ProductColorDto>())!;

        var varRes = await admin.PostAsJsonAsync($"/api/admin/products/{product.Id}/variants", new CreateProductVariantRequest
        {
            ColorId = color.Id,
            SizeId = sizes![0].Id,
            StockQuantity = stock
        });
        var variant = (await varRes.Content.ReadFromJsonAsync<ProductVariantDto>())!;

        await admin.PatchAsJsonAsync($"/api/admin/products/{product.Id}/status", new { status = ProductStatus.Active });

        return (product, variant);
    }

    [Fact]
    public async Task Customer_CanGetEmptyCart_AndAddItems()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Cart Add Item Test", 200m, 15);
        var customer = await CreateCustomerClientAsync("cartcustomer1@test.com");

        // 1. Initial cart is empty
        var getRes = await customer.GetAsync("/api/cart");
        Assert.Equal(HttpStatusCode.OK, getRes.StatusCode);
        var cart = await getRes.Content.ReadFromJsonAsync<CartDto>();
        Assert.NotNull(cart);
        Assert.Empty(cart.Items);
        Assert.Equal(0, cart.TotalItems);
        Assert.Equal(0m, cart.Subtotal);

        // 2. Add item
        var addRes = await customer.PostAsJsonAsync("/api/cart/items", new AddCartItemRequest
        {
            ProductId = product.Id,
            VariantId = variant.Id,
            Quantity = 2
        });
        Assert.Equal(HttpStatusCode.OK, addRes.StatusCode);
        var updatedCart = await addRes.Content.ReadFromJsonAsync<CartDto>();
        Assert.NotNull(updatedCart);
        Assert.Single(updatedCart.Items);
        Assert.Equal(2, updatedCart.TotalItems);
        Assert.Equal(400m, updatedCart.Subtotal);
        Assert.Equal(200m, updatedCart.Items[0].Price);
    }

    [Fact]
    public async Task Customer_CanUpdateQuantity_AndRemoveItem()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Cart Update Item Test", 150m, 10);
        var customer = await CreateCustomerClientAsync("cartcustomer2@test.com");

        var addRes = await customer.PostAsJsonAsync("/api/cart/items", new AddCartItemRequest
        {
            ProductId = product.Id,
            VariantId = variant.Id,
            Quantity = 1
        });
        var cart = await addRes.Content.ReadFromJsonAsync<CartDto>();
        var itemId = cart!.Items[0].Id;

        // Update quantity to 4
        var updateRes = await customer.PutAsJsonAsync($"/api/cart/items/{itemId}", new UpdateCartItemQuantityRequest
        {
            Quantity = 4
        });
        Assert.Equal(HttpStatusCode.OK, updateRes.StatusCode);
        var updatedCart = await updateRes.Content.ReadFromJsonAsync<CartDto>();
        Assert.Equal(4, updatedCart!.TotalItems);
        Assert.Equal(600m, updatedCart.Subtotal);

        // Remove item
        var delRes = await customer.DeleteAsync($"/api/cart/items/{itemId}");
        Assert.Equal(HttpStatusCode.OK, delRes.StatusCode);
        var finalCart = await delRes.Content.ReadFromJsonAsync<CartDto>();
        Assert.Empty(finalCart!.Items);
    }

    [Fact]
    public async Task Customer_QuantityValidation_ExceedingLimit_ReturnsBadRequest()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Cart Quantity Limit Test", 100m, 5);
        var customer = await CreateCustomerClientAsync("cartcustomer3@test.com");

        // Requesting quantity > available stock (5)
        var addRes = await customer.PostAsJsonAsync("/api/cart/items", new AddCartItemRequest
        {
            ProductId = product.Id,
            VariantId = variant.Id,
            Quantity = 8
        });
        Assert.Equal(HttpStatusCode.BadRequest, addRes.StatusCode);

        // Requesting quantity > 10
        var invalidQtyRes = await customer.PostAsJsonAsync("/api/cart/items", new AddCartItemRequest
        {
            ProductId = product.Id,
            VariantId = variant.Id,
            Quantity = 15
        });
        Assert.Equal(HttpStatusCode.BadRequest, invalidQtyRes.StatusCode);
    }

    [Fact]
    public async Task MergeGuestCart_Idempotent_And_DetectsConflictingFingerprint()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Merge Test Item", 300m, 20);
        var customer = await CreateCustomerClientAsync("cartcustomer4@test.com");

        var opId = Guid.NewGuid().ToString();
        var mergeRequest = new MergeCartRequest
        {
            MergeOperationId = opId,
            Items = new List<GuestCartItemDto>
            {
                new() { ProductId = product.Id, VariantId = variant.Id, Quantity = 2 }
            }
        };

        // First merge succeeds
        var res1 = await customer.PostAsJsonAsync("/api/cart/merge", mergeRequest);
        Assert.Equal(HttpStatusCode.OK, res1.StatusCode);
        var cart1 = await res1.Content.ReadFromJsonAsync<CartDto>();
        Assert.Equal(2, cart1!.TotalItems);

        // Idempotent retry with same opId and same payload succeeds and returns same cart without duplicating items
        var res2 = await customer.PostAsJsonAsync("/api/cart/merge", mergeRequest);
        Assert.Equal(HttpStatusCode.OK, res2.StatusCode);
        var cart2 = await res2.Content.ReadFromJsonAsync<CartDto>();
        Assert.Equal(2, cart2!.TotalItems);

        // Same opId with conflicting payload (different quantity) returns 409 Conflict
        var conflictingRequest = new MergeCartRequest
        {
            MergeOperationId = opId,
            Items = new List<GuestCartItemDto>
            {
                new() { ProductId = product.Id, VariantId = variant.Id, Quantity = 5 }
            }
        };
        var conflictRes = await customer.PostAsJsonAsync("/api/cart/merge", conflictingRequest);
        Assert.Equal(HttpStatusCode.Conflict, conflictRes.StatusCode);
    }

    [Fact]
    public async Task ValidateGuestCart_PublicEndpoint_ReturnsCalculatedSubtotalAndThreshold()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Guest Validate Item", 250m, 10);
        var client = _factory.CreateClient();

        var validateRes = await client.PostAsJsonAsync("/api/cart/validate-guest", new ValidateGuestCartRequest
        {
            Items = new List<GuestCartItemDto>
            {
                new() { ProductId = product.Id, VariantId = variant.Id, Quantity = 2 }
            }
        });

        Assert.Equal(HttpStatusCode.OK, validateRes.StatusCode);
        var result = await validateRes.Content.ReadFromJsonAsync<GuestCartValidationResultDto>();
        Assert.NotNull(result);
        Assert.Single(result.Items);
        Assert.Equal(500m, result.Subtotal);
        Assert.True(result.QualifiesForFreeShipping);
        Assert.Equal(0m, result.AmountNeededForFreeShipping);
    }

    [Fact]
    public async Task Customer_CanAddToWishlist_AndRemoveFromWishlist()
    {
        var (product, _) = await CreateActiveProductWithVariantAsync("Wishlist Item Test", 400m);
        var customer = await CreateCustomerClientAsync("wishlistuser1@test.com");

        // 1. Initial wishlist is empty
        var getRes1 = await customer.GetAsync("/api/wishlist");
        Assert.Equal(HttpStatusCode.OK, getRes1.StatusCode);
        var list1 = await getRes1.Content.ReadFromJsonAsync<List<WishlistItemDto>>();
        Assert.Empty(list1!);

        // 2. Add to wishlist
        var addRes = await customer.PostAsync($"/api/wishlist/{product.Id}", null);
        Assert.Equal(HttpStatusCode.OK, addRes.StatusCode);
        var item = await addRes.Content.ReadFromJsonAsync<WishlistItemDto>();
        Assert.NotNull(item);
        Assert.Equal(product.Id, item.ProductId);

        // 3. Duplicate add is idempotent
        var dupRes = await customer.PostAsync($"/api/wishlist/{product.Id}", null);
        Assert.Equal(HttpStatusCode.OK, dupRes.StatusCode);

        // 4. Verify in list
        var getRes2 = await customer.GetAsync("/api/wishlist");
        var list2 = await getRes2.Content.ReadFromJsonAsync<List<WishlistItemDto>>();
        Assert.Single(list2!);

        // 5. Remove from wishlist
        var delRes = await customer.DeleteAsync($"/api/wishlist/{product.Id}");
        Assert.Equal(HttpStatusCode.NoContent, delRes.StatusCode);

        // 6. Verify empty
        var getRes3 = await customer.GetAsync("/api/wishlist");
        var list3 = await getRes3.Content.ReadFromJsonAsync<List<WishlistItemDto>>();
        Assert.Empty(list3!);
    }
}
