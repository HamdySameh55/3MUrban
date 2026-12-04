using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using ThreeMUrban.Application.Orders.DTOs;
using ThreeMUrban.Infrastructure.Orders;

namespace ThreeMUrban.Tests.Orders;

public class FormspreeOrderNotificationServiceTests
{
    private const string Endpoint = "https://formspree.io/f/xwlbevdw";

    private sealed class CapturingHandler : HttpMessageHandler
    {
        public int RequestCount { get; private set; }
        public HttpRequestMessage? LastRequest { get; private set; }
        public string? LastBody { get; private set; }
        public HttpStatusCode StatusCode { get; set; } = HttpStatusCode.OK;

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            RequestCount++;
            LastRequest = request;
            LastBody = request.Content == null
                ? null
                : await request.Content.ReadAsStringAsync(cancellationToken);

            return new HttpResponseMessage(StatusCode)
            {
                Content = new StringContent("{\"ok\":true}", Encoding.UTF8, "application/json")
            };
        }
    }

    private static OrderDto CreateOrder() => new()
    {
        Id = 42,
        CustomerName = "Test Customer",
        CustomerEmail = "customer@example.com",
        Phone = "01012345678",
        Subtotal = 700m,
        Shipping = null,
        Discount = 0m,
        Total = null,
        PaymentMethod = "cod",
        ShippingMethod = "pending",
        ShippingConfirmed = false,
        OrderDate = new DateTime(2026, 12, 3, 10, 30, 0, DateTimeKind.Utc),
        ShippingAddressLine1 = "123 Nile Street",
        ShippingAddressLine2 = "Apartment 5",
        ShippingAddressCity = "Cairo",
        ShippingAddressCountry = "Egypt",
        ShippingAddressPostalCode = "11511",
        Items = new List<OrderItemDto>
        {
            new()
            {
                ProductNameEn = "Bomber Jacket",
                Price = 350m,
                Quantity = 2,
                Size = "M",
                ColorEn = "Black"
            }
        }
    };

    private static FormspreeOrderNotificationService CreateService(
        CapturingHandler handler,
        bool enabled = true,
        string endpoint = Endpoint) =>
        new(
            new HttpClient(handler),
            Options.Create(new FormspreeOptions
            {
                Enabled = enabled,
                Endpoint = endpoint,
                TimeoutSeconds = 10
            }),
            NullLogger<FormspreeOrderNotificationService>.Instance);

    [Fact]
    public async Task SendsExactlyOnePostWithTheSavedOrderDetails()
    {
        var handler = new CapturingHandler();
        var service = CreateService(handler);

        await service.SendOrderCreatedAsync(CreateOrder());

        Assert.Equal(1, handler.RequestCount);
        Assert.NotNull(handler.LastRequest);
        Assert.Equal(HttpMethod.Post, handler.LastRequest!.Method);
        Assert.Equal(Endpoint, handler.LastRequest.RequestUri!.ToString());

        using var document = JsonDocument.Parse(handler.LastBody!);
        var payload = document.RootElement;

        Assert.Equal("New 3MUrban order ORD-42", payload.GetProperty("_subject").GetString());
        Assert.Equal("customer@example.com", payload.GetProperty("_replyto").GetString());
        Assert.Equal("ORD-42", payload.GetProperty("Order number").GetString());
        Assert.Equal("Test Customer", payload.GetProperty("Customer name").GetString());
        Assert.Equal("01012345678", payload.GetProperty("Customer phone (WhatsApp)").GetString());
        Assert.Equal("customer@example.com", payload.GetProperty("Customer email").GetString());
        Assert.Contains("123 Nile Street", payload.GetProperty("Full shipping address").GetString());
        Assert.Contains("Apartment 5", payload.GetProperty("Full shipping address").GetString());
        Assert.Contains("Cairo, Egypt", payload.GetProperty("Full shipping address").GetString());
        Assert.Contains("Bomber Jacket", payload.GetProperty("Products and quantities").GetString());
        Assert.Contains("Size: M", payload.GetProperty("Products and quantities").GetString());
        Assert.Contains("Color: Black", payload.GetProperty("Products and quantities").GetString());
        Assert.Contains("Qty: 2", payload.GetProperty("Products and quantities").GetString());
        Assert.Equal("EGP 700.00", payload.GetProperty("Subtotal").GetString());
        Assert.Contains("pending", payload.GetProperty("Shipping").GetString(), StringComparison.OrdinalIgnoreCase);
        Assert.Contains("WhatsApp", payload.GetProperty("Shipping").GetString(), StringComparison.OrdinalIgnoreCase);
        Assert.Equal("Yes - the store will contact the customer on WhatsApp to confirm order and agree shipping cost", payload.GetProperty("Shipping cost pending").GetString());
        Assert.Equal("EGP 700.00", payload.GetProperty("Total excluding shipping").GetString());
        Assert.Contains("Pending", payload.GetProperty("Final total").GetString());
        Assert.DoesNotContain("EGP 0.00", payload.GetProperty("Shipping").GetString());
        Assert.Equal("Cash on Delivery (COD)", payload.GetProperty("Payment method").GetString());
        Assert.Contains("2026-12-03 10:30 UTC", payload.GetProperty("Order date").GetString());
    }

    [Fact]
    public async Task DisabledNotification_DoesNotSendARequest()
    {
        var handler = new CapturingHandler();
        var service = CreateService(handler, enabled: false);

        await service.SendOrderCreatedAsync(CreateOrder());

        Assert.Equal(0, handler.RequestCount);
    }

    [Fact]
    public async Task HttpFailure_IsSwallowedSoTheOrderIsNotAffected()
    {
        var handler = new CapturingHandler { StatusCode = HttpStatusCode.InternalServerError };
        var service = CreateService(handler);

        var exception = await Record.ExceptionAsync(() => service.SendOrderCreatedAsync(CreateOrder()));

        Assert.Null(exception);
        Assert.Equal(1, handler.RequestCount);
    }

    [Fact]
    public async Task MissingEndpoint_DoesNotSendARequest()
    {
        var handler = new CapturingHandler();
        var service = CreateService(handler, endpoint: string.Empty);

        var exception = await Record.ExceptionAsync(() => service.SendOrderCreatedAsync(CreateOrder()));

        Assert.Null(exception);
        Assert.Equal(0, handler.RequestCount);
    }
}
