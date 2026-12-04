using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Admin.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;

namespace ThreeMUrban.API.Controllers.Admin;

[ApiController]
[Route("api/admin/shipping-methods")]
[Authorize(Policy = "AdminOnly")]
public class AdminShippingMethodsController : ControllerBase
{
    private readonly IShippingMethodService _shippingService;

    public AdminShippingMethodsController(IShippingMethodService shippingService)
    {
        _shippingService = shippingService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var list = await _shippingService.GetAllMethodsAsync(includeInactive: true, ct);
        return Ok(list);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateShippingMethodRequest request, CancellationToken ct)
    {
        try
        {
            var created = await _shippingService.CreateMethodAsync(request, ct);
            return Created($"/api/admin/shipping-methods/{created.Id}", created);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateShippingMethodRequest request, CancellationToken ct)
    {
        try
        {
            var updated = await _shippingService.UpdateMethodAsync(id, request, ct);
            return Ok(updated);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        try
        {
            await _shippingService.DeleteMethodAsync(id, ct);
            return NoContent();
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }
}
