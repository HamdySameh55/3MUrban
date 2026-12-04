using System.Globalization;
using System.Net.Http.Json;
using System.Text;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using ThreeMUrban.Application.Orders.DTOs;
using ThreeMUrban.Application.Orders.Interfaces;

namespace ThreeMUrban.Infrastructure.Orders;

public sealed class FormspreeOptions
{
    public const string SectionName = "Formspree";

    public bool Enabled { get; set; } = true;
    public string Endpoint { get; set; } = string.Empty;
    public int TimeoutSeconds { get; set; } = 10;
}

/// <summary>
/// Sends one Formspree submission per successfully persisted order.
/// Delivery errors are logged and swallowed so they can never affect the order.
/// </summary>
public sealed class FormspreeOrderNotificationService : IOrderNotificationService
{
    private readonly HttpClient _httpClient;
    private readonly FormspreeOptions _options;
    private readonly ILogger<FormspreeOrderNotificationService> _logger;

    public FormspreeOrderNotificationService(
        HttpClient httpClient,
        IOptions<FormspreeOptions> options,
        ILogger<FormspreeOrderNotificationService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
    }

    public async Task SendOrderCreatedAsync(OrderDto order, CancellationToken ct = default)
    {
        if (!_options.Enabled)
            return;

        if (string.IsNullOrWhiteSpace(_options.Endpoint))
        {
            _logger.LogWarning("Formspree order notification skipped: no endpoint is configured.");
            return;
        }

        try
        {
            using var response = await _httpClient.PostAsJsonAsync(
                _options.Endpoint,
                BuildPayload(order),
                ct);

            if (!response.IsSuccessStatusCode)
            {
                var body = await response.Content.ReadAsStringAsync(ct);
                _logger.LogWarning(
                    "Formspree order notification for order {OrderId} returned HTTP {StatusCode}: {ResponseBody}",
                    order.Id,
                    (int)response.StatusCode,
                    Truncate(body, 500));
                return;
            }

            _logger.LogInformation(
                "Formspree order notification accepted for order {OrderId}.",
                order.Id);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            _logger.LogWarning(
                "Formspree order notification for order {OrderId} was cancelled.",
                order.Id);
        }
        catch (Exception ex)
        {
            // The order is already persisted. Notification failures are operational
            // warnings only and must never surface to the customer.
            _logger.LogWarning(
                ex,
                "Formspree order notification for order {OrderId} failed. The order remains saved.",
                order.Id);
        }
    }

    private static Dictionary<string, object?> BuildPayload(OrderDto order) => new()
    {
        ["_subject"] = $"New 3MUrban order ORD-{order.Id}",
        ["_replyto"] = order.CustomerEmail,
        ["Order number"] = $"ORD-{order.Id}",
        ["Customer name"] = order.CustomerName,
        ["Customer phone (WhatsApp)"] = order.Phone,
        ["Customer email"] = order.CustomerEmail,
        ["Full shipping address"] = FormatAddress(order),
        ["Order notes"] = string.IsNullOrWhiteSpace(order.Notes) ? null : order.Notes,
        ["Order date"] = order.OrderDate
            .ToUniversalTime()
            .ToString("yyyy-MM-dd HH:mm 'UTC'", CultureInfo.InvariantCulture),
        ["Products and quantities"] = FormatItems(order.Items),
        ["Subtotal"] = FormatMoney(order.Subtotal),
        ["Shipping"] = order.ShippingConfirmed
            ? FormatMoney(order.Shipping ?? 0m)
            : "Pending - shipping cost will be agreed upon with the customer on WhatsApp",
        ["Shipping cost pending"] = order.ShippingConfirmed
            ? "No"
            : "Yes - the store will contact the customer on WhatsApp to confirm order and agree shipping cost",
        ["Discount"] = FormatMoney(order.Discount),
        ["Total excluding shipping"] = FormatMoney(order.Subtotal - order.Discount),
        ["Final total"] = order.ShippingConfirmed
            ? FormatMoney(order.Total ?? order.Subtotal - order.Discount)
            : "Pending - shipping cost not confirmed; subtotal EGP " + (order.Subtotal - order.Discount).ToString("0.00", CultureInfo.InvariantCulture) + " + shipping to be agreed on WhatsApp",
        ["Payment method"] = FormatPaymentMethod(order.PaymentMethod),
        ["Shipping method"] = FormatShippingMethod(order.ShippingMethod),
    };

    private static string FormatAddress(OrderDto order)
    {
        var parts = new List<string> { order.ShippingAddressLine1 };

        if (!string.IsNullOrWhiteSpace(order.ShippingAddressLine2))
            parts.Add(order.ShippingAddressLine2);

        if (!string.IsNullOrWhiteSpace(order.ShippingAddressGovernorate))
            parts.Add(order.ShippingAddressGovernorate);

        parts.Add($"{order.ShippingAddressCity}, {order.ShippingAddressCountry}");

        if (!string.IsNullOrWhiteSpace(order.ShippingAddressPostalCode))
            parts.Add(order.ShippingAddressPostalCode);

        return string.Join("\n", parts.Where(p => !string.IsNullOrWhiteSpace(p)));
    }

    private static string FormatItems(IReadOnlyList<OrderItemDto> items)
    {
        if (items.Count == 0)
            return "No items";

        var builder = new StringBuilder();
        for (var i = 0; i < items.Count; i++)
        {
            var item = items[i];
            builder.AppendLine(
                $"{i + 1}. {item.ProductNameEn} | Size: {item.Size} | Color: {item.ColorEn} | " +
                $"Qty: {item.Quantity} | Unit: {FormatMoney(item.Price)} | Line: {FormatMoney(item.Price * item.Quantity)}");
        }

        return builder.ToString().TrimEnd();
    }

    private static string FormatMoney(decimal amount) =>
        $"EGP {amount.ToString("0.00", CultureInfo.InvariantCulture)}";

    private static string FormatPaymentMethod(string paymentMethod) =>
        paymentMethod.Equals("cod", StringComparison.OrdinalIgnoreCase)
            ? "Cash on Delivery (COD)"
            : paymentMethod;

    private static string FormatShippingMethod(string shippingMethod) =>
        shippingMethod.ToLowerInvariant() switch
        {
            "pending" => "Shipping cost pending - to be agreed on WhatsApp",
            "confirmed" => "Shipping cost confirmed",
            _ => shippingMethod,
        };

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength];
}
