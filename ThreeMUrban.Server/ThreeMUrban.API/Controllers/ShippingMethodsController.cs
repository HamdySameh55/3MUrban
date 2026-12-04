using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Admin.Interfaces;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/shipping-methods")]
[AllowAnonymous]
public class ShippingMethodsController : ControllerBase
{
    private readonly IShippingMethodService _shippingService;

    public ShippingMethodsController(IShippingMethodService shippingService)
    {
        _shippingService = shippingService;
    }

    [HttpGet]
    public async Task<IActionResult> GetActiveMethods(CancellationToken ct)
    {
        var methods = await _shippingService.GetAllMethodsAsync(includeInactive: false, ct);
        return Ok(methods);
    }
}
