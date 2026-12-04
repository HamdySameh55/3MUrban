using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.Admin.Interfaces;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class SettingsController : ControllerBase
{
    private readonly IStoreSettingService _settingService;

    public SettingsController(IStoreSettingService settingService)
    {
        _settingService = settingService;
    }

    [HttpGet("public")]
    public async Task<IActionResult> GetPublicSettings(CancellationToken ct)
    {
        var settings = await _settingService.GetPublicSettingsAsync(ct);
        return Ok(settings);
    }
}
