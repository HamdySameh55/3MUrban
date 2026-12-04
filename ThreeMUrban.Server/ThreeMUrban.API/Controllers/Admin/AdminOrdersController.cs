using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Catalog.Exceptions;
using ThreeMUrban.Application.Orders.DTOs;
using ThreeMUrban.Application.Orders.Interfaces;

namespace ThreeMUrban.API.Controllers.Admin;

[ApiController]
[Route("api/admin/orders")]
[Authorize(Policy = "AdminOnly")]
public class AdminOrdersController : ControllerBase
{
    private readonly IOrderService _orderService;

    public AdminOrdersController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    [HttpGet]
    public async Task<IActionResult> GetOrders([FromQuery] OrderFilterParameters filter, CancellationToken ct)
    {
        var result = await _orderService.GetAdminOrdersAsync(filter, ct);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetOrderById(int id, CancellationToken ct)
    {
        var order = await _orderService.GetAdminOrderByIdAsync(id, ct);
        if (order == null)
            return NotFound(new { code = "NOT_FOUND", message = "Order not found." });

        return Ok(order);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateOrderStatusRequest request, CancellationToken ct)
    {
        try
        {
            var adminEmail = User.FindFirstValue(ClaimTypes.Email) ?? "Admin";
            var order = await _orderService.UpdateOrderStatusAsync(id, request, adminEmail, ct);
            return Ok(order);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPatch("{id:int}/shipping")]
    public async Task<IActionResult> UpdateShipping(int id, [FromBody] UpdateOrderShippingRequest request, CancellationToken ct)
    {
        try
        {
            var adminEmail = User.FindFirstValue(ClaimTypes.Email) ?? "Admin";
            var order = await _orderService.UpdateOrderShippingAsync(id, request, adminEmail, ct);
            return Ok(order);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }
}
