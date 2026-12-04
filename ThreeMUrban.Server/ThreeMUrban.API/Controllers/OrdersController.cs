using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Orders.DTOs;
using ThreeMUrban.Application.Orders.Interfaces;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public OrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    private int GetUserId()
    {
        var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (int.TryParse(idStr, out var id))
            return id;
        throw new UnauthorizedAccessException();
    }

    [HttpPost("checkout")]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> CustomerCheckout([FromBody] CheckoutRequest request, CancellationToken ct)
    {
        try
        {
            var order = await _orderService.CreateCustomerOrderAsync(GetUserId(), request, ct);
            return CreatedAtAction(nameof(GetCustomerOrder), new { id = order.Id }, order);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPost("guest-checkout")]
    [AllowAnonymous]
    public async Task<IActionResult> GuestCheckout([FromBody] CheckoutRequest request, CancellationToken ct)
    {
        try
        {
            var order = await _orderService.CreateGuestOrderAsync(request, ct);

            // Issue a dedicated HttpOnly cookie carrying the raw guest token.
            // The token is never exposed via URL or readable by JavaScript.
            if (!string.IsNullOrWhiteSpace(order.GuestAccessToken))
            {
                Response.Cookies.Append(
                    $"3murban_guest_{order.Id}",
                    order.GuestAccessToken,
                    new CookieOptions
                    {
                        HttpOnly = true,
                        Secure = Request.IsHttps,
                        SameSite = SameSiteMode.Lax,
                        Path = $"/api/orders/guest/{order.Id}",
                        // No explicit expiry: session cookie; browser keeps it for the session.
                    });
            }

            // Raw token is returned once in the response body (secure creation response).
            // It is NOT persisted client-side or transmitted via URL (see cookie below).
            return Created($"/api/orders/guest/{order.Id}", order);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpGet]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> GetCustomerOrders(CancellationToken ct)
    {
        var orders = await _orderService.GetCustomerOrdersAsync(GetUserId(), ct);
        return Ok(orders);
    }

    [HttpGet("{id:int}")]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> GetCustomerOrder(int id, CancellationToken ct)
    {
        var order = await _orderService.GetCustomerOrderByIdAsync(GetUserId(), id, ct);
        if (order == null)
            return NotFound(new { code = "NOT_FOUND", message = "Order not found." });

        return Ok(order);
    }

    // Customer self-cancellation removed: only Admin may cancel orders.
    [HttpPost("{id:int}/cancel")]
    [Authorize(Policy = "CustomerOnly")]
    public IActionResult CustomerCancelRemoved(int id)
        => StatusCode(StatusCodes.Status403Forbidden, new { code = "FORBIDDEN", message = "Customers cannot cancel orders. Only Admin can cancel." });

    [HttpGet("guest/{id:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetGuestOrder(int id, CancellationToken ct)
    {
        var cookieName = $"3murban_guest_{id}";
        if (!Request.Cookies.TryGetValue(cookieName, out var token) || string.IsNullOrWhiteSpace(token))
            return Unauthorized(new { code = "GUEST_TOKEN_MISSING", message = "Guest access token is required." });

        var order = await _orderService.GetGuestOrderAsync(id, token, ct);
        if (order == null)
            return NotFound(new { code = "NOT_FOUND", message = "Order not found or access token invalid." });

        return Ok(order);
    }
}
