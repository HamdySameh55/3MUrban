using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ThreeMUrban.Application.CMS.DTOs;
using ThreeMUrban.Application.CMS.Interfaces;

namespace ThreeMUrban.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class HomepageController : ControllerBase
{
    private readonly ICmsService _cms;

    public HomepageController(ICmsService cms) => _cms = cms;

    [HttpGet("content")]
    public async Task<IActionResult> GetContent(CancellationToken ct)
    {
        var content = await _cms.GetPublicHomepageContentAsync(ct);
        return Ok(content);
    }

    [HttpGet("size-guides")]
    public async Task<IActionResult> GetSizeGuides(CancellationToken ct)
    {
        var guides = await _cms.GetActiveSizeGuidesAsync(ct);
        return Ok(guides);
    }

    [HttpGet("size-guides/{id:int}")]
    public async Task<IActionResult> GetSizeGuide(int id, CancellationToken ct)
    {
        var guide = await _cms.GetSizeGuideByIdAsync(id, ct);
        if (guide == null) return NotFound(new { code = "NOT_FOUND", message = "Size guide not found." });
        return Ok(guide);
    }
}