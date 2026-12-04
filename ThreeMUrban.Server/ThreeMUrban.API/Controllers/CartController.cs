using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Carts.DTOs;
using ThreeMUrban.Application.Carts.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CartController : ControllerBase
{
    private readonly ICartService _cartService;

    public CartController(ICartService cartService)
    {
        _cartService = cartService;
    }

    private int GetUserId()
    {
        var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (int.TryParse(idStr, out var id))
            return id;
        throw new UnauthorizedAccessException();
    }

    [HttpGet]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> GetCart(CancellationToken ct)
    {
        var cart = await _cartService.GetCartAsync(GetUserId(), ct);
        return Ok(cart);
    }

    [HttpPost("items")]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> AddItem([FromBody] AddCartItemRequest request, CancellationToken ct)
    {
        try
        {
            var cart = await _cartService.AddItemAsync(GetUserId(), request, ct);
            return Ok(cart);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPut("items/{id:int}")]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> UpdateQuantity(int id, [FromBody] UpdateCartItemQuantityRequest request, CancellationToken ct)
    {
        try
        {
            var cart = await _cartService.UpdateItemQuantityAsync(GetUserId(), id, request.Quantity, ct);
            return Ok(cart);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpDelete("items/{id:int}")]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> RemoveItem(int id, CancellationToken ct)
    {
        try
        {
            var cart = await _cartService.RemoveItemAsync(GetUserId(), id, ct);
            return Ok(cart);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpDelete]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> ClearCart(CancellationToken ct)
    {
        await _cartService.ClearCartAsync(GetUserId(), ct);
        return NoContent();
    }

    [HttpPost("merge")]
    [Authorize(Policy = "CustomerOnly")]
    public async Task<IActionResult> MergeGuestCart([FromBody] MergeCartRequest request, CancellationToken ct)
    {
        try
        {
            var cart = await _cartService.MergeGuestCartAsync(GetUserId(), request, ct);
            return Ok(cart);
        }
        catch (CatalogException ex) when (ex.Code == "CONFLICTING_FINGERPRINT")
        {
            return Conflict(new { code = ex.Code, message = ex.Message });
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPost("validate-guest")]
    [AllowAnonymous]
    public async Task<IActionResult> ValidateGuestCart([FromBody] ValidateGuestCartRequest request, CancellationToken ct)
    {
        var result = await _cartService.ValidateGuestCartAsync(request, ct);
        return Ok(result);
    }
}
