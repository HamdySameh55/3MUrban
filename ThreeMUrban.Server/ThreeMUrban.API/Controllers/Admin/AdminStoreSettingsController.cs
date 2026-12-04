using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Admin.DTOs;
using ThreeMUrban.Application.Admin.Interfaces;
using ThreeMUrban.Application.Catalog.Exceptions;

namespace ThreeMUrban.API.Controllers.Admin;

[ApiController]
[Route("api/admin/settings")]
[Authorize(Policy = "AdminOnly")]
public class AdminStoreSettingsController : ControllerBase
{
    private readonly IStoreSettingService _settingService;

    public AdminStoreSettingsController(IStoreSettingService settingService)
    {
        _settingService = settingService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var settings = await _settingService.GetAllSettingsAsync(ct);
        return Ok(settings);
    }

    [HttpGet("{key}")]
    public async Task<IActionResult> GetByKey(string key, CancellationToken ct)
    {
        var setting = await _settingService.GetSettingByKeyAsync(key, ct);
        if (setting == null)
            return NotFound(new { code = "NOT_FOUND", message = "Setting not found." });

        return Ok(setting);
    }

    [HttpPut("{key}")]
    public async Task<IActionResult> Update(string key, [FromBody] UpdateStoreSettingRequest request, CancellationToken ct)
    {
        try
        {
            var updated = await _settingService.UpdateSettingAsync(key, request, ct);
            return Ok(updated);
        }
        catch (CatalogException ex)
        {
            return BadRequest(new { code = ex.Code, message = ex.Message });
        }
    }
}
