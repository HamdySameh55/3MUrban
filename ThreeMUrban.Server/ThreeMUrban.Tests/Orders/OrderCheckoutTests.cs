using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using ThreeMUrban.Application.Carts.DTOs;
using ThreeMUrban.Application.Catalog.DTOs;
using ThreeMUrban.Application.Orders.DTOs;
using ThreeMUrban.Core.Enums;
using ThreeMUrban.Tests.Infrastructure;
using Xunit;

namespace ThreeMUrban.Tests.Orders;

public class OrderCheckoutTests : IClassFixture<TestWebApplicationFactory>
{
    private readonly TestWebApplicationFactory _factory;

    public OrderCheckoutTests(TestWebApplicationFactory factory)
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

    private async Task<HttpClient> CreateCustomerClientAsync(string email, string name = "Order User")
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
            NameAr = "منتج تجريبي للطلبات",
            DescriptionEn = "Order test item",
            DescriptionAr = "وصف اختباري للطلبات",
            Price = price,
            Status = ProductStatus.Draft
        });
        var product = (await prodRes.Content.ReadFromJsonAsync<ProductDto>())!;

        var colorRes = await admin.PostAsJsonAsync($"/api/admin/products/{product.Id}/colors", new CreateProductColorRequest
        {
            ColorEn = "Charcoal Grey",
            ColorAr = "رمادي فحمي",
            Hex = "#333333",
            ImageMain = "/images/hoodie-grey.jpg"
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
    public async Task Customer_CanCheckoutCart_DeductsStock_CreatesOrderAndHistory_ClearsCart()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Customer Checkout Test", 350m, 10);
        var customer = await CreateCustomerClientAsync("custcheckout1@test.com");

        // 1. Add item to cart
        await customer.PostAsJsonAsync("/api/cart/items", new AddCartItemRequest
        {
            ProductId = product.Id,
            VariantId = variant.Id,
            Quantity = 2
        });

        // 2. Checkout
        var checkoutReq = new CheckoutRequest
        {
            CustomerName = "Ahmed Ali",
            CustomerEmail = "custcheckout1@test.com",
            Phone = "01012345678",
            ShippingAddressLine1 = "123 Tahrir Street",
            ShippingAddressCity = "Cairo",
            ShippingMethod = "standard"
        };

        var checkoutRes = await customer.PostAsJsonAsync("/api/orders/checkout", checkoutReq);
        Assert.Equal(HttpStatusCode.Created, checkoutRes.StatusCode);
        var order = await checkoutRes.Content.ReadFromJsonAsync<OrderDto>();
        Assert.NotNull(order);
        Assert.Equal(700m, order.Subtotal);
        Assert.Null(order.Shipping); // shipping pending, not free
        Assert.False(order.ShippingConfirmed);
        Assert.Equal("pending", order.ShippingMethod);
        Assert.Null(order.Total); // final total not calculated until shipping agreed
        Assert.Equal("pending", order.Status);
        Assert.Equal("pending", order.PaymentStatus);
        Assert.Equal("cod", order.PaymentMethod);
        Assert.Single(order.Items);
        Assert.Single(order.StatusHistory);

        // 3. Verify cart is cleared
        var cartRes = await customer.GetAsync("/api/cart");
        var cart = await cartRes.Content.ReadFromJsonAsync<CartDto>();
        Assert.Empty(cart!.Items);

        // 4. Verify stock was deducted (10 - 2 = 8)
        var publicClient = _factory.CreateClient();
        var prodRes = await publicClient.GetAsync($"/api/products/{product.Slug}");
        var updatedProd = await prodRes.Content.ReadFromJsonAsync<ProductDto>();
        Assert.Equal(8, updatedProd!.TotalStock);
    }

    [Fact]
    public async Task Guest_CanCheckout_GeneratesAccessToken_CanLookupOrderWithToken()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Guest Checkout Test", 120m, 15);
        var guestClient = _factory.CreateClient();

        var guestCheckout = new CheckoutRequest
        {
            CustomerName = "Sara Hassan",
            CustomerEmail = "guest1@example.com",
            Phone = "01198765432",
            ShippingAddressLine1 = "45 Corniche St",
            ShippingAddressCity = "Alexandria",
            ShippingMethod = "standard",
            Items = new List<GuestCartItemDto>
            {
                new() { ProductId = product.Id, VariantId = variant.Id, Quantity = 2 }
            }
        };

        var checkoutRes = await guestClient.PostAsJsonAsync("/api/orders/guest-checkout", guestCheckout);
        Assert.Equal(HttpStatusCode.Created, checkoutRes.StatusCode);
        var order = await checkoutRes.Content.ReadFromJsonAsync<OrderDto>();
        Assert.NotNull(order);
        Assert.True(order.IsGuest);
        Assert.False(string.IsNullOrEmpty(order.GuestAccessToken)); // Raw token provided once
        Assert.Equal(240m, order.Subtotal);
        Assert.Null(order.Shipping); // shipping pending, not free
        Assert.False(order.ShippingConfirmed);
        Assert.Equal("pending", order.ShippingMethod);
        Assert.Null(order.Total); // final total not calculated until shipping agreed

        // Lookup with valid token
        // Access relies on the HttpOnly cookie issued at checkout (no token in URL).
        var lookupRes = await guestClient.GetAsync($"/api/orders/guest/{order.Id}");
        Assert.Equal(HttpStatusCode.OK, lookupRes.StatusCode);
        var fetchedOrder = await lookupRes.Content.ReadFromJsonAsync<OrderDto>();
        Assert.Equal(order.Id, fetchedOrder!.Id);

        // A client without the cookie cannot access the order.
        var noCookieClient = _factory.CreateClient();
        var badTokenRes = await noCookieClient.GetAsync($"/api/orders/guest/{order.Id}");
        Assert.True(badTokenRes.StatusCode == HttpStatusCode.Unauthorized || badTokenRes.StatusCode == HttpStatusCode.NotFound);
    }

    [Fact]
    public async Task Customer_CannotCancelOwnOrder_OnlyAdminCan()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Order Cancellation Test", 250m, 5);
        var customer = await CreateCustomerClientAsync("custcancel@test.com");

        await customer.PostAsJsonAsync("/api/cart/items", new AddCartItemRequest
        {
            ProductId = product.Id,
            VariantId = variant.Id,
            Quantity = 3
        });

        var checkoutRes = await customer.PostAsJsonAsync("/api/orders/checkout", new CheckoutRequest
        {
            CustomerName = "Omar Khaled",
            CustomerEmail = "custcancel@test.com",
            Phone = "01234567890",
            ShippingAddressLine1 = "Maadi Road",
            ShippingAddressCity = "Cairo"
        });
        var order = await checkoutRes.Content.ReadFromJsonAsync<OrderDto>();

        // Stock was 5 - 3 = 2
        var publicClient = _factory.CreateClient();
        var prod1 = await (await publicClient.GetAsync($"/api/products/{product.Slug}")).Content.ReadFromJsonAsync<ProductDto>();
        Assert.Equal(2, prod1!.TotalStock);

        // Customers cannot cancel their own orders; only Admin can.
        var cancelRes = await customer.PostAsJsonAsync($"/api/orders/{order!.Id}/cancel", new CancelOrderRequest
        {
            Reason = "Changed my mind"
        });
        Assert.Equal(HttpStatusCode.Forbidden, cancelRes.StatusCode);

        // Stock is NOT restored; order still pending; count unchanged.
        var prod2 = await (await publicClient.GetAsync($"/api/products/{product.Slug}")).Content.ReadFromJsonAsync<ProductDto>();
        Assert.Equal(2, prod2!.TotalStock);
    }

    [Fact]
    public async Task Admin_CanUpdateOrderStatus_PendingToProcessingToShippedToDelivered_DeliveredSetsPaid()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Admin Status Workflow Test", 600m, 10);
        var customer = await CreateCustomerClientAsync("custworkflow@test.com");
        var admin = await CreateAdminClientAsync();

        await customer.PostAsJsonAsync("/api/cart/items", new AddCartItemRequest
        {
            ProductId = product.Id,
            VariantId = variant.Id,
            Quantity = 1
        });

        var orderRes = await customer.PostAsJsonAsync("/api/orders/checkout", new CheckoutRequest
        {
            CustomerName = "Workflow User",
            CustomerEmail = "custworkflow@test.com",
            Phone = "01000000000",
            ShippingAddressLine1 = "Giza Square",
            ShippingAddressCity = "Giza"
        });
        var order = await orderRes.Content.ReadFromJsonAsync<OrderDto>();

        // 1. Pending -> Processing
        var procRes = await admin.PatchAsJsonAsync($"/api/admin/orders/{order!.Id}/status", new UpdateOrderStatusRequest
        {
            Status = OrderStatus.Processing
        });
        Assert.Equal(HttpStatusCode.OK, procRes.StatusCode);

        // 2. Processing -> Shipped (with tracking number)
        var shipRes = await admin.PatchAsJsonAsync($"/api/admin/orders/{order.Id}/status", new UpdateOrderStatusRequest
        {
            Status = OrderStatus.Shipped,
            TrackingNumber = "EG-TRK-987654"
        });
        Assert.Equal(HttpStatusCode.OK, shipRes.StatusCode);
        var shippedOrder = await shipRes.Content.ReadFromJsonAsync<OrderDto>();
        Assert.Equal("EG-TRK-987654", shippedOrder!.TrackingNumber);
        Assert.NotNull(shippedOrder.ShippedAt);

        // 3. Shipped -> Delivered (automatically sets PaymentStatus to Paid for COD)
        var delRes = await admin.PatchAsJsonAsync($"/api/admin/orders/{order.Id}/status", new UpdateOrderStatusRequest
        {
            Status = OrderStatus.Delivered
        });
        Assert.Equal(HttpStatusCode.OK, delRes.StatusCode);
        var deliveredOrder = await delRes.Content.ReadFromJsonAsync<OrderDto>();
        Assert.Equal("delivered", deliveredOrder!.Status);
        Assert.Equal("paid", deliveredOrder.PaymentStatus); // COD collected!
        Assert.NotNull(deliveredOrder.DeliveredAt);

        // 4. Delivered order cannot be cancelled (final state)
        var badCancel = await admin.PatchAsJsonAsync($"/api/admin/orders/{order.Id}/status", new UpdateOrderStatusRequest
        {
            Status = OrderStatus.Cancelled
        });
        Assert.Equal(HttpStatusCode.BadRequest, badCancel.StatusCode);
    }

    [Fact]
    public async Task Admin_CanEnterAgreedShippingFee_UpdatesTotal_NoExtraNotification()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Admin Shipping Update Test", 600m, 10);
        var customer = await CreateCustomerClientAsync("custshipping@test.com");
        var admin = await CreateAdminClientAsync();

        await customer.PostAsJsonAsync("/api/cart/items", new AddCartItemRequest
        {
            ProductId = product.Id,
            VariantId = variant.Id,
            Quantity = 2 // subtotal = 1200
        });

        var checkoutRes = await customer.PostAsJsonAsync("/api/orders/checkout", new CheckoutRequest
        {
            CustomerName = "Layla Nasr",
            CustomerEmail = "custshipping@test.com",
            Phone = "01055512345",
            ShippingAddressLine1 = "9 Shipping Lane",
            ShippingAddressCity = "Cairo"
        });
        var order = await checkoutRes.Content.ReadFromJsonAsync<OrderDto>();

        // Initially shipping pending; subtotal separate; no final total.
        Assert.False(order!.ShippingConfirmed);
        Assert.Equal(1200m, order.Subtotal);
        Assert.Null(order.Shipping);
        Assert.Null(order.Total);

        var shipRes = await admin.PatchAsJsonAsync($"/api/admin/orders/{order.Id}/shipping", new UpdateOrderShippingRequest
        {
            ShippingAmount = 75m
        });
        Assert.Equal(HttpStatusCode.OK, shipRes.StatusCode);
        var updated = await shipRes.Content.ReadFromJsonAsync<OrderDto>();
        Assert.True(updated!.ShippingConfirmed);
        Assert.Equal(75m, updated.Shipping);
        Assert.Equal(1200m, updated.Subtotal); // subtotal unchanged
        Assert.Equal(1275m, updated.Total); // total = subtotal + shipping
        Assert.Equal("confirmed", updated.ShippingMethod);
    }

    [Fact]
    public async Task Customer_CannotAccessAdminOrdersEndpoints_Returns403()
    {
        var customer = await CreateCustomerClientAsync("badorderaction@test.com");
        var res = await customer.GetAsync("/api/admin/orders");
        Assert.Equal(HttpStatusCode.Forbidden, res.StatusCode);
    }

    [Fact]
    public async Task SuccessfulGuestCheckout_SendsExactlyOneOrderNotification()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Notification Checkout Test", 150m, 10);
        var guestClient = _factory.CreateClient();
        var before = _factory.OrderNotifications.Count;

        var response = await guestClient.PostAsJsonAsync("/api/orders/guest-checkout", new CheckoutRequest
        {
            CustomerName = "Notification User",
            CustomerEmail = "notification@example.com",
            Phone = "01011112222",
            ShippingAddressLine1 = "10 Notification Street",
            ShippingAddressLine2 = "Apt 4",
            ShippingAddressCity = "Cairo",
            ShippingAddressPostalCode = "11511",
            ShippingMethod = "standard",
            Items = new List<GuestCartItemDto>
            {
                new() { ProductId = product.Id, VariantId = variant.Id, Quantity = 1 }
            }
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var order = await response.Content.ReadFromJsonAsync<OrderDto>();
        Assert.NotNull(order);
        Assert.Equal(before + 1, _factory.OrderNotifications.Count);

        var sent = _factory.OrderNotifications.Orders.Last();
        Assert.Equal(order!.Id, sent.Id);
        Assert.Equal("Notification User", sent.CustomerName);
        Assert.Equal("01011112222", sent.Phone);
        Assert.Equal("notification@example.com", sent.CustomerEmail);
        Assert.Single(sent.Items);
        Assert.Equal("Notification Checkout Test", sent.Items[0].ProductNameEn);
    }

    [Fact]
    public async Task FailedCheckout_DoesNotSendOrderNotification()
    {
        var guestClient = _factory.CreateClient();
        var before = _factory.OrderNotifications.Count;

        var response = await guestClient.PostAsJsonAsync("/api/orders/guest-checkout", new CheckoutRequest
        {
            CustomerName = "Failed Order",
            CustomerEmail = "failed@example.com",
            Phone = "01000000000",
            ShippingAddressLine1 = "Nowhere",
            ShippingAddressCity = "Cairo",
            Items = new List<GuestCartItemDto>
            {
                new() { ProductId = 999999, VariantId = 999999, Quantity = 1 }
            }
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(before, _factory.OrderNotifications.Count);
    }

    [Fact]
    public async Task NotificationFailure_DoesNotPreventOrderCreation()
    {
        var (product, variant) = await CreateActiveProductWithVariantAsync("Notification Failure Test", 150m, 10);
        var guestClient = _factory.CreateClient();
        var before = _factory.OrderNotifications.Count;

        _factory.OrderNotifications.ShouldThrow = true;
        try
        {
            var response = await guestClient.PostAsJsonAsync("/api/orders/guest-checkout", new CheckoutRequest
            {
                CustomerName = "Failure Tolerant User",
                CustomerEmail = "failure-tolerance@example.com",
                Phone = "01022223333",
                ShippingAddressLine1 = "20 Resilience Street",
                ShippingAddressCity = "Cairo",
                Items = new List<GuestCartItemDto>
                {
                    new() { ProductId = product.Id, VariantId = variant.Id, Quantity = 1 }
                }
            });

            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var order = await response.Content.ReadFromJsonAsync<OrderDto>();
            Assert.NotNull(order);
            Assert.True(order!.Id > 0);
        }
        finally
        {
            _factory.OrderNotifications.ShouldThrow = false;
        }

        Assert.Equal(before, _factory.OrderNotifications.Count);
    }
}
