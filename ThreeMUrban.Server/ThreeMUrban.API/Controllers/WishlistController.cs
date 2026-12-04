using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Carts.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "CustomerOnly")]
public class WishlistController : ControllerBase
{
    private readonly IWishlistService _wishlistService;

    public WishlistController(IWishlistService wishlistService)
    {
        _wishlistService = wishlistService;
    }

    private int GetUserId()
    {
        var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (int.TryParse(idStr, out var id))
            return id;
        throw new UnauthorizedAccessException();
    }

    [HttpGet]
    public async Task<IActionResult> GetWishlist(CancellationToken ct)
    {
        var list = await _wishlistService.GetWishlistAsync(GetUserId(), ct);
        return Ok(list);
    }

    [HttpPost("{productId:int}")]
    public async Task<IActionResult> AddToWishlist(int productId, CancellationToken ct)
    {
        try
        {
            var item = await _wishlistService.AddToWishlistAsync(GetUserId(), productId, ct);
            return Ok(item);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpDelete("{productId:int}")]
    public async Task<IActionResult> RemoveFromWishlist(int productId, CancellationToken ct)
    {
        await _wishlistService.RemoveFromWishlistAsync(GetUserId(), productId, ct);
        return NoContent();
    }
}
