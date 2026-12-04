using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Catalog.Interfaces;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class SizesController : ControllerBase
{
    private readonly ISizeService _sizeService;

    public SizesController(ISizeService sizeService)
    {
        _sizeService = sizeService;
    }

    [HttpGet]
    public async Task<IActionResult> GetSizes(CancellationToken ct)
    {
        var sizes = await _sizeService.GetAllSizesAsync(ct);
        return Ok(sizes);
    }
}
